Name "Mirave Music"
OutFile "dist-win\Mirave-Music-Portable.exe"
Icon "webview2\app.ico"
SilentInstall silent
RequestExecutionLevel user
AutoCloseWindow true
ShowInstDetails nevershow

Section
  InitPluginsDir
  SetOutPath "$PLUGINSDIR\app"
  File /r "dist-app\*.*"
  ExecWait '"$PLUGINSDIR\app\Mirave Music.exe"'
SectionEnd
