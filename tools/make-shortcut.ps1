# Makes the Lanternfall icon (a glowing pixel lantern) and puts a "Lanternfall" shortcut on the desktop.
# Usage: powershell -ExecutionPolicy Bypass -File tools\make-shortcut.ps1
Add-Type -AssemblyName System.Drawing
$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$ico  = Join-Path $root 'assets\lanternfall.ico'

# ---- draw a 32x32 pixel lantern, scaled up 8x to 256x256 ----
$art = @(
  '................................',
  '..............####..............',
  '.............#....#.............',
  '.............#....#.............',
  '...........##########...........',
  '..........#iiiiiiiiii#..........',
  '.........#iiiiiiiiiiii#.........',
  '.........##############.........',
  '.........#f#yyyyyyyy#f#.........',
  '.........#f#yyyyyyyy#f#.........',
  '.........#f#yyywwyyy#f#.........',
  '.........#f#yywwwwyy#f#.........',
  '.........#f#yywwwwyy#f#.........',
  '.........#f#yyywwyyy#f#.........',
  '.........#f#oyyyyyyo#f#.........',
  '.........#f#ooyyyyoo#f#.........',
  '.........#f#oooyyooo#f#.........',
  '.........#f#rooooooo#f#.........',
  '.........#f#rrooooor#f#.........',
  '.........##############.........',
  '.........#iiiiiiiiiiii#.........',
  '..........##########...........',
  '...........#iiiiiiii#...........',
  '............########............',
  '................................'
)
$pal = @{ '#' = [Drawing.Color]::FromArgb(255, 34, 26, 30); 'i' = [Drawing.Color]::FromArgb(255, 92, 74, 70); 'f' = [Drawing.Color]::FromArgb(255, 150, 112, 62)
          'y' = [Drawing.Color]::FromArgb(255, 255, 206, 92); 'w' = [Drawing.Color]::FromArgb(255, 255, 248, 210); 'o' = [Drawing.Color]::FromArgb(255, 245, 150, 60)
          'r' = [Drawing.Color]::FromArgb(255, 205, 92, 48) }
$S = 256; $k = 8; $offY = 4
$bmp = New-Object Drawing.Bitmap $S, $S
$g = [Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = 'AntiAlias'; $g.Clear([Drawing.Color]::Transparent)
# rounded night-sky tile
$path = New-Object Drawing.Drawing2D.GraphicsPath; $r = 48
$path.AddArc(4, 4, $r, $r, 180, 90); $path.AddArc($S - 4 - $r, 4, $r, $r, 270, 90); $path.AddArc($S - 4 - $r, $S - 4 - $r, $r, $r, 0, 90); $path.AddArc(4, $S - 4 - $r, $r, $r, 90, 90); $path.CloseFigure()
$bg = New-Object Drawing.Drawing2D.LinearGradientBrush ([Drawing.Point]::new(0, 0)), ([Drawing.Point]::new(0, $S)), ([Drawing.Color]::FromArgb(255, 40, 30, 70)), ([Drawing.Color]::FromArgb(255, 14, 12, 28))
$g.FillPath($bg, $path)
# warm glow behind the glass
$glow = New-Object Drawing.Drawing2D.GraphicsPath; $glow.AddEllipse(28, 40, 200, 170)
$pb = New-Object Drawing.Drawing2D.PathGradientBrush $glow
$pb.CenterColor = [Drawing.Color]::FromArgb(150, 255, 190, 90); $pb.SurroundColors = @([Drawing.Color]::FromArgb(0, 255, 160, 60))
$g.FillPath($pb, $glow)
# a few stars
foreach ($p in @(@(30, 34), @(214, 50), @(40, 200), @(220, 196), @(196, 24))) { $g.FillRectangle([Drawing.Brushes]::White, $p[0], $p[1], 6, 6) }
$g.SmoothingMode = 'None'
for ($y = 0; $y -lt $art.Count; $y++) {
  for ($x = 0; $x -lt 32; $x++) {
    $ch = $art[$y][$x]
    if ($pal.ContainsKey([string]$ch)) { $g.FillRectangle((New-Object Drawing.SolidBrush $pal[[string]$ch]), $x * $k, ($y + $offY) * $k, $k, $k) }
  }
}
$g.Dispose()
# ---- save as .ico (one 256px PNG image inside) ----
$ms = New-Object IO.MemoryStream; $bmp.Save($ms, [Drawing.Imaging.ImageFormat]::Png); $png = $ms.ToArray()
$bmp.Save((Join-Path $root 'assets\preview\icon.png'), [Drawing.Imaging.ImageFormat]::Png); $bmp.Dispose()
$fs = [IO.File]::Create($ico); $w = New-Object IO.BinaryWriter $fs
$w.Write([UInt16]0); $w.Write([UInt16]1); $w.Write([UInt16]1)                       # header: icon, 1 image
$w.Write([byte]0); $w.Write([byte]0); $w.Write([byte]0); $w.Write([byte]0)         # 256x256, no palette
$w.Write([UInt16]1); $w.Write([UInt16]32); $w.Write([UInt32]$png.Length); $w.Write([UInt32]22)
$w.Write($png); $w.Close()

# ---- desktop shortcut ----
$desk = [Environment]::GetFolderPath('Desktop')
$lnk = Join-Path $desk 'Lanternfall.lnk'
$sh = New-Object -ComObject WScript.Shell
$s = $sh.CreateShortcut($lnk)
$s.TargetPath = Join-Path $root 'Play Lanternfall.bat'
$s.WorkingDirectory = $root
$s.IconLocation = "$ico,0"
$s.WindowStyle = 7                                                                  # start minimised (just the launcher window)
$s.Description = 'Lanternfall - a family adventure'
$s.Save()
Write-Host "Shortcut: $lnk"
