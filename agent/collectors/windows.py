import json
import platform
from typing import Any, Dict, List

from collectors.common import run_cmd


def _run_ps_json(script: str) -> Any:
    out = run_cmd(
        [
            "powershell",
            "-NoProfile",
            "-NonInteractive",
            "-Command",
            f"$OutputEncoding = [Console]::OutputEncoding = [System.Text.UTF8Encoding]::new(); {script} | ConvertTo-Json -Compress",
        ],
        timeout=15,
    )
    if not out:
        return None
    try:
        return json.loads(out)
    except Exception:
        return None


def collect_windows(
    collect_hardware: bool = True,
    collect_network: bool = True,
    collect_software: bool = True,
) -> Dict[str, Any]:
    os_info = _run_ps_json(
        "Get-CimInstance Win32_OperatingSystem | Select-Object Caption, Version, BuildNumber, OSArchitecture"
    ) or {}

    os_data = {
        "name": os_info.get("Caption") or "Windows",
        "version": os_info.get("Version") or platform.version(),
        "build": os_info.get("BuildNumber"),
        "architecture": os_info.get("OSArchitecture") or platform.machine(),
    }

    cs_info = _run_ps_json(
        "Get-CimInstance Win32_ComputerSystem | Select-Object Manufacturer, Model, TotalPhysicalMemory"
    ) or {}
    bios_info = _run_ps_json(
        "Get-CimInstance Win32_BIOS | Select-Object SerialNumber"
    ) or {}
    uuid_info = _run_ps_json(
        "Get-CimInstance Win32_ComputerSystemProduct | Select-Object UUID"
    ) or {}

    hardware: Dict[str, Any] = {}
    if collect_hardware:
        cpu_info = _run_ps_json(
            "Get-CimInstance Win32_Processor | Select-Object -First 1 Name, NumberOfLogicalProcessors"
        ) or {}
        mem_bytes = cs_info.get("TotalPhysicalMemory")
        ram_gb = round(int(mem_bytes) / (1024 ** 3), 2) if mem_bytes else None
        hardware = {
            "manufacturer": cs_info.get("Manufacturer"),
            "model": cs_info.get("Model"),
            "serial_number": bios_info.get("SerialNumber"),
            "cpu_model": cpu_info.get("Name"),
            "cpu_cores": cpu_info.get("NumberOfLogicalProcessors"),
            "ram_gb": ram_gb,
        }

    network: Dict[str, Any] = {}
    if collect_network:
        nics = _run_ps_json(
            "Get-CimInstance Win32_NetworkAdapterConfiguration -Filter 'IPEnabled=True' | Select-Object Description, MACAddress, IPAddress"
        )
        nic_list = nics if isinstance(nics, list) else ([nics] if isinstance(nics, dict) else [])
        interfaces: List[Dict[str, Any]] = []
        primary_ip = None
        primary_mac = None
        for nic in nic_list:
            ips = nic.get("IPAddress") or []
            if isinstance(ips, str):
                ips = [ips]
            ipv4 = [ip for ip in ips if "." in str(ip)]
            mac = nic.get("MACAddress")
            interfaces.append({"name": nic.get("Description"), "mac": mac, "ipv4": ipv4})
            if not primary_ip and ipv4:
                primary_ip = ipv4[0]
                primary_mac = mac
        network = {"primary_ip": primary_ip, "primary_mac": primary_mac, "interfaces": interfaces}

    software: List[Dict[str, Any]] = []
    if collect_software:
        apps = _run_ps_json(
            "Get-ItemProperty HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*, HKLM:\\Software\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\* -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName } | Select-Object -First 400 DisplayName, DisplayVersion, Publisher"
        )
        app_list = apps if isinstance(apps, list) else ([apps] if isinstance(apps, dict) else [])
        for app in app_list:
            name = app.get("DisplayName")
            if name:
                software.append(
                    {
                        "name": str(name).strip(),
                        "version": app.get("DisplayVersion"),
                        "publisher": app.get("Publisher"),
                        "install_source": "windows_registry",
                    }
                )

    return {
        "hardware_uuid": uuid_info.get("UUID"),
        "device_type": "workstation",
        "os": os_data,
        "hardware": hardware,
        "network": network,
        "software": software,
    }
