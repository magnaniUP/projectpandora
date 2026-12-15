#!/usr/bin/env python3
"""Enterprise CMDB Endpoint Inventory Agent (Python 3.12+ stdlib only)."""

import argparse
import json
import logging
from logging.handlers import RotatingFileHandler
import os
import platform
import secrets
import shutil
import socket
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any, Dict, Optional, Tuple

AGENT_DIR = Path(__file__).resolve().parent
if str(AGENT_DIR) not in sys.path:
    sys.path.insert(0, str(AGENT_DIR))

from collectors.common import AGENT_VERSION, collect_inventory  # noqa: E402
from collectors.network_scanner import execute_discovery_job  # noqa: E402
from queue_store import OfflineQueueStore  # noqa: E402


def default_state_dir() -> Path:
    override = os.environ.get("ECMDB_AGENT_STATE_DIR")
    if override:
        return Path(override)
    system = platform.system().lower()
    if system == "windows":
        base = os.environ.get("ProgramData") or str(Path.home())
        return Path(base) / "EnterpriseCMDB" / "Agent"
    if system == "darwin":
        if os.geteuid() == 0:
            return Path("/Library/Application Support/EnterpriseCMDB/Agent")
        return Path.home() / "Library" / "Application Support" / "EnterpriseCMDB" / "Agent"
    if hasattr(os, "geteuid") and os.geteuid() == 0:
        return Path("/var/lib/ecmdb-agent")
    return Path.home() / ".local" / "share" / "ecmdb-agent"


def configure_logger(state_dir: Path) -> logging.Logger:
    logger = logging.getLogger("ecmdb-agent")
    if logger.handlers:
        return logger
    logger.setLevel(logging.INFO)
    fmt = logging.Formatter("%(asctime)s [%(levelname)s] %(message)s")

    try:
        log_dir = state_dir / "logs"
        log_dir.mkdir(parents=True, exist_ok=True)
        fh = RotatingFileHandler(
            log_dir / "agent.log", maxBytes=1024 * 1024, backupCount=3, encoding="utf-8"
        )
        fh.setFormatter(fmt)
        logger.addHandler(fh)
    except Exception:
        pass

    return logger


def load_config(state_dir: Path) -> Dict[str, Any]:
    cfg_path = state_dir / "config.json"
    if not cfg_path.exists():
        return {}
    with open(cfg_path, "r", encoding="utf-8") as fh:
        return json.load(fh)


def save_config(state_dir: Path, config: Dict[str, Any]) -> None:
    state_dir.mkdir(parents=True, exist_ok=True)
    cfg_path = state_dir / "config.json"
    with open(cfg_path, "w", encoding="utf-8") as fh:
        json.dump(config, fh, ensure_ascii=False, indent=2)
    try:
        os.chmod(cfg_path, 0o600)
    except Exception:
        pass


def build_agent_identifier() -> str:
    host = (socket.gethostname() or platform.node() or "endpoint").lower()
    clean = "".join(ch if ch.isalnum() or ch in "-_" else "-" for ch in host).strip("-")
    suffix = secrets.token_hex(4)
    return f"{clean[:40]}-{suffix}"


