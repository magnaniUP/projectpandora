"""Protocol & API collectors for Enterprise CMDB Endpoint Agent (Python 3.10+ stdlib only)."""

from __future__ import annotations

import base64
import datetime
import hashlib
import hmac
import json
import os
import platform
import re
import shutil
import socket
import ssl
import subprocess
import tempfile
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from typing import Any, Dict, List, Optional, Tuple


def _ssl_context(verify_ssl: bool = True) -> ssl.SSLContext:
    if verify_ssl:
        return ssl.create_default_context()
    ctx = ssl.create_default_context()
    ctx.check_hostname = False
    ctx.verify_mode = ssl.CERT_NONE
    return ctx


def _http_request(
    url: str,
    method: str = "GET",
    headers: Optional[Dict[str, str]] = None,
    body: Optional[bytes] = None,
    timeout: int = 10,
    verify_ssl: bool = True,
) -> Tuple[int, Dict[str, str], bytes]:
    req = urllib.request.Request(url, data=body, headers=headers or {}, method=method)
    ctx = _ssl_context(verify_ssl)
    with urllib.request.urlopen(req, timeout=timeout, context=ctx) as resp:
        return resp.status, dict(resp.headers), resp.read()


# ---------------------------------------------------------------------------
# 1. SNMP v2c / v3
# ---------------------------------------------------------------------------


def _encode_oid(oid_str: str) -> bytes:
    parts = [int(x) for x in oid_str.split(".")]
    first = 40 * parts[0] + parts[1]
    out = bytearray([first])
    for val in parts[2:]:
        if val < 128:
            out.append(val)
        else:
            stack = []
            while val > 0:
                stack.append(val & 0x7F)
                val >>= 7
            stack.reverse()
            for idx, b in enumerate(stack):
                out.append(b | (0x80 if idx < len(stack) - 1 else 0))
    return bytes([0x06, len(out)]) + bytes(out)


