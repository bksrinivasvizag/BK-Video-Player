; BK Video Player — extra Windows installer page
; Lets the user choose: desktop shortcut, Start menu shortcut, start with Windows.
; electron-builder picks this file up automatically from the build folder.

!include MUI2.nsh
!include nsDialogs.nsh
!include LogicLib.nsh

!define AP_RUN_KEY "Software\Microsoft\Windows\CurrentVersion\Run"
!define AP_RUN_NAME "BK Video Player"

!ifndef BUILD_UNINSTALLER
  Var apDialog
  Var apCbDesktop
  Var apCbStartMenu
  Var apCbStartup
  Var apDesktop
  Var apStartMenu
  Var apStartup

  ; defaults (also used for silent installs, which is how an automatic update runs)
  !macro customInit
    StrCpy $apDesktop ${BST_CHECKED}
    StrCpy $apStartMenu ${BST_CHECKED}
    ; "start with Windows" stays as it is now: an update installs silently, and the old version's
    ; uninstaller (customUnInstall) removes the entry, so without this every update would switch it off
    ReadRegStr $0 HKCU "${AP_RUN_KEY}" "${AP_RUN_NAME}"
    ${If} $0 != ""
      StrCpy $apStartup ${BST_CHECKED}
    ${Else}
      StrCpy $apStartup ${BST_UNCHECKED}
    ${EndIf}
  !macroend

  ; show the options page after the "choose folder" page
  !macro customPageAfterChangeDir
    Page custom apOptionsPageCreate apOptionsPageLeave
  !macroend

  Function apOptionsPageCreate
    !insertmacro MUI_HEADER_TEXT "Additional options" "Choose shortcuts and how BK Video Player starts."
    nsDialogs::Create 1018
    Pop $apDialog
    ${If} $apDialog == error
      Abort
    ${EndIf}

    ${NSD_CreateLabel} 0 0 100% 12u "Shortcuts"
    Pop $0
    ${NSD_CreateCheckbox} 10u 16u 100% 12u "Create a &desktop shortcut"
    Pop $apCbDesktop
    ${NSD_SetState} $apCbDesktop $apDesktop
    ${NSD_CreateCheckbox} 10u 32u 100% 12u "Create a &Start menu shortcut"
    Pop $apCbStartMenu
    ${NSD_SetState} $apCbStartMenu $apStartMenu

    ${NSD_CreateLabel} 0 58u 100% 12u "Startup"
    Pop $0
    ${NSD_CreateCheckbox} 10u 74u 100% 12u "Start BK Video Player &when Windows starts"
    Pop $apCbStartup
    ${NSD_SetState} $apCbStartup $apStartup

    ${NSD_CreateLabel} 0 100u 100% 24u "You can change the startup option later in BK Video Player > Settings."
    Pop $0

    nsDialogs::Show
  FunctionEnd

  Function apOptionsPageLeave
    ${NSD_GetState} $apCbDesktop $apDesktop
    ${NSD_GetState} $apCbStartMenu $apStartMenu
    ${NSD_GetState} $apCbStartup $apStartup
  FunctionEnd

  ; runs after files and the standard shortcuts are created
  !macro customInstall
    ${If} $apDesktop == ${BST_UNCHECKED}
      WinShell::UninstShortcut "$newDesktopLink"
      Delete "$newDesktopLink"
    ${EndIf}
    ${If} $apStartMenu == ${BST_UNCHECKED}
      WinShell::UninstShortcut "$newStartMenuLink"
      Delete "$newStartMenuLink"
    ${EndIf}
    ${If} $apStartup == ${BST_CHECKED}
      WriteRegStr HKCU "${AP_RUN_KEY}" "${AP_RUN_NAME}" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}"'
    ${Else}
      DeleteRegValue HKCU "${AP_RUN_KEY}" "${AP_RUN_NAME}"
    ${EndIf}
    System::Call 'Shell32::SHChangeNotify(i 0x8000000, i 0, i 0, i 0)'
  !macroend
!endif

!macro customUnInstall
  DeleteRegValue HKCU "${AP_RUN_KEY}" "${AP_RUN_NAME}"
!macroend