def http_json(
    url: str,
    method: str = "GET",
    payload: Optional[Dict[str, Any]] = None,
    headers: Optional[Dict[str, str]] = None,
    timeout: int = 20,
) -> Tuple[int, Dict[str, Any]]:
    req_headers = {"Accept": "application/json", "User-Agent": f"ecmdb-agent/{AGENT_VERSION}"}
    if headers:
        req_headers.update(headers)
    data: Optional[bytes] = None
    if payload is not None:
        data = json.dumps(payload).encode("utf-8")
        req_headers["Content-Type"] = "application/json"

    req = urllib.request.Request(url, data=data, headers=req_headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            raw = resp.read().decode("utf-8", errors="replace")
            return resp.status, json.loads(raw) if raw else {}
    except urllib.error.HTTPError as exc:
        raw = exc.read().decode("utf-8", errors="replace")
        try:
            body = json.loads(raw) if raw else {"error": str(exc)}
        except Exception:
            body = {"error": raw or str(exc)}
        return exc.code, body


def signed_headers(config: Dict[str, Any]) -> Dict[str, str]:
    return {
        "Authorization": f"Bearer {config['agent_token']}",
        "X-Agent-Id": config["agent_identifier"],
        "X-Timestamp": str(int(time.time())),
        "X-Nonce": secrets.token_hex(16),
    }


def cmd_activate(args: argparse.Namespace, state_dir: Path, logger: logging.Logger) -> int:
    server_url = args.server.rstrip("/")
    agent_id = args.agent_id or build_agent_identifier()
    hostname = socket.gethostname() or platform.node() or agent_id
    initial = collect_inventory(
        agent_identifier=agent_id,
        collect_hardware=True,
        collect_network=False,
        collect_software=False,
    )

    body = {
        "activation_token": args.token,
        "agent_identifier": agent_id,
        "hostname": hostname,
        "os_name": initial.get("os", {}).get("name"),
        "os_version": initial.get("os", {}).get("version"),
        "architecture": initial.get("os", {}).get("architecture"),
        "agent_version": AGENT_VERSION,
        "serial_number": initial.get("serial_number"),
        "hardware_uuid": initial.get("hardware_uuid"),
    }

    status, resp = http_json(f"{server_url}/api/agents/activate", method="POST", payload=body)
    if status >= 400 or not resp.get("ok"):
        err_msg = resp.get("error", resp)
        logger.error("Ativação falhou (%s): %s", status, err_msg)
        print(f"[ERRO] Ativação falhou ({status}): {err_msg}", file=sys.stderr)
        return 1

    config = {
        "server_url": server_url,
        "agent_id": resp["agent_id"],
        "agent_identifier": resp["agent_identifier"],
        "agent_token": resp["agent_token"],
        "organization_id": resp["organization_id"],
        "policy": resp.get("policy", {}),
    }
    save_config(state_dir, config)
    logger.info("Agente ativado: %s (org %s)", config["agent_identifier"], config["organization_id"])
    print(f"[OK] Agente ativado: {config['agent_identifier']} (org {config['organization_id']})")
    return 0


def sync_policy(config: Dict[str, Any], state_dir: Path) -> Dict[str, Any]:
    url = f"{config['server_url'].rstrip('/')}/api/agents/policy"
    status, resp = http_json(url, method="GET", headers=signed_headers(config))
    if status == 200 and resp.get("ok") and isinstance(resp.get("policy"), dict):
        config["policy"] = resp["policy"]
        save_config(state_dir, config)
    return config.get("policy", {})


def send_payload(config: Dict[str, Any], payload: Dict[str, Any]) -> Tuple[bool, str]:
    url = f"{config['server_url'].rstrip('/')}/api/agents/inventory"
    try:
        status, resp = http_json(
            url, method="POST", payload=payload, headers=signed_headers(config)
        )
        if status == 200 and resp.get("ok"):
            dup = " [idempotente]" if resp.get("deduplicated") else ""
            return True, f"Job {resp.get('job_code')} ({resp.get('match_status')}){dup}"
        return False, f"HTTP {status}: {resp.get('error', resp)}"
    except Exception as exc:
        return False, str(exc)


def cmd_flush_queue(state_dir: Path, logger: logging.Logger) -> int:
    config = load_config(state_dir)
    if not config.get("agent_token"):
        print("[ERRO] Agente não ativado.", file=sys.stderr)
        return 1

    queue = OfflineQueueStore(state_dir / "queue.json")
    items = queue.list_items()
    if not items:
        print("[OK] Fila offline vazia.")
        return 0

    remaining = []
    sent = 0
    for idx, item in enumerate(items):
        ok, msg = send_payload(config, item["payload"])
        if ok:
            sent += 1
        else:
            item["attempts"] = int(item.get("attempts", 0)) + 1
            item["last_error"] = msg
            remaining = items[idx:]
            break

    queue.replace_all(remaining)
    logger.info("Flush fila offline: %s enviado(s), %s pendente(s)", sent, len(remaining))
    print(f"[INFO] Flush concluído: {sent} enviado(s), {len(remaining)} pendente(s).")
    return 0 if not remaining else 1


def cmd_collect_once(args: argparse.Namespace, state_dir: Path, logger: logging.Logger) -> int:
    config = load_config(state_dir)
    agent_id = config.get("agent_identifier") or f"dryrun-{socket.gethostname()}"
    policy = config.get("policy", {})

    payload = collect_inventory(
        agent_identifier=agent_id,
        collect_hardware=policy.get("collect_hardware", True),
        collect_network=policy.get("collect_network", True),
        collect_software=policy.get("collect_software", True),
    )

    if args.dry_run:
        summary = {
            "hostname": payload["hostname"],
            "device_type": payload["device_type"],
            "idempotency_key": payload["idempotency_key"],
            "os": payload["os"],
            "hardware": payload["hardware"],
            "network_primary_ip": payload["ip_address"],
            "network_interfaces_count": len(payload.get("network", {}).get("interfaces", [])),
            "software_count": len(payload.get("software", [])),
            "software_sample": payload.get("software", [])[:5],
        }
        print(json.dumps(summary, ensure_ascii=False, indent=2))
        return 0

    if not config.get("agent_token"):
        print("[ERRO] Agente não ativado. Execute 'activate' primeiro.", file=sys.stderr)
        return 1

    queue = OfflineQueueStore(state_dir / "queue.json")
    if queue.count() > 0:
        cmd_flush_queue(state_dir, logger)

    ok, msg = send_payload(config, payload)
    if ok:
        logger.info("Inventário enviado: %s", msg)
        print(f"[OK] Inventário enviado: {msg}")
        run_pending_discovery_jobs(config, logger)
        return 0

    queued_total = queue.enqueue(payload)
    logger.warning("Falha no envio (%s). Enfileirado localmente (%s).", msg, queued_total)
    print(f"[AVISO] Falha no envio ({msg}). Enfileirado localmente ({queued_total} item(ns)).", file=sys.stderr)
    return 1


def run_pending_discovery_jobs(config: Dict[str, Any], logger: logging.Logger) -> None:
    server_url = (config.get("server_url") or "").rstrip("/")
    if not server_url or not config.get("agent_token"):
        return
    try:
        status, resp = http_json(
            f"{server_url}/api/agents/discovery-jobs",
            method="GET",
            headers=signed_headers(config),
        )
        if status != 200 or not resp.get("ok"):
            return
        jobs = resp.get("jobs") or []
        for job in jobs:
            job_id = job.get("id")
            if not job_id:
                continue
            logger.info("Executando Discovery Collector job %s (%s)", job.get("job_code"), job.get("method"))
            devices, warnings = execute_discovery_job(job)
            http_json(
                f"{server_url}/api/agents/discovery-jobs/{job_id}/results",
                method="POST",
                payload={"devices": devices, "warnings": warnings},
                headers=signed_headers(config),
            )
    except Exception as exc:
        logger.warning("Falha ao processar jobs de Discovery: %s", exc)


def cmd_run(state_dir: Path, logger: logging.Logger) -> int:
    logger.info("Iniciando loop do agente Enterprise CMDB (state=%s)", state_dir)
    print(f"[INFO] Iniciando loop do agente Enterprise CMDB (state={state_dir})")
    while True:
        config = load_config(state_dir)
        if not config.get("agent_token"):
            logger.warning("Agente ainda não ativado; aguardando 30s...")
            print("[AVISO] Agente ainda não ativado; aguardando 30s...", file=sys.stderr)
            time.sleep(30)
            continue

        try:
            policy = sync_policy(config, state_dir)
        except Exception as exc:
            logger.warning("Erro ao sincronizar política: %s", exc)
            policy = config.get("policy", {})

        interval_min = max(5, int(policy.get("collection_interval_minutes", 60)))
        cmd_collect_once(argparse.Namespace(dry_run=False), state_dir, logger)
        time.sleep(interval_min * 60)


def cmd_status(state_dir: Path) -> int:
    config = load_config(state_dir)
    queue = OfflineQueueStore(state_dir / "queue.json")
    log_file = state_dir / "logs" / "agent.log"
    status = {
        "agent_version": AGENT_VERSION,
        "state_dir": str(state_dir),
        "log_file": str(log_file),
        "activated": bool(config.get("agent_token")),
        "server_url": config.get("server_url"),
        "agent_identifier": config.get("agent_identifier"),
        "organization_id": config.get("organization_id"),
        "policy": config.get("policy", {}),
        "offline_queue_count": queue.count(),
    }
    print(json.dumps(status, ensure_ascii=False, indent=2))
    return 0


def cmd_logs(args: argparse.Namespace, state_dir: Path) -> int:
    log_file = state_dir / "logs" / "agent.log"
    if not log_file.exists():
        print(f"Nenhum log encontrado em {log_file}.")
        return 0
    lines = log_file.read_text(encoding="utf-8", errors="replace").splitlines()
    for line in lines[-max(1, args.lines) :]:
        print(line)
    return 0


def cmd_uninstall(state_dir: Path) -> int:
    if state_dir.exists():
        shutil.rmtree(state_dir)
        print(f"[OK] Estado local do agente removido de {state_dir}")
    else:
        print("[OK] Nenhum estado local encontrado.")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Enterprise CMDB Endpoint Inventory Agent")
    parser.add_argument("--state-dir", help="Diretório de configuração/fila local")
    sub = parser.add_subparsers(dest="command", required=True)

    p_act = sub.add_parser("activate", help="Ativar agente com token temporário")
    p_act.add_argument("--server", required=True, help="URL base do Enterprise CMDB")
    p_act.add_argument("--token", required=True, help="Token de ativação gerado no console")
    p_act.add_argument("--agent-id", help="Identificador customizado do agente")

    p_col = sub.add_parser("collect-once", help="Coletar e enviar inventário uma única vez")
    p_col.add_argument("--dry-run", action="store_true", help="Apenas coletar e exibir resumo JSON")

    sub.add_parser("run", help="Executar em modo contínuo (daemon)")
    sub.add_parser("status", help="Exibir status local do agente")

    p_logs = sub.add_parser("logs", help="Exibir últimas linhas do log local")
    p_logs.add_argument("--lines", type=int, default=50, help="Quantidade de linhas")

    sub.add_parser("flush-queue", help="Reenviar payloads pendentes da fila offline")
    sub.add_parser("uninstall", help="Remover credenciais e fila locais")

    args = parser.parse_args()
    state_dir = Path(args.state_dir) if args.state_dir else default_state_dir()
    logger = configure_logger(state_dir)

    if args.command == "activate":
        return cmd_activate(args, state_dir, logger)
    if args.command == "collect-once":
        return cmd_collect_once(args, state_dir, logger)
    if args.command == "run":
        return cmd_run(state_dir, logger)
    if args.command == "status":
        return cmd_status(state_dir)
    if args.command == "logs":
        return cmd_logs(args, state_dir)
    if args.command == "flush-queue":
        return cmd_flush_queue(state_dir, logger)
    if args.command == "uninstall":
        return cmd_uninstall(state_dir)
    return 1


if __name__ == "__main__":
    sys.exit(main())
