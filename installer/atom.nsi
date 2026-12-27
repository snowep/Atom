Unicode true
ManifestDPIAware true
RequestExecutionLevel user
!include "MUI2.nsh"

!ifndef PRODUCT_VERSION
  !define PRODUCT_VERSION "0.1.0.0"
!endif
!ifndef STAGING_DIR
  !error "STAGING_DIR must be provided"
!endif
!ifndef OUTPUT_FILE
  !define OUTPUT_FILE "Atom-Setup.exe"
!endif

Name "Atom"
Caption "Atom Setup"
OutFile "${OUTPUT_FILE}"
InstallDir "$LOCALAPPDATA\Programs\Atom"
InstallDirRegKey HKCU "Software\Atom" "InstallDir"
VIProductVersion "${PRODUCT_VERSION}"
VIAddVersionKey "ProductName" "Atom"
VIAddVersionKey "ProductVersion" "${PRODUCT_VERSION}"
VIAddVersionKey "FileVersion" "${PRODUCT_VERSION}"
VIAddVersionKey "LegalCopyright" "Copyright 2026 Atom contributors"
VIAddVersionKey "FileDescription" "Atom local Wuxia/Murim game"

!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN
!define MUI_FINISHPAGE_RUN_TEXT "Launch Atom"
!define MUI_FINISHPAGE_RUN_FUNCTION LaunchAtom

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"

Function LaunchAtom
  Exec '"$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "$INSTDIR\launcher\Start-Atom.ps1"'
FunctionEnd

Function StopExistingAtom
  IfFileExists "$INSTDIR\launcher\Stop-Atom.ps1" 0 stop_done
  ExecWait '"$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "$INSTDIR\launcher\Stop-Atom.ps1"' $0
  IntCmp $0 0 stop_done
  MessageBox MB_ICONSTOP "Atom could not be stopped. Setup has been cancelled to avoid replacing files while the server is running."
  Abort
stop_done:
FunctionEnd

Function un.onInit
  IfFileExists "$INSTDIR\launcher\Stop-Atom.ps1" 0 +2
    ExecWait '"$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "$INSTDIR\launcher\Stop-Atom.ps1"'
FunctionEnd

Section "Install"
  ; Stop the existing app before replacing files during an upgrade.
  Call StopExistingAtom

  ; Replace only application-owned directories. Persistent data is outside them.
  RMDir /r "$INSTDIR\app"
  RMDir /r "$INSTDIR\runtime"
  RMDir /r "$INSTDIR\launcher"
  Delete "$INSTDIR\Uninstall.exe"

  SetOutPath "$INSTDIR\app"
  File /r "${STAGING_DIR}\app\*"

  SetOutPath "$INSTDIR\runtime"
  File /r "${STAGING_DIR}\runtime\*"

  SetOutPath "$INSTDIR\launcher"
  File "${STAGING_DIR}\launcher\Start-Atom.ps1"
  File "${STAGING_DIR}\launcher\Stop-Atom.ps1"

  CreateDirectory "$LOCALAPPDATA\Atom\data"
  CreateDirectory "$LOCALAPPDATA\Atom\backups"
  CreateDirectory "$LOCALAPPDATA\Atom\config"
  CreateDirectory "$LOCALAPPDATA\Atom\logs"
  CreateDirectory "$LOCALAPPDATA\Atom\run"

  WriteRegStr HKCU "Software\Atom" "InstallDir" "$INSTDIR"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Atom" "DisplayName" "Atom"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Atom" "DisplayVersion" "${PRODUCT_VERSION}"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Atom" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteUninstaller "$INSTDIR\Uninstall.exe"

  CreateDirectory "$SMPROGRAMS\Atom"
  CreateShortcut "$SMPROGRAMS\Atom\Atom.lnk" "$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" '-NoProfile -ExecutionPolicy Bypass -File "$INSTDIR\launcher\Start-Atom.ps1"'
  CreateShortcut "$SMPROGRAMS\Atom\Stop Atom.lnk" "$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" '-NoProfile -ExecutionPolicy Bypass -File "$INSTDIR\launcher\Stop-Atom.ps1"'
  CreateShortcut "$SMPROGRAMS\Atom\Uninstall Atom.lnk" "$INSTDIR\Uninstall.exe"
  CreateShortcut "$DESKTOP\Atom.lnk" "$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" '-NoProfile -ExecutionPolicy Bypass -File "$INSTDIR\launcher\Start-Atom.ps1"'
SectionEnd

Section "Uninstall"
  Delete "$DESKTOP\Atom.lnk"
  Delete "$SMPROGRAMS\Atom\Atom.lnk"
  Delete "$SMPROGRAMS\Atom\Stop Atom.lnk"
  Delete "$SMPROGRAMS\Atom\Uninstall Atom.lnk"
  RMDir "$SMPROGRAMS\Atom"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Atom"
  DeleteRegKey HKCU "Software\Atom"

  ; Never recursively remove $INSTDIR. It may contain or be adjacent to user data.
  RMDir /r "$INSTDIR\app"
  RMDir /r "$INSTDIR\runtime"
  RMDir /r "$INSTDIR\launcher"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
SectionEnd
