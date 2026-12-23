# En Windows: el overlay sale solo al empezar una partida, deja pasar los clics, con Tab se arrastra y al acabar se quita
param([string]$App)
$ErrorActionPreference = 'Stop'
Add-Type @'
using System; using System.Runtime.InteropServices;
public static class W {
  public struct R { public int l, t, r, b; } public struct P { public int x, y; }
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr FindWindow(string c, string t);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] public static extern int GetWindowLong(IntPtr h, int i);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out R r);
  [DllImport("user32.dll")] public static extern IntPtr WindowFromPoint(P p);
  [DllImport("user32.dll")] public static extern IntPtr GetAncestor(IntPtr h, uint f);
  [DllImport("user32.dll")] public static extern bool GetLayeredWindowAttributes(IntPtr h, out uint k, out byte a, out uint f);
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern void mouse_event(uint f, int x, int y, uint d, UIntPtr e);
  [DllImport("user32.dll")] public static extern void keybd_event(byte v, byte s, uint f, UIntPtr e);
}
'@
Start-Sleep 2
$p = Start-Process $App -PassThru
$juego = $null
function Buscar { [W]::FindWindow([NullString]::Value, 'Overlay') }
function SeVe { $x = Buscar; $x -ne [IntPtr]::Zero -and [W]::IsWindowVisible($x) }
try {
  Start-Sleep 6
  if (SeVe) { throw 'El overlay sale sin partida' }
  $juego = Start-Process node -ArgumentList 'partida-falsa.mjs' -PassThru
  foreach ($i in 1..30) { Start-Sleep 1; if (SeVe) { break } }
  if (-not (SeVe)) { throw 'No sale el overlay' }
  $h = Buscar
  Start-Sleep 3
  function Alfa { $k = [uint32]0; $a = [byte]0; $f = [uint32]0; [void][W]::GetLayeredWindowAttributes($h, [ref]$k, [ref]$a, [ref]$f); [int]$a }
  function Sitio { $r = New-Object W+R; [void][W]::GetWindowRect($h, [ref]$r); $r }
  function Tapa { $r = Sitio; $c = New-Object W+P; $c.x = ($r.l + $r.r) / 2; $c.y = ($r.t + $r.b) / 2; [W]::GetAncestor([W]::WindowFromPoint($c), 2) -eq $h }
  function Raton($f) { [W]::mouse_event($f, 0, 0, 0, [UIntPtr]::Zero); Start-Sleep -Milliseconds 200 }
  function Arrastrar { $r = Sitio; [void][W]::SetCursorPos($r.l + 40, $r.t + 40); Start-Sleep -Milliseconds 200; Raton 2
    [void][W]::SetCursorPos($r.l + 190, $r.t + 120); Start-Sleep -Milliseconds 300; Raton 4 }

  $normal = Alfa; $a = Sitio
  if (Tapa) { throw 'El overlay se come los clics' }
  Arrastrar; $b = Sitio
  if ($b.l -ne $a.l -or $b.t -ne $a.t) { throw 'Se mueve sin Tab' }

  $foco = [W]::GetForegroundWindow()
  [W]::keybd_event(9, 0, 0, [UIntPtr]::Zero); Start-Sleep -Milliseconds 500
  $conTab = Alfa
  if (-not (Tapa)) { throw 'Con Tab no se puede coger' }
  Arrastrar; $b = Sitio
  if ([W]::GetForegroundWindow() -ne $foco) { throw 'Al moverlo le quita el foco al juego' }
  [W]::keybd_event(9, 0, 2, [UIntPtr]::Zero); Start-Sleep -Milliseconds 500
  if (($b.l - $a.l) -ne 150 -or ($b.t - $a.t) -ne 80) { throw "Con Tab se ha movido $($b.l - $a.l), $($b.t - $a.t)" }
  if (($b.r - $b.l) -ne ($a.r - $a.l)) { throw 'Cambia de tamaño al moverlo' }
  if (Tapa) { throw 'Al soltar Tab se sigue comiendo los clics' }
  $despues = Alfa
  "Opacidad: $normal, con Tab $conTab, al soltar $despues. Arrastrado 150, 80"
  if ($normal -notin 215..218 -or $conTab -ne 255 -or $despues -ne $normal) { throw 'La opacidad no cambia como debe' }

  Stop-Process $juego
  foreach ($i in 1..20) { Start-Sleep 1; if (-not (SeVe)) { break } }
  if (SeVe) { throw 'No se quita al acabar la partida' }
  'Sale y se quita solo'

  # los dos a la vez, con la demo: cada uno se arrastra por su lado
  Stop-Process $p; Start-Sleep 3
  $p = Start-Process $App -ArgumentList '--demo', '--partida' -PassThru
  function Otro { [W]::FindWindow([NullString]::Value, 'Overlay de objetos') }
  foreach ($i in 1..30) { Start-Sleep 1; $h2 = Otro; if ($h2 -ne [IntPtr]::Zero -and [W]::IsWindowVisible($h2) -and (SeVe)) { break } }
  if ($h2 -eq [IntPtr]::Zero -or -not [W]::IsWindowVisible($h2)) { throw 'No sale el overlay de objetos' }
  Start-Sleep 3
  $h = Buscar; $g = Sitio
  $h = $h2; $a = Sitio
  if (Tapa) { throw 'El de objetos se come los clics' }
  [W]::keybd_event(9, 0, 0, [UIntPtr]::Zero); Start-Sleep -Milliseconds 500
  $r = Sitio; [void][W]::SetCursorPos($r.l + 40, $r.t + 40); Start-Sleep -Milliseconds 200; Raton 2
  [void][W]::SetCursorPos($r.l - 110, $r.t + 120); Start-Sleep -Milliseconds 300; Raton 4
  [W]::keybd_event(9, 0, 2, [UIntPtr]::Zero); Start-Sleep -Milliseconds 500
  $b = Sitio
  if (($b.l - $a.l) -ne -150 -or ($b.t - $a.t) -ne 80) { throw "El de objetos se ha movido $($b.l - $a.l), $($b.t - $a.t)" }
  if (Tapa) { throw 'El de objetos se queda comiendo clics' }
  $h = Buscar; $n = Sitio
  if ($n.l -ne $g.l -or $n.t -ne $g.t) { throw 'Al mover uno se mueve el otro' }
  'El de objetos sale y se mueve por su lado'
} finally { Stop-Process $p, $juego -ErrorAction SilentlyContinue }
