param(
  [switch]$NoBrowser,
  [int]$Port = 0
)

$ErrorActionPreference = "Stop"
$InstallRoot = Split-Path -Parent $PSScriptRoot
$AppRoot = Join-Path $InstallRoot "app"
$NodePath = Join-Path $InstallRoot "runtime\node.exe"

if (!(Test-Path $NodePath)) { throw "Atom bundled Node.js runtime is missing." }
if (!(Test-Path (Join-Path $AppRoot "server.js"))) { throw "Atom server.js is missing." }

$DataRoot = if ($env:ATOM_DATA_ROOT) {
  $env:ATOM_DATA_ROOT
} else {
  Join-Path $env:LOCALAPPDATA "Atom"
}
$DataDirectory = Join-Path $DataRoot "data"
$LogDirectory = Join-Path $DataRoot "logs"
$RunDirectory = Join-Path $DataRoot "run"
New-Item -ItemType Directory -Force -Path $DataDirectory, $LogDirectory, $RunDirectory | Out-Null

$PidFile = Join-Path $RunDirectory "atom.pid"
$PortFile = Join-Path $RunDirectory "atom.port"

if ((Test-Path $PidFile) -and (Test-Path $PortFile)) {
  $ExistingPid = 0
  $ExistingPort = 0
  [void][int]::TryParse((Get-Content $PidFile -Raw), [ref]$ExistingPid)
  [void][int]::TryParse((Get-Content $PortFile -Raw), [ref]$ExistingPort)
  if ($ExistingPid -gt 0 -and $ExistingPort -gt 0 -and (Get-Process -Id $ExistingPid -ErrorAction SilentlyContinue)) {
    try {
      Invoke-RestMethod -Uri ("http://127.0.0.1:" + $ExistingPort + "/api/health") -TimeoutSec 2 | Out-Null
      if (!$NoBrowser) { Start-Process ("http://127.0.0.1:" + $ExistingPort) }
      exit 0
    } catch {
      Remove-Item $PidFile, $PortFile -Force -ErrorAction SilentlyContinue
    }
  }
}

if ($Port -le 0) {
  $Listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, 0)
  $Listener.Start()
  $Port = ([System.Net.IPEndPoint]$Listener.LocalEndpoint).Port
  $Listener.Stop()
}

$BuildInfo = Get-Content (Join-Path $AppRoot "build-info.json") -Raw | ConvertFrom-Json
$env:HOSTNAME = "127.0.0.1"
$env:PORT = [string]$Port
$env:ATOM_DATA_DIR = $DataDirectory
$env:ATOM_MIGRATIONS_DIR = Join-Path $AppRoot "drizzle"
$env:ATOM_APP_VERSION = [string]$BuildInfo.version
$env:ATOM_BUILD_BRANCH = [string]$BuildInfo.branch
$env:ATOM_BUILD_COMMIT = [string]$BuildInfo.commit

$Process = Start-Process -FilePath $NodePath -ArgumentList "server.js" -WorkingDirectory $AppRoot -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $LogDirectory "server.log") -RedirectStandardError (Join-Path $LogDirectory "server-error.log")

$Url = "http://127.0.0.1:" + $Port
$Ready = $false
for ($Attempt = 0; $Attempt -lt 40; $Attempt++) {
  if ($Process.HasExited) { throw "Atom server exited during startup. Check $LogDirectory." }
  try {
    $Health = Invoke-RestMethod -Uri ($Url + "/api/health") -TimeoutSec 2
    if ($Health.status -eq "ok" -and $Health.database -eq "ok") {
      $Ready = $true
      break
    }
  } catch {
    Start-Sleep -Milliseconds 500
  }
}

if (!$Ready) {
  Stop-Process -Id $Process.Id -Force -ErrorAction SilentlyContinue
  throw "Atom failed its startup health check. Check $LogDirectory."
}

Set-Content -Path $PidFile -Value $Process.Id -NoNewline
Set-Content -Path $PortFile -Value $Port -NoNewline
if (!$NoBrowser) { Start-Process $Url }
Write-Host ("Atom is running at " + $Url)
