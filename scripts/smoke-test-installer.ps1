param([Parameter(Mandatory=$true)][string]$InstallerPath)
$ErrorActionPreference = "Stop"
if (!(Test-Path $InstallerPath)) { throw "Installer not found: $InstallerPath" }

$TestRoot = Join-Path $env:RUNNER_TEMP "Atom-M0-Installer-Test"
$InstallDirectory = Join-Path $env:LOCALAPPDATA "Programs\Atom"
$DataRoot = Join-Path $TestRoot "PersistentData"
if (Test-Path $InstallDirectory) {
  throw "A pre-existing Atom installation was found at $InstallDirectory. Refusing to delete or overwrite an existing installation during the clean-install smoke test."
}
$AtomInstallSettings = Get-ItemProperty -Path "HKCU:\Software\Atom" -ErrorAction SilentlyContinue
$RegisteredInstallDirectory = if ($AtomInstallSettings) { [string]$AtomInstallSettings.InstallDir } else { "" }
if ($RegisteredInstallDirectory -and (Test-Path -LiteralPath $RegisteredInstallDirectory)) {
  throw "A pre-existing Atom installation was found at $RegisteredInstallDirectory. Refusing to overwrite an existing custom installation during the clean-install smoke test."
}
Remove-Item $TestRoot -Recurse -Force -ErrorAction SilentlyContinue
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
if ($LASTEXITCODE -ne 0) {
  foreach ($LogFile in @(
    (Join-Path $DataRoot "logs\server-error.log"),
    (Join-Path $DataRoot "logs\server.log")
  )) {
    Write-Host ("---- " + $LogFile + " ----")
    if (Test-Path $LogFile) {
      Get-Content -LiteralPath $LogFile -Tail 150 | ForEach-Object { Write-Host $_ }
    } else {
      Write-Host "(log file not found)"
    }
  }
  throw "Atom launcher failed."
}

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
    .run(key, "persisted-through-restart-and-upgrade", Date.now());
} else {
  const row = db.prepare("SELECT value FROM app_metadata WHERE key = ?").get(key);
  if (!row || row.value !== "persisted-through-restart-and-upgrade") {
    console.error("SQLite marker did not survive application restart or upgrade.");
    process.exitCode = 1;
  }
}
db.close();
'@ | Set-Content -Path $DatabaseScript -Encoding UTF8

$PidFile = Join-Path $DataRoot "run\atom.pid"
$PortFile = Join-Path $DataRoot "run\atom.port"
$env:ATOM_SMOKE_ACTION = "write"
& $NodePath $DatabaseScript
if ($LASTEXITCODE -ne 0) { throw "Could not write persistence marker." }

# Add sentinel files to prove that an upgrade replaces old app/runtime/launcher trees.
$StaleFiles = @(
  (Join-Path $InstallDirectory "app\upgrade-stale-test.tmp"),
  (Join-Path $InstallDirectory "runtime\upgrade-stale-test.tmp"),
  (Join-Path $InstallDirectory "launcher\upgrade-stale-test.tmp")
)
foreach ($StaleFile in $StaleFiles) {
  Set-Content -Path $StaleFile -Value "remove-this-on-upgrade" -Encoding ASCII
}
$OldPid = 0
if (Test-Path $PidFile) { [void][int]::TryParse((Get-Content $PidFile -Raw), [ref]$OldPid) }
if ($OldPid -le 0) { throw "Atom launcher did not persist its process ID before upgrade." }

# Re-run the same installer over the live installation to exercise the upgrade path.
$Upgrade = Start-Process -FilePath $InstallerPath -ArgumentList "/S" -Wait -PassThru
if ($Upgrade.ExitCode -ne 0) { throw "Upgrade installer failed with exit code $($Upgrade.ExitCode)." }
foreach ($StaleFile in $StaleFiles) {
  if (Test-Path $StaleFile) { throw "Upgrade left stale application files behind: $StaleFile" }
}
if ((Test-Path $PidFile) -or (Test-Path $PortFile)) {
  throw "Upgrade did not stop Atom and clear its runtime process markers before replacing files."
}
if (Get-Process -Id $OldPid -ErrorAction SilentlyContinue) {
  throw "The pre-upgrade Atom process is still running after upgrade."
}
$PostUpgradeMissing = @($ExpectedFiles | Where-Object { !(Test-Path $_) })
if ($PostUpgradeMissing.Count -gt 0) {
  throw ("Upgrade did not restore the expected installation files: " + ($PostUpgradeMissing -join ", "))
}
if (!(Test-Path $DatabaseFile)) { throw "Upgrade removed the player database." }

