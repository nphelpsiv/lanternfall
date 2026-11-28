# Screenshot any page in the project with headless Edge (1920x1080).
# Usage: powershell -ExecutionPolicy Bypass -File tools\shot.ps1 "tools/stage-test.html?scene=fx&t=2.4" fx_test
param([string]$Page, [string]$Name = 'shot', [int]$Budget = 20000)
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$out  = Join-Path $root 'assets\preview'
New-Item -ItemType Directory -Force $out | Out-Null
$prof = Join-Path $env:TEMP 'lanternfall-render-profile'
$url = 'file:///' + (($root -replace '\\', '/') -replace ' ', '%20') + '/' + $Page
$png = Join-Path $out "$Name.png"
if (Test-Path $png) { Remove-Item $png -Force }
$args = @('--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files',
          "--user-data-dir=`"$prof`"", '--window-size=1920,1080', "--virtual-time-budget=$Budget",
          "--screenshot=`"$png`"", "`"$url`"")
Start-Process -FilePath $edge -ArgumentList $args -Wait -WindowStyle Hidden
if (Test-Path $png) { Write-Host "ok $png" } else { Write-Host "FAILED $Name" }
