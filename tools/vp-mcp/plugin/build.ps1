# Compiles the sequencegen Open API plugin and deploys it to the only folder
# Visual Paradigm reads plugins from on this machine:
#   %APPDATA%\VisualParadigm\plugins\sequencegen
#
# Re-run this any time the plugin's .java sources change.

param(
	[string]$VpHome = "D:\appdata\Visual Paradigm CE 18.1",
	[string]$JdkBin = "C:\Program Files\Eclipse Adoptium\jdk-21.0.9.10-hotspot\bin"
)

$ErrorActionPreference = "Stop"
$root = $PSScriptRoot

$cp = "$VpHome\bundled\openapi.jar"
for ($i = 1; $i -le 20; $i++) {
	$n = $i.ToString("00")
	$cp += ";$VpHome\lib\lib$n.jar"
}
$cp += ";$VpHome\lib\vpplatform.jar"

$classesDir = Join-Path $root "build\classes"
$deployDir = Join-Path $root "build\deploy\sequencegen"
Remove-Item $classesDir, $deployDir -Recurse -Force -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Force -Path $classesDir | Out-Null
New-Item -ItemType Directory -Force -Path $deployDir | Out-Null

$sources = Get-ChildItem (Join-Path $root "src") -Recurse -Filter "*.java" | ForEach-Object { $_.FullName }

& "$JdkBin\javac.exe" --release 11 -nowarn -d $classesDir -cp $cp -encoding UTF-8 $sources
if ($LASTEXITCODE -ne 0) { throw "javac failed" }

Copy-Item "$classesDir\*" -Destination $deployDir -Recurse -Force
Copy-Item (Join-Path $root "plugin.xml") -Destination $deployDir -Force

$installDir = Join-Path $env:APPDATA "VisualParadigm\plugins\sequencegen"
Remove-Item $installDir -Recurse -Force -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Force -Path $installDir | Out-Null
Copy-Item "$deployDir\*" -Destination $installDir -Recurse -Force

Write-Host "Deployed to $installDir"
