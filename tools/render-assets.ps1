# Renders Lanternfall art assets to 1920x1080 PNGs using headless Microsoft Edge.
# Usage:  powershell -ExecutionPolicy Bypass -File tools\render-assets.ps1 forest_glade tavern map map_pins
param([Parameter(ValueFromRemainingArguments = $true)][string[]]$Assets)

$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$out  = Join-Path $root 'assets\preview'
New-Item -ItemType Directory -Force $out | Out-Null
$prof = Join-Path $env:TEMP 'lanternfall-render-profile'
$base = 'file:///' + ((Join-Path $root 'tools/render.html') -replace '\\', '/' -replace ' ', '%20')

foreach ($a in $Assets) {
  $png = Join-Path $out "$a.png"
  if (Test-Path $png) { Remove-Item $png -Force }
  $args = @('--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files',
            "--user-data-dir=`"$prof`"", '--window-size=1920,1080', '--virtual-time-budget=20000',
            "--screenshot=`"$png`"", "$base`?asset=$a")
  Start-Process -FilePath $edge -ArgumentList $args -Wait -WindowStyle Hidden
  if (Test-Path $png) { Write-Host "rendered $a -> $png" } else { Write-Host "FAILED $a" }
}
