[CmdletBinding()]
param([string]$InstallRoot = (Join-Path $env:LOCALAPPDATA "Programs\Atom"))
$ErrorActionPreference = "Stop"
$Launcher = Join-Path $InstallRoot "launcher\Start-Atom.ps1"
$NodePath = Join-Path $InstallRoot "runtime\node.exe"
$DatabaseFile = Join-Path $env:LOCALAPPDATA "Atom\data\atom.db"
if (!(Test-Path $Launcher)) { throw "Installed Atom launcher not found: $Launcher" }
if (!(Test-Path $NodePath)) { throw "Bundled Node.js runtime not found: $NodePath" }
& powershell.exe -NoProfile -ExecutionPolicy Bypass -File $Launcher -NoBrowser
if ($LASTEXITCODE -ne 0) { throw "Atom launcher failed." }
$PortFile = Join-Path $env:LOCALAPPDATA "Atom\run\atom.port"
if (!(Test-Path $PortFile)) { throw "Atom did not write its local port file." }
$Port = [int](Get-Content $PortFile -Raw)
$BaseUrl = "http://127.0.0.1:" + $Port
$Health = Invoke-RestMethod -Uri ($BaseUrl + "/api/health") -TimeoutSec 15
if ($Health.status -ne "ok" -or $Health.database -ne "ok") { throw "Atom health check failed." }
$Version = Invoke-RestMethod -Uri ($BaseUrl + "/api/version") -TimeoutSec 10
if (!$Version.version -or !$Version.commit) { throw "Atom build metadata is missing." }
$Page = Invoke-WebRequest -Uri $BaseUrl -TimeoutSec 10 -UseBasicParsing
if ($Page.StatusCode -ne 200 -or $Page.Content -notmatch "Atom") { throw "Atom browser page did not load correctly." }
if (!(Test-Path $DatabaseFile)) { throw "Local player database is missing: $DatabaseFile" }
$Listeners = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
if (!$Listeners) { throw "No local listening socket was found for Atom." }
$NonLoopback = @($Listeners | Where-Object { $_.LocalAddress -notin @("127.0.0.1", "::1") })
if ($NonLoopback.Count -gt 0) { throw "Atom is listening on a non-loopback network interface." }
$UpdateStatus = "unavailable"
try {
  $UpdateResult = Invoke-RestMethod -Uri ($BaseUrl + "/api/updates/check") -TimeoutSec 10
  $UpdateStatus = [string]$UpdateResult.state
} catch { }
Write-Host "Atom local installation passed."
Write-Host ("Version: " + $Version.version)
Write-Host ("Commit: " + $Version.commit)
Write-Host ("URL: " + $BaseUrl)
Write-Host ("Database: " + $DatabaseFile)
Write-Host ("Update notification state: " + $UpdateStatus)
