param([Parameter(Mandatory=$true)][string]$InstallerPath)
$ErrorActionPreference = "Stop"
if (!(Test-Path $InstallerPath)) { throw "Installer not found: $InstallerPath" }

$TestRoot = Join-Path $env:RUNNER_TEMP "Atom-M0-Installer-Test"
$InstallDirectory = Join-Path $env:LOCALAPPDATA "Programs\Atom"
$DataRoot = Join-Path $TestRoot "PersistentData"
Remove-Item $TestRoot -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item $InstallDirectory -Recurse -Force -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Force -Path $TestRoot, $DataRoot | Out-Null
$env:ATOM_DATA_ROOT = $DataRoot

# Exercise the installer's actual default per-user path; do not override it with NSIS /D.
$Install = Start-Process -FilePath $InstallerPath -ArgumentList "/S" -Wait -PassThru
if ($Install.ExitCode -ne 0) { throw "Installer failed with exit code $($Install.ExitCode)." }

$Launcher = Join-Path $InstallDirectory "launcher\Start-Atom.ps1"
$Stopper = Join-Path $InstallDirectory "launcher\Stop-Atom.ps1"
$NodePath = Join-Path $InstallDirectory "runtime\node.exe"
$ServerPath = Join-Path $InstallDirectory "app\server.js"
$BuildIdPath = Join-Path $InstallDirectory "app\.next\BUILD_ID"
$ExpectedFiles = @($Launcher, $Stopper, $NodePath, $ServerPath, $BuildIdPath)
$MissingFiles = @($ExpectedFiles | Where-Object { !(Test-Path $_) })
if ($MissingFiles.Count -gt 0) {
  $Listing = if (Test-Path $InstallDirectory) {
    (Get-ChildItem -LiteralPath $InstallDirectory -Recurse -Force | Select-Object -First 80 -ExpandProperty FullName) -join [Environment]::NewLine
  } else { "(installation directory does not exist)" }
  throw ("Installer layout is incomplete. Missing:" + [Environment]::NewLine + ($MissingFiles -join [Environment]::NewLine) + [Environment]::NewLine + "Installed files:" + [Environment]::NewLine + $Listing)
}

$Listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, 0)
$Listener.Start()
$Port = ([System.Net.IPEndPoint]$Listener.LocalEndpoint).Port
$Listener.Stop()

& powershell.exe -NoProfile -ExecutionPolicy Bypass -File $Launcher -NoBrowser -Port $Port
if ($LASTEXITCODE -ne 0) { throw "Atom launcher failed." }

$BaseUrl = "http://127.0.0.1:" + $Port
$Health = Invoke-RestMethod -Uri ($BaseUrl + "/api/health") -TimeoutSec 15
if ($Health.status -ne "ok" -or $Health.database -ne "ok") { throw "Installed application health check failed." }
$Version = Invoke-RestMethod -Uri ($BaseUrl + "/api/version") -TimeoutSec 10
if (!$Version.version -or !$Version.commit) { throw "Installed build metadata is missing." }
$Page = Invoke-WebRequest -Uri $BaseUrl -TimeoutSec 10 -UseBasicParsing
if ($Page.StatusCode -ne 200 -or $Page.Content -notmatch "Atom") { throw "Installed browser page did not load." }

$Listeners = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
if (!$Listeners) { throw "Atom did not create a listening local server socket." }
$NonLoopback = @($Listeners | Where-Object { $_.LocalAddress -notin @("127.0.0.1", "::1") })
if ($NonLoopback.Count -gt 0) { throw "Atom is listening on a non-loopback interface." }

$DatabaseFile = Join-Path $DataRoot "data\atom.db"
if (!(Test-Path $DatabaseFile)) { throw "SQLite database was not created in the persistent data directory." }
$BetterSqlitePath = Join-Path $InstallDirectory "app\node_modules\better-sqlite3"
if (!(Test-Path $BetterSqlitePath)) { throw "Bundled better-sqlite3 module is missing." }

$env:ATOM_BETTER_SQLITE3_PATH = $BetterSqlitePath
$env:ATOM_SMOKE_DATABASE = $DatabaseFile
$env:ATOM_SMOKE_KEY = "installer-smoke-" + [Guid]::NewGuid().ToString("N")
$DatabaseScript = Join-Path $TestRoot "verify-persistence.cjs"
@'
const Database = require(process.env.ATOM_BETTER_SQLITE3_PATH);
const db = new Database(process.env.ATOM_SMOKE_DATABASE);
const key = process.env.ATOM_SMOKE_KEY;
if (process.env.ATOM_SMOKE_ACTION === "write") {
  db.prepare("INSERT INTO app_metadata (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at")
    .run(key, "persisted-through-restart", Date.now());
} else {
  const row = db.prepare("SELECT value FROM app_metadata WHERE key = ?").get(key);
  if (!row || row.value !== "persisted-through-restart") {
    console.error("SQLite marker did not survive application restart.");
    process.exitCode = 1;
  }
}
db.close();
'@ | Set-Content -Path $DatabaseScript -Encoding UTF8

$env:ATOM_SMOKE_ACTION = "write"
& $NodePath $DatabaseScript
if ($LASTEXITCODE -ne 0) { throw "Could not write persistence marker." }

& powershell.exe -NoProfile -ExecutionPolicy Bypass -File $Stopper
if ($LASTEXITCODE -ne 0) { throw "Atom could not be stopped." }
& powershell.exe -NoProfile -ExecutionPolicy Bypass -File $Launcher -NoBrowser -Port $Port
if ($LASTEXITCODE -ne 0) { throw "Atom did not restart." }

$RestartHealth = Invoke-RestMethod -Uri ($BaseUrl + "/api/health") -TimeoutSec 15
if ($RestartHealth.status -ne "ok" -or $RestartHealth.database -ne "ok") { throw "Restart health check failed." }
$env:ATOM_SMOKE_ACTION = "verify"
& $NodePath $DatabaseScript
if ($LASTEXITCODE -ne 0) { throw "Player data did not persist across restart." }

& powershell.exe -NoProfile -ExecutionPolicy Bypass -File $Stopper
if ($LASTEXITCODE -ne 0) { throw "Atom could not be stopped before uninstall." }
$Uninstaller = Join-Path $InstallDirectory "Uninstall.exe"
if (!(Test-Path $Uninstaller)) { throw "NSIS uninstaller is missing." }
$Uninstall = Start-Process -FilePath $Uninstaller -ArgumentList "/S" -Wait -PassThru
if ($Uninstall.ExitCode -ne 0) { throw "Uninstaller failed with exit code $($Uninstall.ExitCode)." }
if (!(Test-Path $DatabaseFile)) { throw "Uninstall removed player data. This is prohibited." }

Write-Host "Installer smoke test passed: install, browser response, loopback binding, SQLite write/read, restart, uninstall, and save preservation."
