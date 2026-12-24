# Build FlyShellExtension.dll for the Microsoft Store MSIX.
[CmdletBinding()]
param([string]$OutDir)

$ErrorActionPreference = 'Stop'
$here = $PSScriptRoot
$repo = (Resolve-Path "$here\..\..").Path
if (!$OutDir) { $OutDir = Join-Path $here 'out' }
$null = New-Item -ItemType Directory -Force -Path $OutDir
$outDir = (Resolve-Path $OutDir).Path

$vswhere = Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio\Installer\vswhere.exe'
if (!(Test-Path $vswhere)) {
    throw 'vswhere.exe not found. Install Visual Studio Build Tools with the C++ workload.'
}
$vsPath = & $vswhere -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
if (!$vsPath) { throw 'Visual Studio C++ build tools not found.' }
$vcvars = Join-Path $vsPath 'VC\Auxiliary\Build\vcvars64.bat'
if (!(Test-Path $vcvars)) { throw "vcvars64.bat not found at $vcvars" }

Copy-Item (Join-Path $repo 'p2p-share\src-tauri\icons\icon.ico') (Join-Path $outDir 'icon.ico') -Force
Copy-Item (Join-Path $here 'FlyShellExtension.rc') (Join-Path $outDir 'FlyShellExtension.rc') -Force

$cpp = Join-Path $here 'FlyShellExtension.cpp'
$def = Join-Path $here 'FlyShellExtension.def'
$dll = Join-Path $outDir 'FlyShellExtension.dll'
$res = Join-Path $outDir 'FlyShellExtension.res'
$bat = Join-Path $outDir 'build-shell-extension.bat'

@"
@echo off
call "$vcvars" >nul
if errorlevel 1 exit /b 1
cd /d "$outDir"
rc /nologo /fo "$res" "FlyShellExtension.rc"
if errorlevel 1 exit /b 1
cl /nologo /LD /MT /O2 /std:c++17 /EHsc /DUNICODE /D_UNICODE "$cpp" "$res" /link /DEF:"$def" /OUT:"$dll" ole32.lib shell32.lib shlwapi.lib user32.lib advapi32.lib
"@ | Set-Content -LiteralPath $bat -Encoding ASCII

& cmd.exe /d /c "`"$bat`""
if ($LASTEXITCODE) { throw 'Failed to build FlyShellExtension.dll.' }
if (!(Test-Path $dll)) { throw 'FlyShellExtension.dll was not produced.' }

# Keep the output directory clean for MakeAppx.
foreach ($name in 'FlyShellExtension.obj','FlyShellExtension.exp','FlyShellExtension.lib','FlyShellExtension.res','FlyShellExtension.rc','icon.ico','build-shell-extension.bat') {
    Remove-Item (Join-Path $outDir $name) -Force -ErrorAction SilentlyContinue
}
Write-Host "Built $dll"
