# Instala una versión vieja, le sirve la nueva desde este mismo equipo y comprueba que se actualiza sola al cerrarla
param([string]$Nueva)
$ErrorActionPreference = 'Stop'
Start-Sleep 3
Start-Process (Get-ChildItem vieja/*.exe).FullName -ArgumentList '/S' -Wait
$app = (Get-ChildItem "$env:LOCALAPPDATA/Programs" -Recurse -Filter 'Atomic Elo.exe' | Select-Object -First 1).FullName
function Version { (Get-Item $app -ErrorAction SilentlyContinue).VersionInfo.ProductVersion }
if ((Version) -notlike '0.0.1*') { throw "No está la vieja, sino la $(Version)" }
Set-Content (Join-Path (Split-Path $app) 'resources/app-update.yml') "provider: generic`nurl: http://127.0.0.1:8099`nupdaterCacheDirName: atomic-elo-updater"
$web = Start-Process python -ArgumentList '-m', 'http.server', '8099', '--bind', '127.0.0.1', '--directory', 'salida' -PassThru
try {
  $p = Start-Process $app -ArgumentList '--demo' -PassThru
  $bajada = Join-Path $env:LOCALAPPDATA 'atomic-elo-updater/pending/update-info.json'
  foreach ($i in 1..60) { Start-Sleep 1; if (Test-Path $bajada) { break } }
  if (-not (Test-Path $bajada)) { throw 'No ha bajado la versión nueva' }
  Start-Sleep 3
  $p.Refresh(); [void]$p.CloseMainWindow()
  foreach ($i in 1..60) { Start-Sleep 1; if ((Version) -like "$Nueva*") { break } }
  if ((Version) -notlike "$Nueva*") { throw "Sigue en la $(Version)" }
  "Actualizada sola a la $(Version)"
} finally { Stop-Process $web -ErrorAction SilentlyContinue }