# Launch the upgraded files and confirm the pre-upgrade player data is still present.
& powershell.exe -NoProfile -ExecutionPolicy Bypass -File $Launcher -NoBrowser -Port $Port
if ($LASTEXITCODE -ne 0) { throw "Atom did not launch after upgrade." }
$UpgradeHealth = Invoke-RestMethod -Uri ($BaseUrl + "/api/health") -TimeoutSec 15
if ($UpgradeHealth.status -ne "ok" -or $UpgradeHealth.database -ne "ok") { throw "Upgraded application health check failed." }
$env:ATOM_SMOKE_ACTION = "verify"
& $NodePath $DatabaseScript
if ($LASTEXITCODE -ne 0) { throw "Player data did not survive the upgrade." }

& powershell.exe -NoProfile -ExecutionPolicy Bypass -File $Stopper
if ($LASTEXITCODE -ne 0) { throw "Atom could not be stopped before uninstall." }
$Uninstaller = Join-Path $InstallDirectory "Uninstall.exe"
if (!(Test-Path $Uninstaller)) { throw "NSIS uninstaller is missing." }
$Uninstall = Start-Process -FilePath $Uninstaller -ArgumentList "/S" -Wait -PassThru
if ($Uninstall.ExitCode -ne 0) { throw "Uninstaller failed with exit code $($Uninstall.ExitCode)." }
if (!(Test-Path $DatabaseFile)) { throw "Uninstall removed player data. This is prohibited." }

# Regression case for a legacy/custom install root that contains the user-data folders.
# The old recursive uninstall would have deleted the SQLite database in this layout.
$LegacyInstallDirectory = Join-Path $TestRoot "SharedDataRoot"
$LegacyDataRoot = $LegacyInstallDirectory
New-Item -ItemType Directory -Force -Path $LegacyInstallDirectory | Out-Null
New-Item -Path "HKCU:\Software\Atom" -Force | Out-Null
New-ItemProperty -Path "HKCU:\Software\Atom" -Name "InstallDir" -Value $LegacyInstallDirectory -PropertyType String -Force | Out-Null
$env:ATOM_DATA_ROOT = $LegacyDataRoot

$LegacyInstall = Start-Process -FilePath $InstallerPath -ArgumentList "/S" -Wait -PassThru
if ($LegacyInstall.ExitCode -ne 0) { throw "Legacy-overlap install failed with exit code $($LegacyInstall.ExitCode)." }
$LegacyLauncher = Join-Path $LegacyInstallDirectory "launcher\Start-Atom.ps1"
$LegacyStopper = Join-Path $LegacyInstallDirectory "launcher\Stop-Atom.ps1"
$LegacyDatabaseFile = Join-Path $LegacyDataRoot "data\atom.db"
& powershell.exe -NoProfile -ExecutionPolicy Bypass -File $LegacyLauncher -NoBrowser -Port $Port
if ($LASTEXITCODE -ne 0) { throw "Atom did not launch from the overlapping legacy install/data root." }
$LegacyHealth = Invoke-RestMethod -Uri ($BaseUrl + "/api/health") -TimeoutSec 15
if ($LegacyHealth.status -ne "ok" -or $LegacyHealth.database -ne "ok") {
  throw "Legacy-overlap installation health check failed."
}
if (!(Test-Path $LegacyDatabaseFile)) { throw "Legacy-overlap install did not create its SQLite database." }

& powershell.exe -NoProfile -ExecutionPolicy Bypass -File $LegacyStopper
if ($LASTEXITCODE -ne 0) { throw "Legacy-overlap installation could not be stopped." }
$LegacyUninstaller = Join-Path $LegacyInstallDirectory "Uninstall.exe"
$LegacyUninstall = Start-Process -FilePath $LegacyUninstaller -ArgumentList "/S" -Wait -PassThru
if ($LegacyUninstall.ExitCode -ne 0) { throw "Legacy-overlap uninstaller failed with exit code $($LegacyUninstall.ExitCode)." }
if (!(Test-Path $LegacyDatabaseFile)) {
  throw "Legacy/custom install-root uninstall recursively deleted the player database."
}
foreach ($OwnedDirectory in @("app", "runtime", "launcher")) {
  if (Test-Path (Join-Path $LegacyInstallDirectory $OwnedDirectory)) {
    throw "Uninstall left an application-owned directory behind: $OwnedDirectory"
  }
}
if (Test-Path (Join-Path $LegacyInstallDirectory "Uninstall.exe")) {
  throw "Uninstall left Uninstall.exe behind."
}

Write-Host "Installer smoke test passed: clean install, loopback, SQLite persistence, in-place upgrade, save preservation, safe uninstall, and legacy install/data-root overlap preservation."
