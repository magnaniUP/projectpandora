# Enterprise CMDB — Endpoint Inventory Agent

Agente multiplataforma (Linux, Windows, macOS) em Python 3.12+ (somente biblioteca padrão, zero dependências externas).

## Segurança
- Não armazena `SUPABASE_SERVICE_ROLE_KEY` nem tokens originais de ativação em disco.
- Ativa-se via token temporário (`/api/agents/activate`), recebendo uma credencial dedicada (`ecmdb_ag_*`) salva com permissão `0600`.
- Todas as requisições subsequentes (`/api/agents/policy`, `/api/agents/inventory`) enviam `Authorization: Bearer <agent_token>`, `X-Agent-Id`, `X-Timestamp` (±300s) e `X-Nonce` (anti-replay) + `idempotency_key` para evitar duplicações em reenvios.

## Build Reproduzível dos Instaladores

```bash
python3 agent/build.py
```

Artefatos gerados em `agent/dist/`:
- `ecmdb-agent_<ver>_all.deb` (Debian/Ubuntu/Linux Mint — gerado via `dpkg-deb`)
- `ecmdb-agent-linux-<ver>.tar.gz` (Linux portátil com `install.sh` e `systemd`)
- `ecmdb-agent-windows-<ver>.zip` (Windows com `install.ps1`, `uninstall.ps1` e tarefa `SYSTEM`)
- `ecmdb-agent-macos-<ver>.tar.gz` (macOS com `install.sh`, `uninstall.sh` e `LaunchDaemon`)
- `manifest.json` (versão, data do build, tamanho e SHA-256 de cada pacote)

### Pipeline nativo `.exe` / `.msi` (Windows) e `.pkg` (macOS)
- Em ambiente **Windows**, é possível compilar executável único com PyInstaller (`pyinstaller --onefile --name ecmdb-agent agent/ecmdb_agent.py`) e empacotar com Inno Setup / WiX Toolset.
- Em ambiente **macOS**, é possível gerar `.pkg` assinado com `pkgbuild`.

## Comandos do Agente

```bash
# Testar coleta local sem enviar
python3 agent/ecmdb_agent.py collect-once --dry-run

# Ativar em produção (Vercel)
python3 agent/ecmdb_agent.py activate --server https://projectpandora.vercel.app --token <TOKEN>

# Ativar em servidor local de desenvolvimento
python3 agent/ecmdb_agent.py activate --server http://localhost:3000 --token <TOKEN>

# Coletar e enviar uma vez (usa fila offline se o servidor estiver inacessível)
python3 agent/ecmdb_agent.py collect-once

# Verificar status local, fila offline e caminho de log
python3 agent/ecmdb_agent.py status

# Consultar últimas linhas do log local
python3 agent/ecmdb_agent.py logs --lines 50

# Reenviar fila offline
python3 agent/ecmdb_agent.py flush-queue

# Executar em modo contínuo
python3 agent/ecmdb_agent.py run

# Remover estado local
python3 agent/ecmdb_agent.py uninstall
```
