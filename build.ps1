$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$target = Join-Path $PSScriptRoot 'dist/Type-Papers.xpi'
[IO.Directory]::CreateDirectory((Split-Path $target)) | Out-Null
if (Test-Path $target) { Remove-Item -LiteralPath $target }
[IO.Compression.ZipFile]::CreateFromDirectory("$PSScriptRoot/addon",$target)
Get-Item $target
