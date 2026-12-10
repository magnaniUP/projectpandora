import os
import platform
import plistlib
from typing import Any, Dict, List, Optional

from collectors.common import run_cmd


def _collect_macos_hardware() -> Dict[str, Any]:
    raw_xml = run_cmd(["system_profiler", "SPHardwareDataType", "-xml"], timeout=12)
    hw: Dict[str, Any] = {"manufacturer": "Apple"}
    if raw_xml:
        try:
            data = plistlib.loads(raw_xml.encode("utf-8"))
            items = data[0].get("_items", []) if data else []
            if items:
                item = items[0]
                hw["model"] = item.get("machine_model") or item.get("machine_name")
                hw["serial_number"] = item.get("serial_number")
                hw["cpu_model"] = item.get("chip_type") or item.get("cpu_type")
                hw["hardware_uuid"] = item.get("platform_UUID")
        except Exception:
            pass

    mem_bytes = run_cmd(["sysctl", "-n", "hw.memsize"])
    if mem_bytes and mem_bytes.isdigit():
        hw["ram_gb"] = round(int(mem_bytes) / (1024 ** 3), 2)
    hw["cpu_cores"] = os.cpu_count()
    return hw


def _collect_macos_software(limit: int = 300) -> List[Dict[str, Any]]:
    software: List[Dict[str, Any]] = []
    apps_dir = "/Applications"
    if os.path.isdir(apps_dir):
        for entry in sorted(os.listdir(apps_dir))[:limit]:
            if entry.endswith(".app"):
                plist_path = os.path.join(apps_dir, entry, "Contents", "Info.plist")
                version: Optional[str] = None
                try:
                    with open(plist_path, "rb") as fh:
                        info = plistlib.load(fh)
                        version = info.get("CFBundleShortVersionString") or info.get("CFBundleVersion")
                except Exception:
                    pass
                software.append(
                    {
                        "name": entry[:-4],
                        "version": version,
                        "publisher": "macOS App",
                        "install_source": "applications_dir",
                    }
                )
    return software


def collect_macos(
    collect_hardware: bool = True,
    collect_network: bool = True,
    collect_software: bool = True,
) -> Dict[str, Any]:
    os_name = run_cmd(["sw_vers", "-productName"]) or "macOS"
    os_ver = run_cmd(["sw_vers", "-productVersion"]) or platform.mac_ver()[0]
    os_build = run_cmd(["sw_vers", "-buildVersion"])

    os_data = {
        "name": os_name,
        "version": os_ver,
        "build": os_build,
        "architecture": platform.machine(),
    }

    hw = _collect_macos_hardware() if collect_hardware else {}
    hw_uuid = hw.pop("hardware_uuid", None)

    network: Dict[str, Any] = {}
    if collect_network:
        primary_ip = run_cmd(["ipconfig", "getifaddr", "en0"]) or run_cmd(
            ["ipconfig", "getifaddr", "en1"]
        )
        network = {"primary_ip": primary_ip, "interfaces": []}

    software = _collect_macos_software() if collect_software else []

    return {
        "hardware_uuid": hw_uuid,
        "device_type": "workstation",
        "os": os_data,
        "hardware": hw,
        "network": network,
        "software": software,
    }
