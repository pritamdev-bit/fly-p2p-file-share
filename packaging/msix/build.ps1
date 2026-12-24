# Build the Store upload independently from the NSIS and WiX installers.
[CmdletBinding()]
param([switch]$SkipBuild)
$ErrorActionPreference = 'Stop'
$project = (Resolve-Path "$PSScriptRoot\..\..\p2p-share").Path
$tauri = Join-Path $project 'src-tauri'
$sdk = Join-Path ${env:ProgramFiles(x86)} 'Windows Kits\10\bin'
$tool = Get-ChildItem "$sdk\10.*\x64\makeappx.exe" |
    Sort-Object { [version]$_.Directory.Parent.Name } -Descending |
    Select-Object -First 1
if (!$tool) { throw 'Install the Windows SDK with MakeAppx.exe.' }

if (!$SkipBuild) {
    Push-Location $project
    try {
        & npm.cmd run tauri -- build --no-bundle
        if ($LASTEXITCODE) { throw 'Tauri release build failed.' }
    } finally { Pop-Location }
}

$release = Join-Path $tauri 'target\release'
$exe = Get-Item "$release\fly.exe"
$version = [version](Get-Content "$tauri\tauri.conf.json" -Raw | ConvertFrom-Json).version
if ($exe.VersionInfo.FileVersion -ne $version.ToString()) {
    throw "Expected fly.exe $version, found $($exe.VersionInfo.FileVersion). Rebuild without -SkipBuild."
}
$stream = [IO.BinaryReader]::new($exe.OpenRead())
try {
    $stream.BaseStream.Position = 0x3c
    $stream.BaseStream.Position = $stream.ReadInt32() + 4
    if ($stream.ReadUInt16() -ne 0x8664) { throw 'This manifest requires an x64 build.' }
} finally { $stream.Dispose() }

# The Store requires a positive major and reserves the fourth component.
$storeVersion = "$($version.Major + 1).$($version.Minor).$($version.Build).0"
$out = Join-Path $release 'bundle\msix'
$null = New-Item -ItemType Directory -Force -Path $out
$package = Join-Path $out "FlyForWindows_${storeVersion}_x64.msix"
$manifest = [xml](Get-Content "$PSScriptRoot\AppxManifest.xml" -Raw)
$manifest.Package.Identity.Version = $storeVersion
$manifest.Save("$out\AppxManifest.xml")

# Windows 11 Explorer context menu command ("Send with Fly").
& "$PSScriptRoot\..\windows-shell\build.ps1" -OutDir $out
$shellDll = Join-Path $out 'FlyShellExtension.dll'

# Explicit map keeps unrelated release files and old artifacts out of the upload.
$files = [ordered]@{
    'AppxManifest.xml' = "$out\AppxManifest.xml"
    'fly.exe' = $exe.FullName
    'FlyShellExtension.dll' = $shellDll
}
foreach ($icon in 'Square44x44Logo.png','Square150x150Logo.png','StoreLogo.png') {
    $files["Assets\$icon"] = "$tauri\icons\$icon"
}
$map = @('[Files]') + @($files.GetEnumerator() | ForEach-Object { '"{0}" "{1}"' -f $_.Value,$_.Key })
Set-Content -LiteralPath "$out\files.txt" -Value $map -Encoding Unicode
& $tool.FullName pack /o /f "$out\files.txt" /p $package
if ($LASTEXITCODE) { throw 'MakeAppx failed.' }

# Verify the actual upload, including all three logos and the embedded executable.
Add-Type -AssemblyName System.IO.Compression.FileSystem
$archive = [IO.Compression.ZipFile]::OpenRead($package)
try {
    foreach ($item in $files.GetEnumerator()) {
        $entry = $archive.GetEntry($item.Key.Replace('\', '/'))
        if (!$entry) { throw "Missing MSIX entry: $($item.Key)" }
        $content = $entry.Open()
        try {
            $actual = Get-FileHash -InputStream $content -Algorithm SHA256
            $expected = Get-FileHash -LiteralPath $item.Value -Algorithm SHA256
            if ($actual.Hash -ne $expected.Hash) { throw "MSIX content mismatch: $($item.Key)" }
        } finally { $content.Dispose() }
    }
} finally { $archive.Dispose() }
Get-FileHash -LiteralPath $package -Algorithm SHA256 | Format-List
if ($env:GITHUB_OUTPUT) {
    "package=$package" >> $env:GITHUB_OUTPUT
}
