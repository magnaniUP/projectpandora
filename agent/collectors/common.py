import hashlib
import os
import platform
import socket
import subprocess
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional


AGENT_VERSION = "1.0.0"


def run_cmd(cmd: List[str], timeout: int = 8) -> Optional[str]:
    """Run a local read-only command safely and return stdout or None."""
    try:
        proc = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            timeout=timeout,
            check=False,
        )
        if proc.returncode == 0:
            return proc.stdout.strip()
    except Exception:
        return None
    return None


def read_text_file(path: str) -> Optional[str]:
    try:
        with open(path, "r", encoding="utf-8", errors="replace") as fh:
            return fh.read().strip()
    except Exception:
        return None


def get_primary_ip() -> Optional[str]:
    """Determine primary outbound IP without transmitting data."""
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
            sock.settimeout(1.0)
            sock.connect(("192.0.2.1", 80))
            ip = sock.getsockname()[0]
            if ip and not ip.startswith("127."):
                return ip
    except Exception:
        pass
    try:
        ip = socket.gethostbyname(socket.gethostname())
        if ip and not ip.startswith("127."):
            return ip
    except Exception:
        pass
    return None


def get_fallback_mac() -> Optional[str]:
    node = uuid.getnode()
    if (node >> 40) % 2:
        return None
    mac = ":".join(f"{(node >> ele) & 0xFF:02x}" for ele in range(40, -1, -8))
    return mac


def collect_inventory(
    agent_identifier: str,
    collect_hardware: bool = True,
    collect_network: bool = True,
    collect_software: bool = True,
) -> Dict[str, Any]:
    """Collect real local hardware, OS, network, and software inventory."""
    system = platform.system().lower()
    hostname = socket.gethostname() or platform.node() or "unknown-host"
    fqdn = socket.getfqdn() or hostname

    if system == "linux":
        from collectors.linux import collect_linux
        platform_data = collect_linux(
            collect_hardware=collect_hardware,
            collect_network=collect_network,
            collect_software=collect_software,
        )
    elif system == "windows":
        from collectors.windows import collect_windows
        platform_data = collect_windows(
            collect_hardware=collect_hardware,
            collect_network=collect_network,
            collect_software=collect_software,
        )
    elif system == "darwin":
        from collectors.macos import collect_macos
        platform_data = collect_macos(
            collect_hardware=collect_hardware,
            collect_network=collect_network,
            collect_software=collect_software,
        )
    else:
        platform_data = {
            "os": {
                "name": platform.system(),
                "version": platform.release(),
                "architecture": platform.machine(),
            },
            "hardware": {},
            "network": {},
            "software": [],
        }

    os_data = platform_data.get("os", {})
    hw_data = platform_data.get("hardware", {}) if collect_hardware else {}
    net_data = platform_data.get("network", {}) if collect_network else {}
    sw_data = platform_data.get("software", []) if collect_software else []

    primary_ip = net_data.get("primary_ip") or (get_primary_ip() if collect_network else None)
    primary_mac = net_data.get("primary_mac") or (get_fallback_mac() if collect_network else None)

    collected_at = datetime.now(timezone.utc).isoformat()
    idempotency_key = hashlib.sha256(
        f"{agent_identifier}:{collected_at}".encode("utf-8")
    ).hexdigest()

    return {
        "collected_at": collected_at,
        "idempotency_key": idempotency_key,
        "agent_version": AGENT_VERSION,
        "hostname": hostname,
        "fqdn": fqdn,
        "device_identifier": platform_data.get("hardware_uuid") or agent_identifier,
        "device_type": platform_data.get("device_type") or "workstation",
        "environment": os.environ.get("ECMDB_ENVIRONMENT", "production"),
        "manufacturer": hw_data.get("manufacturer"),
        "model": hw_data.get("model"),
        "serial_number": hw_data.get("serial_number"),
        "hardware_uuid": platform_data.get("hardware_uuid"),
        "ip_address": primary_ip,
        "mac_address": primary_mac,
        "os": os_data,
        "hardware": hw_data,
        "network": net_data,
        "software": sw_data,
    }
