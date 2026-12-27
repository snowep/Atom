$ErrorActionPreference = "Stop"

$DataRoot = if ($env:ATOM_DATA_ROOT) {
  $env:ATOM_DATA_ROOT
} else {
  Join-Path $env:LOCALAPPDATA "Atom"
}
$RunDirectory = Join-Path $DataRoot "run"
$PidFile = Join-Path $RunDirectory "atom.pid"
$PortFile = Join-Path $RunDirectory "atom.port"

if (Test-Path $PidFile) {
  $ProcessId = 0
  [void][int]::TryParse((Get-Content $PidFile -Raw), [ref]$ProcessId)
  if ($ProcessId -gt 0) {
    Stop-Process -Id $ProcessId -Force -ErrorAction SilentlyContinue
    Wait-Process -Id $ProcessId -Timeout 15 -ErrorAction SilentlyContinue
  }
}

Remove-Item $PidFile, $PortFile -Force -ErrorAction SilentlyContinue
Write-Host "Atom local server stopped."
