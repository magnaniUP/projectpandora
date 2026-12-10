import json
import os
import platform
import shutil
from typing import Any, Dict, List, Optional

from collectors.common import read_text_file, run_cmd


def _parse_os_release() -> Dict[str, str]:
    raw = read_text_file("/etc/os-release") or ""
    info: Dict[str, str] = {}
    for line in raw.splitlines():
        if "=" not in line or line.startswith("#"):
            continue
        k, v = line.split("=", 1)
        info[k.strip()] = v.strip().strip('"')
    return info


def _collect_cpu() -> Dict[str, Any]:
    raw = read_text_file("/proc/cpuinfo") or ""
    model_name: Optional[str] = None
    for line in raw.splitlines():
        if line.lower().startswith("model name") and ":" in line:
            model_name = line.split(":", 1)[1].strip()
            break
    return {
        "cpu_model": model_name,
        "cpu_cores": os.cpu_count(),
    }


def _collect_memory_gb() -> Optional[float]:
    raw = read_text_file("/proc/meminfo") or ""
    for line in raw.splitlines():
        if line.startswith("MemTotal:"):
            parts = line.split()
            if len(parts) >= 2 and parts[1].isdigit():
                kb = int(parts[1])
                return round(kb / (1024 * 1024), 2)
    return None


def _collect_disk_gb() -> Optional[float]:
    try:
        usage = shutil.disk_usage("/")
        return round(usage.total / (1024 ** 3), 2)
    except Exception:
        return None


def _collect_network() -> Dict[str, Any]:
    interfaces: List[Dict[str, Any]] = []
    primary_ip: Optional[str] = None
    primary_mac: Optional[str] = None

    raw_json = run_cmd(["ip", "-j", "addr"])
    if raw_json:
        try:
            parsed = json.loads(raw_json)
            for iface in parsed:
                ifname = iface.get("ifname")
                if not ifname or ifname == "lo":
                    continue
                mac = iface.get("address")
                addrs = [
                    a.get("local")
                    for a in iface.get("addr_info", [])
                    if a.get("family") == "inet" and a.get("local")
                ]
                interfaces.append(
                    {
                        "name": ifname,
                        "mac": mac,
                        "ipv4": addrs,
                        "operstate": iface.get("operstate"),
                    }
                )
                if not primary_ip and addrs:
                    primary_ip = addrs[0]
                    primary_mac = mac
        except Exception:
            pass

    return {
        "primary_ip": primary_ip,
        "primary_mac": primary_mac,
        "interfaces": interfaces,
    }


def _collect_software(limit: int = 500) -> List[Dict[str, Any]]:
    software: List[Dict[str, Any]] = []

    dpkg_out = run_cmd(
        ["dpkg-query", "-W", "-f=${Package}\t${Version}\t${Architecture}\n"],
        timeout=10,
    )
    if dpkg_out:
        for line in dpkg_out.splitlines()[:limit]:
            parts = line.split("\t")
            if parts and parts[0]:
                software.append(
                    {
                        "name": parts[0].strip(),
                        "version": parts[1].strip() if len(parts) > 1 else None,
                        "architecture": parts[2].strip() if len(parts) > 2 else None,
                        "install_source": "dpkg",
                    }
                )
        return software

    rpm_out = run_cmd(
        ["rpm", "-qa", "--queryformat", "%{NAME}\t%{VERSION}-%{RELEASE}\t%{ARCH}\n"],
        timeout=10,
    )
    if rpm_out:
        for line in rpm_out.splitlines()[:limit]:
            parts = line.split("\t")
            if parts and parts[0]:
                software.append(
                    {
                        "name": parts[0].strip(),
                        "version": parts[1].strip() if len(parts) > 1 else None,
                        "architecture": parts[2].strip() if len(parts) > 2 else None,
                        "install_source": "rpm",
                    }
                )
        return software

    return software


def collect_linux(
    collect_hardware: bool = True,
    collect_network: bool = True,
    collect_software: bool = True,
) -> Dict[str, Any]:
    os_rel = _parse_os_release()
    os_data = {
        "name": os_rel.get("NAME") or "Linux",
        "version": os_rel.get("VERSION_ID") or os_rel.get("PRETTY_NAME") or platform.release(),
        "pretty_name": os_rel.get("PRETTY_NAME"),
        "kernel": platform.release(),
        "architecture": platform.machine(),
    }

    hardware_uuid = read_text_file("/sys/class/dmi/id/product_uuid") or read_text_file(
        "/etc/machine-id"
    )

    hardware: Dict[str, Any] = {}
    if collect_hardware:
        cpu = _collect_cpu()
        hardware = {
            "manufacturer": read_text_file("/sys/class/dmi/id/sys_vendor"),
            "model": read_text_file("/sys/class/dmi/id/product_name"),
            "serial_number": read_text_file("/sys/class/dmi/id/product_serial"),
            "cpu_model": cpu.get("cpu_model"),
            "cpu_cores": cpu.get("cpu_cores"),
            "ram_gb": _collect_memory_gb(),
            "disk_gb": _collect_disk_gb(),
        }

    network = _collect_network() if collect_network else {}
    software = _collect_software() if collect_software else []

    chassis = read_text_file("/sys/class/dmi/id/chassis_type")
    device_type = "server" if chassis in {"17", "23"} else "workstation"

    return {
        "hardware_uuid": hardware_uuid,
        "device_type": device_type,
        "os": os_data,
        "hardware": hardware,
        "network": network,
        "software": software,
    }
