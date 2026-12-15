#!/usr/bin/env python3
"""Reproducible build and packaging script for Enterprise CMDB Endpoint Agent."""

import hashlib
import json
import os
import shutil
import stat
import subprocess
import tarfile
import tempfile
import zipfile
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List

AGENT_DIR = Path(__file__).resolve().parent
DIST_DIR = AGENT_DIR / "dist"
COLLECTORS_DIR = AGENT_DIR / "collectors"
INSTALLERS_DIR = AGENT_DIR / "installers"

import sys

if str(AGENT_DIR) not in sys.path:
    sys.path.insert(0, str(AGENT_DIR))

from collectors.common import AGENT_VERSION  # noqa: E402


CORE_FILES = [
    "ecmdb_agent.py",
    "queue_store.py",
    "README.md",
]


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def copy_agent_tree(dest: Path) -> None:
    dest.mkdir(parents=True, exist_ok=True)
    for rel in CORE_FILES:
        src = AGENT_DIR / rel
        if src.exists():
            shutil.copy2(src, dest / rel)
    col_dest = dest / "collectors"
    col_dest.mkdir(parents=True, exist_ok=True)
    for py_file in COLLECTORS_DIR.glob("*.py"):
        shutil.copy2(py_file, col_dest / py_file.name)


def make_executable(path: Path) -> None:
    mode = path.stat().st_mode
    path.chmod(mode | stat.S_IXUSR | stat.S_IXGRP | stat.S_IXOTH)


def build_linux_deb(dist_dir: Path) -> Dict[str, Any]:
    pkg_name = f"ecmdb-agent_{AGENT_VERSION}_all.deb"
    out_path = dist_dir / pkg_name

    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp) / "pkg"
        debian_dir = root / "DEBIAN"
        opt_dir = root / "opt" / "ecmdb-agent"
        bin_dir = root / "usr" / "local" / "bin"
        systemd_dir = root / "etc" / "systemd" / "system"

        debian_dir.mkdir(parents=True, exist_ok=True)
        root.chmod(0o755)
        debian_dir.chmod(0o755)
        bin_dir.mkdir(parents=True, exist_ok=True)
        systemd_dir.mkdir(parents=True, exist_ok=True)

        copy_agent_tree(opt_dir)
        make_executable(opt_dir / "ecmdb_agent.py")

        shutil.copy2(
            INSTALLERS_DIR / "linux-systemd.service",
            systemd_dir / "ecmdb-agent.service",
        )

        wrapper = bin_dir / "ecmdb-agent"
        wrapper.write_text(
            "#!/bin/sh\nexec /usr/bin/python3 /opt/ecmdb-agent/ecmdb_agent.py \"$@\"\n",
            encoding="utf-8",
        )
        make_executable(wrapper)

        control = debian_dir / "control"
        control.write_text(
            f"Package: ecmdb-agent\n"
            f"Version: {AGENT_VERSION}\n"
            f"Section: admin\n"
            f"Priority: optional\n"
            f"Architecture: all\n"
            f"Depends: python3 (>= 3.10)\n"
            f"Maintainer: Enterprise CMDB <devops@enterprisecmdb.local>\n"
            f"Description: Enterprise CMDB Endpoint Inventory Agent\n"
            f" Agente multiplataforma de inventario automatico (hardware, SO, rede e SAM).\n",
            encoding="utf-8",
        )

        postinst = debian_dir / "postinst"
        postinst.write_text(
            "#!/bin/sh\n"
            "set -e\n"
            "if command -v systemctl >/dev/null 2>&1; then\n"
            "  systemctl daemon-reload || true\n"
            "  systemctl enable ecmdb-agent.service || true\n"
            "fi\n"
            "echo 'Enterprise CMDB Agent instalado. Execute: sudo ecmdb-agent activate --server <URL> --token <TOKEN> && sudo systemctl start ecmdb-agent'\n",
            encoding="utf-8",
        )
        postinst.chmod(0o755)

        prerm = debian_dir / "prerm"
        prerm.write_text(
            "#!/bin/sh\n"
            "set -e\n"
            "if command -v systemctl >/dev/null 2>&1; then\n"
            "  systemctl stop ecmdb-agent.service || true\n"
            "  systemctl disable ecmdb-agent.service || true\n"
            "fi\n",
            encoding="utf-8",
        )
        prerm.chmod(0o755)

        subprocess.run(
            ["dpkg-deb", "--build", "--root-owner-group", str(root), str(out_path)],
            check=True,
        )

    return {
        "id": "linux-deb",
        "os": "linux",
        "format": "deb",
        "filename": pkg_name,
        "label": "Linux (.deb — Debian / Ubuntu / Mint)",
        "size_bytes": out_path.stat().st_size,
        "sha256": sha256_file(out_path),
        "tested_in_env": True,
        "notes": "Pacote Debian real gerado via dpkg-deb; instala em /opt/ecmdb-agent, comando ecmdb-agent e serviço systemd.",
    }


