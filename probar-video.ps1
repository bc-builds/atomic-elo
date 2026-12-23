# En Windows: graba una ventana como la del juego de principio a fin y mira que el vídeo salga entero, en movimiento y con su minuto
param([string]$App)
$ErrorActionPreference = 'Stop'
$c = Join-Path $env:RUNNER_TEMP 'video'; New-Item -ItemType Directory -Force "$c/lol", "$c/datos" | Out-Null
$datos = "$c/datos/datos.json"
@{ ajustes = @{ carpeta = "$c/lol"; grabar = $true; overlay = $false; compras = $false } } | ConvertTo-Json | Set-Content $datos
$carpeta = Join-Path ([Environment]::GetFolderPath('MyVideos')) 'Atomic Elo'
$juego = Start-Process node -ArgumentList 'juego-falso.mjs' -PassThru -RedirectStandardError "$c/juego.txt"
$partida = Start-Process node -ArgumentList 'partida-falsa.mjs', "$c/lol" -PassThru
$p = $null
try {
  Start-Sleep 3
  $p = Start-Process $App -ArgumentList "--user-data-dir=$c\datos" -PassThru
  foreach ($i in 1..40) { Start-Sleep 1; $f = Get-ChildItem $carpeta -Filter *.parte -ErrorAction SilentlyContinue; if ($f -and $f.Length -gt 0) { break } }
  if (-not $f) { Get-Content "$c/juego.txt"; throw 'No empieza a grabar' }
  Start-Sleep 12
  Stop-Process $partida
  foreach ($i in 1..20) { Start-Sleep 1; $f = Get-ChildItem $carpeta -Filter 777-*.mp4 -ErrorAction SilentlyContinue; if ($f) { break } }
  if (-not $f) { Get-ChildItem $carpeta; throw 'No se guarda el vídeo' }
  Start-Sleep 1
  $clip = (Get-Content $datos -Raw | ConvertFrom-Json).videos.'777'.clips[0]
  "Vídeo de $([math]::Round($clip.dur, 1)) s y $([math]::Round($clip.tam / 1MB, 2)) MB, desde el segundo $($clip.de)"
  if ($clip.dur -lt 9 -or $clip.de -lt 400 -or $clip.de -gt 460) { throw 'La duración o el minuto no cuadran' }
  Copy-Item $f.FullName "$c/video.mp4"
  node probar-video.mjs "$c/video.mp4"
  if ($LASTEXITCODE) { throw 'El vídeo no se ve bien' }
} catch {
  Get-ChildItem $carpeta -ErrorAction SilentlyContinue | ForEach-Object { "$($_.Name) $($_.Length)" }
  throw
} finally { Stop-Process $p, $partida, $juego -ErrorAction SilentlyContinue }
