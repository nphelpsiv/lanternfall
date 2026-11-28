# Bakes the detailed world map (js/pixel/overworld-hd.js) into assets/map/aldermere.png.
# Usage: powershell -ExecutionPolicy Bypass -File tools\bake-map.ps1
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$prof = Join-Path $env:TEMP 'lanternfall-render-profile'
$url = 'file:///' + (($root.Replace('\', '/')) -replace ' ', '%20') + '/tools/bake-map.html'
$dom = Join-Path $env:TEMP 'lanternfall-bake.html'
$args = @('--headless=new', '--disable-gpu', '--allow-file-access-from-files', "--user-data-dir=`"$prof`"",
          '--virtual-time-budget=120000', '--dump-dom', "`"$url`"")
Start-Process -FilePath $edge -ArgumentList $args -Wait -WindowStyle Hidden -RedirectStandardOutput $dom
$html = [IO.File]::ReadAllText($dom)
$m = [regex]::Match($html, '<pre id="log">([^<]*)</pre>')
Write-Host $m.Groups[1].Value
$d = [regex]::Match($html, 'data:image/png;base64,([A-Za-z0-9+/=]+)')
if (-not $d.Success -or $d.Groups[1].Value.Length -lt 1000) { Write-Host 'FAILED: no image'; exit 1 }
$png = Join-Path $root 'assets\map\aldermere.png'
[IO.File]::WriteAllBytes($png, [Convert]::FromBase64String($d.Groups[1].Value))
Write-Host ("ok {0} ({1:N1} MB)" -f $png, ((Get-Item $png).Length / 1MB))