def build_linux_tar(dist_dir: Path) -> Dict[str, Any]:
    pkg_name = f"ecmdb-agent-linux-{AGENT_VERSION}.tar.gz"
    out_path = dist_dir / pkg_name

    with tempfile.TemporaryDirectory() as tmp:
        stage = Path(tmp) / f"ecmdb-agent-linux-{AGENT_VERSION}"
        copy_agent_tree(stage)
        shutil.copy2(INSTALLERS_DIR / "linux-systemd.service", stage / "ecmdb-agent.service")

        install_sh = stage / "install.sh"
        install_sh.write_text(
            "#!/usr/bin/env bash\n"
            "set -euo pipefail\n"
            "SERVER_URL=\"${1:-}\"\n"
            "TOKEN=\"${2:-}\"\n"
            "if [ -z \"$SERVER_URL\" ]; then read -rp 'URL do Enterprise CMDB: ' SERVER_URL; fi\n"
            "if [ -z \"$TOKEN\" ]; then read -rp 'Token de Ativacao: ' TOKEN; fi\n"
            "sudo mkdir -p /opt/ecmdb-agent\n"
            "sudo cp -r \"$(dirname \"$0\")\"/* /opt/ecmdb-agent/\n"
            "sudo chmod +x /opt/ecmdb-agent/ecmdb_agent.py\n"
            "sudo python3 /opt/ecmdb-agent/ecmdb_agent.py activate --server \"$SERVER_URL\" --token \"$TOKEN\"\n"
            "if command -v systemctl >/dev/null 2>&1; then\n"
            "  sudo cp /opt/ecmdb-agent/ecmdb-agent.service /etc/systemd/system/ecmdb-agent.service\n"
            "  sudo systemctl daemon-reload\n"
            "  sudo systemctl enable --now ecmdb-agent.service\n"
            "fi\n"
            "echo '[OK] Agente instalado e ativado.'\n",
            encoding="utf-8",
        )
        make_executable(install_sh)

        uninstall_sh = stage / "uninstall.sh"
        uninstall_sh.write_text(
            "#!/usr/bin/env bash\n"
            "set -euo pipefail\n"
            "if command -v systemctl >/dev/null 2>&1; then\n"
            "  sudo systemctl disable --now ecmdb-agent.service || true\n"
            "  sudo rm -f /etc/systemd/system/ecmdb-agent.service\n"
            "  sudo systemctl daemon-reload || true\n"
            "fi\n"
            "if [ -f /opt/ecmdb-agent/ecmdb_agent.py ]; then\n"
            "  sudo python3 /opt/ecmdb-agent/ecmdb_agent.py uninstall || true\n"
            "fi\n"
            "sudo rm -rf /opt/ecmdb-agent\n"
            "echo '[OK] Agente removido.'\n",
            encoding="utf-8",
        )
        make_executable(uninstall_sh)

        with tarfile.open(out_path, "w:gz") as tf:
            tf.add(stage, arcname=stage.name)

    return {
        "id": "linux-tar",
        "os": "linux",
        "format": "tar.gz",
        "filename": pkg_name,
        "label": "Linux Portátil (.tar.gz + install.sh)",
        "size_bytes": out_path.stat().st_size,
        "sha256": sha256_file(out_path),
        "tested_in_env": True,
        "notes": "Pacote portátil com install.sh, uninstall.sh e serviço systemd.",
    }


