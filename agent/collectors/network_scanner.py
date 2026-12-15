"""Real multi-method local network & protocol scanner (Python 3.10+ stdlib only)."""

from concurrent.futures import ThreadPoolExecutor, as_completed
import ipaddress
import platform
import re
import socket
import ssl
import subprocess
import urllib.error
import urllib.request
from typing import Any, Dict, List, Optional, Tuple


METHOD_PORTS: Dict[str, List[int]] = {
    "ip_address": [22, 80, 443, 445, 3389, 5985, 9100],
    "ip_range": [22, 80, 443, 445, 3389, 9100],
    "subnet": [22, 80, 443, 445, 3389, 9100],
    "server_scan": [22, 80, 443, 445, 3306, 3389, 5432, 5985, 5986, 6379],
    "vm_scan": [22, 443, 5985, 5986, 8006, 16509, 16514],
    "network_device_scan": [22, 23, 80, 443, 830],
    "workstation_scan": [22, 135, 139, 445, 3389, 5900, 5985],
    "printer_scan": [80, 443, 515, 631, 9100],
    "infrastructure_scan": [22, 80, 443, 3260],
}

SNMP_METHODS = {
    "ip_address",
    "ip_range",
    "subnet",
    "network_device_scan",
    "printer_scan",
    "infrastructure_scan",
}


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


def probe_snmp_v2c(ip: str, community: str = "public", timeout: float = 0.8) -> Dict[str, str]:
    """Minimal pure-stdlib SNMPv2c GetRequest for sysDescr and sysName."""
    result: Dict[str, str] = {}
    oids = {
        "sysDescr": "1.3.6.1.2.1.1.1.0",
        "sysName": "1.3.6.1.2.1.1.5.0",
    }
    varbinds = b"".join(_tlv(0x30, _encode_oid(oid) + b"\x05\x00") for oid in oids.values())
    pdu = _tlv(
        0xA0,
        _tlv(0x02, b"\x01") + _tlv(0x02, b"\x00") + _tlv(0x02, b"\x00") + _tlv(0x30, varbinds),
    )
    pkt = _tlv(0x30, _tlv(0x02, b"\x01") + _tlv(0x04, community.encode("ascii", "ignore")) + pdu)

    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    sock.settimeout(timeout)
    try:
        sock.sendto(pkt, (ip, 161))
        data, _ = sock.recvfrom(4096)
        strings = re.findall(rb"[\x20-\x7e]{3,200}", data)
        cleaned = [s.decode("ascii", "ignore").strip() for s in strings if s.decode("ascii", "ignore") != community]
        if cleaned:
            result["snmp_sysdescr"] = cleaned[0]
            if len(cleaned) > 1:
                result["snmp_sysname"] = cleaned[-1]
    except Exception:
        pass
    finally:
        sock.close()
    return result


def parse_targets(scope_targets: List[str], max_hosts: int = 256) -> Tuple[List[str], List[str]]:
    """Expand IPs, IP ranges, CIDRs, and hostnames into bounded concrete targets."""
    hosts: List[str] = []
    warnings: List[str] = []
    seen = set()

    def add_host(h: str) -> None:
        if h not in seen and len(hosts) < max_hosts:
            seen.add(h)
            hosts.append(h)

    for raw in scope_targets:
        t = raw.strip()
        if not t:
            continue
        if len(hosts) >= max_hosts:
            warnings.append(f"Escopo limitado a {max_hosts} hosts por job.")
            break

        if "/" in t and not t.startswith("http"):
            try:
                net = ipaddress.ip_network(t, strict=False)
                for ip in net.hosts():
                    add_host(str(ip))
                    if len(hosts) >= max_hosts:
                        warnings.append(f"Sub-rede {t} limitada aos primeiros {max_hosts} hosts.")
                        break
                continue
            except ValueError:
                pass

        if "-" in t and not t.startswith("http"):
            parts = [p.strip() for p in t.split("-", 1)]
            try:
                start_ip = ipaddress.ip_address(parts[0])
                if "." in parts[1]:
                    end_ip = ipaddress.ip_address(parts[1])
                else:
                    prefix = ".".join(parts[0].split(".")[:3])
                    end_ip = ipaddress.ip_address(f"{prefix}.{parts[1]}")
                cur = int(start_ip)
                end_num = int(end_ip)
                while cur <= end_num and len(hosts) < max_hosts:
                    add_host(str(ipaddress.ip_address(cur)))
                    cur += 1
                continue
            except ValueError:
                pass

        add_host(t)

    return hosts, warnings


def lookup_arp_mac(ip: str) -> Optional[str]:
    try:
        if platform.system().lower() == "linux":
            with open("/proc/net/arp", "r", encoding="utf-8") as fh:
                for line in fh.readlines()[1:]:
                    cols = line.split()
                    if len(cols) >= 4 and cols[0] == ip and cols[3] != "00:00:00:00:00:00":
                        return cols[3].upper()
        else:
            out = subprocess.check_output(["arp", "-a", ip], text=True, timeout=2, stderr=subprocess.DEVNULL)
            m = re.search(r"([0-9a-fA-F]{2}[:-]){5}[0-9a-fA-F]{2}", out)
            if m:
                return m.group(0).replace("-", ":").upper()
    except Exception:
        pass
    return None


