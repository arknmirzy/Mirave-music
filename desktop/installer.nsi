!include "MUI2.nsh"

Name "Mirave Music"
OutFile "dist-win\Mirave-Music-Setup.exe"
InstallDir "$LOCALAPPDATA\Programs\Mirave Music"
RequestExecutionLevel user

!define MUI_ICON "webview2\app.ico"
!define MUI_UNICON "webview2\app.ico"
!define MUI_ABORTWARNING

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\Mirave Music.exe"
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

!insertmacro MUI_LANGUAGE "English"

Section "Install"
  SetOutPath "$INSTDIR"
  File /r "dist-app\*.*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateDirectory "$SMPROGRAMS\Mirave Music"
  CreateShortcut "$SMPROGRAMS\Mirave Music\Mirave Music.lnk" "$INSTDIR\Mirave Music.exe" "" "$INSTDIR\app.ico"
  CreateShortcut "$SMPROGRAMS\Mirave Music\Uninstall.lnk" "$INSTDIR\Uninstall.exe"
  CreateShortcut "$DESKTOP\Mirave Music.lnk" "$INSTDIR\Mirave Music.exe" "" "$INSTDIR\app.ico"
SectionEnd

Section "Uninstall"
  Delete "$DESKTOP\Mirave Music.lnk"
  RMDir /r "$SMPROGRAMS\Mirave Music"
  RMDir /r "$INSTDIR"
SectionEnd