def build_windows_zip(dist_dir: Path) -> Dict[str, Any]:
    pkg_name = f"ecmdb-agent-windows-{AGENT_VERSION}.zip"
    out_path = dist_dir / pkg_name

    with tempfile.TemporaryDirectory() as tmp:
        stage = Path(tmp) / f"ecmdb-agent-windows-{AGENT_VERSION}"
        copy_agent_tree(stage)
        shutil.copy2(INSTALLERS_DIR / "windows-install.ps1", stage / "install.ps1")
        shutil.copy2(INSTALLERS_DIR / "windows-uninstall.ps1", stage / "uninstall.ps1")

        bat = stage / "install-wizard.bat"
        bat.write_text(
            "@echo off\r\n"
            "powershell -ExecutionPolicy Bypass -File \"%~dp0install.ps1\"\r\n"
            "pause\r\n",
            encoding="utf-8",
        )

        with zipfile.ZipFile(out_path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
            for file_path in sorted(stage.rglob("*")):
                if file_path.is_file():
                    zf.write(file_path, arcname=file_path.relative_to(stage.parent))

    return {
        "id": "windows-zip",
        "os": "windows",
        "format": "zip",
        "filename": pkg_name,
        "label": "Windows (.zip — PowerShell + Agendamento SYSTEM)",
        "size_bytes": out_path.stat().st_size,
        "sha256": sha256_file(out_path),
        "tested_in_env": False,
        "notes": "Pacote instalável com install-wizard.bat, install.ps1, uninstall.ps1 e tarefa SYSTEM. Detecta Python automaticamente ou provisiona runtime portátil oficial sem exigir Python no PATH.",
    }


def build_macos_tar(dist_dir: Path) -> Dict[str, Any]:
    pkg_name = f"ecmdb-agent-macos-{AGENT_VERSION}.tar.gz"
    out_path = dist_dir / pkg_name

    with tempfile.TemporaryDirectory() as tmp:
        stage = Path(tmp) / f"ecmdb-agent-macos-{AGENT_VERSION}"
        copy_agent_tree(stage)
        shutil.copy2(
            INSTALLERS_DIR / "macos-launchd.plist",
            stage / "com.enterprisecmdb.agent.plist",
        )

        install_sh = stage / "install.sh"
        install_sh.write_text(
            "#!/bin/bash\n"
            "set -euo pipefail\n"
            "SERVER_URL=\"${1:-}\"\n"
            "TOKEN=\"${2:-}\"\n"
            "if [ -z \"$SERVER_URL\" ]; then read -rp 'URL do Enterprise CMDB: ' SERVER_URL; fi\n"
            "if [ -z \"$TOKEN\" ]; then read -rp 'Token de Ativacao: ' TOKEN; fi\n"
            "APP_DIR='/Library/Application Support/EnterpriseCMDB/Agent/bin'\n"
            "sudo mkdir -p \"$APP_DIR\"\n"
            "sudo cp -R \"$(dirname \"$0\")\"/* \"$APP_DIR/\"\n"
            "sudo python3 \"$APP_DIR/ecmdb_agent.py\" activate --server \"$SERVER_URL\" --token \"$TOKEN\"\n"
            "sudo cp \"$APP_DIR/com.enterprisecmdb.agent.plist\" /Library/LaunchDaemons/com.enterprisecmdb.agent.plist\n"
            "sudo launchctl load -w /Library/LaunchDaemons/com.enterprisecmdb.agent.plist\n"
            "echo '[OK] Agente macOS instalado e ativado.'\n",
            encoding="utf-8",
        )
        make_executable(install_sh)

        uninstall_sh = stage / "uninstall.sh"
        uninstall_sh.write_text(
            "#!/bin/bash\n"
            "set -euo pipefail\n"
            "sudo launchctl unload -w /Library/LaunchDaemons/com.enterprisecmdb.agent.plist || true\n"
            "sudo rm -f /Library/LaunchDaemons/com.enterprisecmdb.agent.plist\n"
            "APP_DIR='/Library/Application Support/EnterpriseCMDB/Agent'\n"
            "if [ -f \"$APP_DIR/bin/ecmdb_agent.py\" ]; then\n"
            "  sudo python3 \"$APP_DIR/bin/ecmdb_agent.py\" uninstall || true\n"
            "fi\n"
            "sudo rm -rf \"$APP_DIR\"\n"
            "echo '[OK] Agente macOS removido.'\n",
            encoding="utf-8",
        )
        make_executable(uninstall_sh)

        with tarfile.open(out_path, "w:gz") as tf:
            tf.add(stage, arcname=stage.name)

    return {
        "id": "macos-tar",
        "os": "macos",
        "format": "tar.gz",
        "filename": pkg_name,
        "label": "macOS (.tar.gz + LaunchDaemon)",
        "size_bytes": out_path.stat().st_size,
        "sha256": sha256_file(out_path),
        "tested_in_env": False,
        "notes": "Pacote com install.sh, uninstall.sh e com.enterprisecmdb.agent.plist (requer validação em host macOS; .pkg requer pkgbuild no macOS).",
    }


def main() -> int:
    if DIST_DIR.exists():
        shutil.rmtree(DIST_DIR)
    DIST_DIR.mkdir(parents=True, exist_ok=True)

    artifacts: List[Dict[str, Any]] = []
    if shutil.which("dpkg-deb"):
        artifacts.append(build_linux_deb(DIST_DIR))
    artifacts.append(build_linux_tar(DIST_DIR))
    artifacts.append(build_windows_zip(DIST_DIR))
    artifacts.append(build_macos_tar(DIST_DIR))

    manifest = {
        "agent_version": AGENT_VERSION,
        "built_at": datetime.now(timezone.utc).isoformat(),
        "build_host_os": os.uname().sysname if hasattr(os, "uname") else "unknown",
        "artifacts": artifacts,
    }
    (DIST_DIR / "manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    print(json.dumps(manifest, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
