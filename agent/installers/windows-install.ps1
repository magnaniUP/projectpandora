param(
  [string]$ServerUrl = "",
  [string]$ActivationToken = "",
  [string]$InstallDir = "$env:ProgramFiles\EnterpriseCMDB\Agent"
)

$ErrorActionPreference = "Stop"

if (-not $ServerUrl) {
  $ServerUrl = Read-Host "Informe a URL do Enterprise CMDB (ex: https://cmdb.empresa.com)"
}
if (-not $ActivationToken) {
  $ActivationToken = Read-Host "Informe o Token de Ativacao gerado no console"
}

$PythonExe = (Get-Command python -ErrorAction SilentlyContinue).Source
if (-not $PythonExe) {
  throw "Python 3.12+ nao encontrado no PATH. Instale o Python 3.12+ antes de continuar."
}

New-Item -ItemType Directory -Force -Path $InstallDir | Out-Null
Copy-Item -Recurse -Force "$PSScriptRoot\*" $InstallDir

& $PythonExe "$InstallDir\ecmdb_agent.py" activate --server $ServerUrl --token $ActivationToken

$Action = New-ScheduledTaskAction -Execute $PythonExe -Argument "`"$InstallDir\ecmdb_agent.py`" collect-once"
$Trigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 60)
$BootTrigger = New-ScheduledTaskTrigger -AtStartup
$Principal = New-ScheduledTaskPrincipal -UserId "SYSTEM" -LogonType ServiceAccount -RunLevel Highest
Register-ScheduledTask -TaskName "EnterpriseCMDBAgent" -Action $Action -Trigger @($Trigger, $BootTrigger) -Principal $Principal -Force | Out-Null

Start-ScheduledTask -TaskName "EnterpriseCMDBAgent"
Write-Host "[OK] Enterprise CMDB Agent instalado, ativado e agendado em $InstallDir."
