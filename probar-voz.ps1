# En Windows: baja la voz natural, genera una frase con la app instalada y mira que suene algo
param([string]$App)
$ErrorActionPreference = 'Stop'
$c = Join-Path $env:RUNNER_TEMP 'voz'; New-Item -ItemType Directory -Force $c | Out-Null
$p = Start-Process $App -ArgumentList "--user-data-dir=$c\datos", "--probar-voz=$c\voz.json" -PassThru
if (-not $p.WaitForExit(150000)) { Stop-Process $p; throw 'La voz no acaba' }
$t = Get-Content "$c/voz.json" -Raw
"Voz natural: $t"
$r = $t | ConvertFrom-Json
if ($r.segundos -lt 0.8 -or $r.segundos -gt 4 -or $r.fuerte -lt 0.05) { throw 'La voz no suena bien' }
