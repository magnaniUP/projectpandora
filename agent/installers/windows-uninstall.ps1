param(
  [string]$InstallDir = "$env:ProgramFiles\EnterpriseCMDB\Agent"
)

$ErrorActionPreference = "Stop"

if (Get-ScheduledTask -TaskName "EnterpriseCMDBAgent" -ErrorAction SilentlyContinue) {
  Unregister-ScheduledTask -TaskName "EnterpriseCMDBAgent" -Confirm:$false
}

$PythonExe = (Get-Command python -ErrorAction SilentlyContinue).Source
if ($PythonExe -and (Test-Path "$InstallDir\ecmdb_agent.py")) {
  & $PythonExe "$InstallDir\ecmdb_agent.py" uninstall
}

if (Test-Path $InstallDir) {
  Remove-Item -Recurse -Force $InstallDir
}

Write-Host "[OK] Enterprise CMDB Agent desinstalado com sucesso."
