param(
  [string]$ServerUrl = "",
  [string]$ActivationToken = "",
  [string]$InstallDir = "$env:ProgramFiles\EnterpriseCMDB\Agent"
)

$ErrorActionPreference = "Stop"

# Garante execucao elevada (necessario para Program Files e tarefa agendada SYSTEM)
$currentPrincipal = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
if (-not $currentPrincipal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  Write-Host "[INFO] Solicitando permissao de Administrador..."
  $argList = @("-NoProfile", "-ExecutionPolicy", "Bypass", "-File", "`"$PSCommandPath`"")
  if ($ServerUrl) { $argList += @("-ServerUrl", "`"$ServerUrl`"") }
  if ($ActivationToken) { $argList += @("-ActivationToken", "`"$ActivationToken`"") }
  if ($InstallDir) { $argList += @("-InstallDir", "`"$InstallDir`"") }
  $proc = Start-Process -FilePath "powershell.exe" -ArgumentList $argList -Verb RunAs -Wait -PassThru
  exit $proc.ExitCode
}

function Test-ValidPython {
  param([string]$CandidatePath)
  if (-not $CandidatePath -or -not (Test-Path $CandidatePath)) { return $false }
  if ($CandidatePath -like "*\Microsoft\WindowsApps\*") { return $false }
  try {
    & $CandidatePath -c "import sys; sys.exit(0 if sys.version_info >= (3, 10) else 1)" 2>$null | Out-Null
    return ($LASTEXITCODE -eq 0)
  } catch {
    return $false
  }
}

function Resolve-PythonExecutable {
  param([string]$AgentInstallDir)

  $embeddedExe = Join-Path $AgentInstallDir "runtime\python.exe"
  if (Test-ValidPython $embeddedExe) {
    return $embeddedExe
  }

  # 1. Tenta comandos no PATH (ignorando o atalho da Microsoft Store)
  foreach ($cmdName in @("python", "python3")) {
    $cmd = Get-Command $cmdName -ErrorAction SilentlyContinue
    if ($cmd -and (Test-ValidPython $cmd.Source)) {
      return $cmd.Source
    }
  }

  $pyLauncher = Get-Command py -ErrorAction SilentlyContinue
  if ($pyLauncher -and ($pyLauncher.Source -notlike "*\Microsoft\WindowsApps\*")) {
    try {
      $resolved = (& $pyLauncher.Source -3 -c "import sys; print(sys.executable)" 2>$null)
      if ($LASTEXITCODE -eq 0 -and (Test-ValidPython $resolved)) {
        return $resolved.Trim()
      }
    } catch {}
  }

  # 2. Procura instalacoes padrao do Python mesmo sem estarem no PATH
  $searchPatterns = @(
    "$env:ProgramFiles\Python3*\python.exe",
    "${env:ProgramFiles(x86)}\Python3*\python.exe",
    "C:\Python3*\python.exe",
    "$env:LocalAppData\Programs\Python\Python3*\python.exe"
  )
  foreach ($pattern in $searchPatterns) {
    $matches = Get-ChildItem -Path $pattern -ErrorAction SilentlyContinue | Sort-Object FullName -Descending
    foreach ($m in $matches) {
      if (Test-ValidPython $m.FullName) {
        return $m.FullName
      }
    }
  }

  # 3. Provisiona automaticamente o Python Embeddable oficial em $AgentInstallDir\runtime (sem alterar PATH)
  Write-Host "[INFO] Python 3.10+ nao encontrado. Baixando runtime portatil oficial (sem alterar o PATH)..."
  $runtimeDir = Join-Path $AgentInstallDir "runtime"
  New-Item -ItemType Directory -Force -Path $runtimeDir | Out-Null

  $is64Bit = [Environment]::Is64BitOperatingSystem
  $zipName = if ($is64Bit) { "python-3.12.8-embed-amd64.zip" } else { "python-3.12.8-embed-win32.zip" }
  $downloadUrl = "https://www.python.org/ftp/python/3.12.8/$zipName"
  $zipPath = Join-Path $env:TEMP $zipName

  [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
  Invoke-WebRequest -Uri $downloadUrl -OutFile $zipPath -UseBasicParsing
  Expand-Archive -Path $zipPath -DestinationPath $runtimeDir -Force
  Remove-Item -Path $zipPath -Force -ErrorAction SilentlyContinue

  if (-not (Test-ValidPython $embeddedExe)) {
    throw "Falha ao inicializar o runtime Python portatil em $runtimeDir."
  }

  Write-Host "[OK] Runtime Python portatil provisionado em $runtimeDir"
  return $embeddedExe
}

if (-not $ServerUrl) {
  $ServerUrl = Read-Host "Informe a URL do Enterprise CMDB (ex: https://projectpandora.vercel.app)"
}
if (-not $ActivationToken) {
  $ActivationToken = Read-Host "Informe o Token de Ativacao gerado no console"
}

New-Item -ItemType Directory -Force -Path $InstallDir | Out-Null
Copy-Item -Recurse -Force "$PSScriptRoot\*" $InstallDir

$PythonExe = Resolve-PythonExecutable -AgentInstallDir $InstallDir
Write-Host "[INFO] Usando runtime Python: $PythonExe"

& $PythonExe "$InstallDir\ecmdb_agent.py" activate --server $ServerUrl --token $ActivationToken
if ($LASTEXITCODE -ne 0) {
  throw "Falha ao ativar o agente no servidor. Verifique a URL e o Token de Ativacao."
}

$Action = New-ScheduledTaskAction -Execute $PythonExe -Argument "`"$InstallDir\ecmdb_agent.py`" collect-once"
$Trigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 60)
$BootTrigger = New-ScheduledTaskTrigger -AtStartup
$Principal = New-ScheduledTaskPrincipal -UserId "SYSTEM" -LogonType ServiceAccount -RunLevel Highest
Register-ScheduledTask -TaskName "EnterpriseCMDBAgent" -Action $Action -Trigger @($Trigger, $BootTrigger) -Principal $Principal -Force | Out-Null

Start-ScheduledTask -TaskName "EnterpriseCMDBAgent"
Write-Host "[OK] Enterprise CMDB Agent instalado, ativado e agendado em $InstallDir (sem necessidade de Python no PATH)."
