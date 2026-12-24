!macro NSIS_HOOK_PREUNINSTALL
  DeleteRegKey HKCU "Software\Classes\*\shell\FlySend"
  DeleteRegKey HKCU "Software\Classes\Directory\shell\FlySend"
!macroend