def _tlv(tag: int, payload: bytes) -> bytes:
    length = len(payload)
    if length < 128:
        return bytes([tag, length]) + payload
    len_bytes = length.to_bytes((length.bit_length() + 7) // 8, "big")
    return bytes([tag, 0x80 | len(len_bytes)]) + len_bytes + payload


def collect_snmp(
    ip: str,
    connector_config: Optional[Dict[str, Any]] = None,
    timeout: float = 1.0,
) -> Dict[str, str]:
    """Query SNMPv2c (stdlib UDP) or SNMPv3 (snmpget CLI when installed)."""
    pub = (connector_config or {}).get("public") or {}
    sec = (connector_config or {}).get("secrets") or {}
    version = str(pub.get("version") or "v2c").lower()
    port = int(pub.get("port") or 161)

    if version == "v3" and shutil.which("snmpget"):
        user = str(pub.get("username") or "").strip()
        auth_proto = str(pub.get("authProtocol") or "SHA").upper()
        priv_proto = str(pub.get("privProtocol") or "AES").upper()
        auth_pass = str(sec.get("authPassword") or "")
        priv_pass = str(sec.get("privPassword") or "")
        if user:
            level = "authPriv" if (auth_pass and priv_pass) else ("authNoPriv" if auth_pass else "noAuthNoPriv")
            cmd = ["snmpget", "-v", "3", "-l", level, "-u", user, "-Oqv"]
            if auth_pass:
                cmd += ["-a", auth_proto, "-A", auth_pass]
            if priv_pass:
                cmd += ["-x", priv_proto, "-X", priv_pass]
            cmd += [f"{ip}:{port}", "1.3.6.1.2.1.1.1.0", "1.3.6.1.2.1.1.5.0", "1.3.6.1.2.1.1.6.0"]
            try:
                out = subprocess.check_output(cmd, text=True, timeout=max(2.0, timeout * 2), stderr=subprocess.DEVNULL)
                lines = [ln.strip().strip('"') for ln in out.splitlines() if ln.strip()]
                res: Dict[str, str] = {}
                if len(lines) >= 1:
                    res["snmp_sysdescr"] = lines[0]
                if len(lines) >= 2:
                    res["snmp_sysname"] = lines[1]
                if len(lines) >= 3:
                    res["snmp_syslocation"] = lines[2]
                return res
            except Exception:
                return {}

    community = str(sec.get("community") or pub.get("community") or "public")
    oids = {
        "sysDescr": "1.3.6.1.2.1.1.1.0",
        "sysName": "1.3.6.1.2.1.1.5.0",
        "sysLocation": "1.3.6.1.2.1.1.6.0",
    }
    varbinds = b"".join(_tlv(0x30, _encode_oid(oid) + b"\x05\x00") for oid in oids.values())
    pdu = _tlv(
        0xA0,
        _tlv(0x02, b"\x01") + _tlv(0x02, b"\x00") + _tlv(0x02, b"\x00") + _tlv(0x30, varbinds),
    )
    pkt = _tlv(0x30, _tlv(0x02, b"\x01") + _tlv(0x04, community.encode("ascii", "ignore")) + pdu)

    result: Dict[str, str] = {}
    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    sock.settimeout(timeout)
    try:
        sock.sendto(pkt, (ip, port))
        data, _ = sock.recvfrom(4096)
        strings = re.findall(rb"[\x20-\x7e]{3,200}", data)
        cleaned = [
            s.decode("ascii", "ignore").strip()
            for s in strings
            if s.decode("ascii", "ignore").strip() != community
        ]
        if cleaned:
            result["snmp_sysdescr"] = cleaned[0]
            if len(cleaned) >= 2:
                result["snmp_sysname"] = cleaned[1]
            if len(cleaned) >= 3:
                result["snmp_syslocation"] = cleaned[2]
    except Exception:
        pass
    finally:
        sock.close()
    return result


# ---------------------------------------------------------------------------
# 2. SSH (Linux / Unix deep inventory)
# ---------------------------------------------------------------------------


_SSH_PROBE_SCRIPT = (
    "echo HOSTNAME=$(hostname -s 2>/dev/null || hostname);"
    "echo FQDN=$(hostname -f 2>/dev/null || hostname);"
    "echo OS_NAME=$(. /etc/os-release 2>/dev/null && echo \"$NAME\" || uname -s);"
    "echo OS_VERSION=$(. /etc/os-release 2>/dev/null && echo \"$VERSION_ID\" || uname -r);"
    "echo ARCH=$(uname -m);"
    "echo CPU=$(grep -m1 'model name' /proc/cpuinfo 2>/dev/null | cut -d: -f2 | xargs);"
    "echo CPU_CORES=$(nproc 2>/dev/null || grep -c ^processor /proc/cpuinfo 2>/dev/null);"
    "echo RAM_KB=$(awk '/MemTotal/{print $2}' /proc/meminfo 2>/dev/null);"
    "echo MANUFACTURER=$(cat /sys/class/dmi/id/sys_vendor 2>/dev/null);"
    "echo MODEL=$(cat /sys/class/dmi/id/product_name 2>/dev/null);"
    "echo SERIAL=$(cat /sys/class/dmi/id/product_serial 2>/dev/null)"
)


def collect_ssh(
    ip: str,
    connector_config: Optional[Dict[str, Any]] = None,
    timeout: int = 8,
) -> Optional[Dict[str, Any]]:
    """Collect real OS & hardware inventory over SSH using vault credentials."""
    if not connector_config or not shutil.which("ssh"):
        return None
    pub = connector_config.get("public") or {}
    sec = connector_config.get("secrets") or {}
    username = str(pub.get("username") or "").strip()
    if not username:
        return None
    port = int(pub.get("port") or 22)
    password = str(sec.get("password") or "")
    private_key = str(sec.get("privateKey") or "")

    key_path: Optional[str] = None
    try:
        base_cmd = [
            "ssh",
            "-o", "StrictHostKeyChecking=no",
            "-o", "UserKnownHostsFile=/dev/null",
            "-o", f"ConnectTimeout={min(timeout, 6)}",
            "-p", str(port),
        ]
        if private_key:
            fd, key_path = tempfile.mkstemp(prefix="ecmdb_ssh_", suffix=".pem")
            with os.fdopen(fd, "w", encoding="utf-8") as fh:
                fh.write(private_key.strip() + "\n")
            os.chmod(key_path, 0o600)
            base_cmd += ["-o", "BatchMode=yes", "-i", key_path]
        elif password and shutil.which("sshpass"):
            base_cmd = ["sshpass", "-p", password] + base_cmd
        else:
            base_cmd += ["-o", "BatchMode=yes"]

        base_cmd += [f"{username}@{ip}", _SSH_PROBE_SCRIPT]
        out = subprocess.check_output(base_cmd, text=True, timeout=timeout, stderr=subprocess.DEVNULL)
        kv: Dict[str, str] = {}
        for line in out.splitlines():
            if "=" in line:
                k, v = line.split("=", 1)
                kv[k.strip()] = v.strip()

        if not kv.get("HOSTNAME"):
            return None

        ram_gb = None
        if kv.get("RAM_KB") and kv["RAM_KB"].isdigit():
            ram_gb = round(int(kv["RAM_KB"]) / (1024 * 1024), 1)
        cpu_cores = int(kv["CPU_CORES"]) if kv.get("CPU_CORES", "").isdigit() else None

        return {
            "hostname": kv.get("HOSTNAME"),
            "fqdn": kv.get("FQDN") or kv.get("HOSTNAME"),
            "ip_address": ip,
            "device_type": "server",
            "os_name": kv.get("OS_NAME") or "Linux",
            "os_version": kv.get("OS_VERSION") or None,
            "manufacturer": kv.get("MANUFACTURER") or None,
            "model": kv.get("MODEL") or None,
            "serial_number": kv.get("SERIAL") or None,
            "hardware_data": {
                "cpu": kv.get("CPU") or None,
                "cpu_cores": cpu_cores,
                "ram_gb": ram_gb,
                "architecture": kv.get("ARCH") or None,
            },
        }
    except Exception:
        return None
    finally:
        if key_path and os.path.exists(key_path):
            try:
                os.unlink(key_path)
            except Exception:
                pass


# ---------------------------------------------------------------------------
# 3. WinRM & WMI (Windows remote inventory)
# ---------------------------------------------------------------------------


_WSMAN_IDENTIFY_SOAP = (
    '<?xml version="1.0" encoding="UTF-8"?>'
    '<s:Envelope xmlns:s="http://www.w3.org/2003/05/soap-envelope" '
    'xmlns:wsmid="http://schemas.dmtf.org/wbem/wsman/identity/1/wsmanidentity.xsd">'
    "<s:Header/><s:Body><wsmid:Identify/></s:Body></s:Envelope>"
)


def collect_winrm(
    ip: str,
    connector_config: Optional[Dict[str, Any]] = None,
    timeout: int = 8,
) -> Optional[Dict[str, Any]]:
    """Collect Windows host metadata via WinRM WS-Management or PowerShell Remoting."""
    if not connector_config:
        return None
    pub = connector_config.get("public") or {}
    sec = connector_config.get("secrets") or {}
    username = str(pub.get("username") or "").strip()
    domain = str(pub.get("domain") or "").strip()
    password = str(sec.get("password") or "")
    use_https = bool(pub.get("useHttps", False))
    verify_ssl = bool(pub.get("verifySsl", True))
    port = int(pub.get("port") or (5986 if use_https else 5985))

    full_user = f"{domain}\\{username}" if domain else username

    # On Windows collectors, prefer native PowerShell Invoke-Command
    if platform.system().lower() == "windows" and username and password and shutil.which("powershell"):
        ps_script = (
            f"$sec = ConvertTo-SecureString '{password.replace(chr(39), chr(39)*2)}' -AsPlainText -Force;"
            f"$cred = New-Object System.Management.Automation.PSCredential('{full_user}', $sec);"
            f"Invoke-Command -ComputerName '{ip}' -Credential $cred -ScriptBlock {{"
            "$cs = Get-CimInstance Win32_ComputerSystem;"
            "$os = Get-CimInstance Win32_OperatingSystem;"
            "$bios = Get-CimInstance Win32_BIOS;"
            "@{hostname=$cs.Name;manufacturer=$cs.Manufacturer;model=$cs.Model;"
            "ram_gb=[math]::Round($cs.TotalPhysicalMemory/1GB,1);"
            "os_name=$os.Caption;os_version=$os.Version;serial=$bios.SerialNumber} | ConvertTo-Json -Compress"
            "}"
        )
        try:
            out = subprocess.check_output(
                ["powershell", "-NoProfile", "-Command", ps_script],
                text=True,
                timeout=timeout,
                stderr=subprocess.DEVNULL,
            )
            data = json.loads(out.strip())
            return {
                "hostname": data.get("hostname") or ip,
                "ip_address": ip,
                "device_type": "server",
                "manufacturer": data.get("manufacturer"),
                "model": data.get("model"),
                "serial_number": data.get("serial"),
                "os_name": data.get("os_name") or "Microsoft Windows",
                "os_version": data.get("os_version"),
                "hardware_data": {"ram_gb": data.get("ram_gb")},
            }
        except Exception:
            pass

    # Cross-platform WS-Management HTTP/HTTPS probe
    scheme = "https" if use_https else "http"
    url = f"{scheme}://{ip}:{port}/wsman"
    headers = {"Content-Type": "application/soap+xml;charset=UTF-8"}
    if full_user and password:
        token = base64.b64encode(f"{full_user}:{password}".encode("utf-8")).decode("ascii")
        headers["Authorization"] = f"Basic {token}"

    try:
        status, _, raw = _http_request(
            url,
            method="POST",
            headers=headers,
            body=_WSMAN_IDENTIFY_SOAP.encode("utf-8"),
            timeout=min(timeout, 5),
            verify_ssl=verify_ssl,
        )
        if status == 200:
            text = raw.decode("utf-8", "ignore")
            m_prod = re.search(r"<[^>]*ProductVersion>([^<]+)</", text)
            m_vendor = re.search(r"<[^>]*ProductVendor>([^<]+)</", text)
            return {
                "hostname": ip,
                "ip_address": ip,
                "device_type": "server",
                "manufacturer": m_vendor.group(1) if m_vendor else "Microsoft Corporation",
                "os_name": "Microsoft Windows",
                "os_version": m_prod.group(1) if m_prod else None,
                "raw_payload": {"winrm_wsman": True, "port": port},
            }
    except urllib.error.HTTPError as exc:
        if exc.code == 401:
            return {
                "hostname": ip,
                "ip_address": ip,
                "device_type": "server",
                "os_name": "Microsoft Windows",
                "raw_payload": {"winrm_endpoint": url, "auth_required": True},
            }
    except Exception:
        pass
    return None


def collect_wmi(
    ip: str,
    connector_config: Optional[Dict[str, Any]] = None,
    timeout: int = 8,
) -> Optional[Dict[str, Any]]:
    """Collect Windows inventory via WMI (Windows CimInstance) or WinRM fallback."""
    if not connector_config:
        return None
    pub = connector_config.get("public") or {}
    sec = connector_config.get("secrets") or {}
    username = str(pub.get("username") or "").strip()
    domain = str(pub.get("domain") or "").strip()
    password = str(sec.get("password") or "")
    namespace = str(pub.get("namespace") or "root/cimv2")
    full_user = f"{domain}\\{username}" if domain else username

    if platform.system().lower() == "windows" and username and password and shutil.which("powershell"):
        ps_script = (
            f"$sec = ConvertTo-SecureString '{password.replace(chr(39), chr(39)*2)}' -AsPlainText -Force;"
            f"$cred = New-Object System.Management.Automation.PSCredential('{full_user}', $sec);"
            f"$opt = New-CimSessionOption -Protocol Dcom;"
            f"$sess = New-CimSession -ComputerName '{ip}' -Credential $cred -SessionOption $opt;"
            f"$cs = Get-CimInstance -CimSession $sess -Namespace '{namespace}' -ClassName Win32_ComputerSystem;"
            f"$os = Get-CimInstance -CimSession $sess -Namespace '{namespace}' -ClassName Win32_OperatingSystem;"
            f"$bios = Get-CimInstance -CimSession $sess -Namespace '{namespace}' -ClassName Win32_BIOS;"
            "@{hostname=$cs.Name;manufacturer=$cs.Manufacturer;model=$cs.Model;"
            "ram_gb=[math]::Round($cs.TotalPhysicalMemory/1GB,1);"
            "os_name=$os.Caption;os_version=$os.Version;serial=$bios.SerialNumber} | ConvertTo-Json -Compress"
        )
        try:
            out = subprocess.check_output(
                ["powershell", "-NoProfile", "-Command", ps_script],
                text=True,
                timeout=timeout,
                stderr=subprocess.DEVNULL,
            )
            data = json.loads(out.strip())
            return {
                "hostname": data.get("hostname") or ip,
                "ip_address": ip,
                "device_type": "server",
                "manufacturer": data.get("manufacturer"),
                "model": data.get("model"),
                "serial_number": data.get("serial"),
                "os_name": data.get("os_name") or "Microsoft Windows",
                "os_version": data.get("os_version"),
                "hardware_data": {"ram_gb": data.get("ram_gb")},
            }
        except Exception:
            pass

    return collect_winrm(ip, connector_config, timeout=timeout)


# ---------------------------------------------------------------------------
# 4. API de Virtualização (Proxmox VE, VMware vSphere, Hyper-V/REST)
# ---------------------------------------------------------------------------


def collect_virtualization_api(
    connector_config: Optional[Dict[str, Any]],
    timeout: int = 10,
) -> Tuple[List[Dict[str, Any]], List[str]]:
    if not connector_config:
        return [], ["Credencial de API de Virtualização não configurada no cofre."]
    pub = connector_config.get("public") or {}
    sec = connector_config.get("secrets") or {}
    provider = str(pub.get("provider") or "proxmox").lower()
    endpoint = str(pub.get("endpointUrl") or "").rstrip("/")
    username = str(pub.get("username") or "").strip()
    secret = str(sec.get("passwordOrToken") or "")
    verify_ssl = bool(pub.get("verifySsl", True))

    if not endpoint:
        return [], ["URL do endpoint de virtualização não informada na credencial."]

    devices: List[Dict[str, Any]] = []
    warnings: List[str] = []

    try:
        if provider == "proxmox":
            headers: Dict[str, str] = {"Accept": "application/json"}
            if "!" in username:
                headers["Authorization"] = f"PVEAPIToken={username}={secret}"
            else:
                ticket_body = urllib.parse.urlencode({"username": username, "password": secret}).encode("utf-8")
                _, _, t_raw = _http_request(
                    f"{endpoint}/api2/json/access/ticket",
                    method="POST",
                    headers={"Content-Type": "application/x-www-form-urlencoded"},
                    body=ticket_body,
                    timeout=timeout,
                    verify_ssl=verify_ssl,
                )
                ticket_data = json.loads(t_raw.decode("utf-8")).get("data") or {}
                headers["Cookie"] = f"PVEAuthCookie={ticket_data.get('ticket', '')}"

            _, _, raw = _http_request(
                f"{endpoint}/api2/json/cluster/resources",
                headers=headers,
                timeout=timeout,
                verify_ssl=verify_ssl,
            )
            items = json.loads(raw.decode("utf-8")).get("data") or []
            for item in items:
                rtype = item.get("type")
                if rtype not in ("qemu", "lxc", "node"):
                    continue
                mem_gb = round(item["maxmem"] / (1024 ** 3), 1) if item.get("maxmem") else None
                devices.append({
                    "hostname": item.get("name") or item.get("node") or str(item.get("id")),
                    "device_type": "server" if rtype == "node" else "virtual_machine",
                    "manufacturer": "Proxmox VE",
                    "model": f"Proxmox {rtype.upper()}",
                    "hardware_data": {
                        "cpu_cores": item.get("maxcpu"),
                        "ram_gb": mem_gb,
                    },
                    "raw_payload": {
                        "provider": "proxmox",
                        "node": item.get("node"),
                        "status": item.get("status"),
                        "vmid": item.get("vmid"),
                    },
                })
            return devices, warnings

        if provider == "vmware":
            basic = base64.b64encode(f"{username}:{secret}".encode("utf-8")).decode("ascii")
            _, _, s_raw = _http_request(
                f"{endpoint}/api/session",
                method="POST",
                headers={"Authorization": f"Basic {basic}", "Accept": "application/json"},
                timeout=timeout,
                verify_ssl=verify_ssl,
            )
            session_id = json.loads(s_raw.decode("utf-8"))
            v_headers = {"vmware-api-session-id": str(session_id), "Accept": "application/json"}
            _, _, vm_raw = _http_request(
                f"{endpoint}/api/vcenter/vm",
                headers=v_headers,
                timeout=timeout,
                verify_ssl=verify_ssl,
            )
            vms = json.loads(vm_raw.decode("utf-8"))
            if isinstance(vms, dict):
                vms = vms.get("value") or []
            for vm in vms:
                ram_gb = round(vm["memory_size_MiB"] / 1024, 1) if vm.get("memory_size_MiB") else None
                devices.append({
                    "hostname": vm.get("name") or vm.get("vm"),
                    "device_type": "virtual_machine",
                    "manufacturer": "VMware vSphere",
                    "hardware_data": {"cpu_cores": vm.get("cpu_count"), "ram_gb": ram_gb},
                    "raw_payload": {"provider": "vmware", "vm_id": vm.get("vm"), "power_state": vm.get("power_state")},
                })
            return devices, warnings

        # Generic REST virtualization endpoint
        return collect_external_inventory_api(connector_config, timeout=timeout)
    except Exception as exc:
        warnings.append(f"Falha na API de virtualização ({provider}): {exc}")
        return devices, warnings


# ---------------------------------------------------------------------------
# 5. API de Cloud (AWS EC2, Azure ARM, GCP Compute)
# ---------------------------------------------------------------------------


def _aws_sign_v4(
    access_key: str,
    secret_key: str,
    region: str,
    service: str,
    host: str,
    query: str,
) -> Dict[str, str]:
    now = datetime.datetime.now(datetime.timezone.utc)
    amz_date = now.strftime("%Y%m%dT%H%M%SZ")
    date_stamp = now.strftime("%Y%m%d")

    canonical_headers = f"host:{host}\nx-amz-date:{amz_date}\n"
    signed_headers = "host;x-amz-date"
    payload_hash = hashlib.sha256(b"").hexdigest()
    canonical_request = f"GET\n/\n{query}\n{canonical_headers}\n{signed_headers}\n{payload_hash}"

    credential_scope = f"{date_stamp}/{region}/{service}/aws4_request"
    string_to_sign = (
        f"AWS4-HMAC-SHA256\n{amz_date}\n{credential_scope}\n"
        f"{hashlib.sha256(canonical_request.encode('utf-8')).hexdigest()}"
    )

    def _sign(key: bytes, msg: str) -> bytes:
        return hmac.new(key, msg.encode("utf-8"), hashlib.sha256).digest()

    k_date = _sign(f"AWS4{secret_key}".encode("utf-8"), date_stamp)
    k_region = _sign(k_date, region)
    k_service = _sign(k_region, service)
    k_signing = _sign(k_service, "aws4_request")
    signature = hmac.new(k_signing, string_to_sign.encode("utf-8"), hashlib.sha256).hexdigest()

    auth = (
        f"AWS4-HMAC-SHA256 Credential={access_key}/{credential_scope}, "
        f"SignedHeaders={signed_headers}, Signature={signature}"
    )
    return {"x-amz-date": amz_date, "Authorization": auth}


def collect_cloud_api(
    connector_config: Optional[Dict[str, Any]],
    timeout: int = 12,
) -> Tuple[List[Dict[str, Any]], List[str]]:
    if not connector_config:
        return [], ["Credencial Cloud IAM não configurada no cofre."]
    pub = connector_config.get("public") or {}
    sec = connector_config.get("secrets") or {}
    provider = str(pub.get("provider") or "aws").lower()
    region = str(pub.get("region") or "us-east-1").strip()
    access_key = str(pub.get("accessKeyId") or "").strip()
    secret = str(sec.get("secretKeyOrToken") or "")

    devices: List[Dict[str, Any]] = []
    warnings: List[str] = []

    try:
        if provider == "aws":
            host = f"ec2.{region}.amazonaws.com"
            query = "Action=DescribeInstances&Version=2016-11-15"
            headers = _aws_sign_v4(access_key, secret, region, "ec2", host, query)
            _, _, raw = _http_request(f"https://{host}/?{query}", headers=headers, timeout=timeout)
            root = ET.fromstring(raw.decode("utf-8", "ignore"))
            ns = {"ec2": root.tag.split("}")[0].strip("{")} if "}" in root.tag else {}
            prefix = "ec2:" if ns else ""
            for item in root.findall(f".//{prefix}instancesSet/{prefix}item", ns):
                inst_id = item.findtext(f"{prefix}instanceId", default="", namespaces=ns)
                inst_type = item.findtext(f"{prefix}instanceType", default="", namespaces=ns)
                priv_ip = item.findtext(f"{prefix}privateIpAddress", default="", namespaces=ns)
                pub_ip = item.findtext(f"{prefix}ipAddress", default="", namespaces=ns)
                os_det = item.findtext(f"{prefix}platformDetails", default="Linux/UNIX", namespaces=ns)
                name = inst_id
                for tag in item.findall(f"{prefix}tagSet/{prefix}item", ns):
                    if tag.findtext(f"{prefix}key", default="", namespaces=ns) == "Name":
                        val = tag.findtext(f"{prefix}value", default="", namespaces=ns)
                        if val:
                            name = val
                            break
                devices.append({
                    "hostname": name or inst_id,
                    "ip_address": priv_ip or pub_ip or None,
                    "serial_number": inst_id or None,
                    "device_type": "cloud_service",
                    "manufacturer": "Amazon Web Services",
                    "model": inst_type or None,
                    "os_name": os_det,
                    "raw_payload": {"provider": "aws", "region": region, "instance_id": inst_id},
                })
            return devices, warnings

        if provider == "azure":
            tenant_id = str(pub.get("tenantId") or "").strip()
            sub_id = str(pub.get("subscriptionId") or "").strip()
            token_body = urllib.parse.urlencode({
                "grant_type": "client_credentials",
                "client_id": access_key,
                "client_secret": secret,
                "scope": "https://management.azure.com/.default",
            }).encode("utf-8")
            _, _, t_raw = _http_request(
                f"https://login.microsoftonline.com/{tenant_id}/oauth2/v2.0/token",
                method="POST",
                headers={"Content-Type": "application/x-www-form-urlencoded"},
                body=token_body,
                timeout=timeout,
            )
            bearer = json.loads(t_raw.decode("utf-8")).get("access_token", "")
            _, _, vm_raw = _http_request(
                f"https://management.azure.com/subscriptions/{sub_id}/providers/Microsoft.Compute/virtualMachines?api-version=2023-09-01",
                headers={"Authorization": f"Bearer {bearer}", "Accept": "application/json"},
                timeout=timeout,
            )
            vms = json.loads(vm_raw.decode("utf-8")).get("value") or []
            for vm in vms:
                props = vm.get("properties") or {}
                hw = props.get("hardwareProfile") or {}
                devices.append({
                    "hostname": vm.get("name"),
                    "serial_number": vm.get("id"),
                    "device_type": "cloud_service",
                    "manufacturer": "Microsoft Azure",
                    "model": hw.get("vmSize"),
                    "raw_payload": {"provider": "azure", "location": vm.get("location")},
                })
            return devices, warnings

        if provider == "gcp":
            project_id = str(pub.get("projectId") or "").strip()
            _, _, raw = _http_request(
                f"https://compute.googleapis.com/compute/v1/projects/{project_id}/aggregated/instances",
                headers={"Authorization": f"Bearer {secret}", "Accept": "application/json"},
                timeout=timeout,
            )
            items = json.loads(raw.decode("utf-8")).get("items") or {}
            for zone_data in items.values():
                for inst in zone_data.get("instances") or []:
                    nics = inst.get("networkInterfaces") or []
                    priv_ip = nics[0].get("networkIP") if nics else None
                    devices.append({
                        "hostname": inst.get("name"),
                        "ip_address": priv_ip,
                        "serial_number": str(inst.get("id") or ""),
                        "device_type": "cloud_service",
                        "manufacturer": "Google Cloud",
                        "model": (inst.get("machineType") or "").split("/")[-1] or None,
                        "raw_payload": {"provider": "gcp", "status": inst.get("status")},
                    })
            return devices, warnings

        warnings.append(f"Provedor cloud não suportado: {provider}")
    except Exception as exc:
        warnings.append(f"Falha na API Cloud ({provider}): {exc}")

    return devices, warnings


# ---------------------------------------------------------------------------
# 6. API de Inventário Externa (REST / JSON)
# ---------------------------------------------------------------------------


def collect_external_inventory_api(
    connector_config: Optional[Dict[str, Any]],
    scope_targets: Optional[List[str]] = None,
    timeout: int = 10,
) -> Tuple[List[Dict[str, Any]], List[str]]:
    pub = (connector_config or {}).get("public") or {}
    sec = (connector_config or {}).get("secrets") or {}
    endpoint = str(pub.get("endpointUrl") or "").strip()
    if not endpoint and scope_targets:
        endpoint = scope_targets[0]
    if not endpoint:
        return [], ["URL da API externa de inventário não informada."]
    if not endpoint.startswith(("http://", "https://")):
        endpoint = f"https://{endpoint}"

    auth_type = str(pub.get("authType") or "bearer").lower()
    verify_ssl = bool(pub.get("verifySsl", True))
    token = str(sec.get("tokenOrPassword") or "")
    headers: Dict[str, str] = {"Accept": "application/json"}

    if auth_type == "bearer" and token:
        headers["Authorization"] = f"Bearer {token}"
    elif auth_type == "api_key" and token:
        header_name = str(pub.get("headerName") or "X-API-Key")
        headers[header_name] = token
    elif auth_type == "basic" and token:
        username = str(pub.get("username") or "")
        basic = base64.b64encode(f"{username}:{token}".encode("utf-8")).decode("ascii")
        headers["Authorization"] = f"Basic {basic}"

    devices: List[Dict[str, Any]] = []
    warnings: List[str] = []
    try:
        _, _, raw = _http_request(endpoint, headers=headers, timeout=timeout, verify_ssl=verify_ssl)
        payload = json.loads(raw.decode("utf-8", "ignore"))
        rows = (
            payload
            if isinstance(payload, list)
            else payload.get("devices")
            or payload.get("items")
            or payload.get("data")
            or payload.get("results")
            or []
        )
        for row in rows:
            if not isinstance(row, dict):
                continue
            hostname = row.get("hostname") or row.get("name") or row.get("computerName") or row.get("ip_address")
            if not hostname:
                continue
            devices.append({
                "hostname": str(hostname),
                "fqdn": row.get("fqdn"),
                "ip_address": row.get("ip_address") or row.get("ipAddress") or row.get("ip"),
                "mac_address": row.get("mac_address") or row.get("macAddress") or row.get("mac"),
                "serial_number": row.get("serial_number") or row.get("serialNumber") or row.get("serial"),
                "manufacturer": row.get("manufacturer") or row.get("vendor"),
                "model": row.get("model"),
                "device_type": row.get("device_type") or row.get("type") or "server",
                "os_name": row.get("os_name") or row.get("os"),
                "os_version": row.get("os_version"),
                "raw_payload": row,
            })
    except Exception as exc:
        warnings.append(f"Falha ao consultar API externa ({endpoint}): {exc}")

    return devices, warnings