def _probe_tcp(ip: str, port: int, timeout: float = 0.5) -> Tuple[int, Optional[str]]:
    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    sock.settimeout(timeout)
    try:
        if sock.connect_ex((ip, port)) != 0:
            return port, None
        banner: Optional[str] = ""
        if port == 22:
            try:
                banner = sock.recv(128).decode("utf-8", "ignore").strip()
            except Exception:
                banner = ""
        elif port in (80, 8006):
            try:
                sock.sendall(b"HEAD / HTTP/1.0\r\nHost: localhost\r\n\r\n")
                resp = sock.recv(256).decode("utf-8", "ignore")
                m = re.search(r"Server:\s*(.+)", resp, re.IGNORECASE)
                if m:
                    banner = m.group(1).strip()
            except Exception:
                banner = ""
        return port, banner
    except Exception:
        return port, None
    finally:
        sock.close()


def _infer_classification(
    method: str, open_ports: List[int], snmp_info: Dict[str, str], banners: Dict[int, str]
) -> Tuple[str, Optional[str]]:
    ssh_banner = banners.get(22, "")
    os_hint = None
    if "Ubuntu" in ssh_banner:
        os_hint = "Ubuntu Linux"
    elif "Debian" in ssh_banner:
        os_hint = "Debian Linux"
    elif 3389 in open_ports or 5985 in open_ports or 135 in open_ports:
        os_hint = "Microsoft Windows"

    if method == "printer_scan" or 9100 in open_ports or 631 in open_ports:
        return "printer", os_hint
    if method == "network_device_scan" or (snmp_info and not (3389 in open_ports or 445 in open_ports)):
        return "network_device", os_hint
    if method == "vm_scan" or 8006 in open_ports or 16509 in open_ports:
        return "virtual_machine", os_hint
    if method == "infrastructure_scan" or 3260 in open_ports:
        return "infrastructure", os_hint
    if method == "workstation_scan" or (3389 in open_ports and 135 in open_ports):
        return "workstation", os_hint
    if method == "server_scan" or any(p in open_ports for p in (22, 3306, 5432, 5985, 80, 443)):
        return "server", os_hint
    return "network_device", os_hint


def _scan_single_host(target: str, method: str) -> Optional[Dict[str, Any]]:
    if method == "connector_api":
        url = target if target.startswith(("http://", "https://")) else f"https://{target}"
        req = urllib.request.Request(url, method="HEAD")
        ctx = ssl.create_default_context()
        try:
            with urllib.request.urlopen(req, timeout=4, context=ctx) as resp:
                return {
                    "hostname": urllib.request.urlparse(url).hostname or target,
                    "ip_address": None,
                    "device_type": "cloud_service",
                    "manufacturer": resp.headers.get("Server"),
                    "raw_payload": {"url": url, "status": resp.status, "server": resp.headers.get("Server")},
                }
        except urllib.error.HTTPError as exc:
            return {
                "hostname": urllib.request.urlparse(url).hostname or target,
                "ip_address": None,
                "device_type": "cloud_service",
                "raw_payload": {"url": url, "status": exc.code},
            }
        except Exception:
            return None

    try:
        ip = socket.gethostbyname(target)
    except Exception:
        return None

    ports = METHOD_PORTS.get(method, METHOD_PORTS["subnet"])
    open_ports: List[int] = []
    banners: Dict[int, str] = {}
    for p in ports:
        port, banner = _probe_tcp(ip, p)
        if banner is not None:
            open_ports.append(port)
            if banner:
                banners[port] = banner

    snmp_info = probe_snmp_v2c(ip) if method in SNMP_METHODS else {}
    mac = lookup_arp_mac(ip)

    if not open_ports and not snmp_info and not mac:
        return None

    hostname = snmp_info.get("snmp_sysname")
    fqdn = None
    try:
        rev = socket.gethostbyaddr(ip)[0]
        fqdn = rev
        if not hostname:
            hostname = rev.split(".")[0]
    except Exception:
        pass
    if not hostname:
        hostname = ip if target == ip else target

    device_type, os_hint = _infer_classification(method, open_ports, snmp_info, banners)

    return {
        "hostname": hostname,
        "fqdn": fqdn,
        "ip_address": ip,
        "mac_address": mac,
        "device_type": device_type,
        "os_name": os_hint,
        "model": snmp_info.get("snmp_sysdescr"),
        "network_data": {
            "ip_address": ip,
            "mac_address": mac,
            "open_ports": open_ports,
            "banners": banners,
            "snmp": snmp_info,
        },
    }


def execute_discovery_job(job: Dict[str, Any]) -> Tuple[List[Dict[str, Any]], List[str]]:
    """Run a real local network discovery job assigned by Enterprise CMDB."""
    method = str(job.get("method") or "subnet")
    raw_targets = job.get("scope_targets") or []
    if not raw_targets and job.get("scope_summary"):
        raw_targets = [s.strip() for s in str(job["scope_summary"]).split(",") if s.strip()]

    targets, warnings = parse_targets([str(t) for t in raw_targets])
    if not targets:
        return [], ["Nenhum alvo válido informado no escopo do job."]

    devices: List[Dict[str, Any]] = []
    with ThreadPoolExecutor(max_workers=16) as pool:
        futures = [pool.submit(_scan_single_host, target, method) for target in targets]
        for fut in as_completed(futures):
            try:
                res = fut.result()
                if res:
                    devices.append(res)
            except Exception as exc:
                warnings.append(str(exc))

    return devices, warnings
