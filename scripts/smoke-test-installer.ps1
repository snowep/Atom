param(
  [Parameter(Mandatory = $true)]
  [string]$InstallerPath
)

$ErrorActionPreference = "Stop"
if (!(Test-Path $InstallerPath)) { throw "Installer not found: $InstallerPath" }

$TestRoot = Join-Path $env:RUNNER_TEMP "Atom-M0-Installer-Test"
$InstallDirectory = Join-Path $TestRoot "Installed"
$DataRoot = Join-Path $TestRoot "PersistentData"
$Port = 32190

Remove-Item $TestRoot -Recurse -Force -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Force -Path $TestRoot, $DataRoot | Out-Null
$env:ATOM_DATA_ROOT = $DataRoot

$Install = Start-Process -FilePath $InstallerPath -ArgumentList @("/S", "/D=" + $InstallDirectory) -Wait -PassThru
if ($Install.ExitCode -ne 0) { throw "Installer failed with exit code $($Install.ExitCode)." }

$Launcher = Join-Path $InstallDirectory "launcher\Start-Atom.ps1"
$Stopper = Join-Path $InstallDirectory "launcher\Stop-Atom.ps1"
if (!(Test-Path $Launcher)) { throw "Installed launcher is missing." }

& powershell.exe -NoProfile -ExecutionPolicy Bypass -File $Launcher -NoBrowser -Port $Port
$Health = Invoke-RestMethod -Uri ("http://127.0.0.1:" + $Port + "/api/health") -TimeoutSec 10
if ($Health.status -ne "ok" -or $Health.database -ne "ok") { throw "Installed app health check failed." }

$DatabaseFile = Join-Path $DataRoot "data\atom.db"
if (!(Test-Path $DatabaseFile)) { throw "SQLite database was not created in the user data directory." }

& powershell.exe -NoProfile -ExecutionPolicy Bypass -File $Stopper
& powershell.exe -NoProfile -ExecutionPolicy Bypass -File $Launcher -NoBrowser -Port $Port
$RestartHealth = Invoke-RestMethod -Uri ("http://127.0.0.1:" + $Port + "/api/health") -TimeoutSec 10
if ($RestartHealth.status -ne "ok") { throw "Application restart check failed." }
& powershell.exe -NoProfile -ExecutionPolicy Bypass -File $Stopper

& (Join-Path $InstallDirectory "Uninstall.exe") /S
if (!(Test-Path $DatabaseFile)) { throw "Uninstall removed user data. This is prohibited." }

Write-Host "Installer smoke test passed: install, launch, SQLite, restart, uninstall, and save preservation."
