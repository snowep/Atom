param([string]$NodeVersion = "26.15.1")
$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$AppVersion = (Get-Content (Join-Path $ProjectRoot "atom-version.json") -Raw | ConvertFrom-Json).version
$Stage = Join-Path $ProjectRoot "dist\installer\stage"
$AppStage = Join-Path $Stage "app"
$RuntimeStage = Join-Path $Stage "runtime"
$LauncherStage = Join-Path $Stage "launcher"
$OutputDirectory = Join-Path $ProjectRoot "dist\installer\artifacts"
$StandaloneRoot = Join-Path $ProjectRoot ".next\standalone"
$NodeArchive = Join-Path $env:TEMP ("node-v" + $NodeVersion + "-win-x64.zip")
$NodeExtract = Join-Path $env:TEMP ("atom-node-" + $NodeVersion)
$NodeUrl = "https://nodejs.org/dist/v" + $NodeVersion + "/node-v" + $NodeVersion + "-win-x64.zip"
$ExpectedSha256 = "d2547f11d5f9b9d227c73ae32ce7c47ea9acfdf1fe77421268909c5e0c37de1e"

Push-Location $ProjectRoot
try {
  if (!(Test-Path (Join-Path $StandaloneRoot "server.js"))) { throw "Next.js standalone server missing; run npm run build first." }
  if (!(Test-Path (Join-Path $StandaloneRoot ".next\BUILD_ID"))) { throw "Standalone .next build metadata missing. Hidden build files must be retained." }
  if (!(Test-Path (Join-Path $ProjectRoot ".next\static"))) { throw "Next.js static output missing; run npm run build first." }

  Remove-Item $Stage -Recurse -Force -ErrorAction SilentlyContinue
  Remove-Item $NodeExtract -Recurse -Force -ErrorAction SilentlyContinue
  Remove-Item $NodeArchive -Force -ErrorAction SilentlyContinue
  New-Item -ItemType Directory -Force -Path $AppStage, $RuntimeStage, $LauncherStage, $OutputDirectory | Out-Null

  Invoke-WebRequest -Uri $NodeUrl -OutFile $NodeArchive
  $ActualSha256 = (Get-FileHash -Path $NodeArchive -Algorithm SHA256).Hash.ToLowerInvariant()
  if ($ActualSha256 -ne $ExpectedSha256) { throw "Node.js archive SHA-256 verification failed." }

  Expand-Archive -Path $NodeArchive -DestinationPath $NodeExtract -Force
  $NodeDirectory = Join-Path $NodeExtract ("node-v" + $NodeVersion + "-win-x64")
  if (!(Test-Path (Join-Path $NodeDirectory "node.exe"))) { throw "node.exe missing from verified runtime archive." }

  # Copy every entry explicitly, including the hidden .next directory.
  Get-ChildItem -LiteralPath $StandaloneRoot -Force | ForEach-Object {
    Copy-Item -LiteralPath $_.FullName -Destination $AppStage -Recurse -Force
  }
  Get-ChildItem -LiteralPath $NodeDirectory -Force | ForEach-Object {
    Copy-Item -LiteralPath $_.FullName -Destination $RuntimeStage -Recurse -Force
  }

  $StaticTarget = Join-Path $AppStage ".next\static"
  New-Item -ItemType Directory -Force -Path $StaticTarget | Out-Null
  Get-ChildItem -LiteralPath (Join-Path $ProjectRoot ".next\static") -Force | ForEach-Object {
    Copy-Item -LiteralPath $_.FullName -Destination $StaticTarget -Recurse -Force
  }

  $PublicSource = Join-Path $ProjectRoot "public"
  if (Test-Path $PublicSource) {
    $PublicTarget = Join-Path $AppStage "public"
    New-Item -ItemType Directory -Force -Path $PublicTarget | Out-Null
    Get-ChildItem -LiteralPath $PublicSource -Force | ForEach-Object {
      Copy-Item -LiteralPath $_.FullName -Destination $PublicTarget -Recurse -Force
    }
  }

  $DrizzleTarget = Join-Path $AppStage "drizzle"
  New-Item -ItemType Directory -Force -Path $DrizzleTarget | Out-Null
  Get-ChildItem -LiteralPath (Join-Path $ProjectRoot "drizzle") -Force | ForEach-Object {
    Copy-Item -LiteralPath $_.FullName -Destination $DrizzleTarget -Recurse -Force
  }

  Copy-Item (Join-Path $ProjectRoot "build-info.json") (Join-Path $AppStage "build-info.json") -Force
  Copy-Item (Join-Path $PSScriptRoot "Start-Atom.ps1") (Join-Path $LauncherStage "Start-Atom.ps1") -Force
  Copy-Item (Join-Path $PSScriptRoot "Stop-Atom.ps1") (Join-Path $LauncherStage "Stop-Atom.ps1") -Force

  $RequiredFiles = @(
    (Join-Path $AppStage "server.js"),
    (Join-Path $AppStage ".next\BUILD_ID"),
    (Join-Path $RuntimeStage "node.exe"),
    (Join-Path $LauncherStage "Start-Atom.ps1"),
    (Join-Path $LauncherStage "Stop-Atom.ps1"),
    (Join-Path $DrizzleTarget "0000_init.sql")
  )
  foreach ($RequiredFile in $RequiredFiles) {
    if (!(Test-Path $RequiredFile)) { throw "Installer staging incomplete: $RequiredFile" }
  }

  $MakensisCommand = Get-Command "makensis.exe" -ErrorAction SilentlyContinue
  $MakensisPath = if ($MakensisCommand) { $MakensisCommand.Source } else {
    $ProgramFilesX86 = [Environment]::GetFolderPath("ProgramFilesX86")
    @(
      (Join-Path $ProgramFilesX86 "NSIS\makensis.exe"),
      (Join-Path $env:ProgramFiles "NSIS\makensis.exe"),
      (Join-Path $env:ChocolateyInstall "bin\makensis.exe")
    ) | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1
  }
  if (!$MakensisPath) { throw "NSIS makensis.exe was not found." }

  $OutputFile = Join-Path $OutputDirectory ("Atom-Setup-v" + $AppVersion + ".exe")
  & $MakensisPath "/V3" "/DPRODUCT_VERSION=$AppVersion" "/DSTAGING_DIR=$Stage" "/DOUTPUT_FILE=$OutputFile" (Join-Path $ProjectRoot "installer\atom.nsi")
  if ($LASTEXITCODE -ne 0 -or !(Test-Path $OutputFile)) { throw "NSIS did not produce the Atom installer." }
  Write-Host ("Created installer: " + $OutputFile)
}
finally { Pop-Location }
