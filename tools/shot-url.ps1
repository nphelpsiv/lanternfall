# Screenshot a URL served by the local server (starts/stops the server around it).
# Usage: shot-url.ps1 "/?test=play" name [budgetMs]
param([string]$Path, [string]$Name = 'shot', [int]$Budget = 15000)
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$png = Join-Path $root "assets\preview\$Name.png"
if (Test-Path $png) { Remove-Item $png -Force }
$srv = Start-Process powershell -ArgumentList '-NoProfile','-ExecutionPolicy','Bypass','-File',"`"$root\server.ps1`"" -PassThru -WindowStyle Hidden
Start-Sleep -Milliseconds 1200
$prof = Join-Path $env:TEMP 'lanternfall-render-profile2'
$args = @('--headless=new', '--disable-gpu', '--hide-scrollbars', "--user-data-dir=`"$prof`"", '--window-size=1920,1080',
          "--virtual-time-budget=$Budget", "--screenshot=`"$png`"", "`"http://localhost:8642$Path`"")
Start-Process -FilePath $edge -ArgumentList $args -Wait -WindowStyle Hidden
Stop-Process -Id $srv.Id -Force
if (Test-Path $png) { Write-Host "ok $png" } else { Write-Host "FAILED $Name" }
