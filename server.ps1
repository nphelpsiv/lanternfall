# Lanternfall - tiny local web server (Windows PowerShell 5.1, no installs needed).
# Serves the game at http://localhost:8642/ and stores save games + settings in .\saves\
# Only listens on localhost, so nothing on the network can reach it.

param([int]$Port = 8642)

$ErrorActionPreference = 'Stop'
$root  = Split-Path -Parent $MyInvocation.MyCommand.Path
$saves = Join-Path $root 'saves'
New-Item -ItemType Directory -Force $saves | Out-Null

$mime = @{
  '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'; '.mjs' = 'text/javascript; charset=utf-8'
  '.css' = 'text/css; charset=utf-8'; '.json' = 'application/json; charset=utf-8'; '.png' = 'image/png'
  '.jpg' = 'image/jpeg'; '.jpeg' = 'image/jpeg'; '.gif' = 'image/gif'; '.svg' = 'image/svg+xml'; '.ico' = 'image/x-icon'
  '.mp3' = 'audio/mpeg'; '.ogg' = 'audio/ogg'; '.wav' = 'audio/wav'; '.woff2' = 'font/woff2'; '.ttf' = 'font/ttf'; '.txt' = 'text/plain; charset=utf-8'
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
try { $listener.Start() } catch {
  Write-Host "Could not start on port $Port (is Lanternfall already running?)" -ForegroundColor Yellow
  exit 1
}
Write-Host "Lanternfall is running at http://localhost:$Port/  (close this window to stop)" -ForegroundColor Green

function Send($ctx, [int]$code, [byte[]]$bytes, [string]$type) {
  $res = $ctx.Response
  $res.StatusCode = $code
  $res.ContentType = $type
  $res.Headers.Add('Cache-Control', 'no-store')
  $res.ContentLength64 = $bytes.Length
  if ($bytes.Length) { $res.OutputStream.Write($bytes, 0, $bytes.Length) }
  $res.OutputStream.Close()
}
function SendText($ctx, [int]$code, [string]$text, [string]$type = 'application/json; charset=utf-8') {
  Send $ctx $code ([System.Text.Encoding]::UTF8.GetBytes($text)) $type
}
function ReadBody($ctx) {
  $sr = New-Object System.IO.StreamReader($ctx.Request.InputStream, [System.Text.Encoding]::UTF8)
  $b = $sr.ReadToEnd(); $sr.Close(); return $b
}
function SafeName([string]$n) {
  $n = [Uri]::UnescapeDataString($n) -replace '[^A-Za-z0-9 _\-]', ''
  $n = $n.Trim()
  if ($n.Length -gt 60) { $n = $n.Substring(0, 60) }
  return $n
}
function WriteUtf8([string]$path, [string]$text) {
  [System.IO.File]::WriteAllText($path, $text, (New-Object System.Text.UTF8Encoding($false)))
}

# ---------------- Claude Code bridge helpers ----------------
# Lets the Dungeon Master run through the official Claude Code program on this laptop, signed in with the
# player's own Claude subscription. The game never sees or stores the login; Claude Code handles it.
$dmDir = Join-Path $env:TEMP 'lanternfall-dm'          # an empty folder, so no project settings get picked up
New-Item -ItemType Directory -Force $dmDir | Out-Null
function FindClaude {
  $c = Get-Command claude -ErrorAction SilentlyContinue
  if ($c) { return $c.Source }
  foreach ($p in @("$env:USERPROFILE\.local\bin\claude.exe", "$env:APPDATA\npm\claude.cmd", "$env:LOCALAPPDATA\Programs\claude\claude.exe")) { if (Test-Path $p) { return $p } }
  return $null
}
function QuoteArg([string]$s) {                         # Windows command-line quoting (CommandLineToArgvW rules)
  if ($s -eq '') { return '""' }
  if ($s -notmatch '[\s"]') { return $s }
  $o = New-Object System.Text.StringBuilder; [void]$o.Append('"'); $bs = 0
  foreach ($ch in $s.ToCharArray()) {
    if ($ch -eq '\') { $bs++; continue }
    if ($ch -eq '"') { [void]$o.Append('\' * ($bs * 2 + 1)); [void]$o.Append('"'); $bs = 0; continue }
    if ($bs) { [void]$o.Append('\' * $bs) }; [void]$o.Append($ch); $bs = 0
  }
  if ($bs) { [void]$o.Append('\' * ($bs * 2)) }
  [void]$o.Append('"'); return $o.ToString()
}
function FromGame($req) {                               # only the game's own page may use the bridge
  $origin = $req.Headers['Origin']
  return ($req.Headers['X-Lanternfall'] -eq '1') -and (-not $origin -or $origin -eq "http://localhost:$Port")
}
function StartClaude([string[]]$argList) {
  $psi = New-Object System.Diagnostics.ProcessStartInfo
  $exe = FindClaude
  if ($exe -like '*.cmd') { $psi.FileName = $env:ComSpec; $psi.Arguments = '/c ' + (QuoteArg $exe) + ' ' + (($argList | ForEach-Object { QuoteArg $_ }) -join ' ') }
  else { $psi.FileName = $exe; $psi.Arguments = ($argList | ForEach-Object { QuoteArg $_ }) -join ' ' }
  $psi.WorkingDirectory = $dmDir
  $psi.UseShellExecute = $false; $psi.CreateNoWindow = $true
  $psi.RedirectStandardInput = $true; $psi.RedirectStandardOutput = $true; $psi.RedirectStandardError = $true
  $psi.StandardOutputEncoding = [System.Text.Encoding]::UTF8; $psi.StandardErrorEncoding = [System.Text.Encoding]::UTF8
  return [System.Diagnostics.Process]::Start($psi)
}

while ($listener.IsListening) {
  try { $ctx = $listener.GetContext() } catch { break }
  try {
    $req = $ctx.Request
    $path = $req.Url.AbsolutePath
    $method = $req.HttpMethod

    # ---------------- quit (the title screen's Quit button) ----------------
    # needs the game's own header, so another web page can't switch the game off
    if ($path -eq '/api/quit' -and $method -eq 'POST' -and $req.Headers['X-Lanternfall'] -eq '1') {
      SendText $ctx 200 '{"ok":true}'
      $listener.Stop()
      break
    }

    # ---------------- settings ----------------
    if ($path -eq '/api/config') {
      $cfg = Join-Path $saves 'config.json'
      if ($method -eq 'GET') {
        if (Test-Path $cfg) { SendText $ctx 200 ([System.IO.File]::ReadAllText($cfg)) } else { SendText $ctx 200 '{}' }
      } elseif ($method -eq 'PUT') {
        WriteUtf8 $cfg (ReadBody $ctx); SendText $ctx 200 '{"ok":true}'
      } else { SendText $ctx 405 '{"error":"method"}' }
      continue
    }

    # ---------------- save games ----------------
    if ($path -eq '/api/saves' -and $method -eq 'GET') {
      $items = Get-ChildItem $saves -Filter '*.save.json' | Sort-Object LastWriteTime -Descending | ForEach-Object {
        '{"name":' + (ConvertTo-Json ($_.Name -replace '\.save\.json$', '')) + ',"time":' + [int64](($_.LastWriteTimeUtc - [datetime]'1970-01-01').TotalMilliseconds) + ',"size":' + $_.Length + '}'
      }
      SendText $ctx 200 ('[' + ($items -join ',') + ']')
      continue
    }
    if ($path.StartsWith('/api/saves/')) {
      $name = SafeName ($path.Substring(11))
      if (-not $name) { SendText $ctx 400 '{"error":"bad name"}'; continue }
      $file = Join-Path $saves "$name.save.json"
      switch ($method) {
        'GET'    { if (Test-Path $file) { SendText $ctx 200 ([System.IO.File]::ReadAllText($file)) } else { SendText $ctx 404 '{"error":"not found"}' } }
        'PUT'    { WriteUtf8 $file (ReadBody $ctx); SendText $ctx 200 '{"ok":true}' }
        'DELETE' { if (Test-Path $file) { Remove-Item $file -Force }; SendText $ctx 200 '{"ok":true}' }
        default  { SendText $ctx 405 '{"error":"method"}' }
      }
      continue
    }

    # ---------------- Dungeon Master via Claude Code (your Claude subscription) ----------------
    if ($path -eq '/api/dm/status' -and $method -eq 'GET') {
      if (-not (FromGame $req)) { SendText $ctx 403 '{"error":"forbidden"}'; continue }
      if (-not (FindClaude)) { SendText $ctx 200 '{"installed":false}'; continue }
      $p = StartClaude @('auth', 'status'); $p.StandardInput.Close()
      $out = $p.StandardOutput.ReadToEnd(); [void]$p.WaitForExit(20000)
      $auth = 'null'                                    # pass on only signed-in + plan type, never the email or account ids
      try { $a = $out | ConvertFrom-Json; $auth = '{"loggedIn":' + ([string][bool]$a.loggedIn).ToLower() + ',"authMethod":' + (ConvertTo-Json "$($a.authMethod)") + ',"plan":' + (ConvertTo-Json "$($a.subscriptionType)") + '}' } catch {}
      SendText $ctx 200 ('{"installed":true,"auth":' + $auth + '}')
      continue
    }
    if ($path -eq '/api/dm' -and $method -eq 'POST') {
      if (-not (FromGame $req)) { SendText $ctx 403 '{"error":"forbidden"}'; continue }
      if (-not (FindClaude)) { SendText $ctx 404 '{"error":"notinstalled"}'; continue }
      $body = (ReadBody $ctx) | ConvertFrom-Json
      $model = "$($body.model)"; if ($model -notmatch '^[a-z0-9][a-z0-9.\-]{1,60}$') { $model = 'claude-opus-5-5' }
      $effort = "$($body.effort)"; if ($effort -notin @('low', 'medium', 'high')) { $effort = 'low' }
      $sysFile = Join-Path $dmDir 'system.txt'
      WriteUtf8 $sysFile "$($body.system)"
      $p = StartClaude @('-p', '--output-format', 'stream-json', '--verbose', '--include-partial-messages',
        '--json-schema', "$($body.schema)", '--system-prompt-file', $sysFile, '--tools', '', '--strict-mcp-config',
        '--no-session-persistence', '--model', $model, '--effort', $effort)
      $errTask = $p.StandardError.ReadToEndAsync()
      $bytes = [System.Text.Encoding]::UTF8.GetBytes("$($body.prompt)")
      $p.StandardInput.BaseStream.Write($bytes, 0, $bytes.Length); $p.StandardInput.Close()
      $res = $ctx.Response
      $res.StatusCode = 200; $res.ContentType = 'application/x-ndjson; charset=utf-8'; $res.SendChunked = $true
      $res.Headers.Add('Cache-Control', 'no-store')
      $deadline = (Get-Date).AddMinutes(4); $gone = $false
      while (-not $gone -and ($line = $p.StandardOutput.ReadLine()) -ne $null) {
        # pass on only what the game needs: streamed reply text, the final result, limits and retries
        if ($line -notmatch '"type":"(stream_event|result|rate_limit_event)"|"subtype":"api_retry"') { continue }
        if ($line -match '"type":"stream_event"' -and $line -notmatch '_delta"') { continue }
        try { $b = [System.Text.Encoding]::UTF8.GetBytes($line + "`n"); $res.OutputStream.Write($b, 0, $b.Length); $res.OutputStream.Flush() }
        catch { $gone = $true }                         # the game closed the request (cancelled or quit)
        if ((Get-Date) -gt $deadline) { $gone = $true }
      }
      if (-not $p.HasExited) { try { $p.Kill() } catch {} }
      if (-not $gone) {
        [void]$p.WaitForExit(5000)
        if ($p.ExitCode -ne 0 -and $errTask.Result) {
          $msg = '{"type":"bridge_error","message":' + (ConvertTo-Json ($errTask.Result.Trim() -replace '\s+', ' ')) + '}' + "`n"
          try { $b = [System.Text.Encoding]::UTF8.GetBytes($msg); $res.OutputStream.Write($b, 0, $b.Length) } catch {}
        }
      }
      try { $res.OutputStream.Close() } catch {}
      continue
    }

    # ---------------- static files ----------------
    $rel = [Uri]::UnescapeDataString($path).TrimStart('/')
    if ($rel -eq '') { $rel = 'index.html' }
    if ($rel -match '\.\.' -or $rel.StartsWith('saves')) { SendText $ctx 403 'forbidden' 'text/plain'; continue }
    $file = Join-Path $root ($rel -replace '/', '\')
    if (Test-Path $file -PathType Container) { $file = Join-Path $file 'index.html' }
    if (Test-Path $file -PathType Leaf) {
      $ext = [System.IO.Path]::GetExtension($file).ToLower()
      $type = $mime[$ext]; if (-not $type) { $type = 'application/octet-stream' }
      Send $ctx 200 ([System.IO.File]::ReadAllBytes($file)) $type
    } else {
      SendText $ctx 404 'not found' 'text/plain'
    }
  } catch {
    try { SendText $ctx 500 ('{"error":' + (ConvertTo-Json "$_") + '}') } catch {}
  }
}
