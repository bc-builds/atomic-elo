# Comprueba en Windows que el overlay deja pasar los clics y que Tab cambia su opacidad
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
  [DllImport("user32.dll")] public static extern void keybd_event(byte v, byte s, uint f, UIntPtr e);
}
'@
Start-Sleep 2
$p = Start-Process $App -ArgumentList '--demo', '--partida' -PassThru
try {
  $h = [IntPtr]::Zero
  foreach ($i in 1..30) { Start-Sleep 1; $h = [W]::FindWindow([NullString]::Value, 'Overlay'); if ($h -ne [IntPtr]::Zero -and [W]::IsWindowVisible($h)) { break } }
  if ($h -eq [IntPtr]::Zero -or -not [W]::IsWindowVisible($h)) { throw 'No sale el overlay' }
  Start-Sleep 3
  function Alfa { $k = [uint32]0; $a = [byte]0; $f = [uint32]0; [void][W]::GetLayeredWindowAttributes($h, [ref]$k, [ref]$a, [ref]$f); [int]$a }
  $estilo = [W]::GetWindowLong($h, -20)
  if (($estilo -band 0x20) -eq 0) { throw 'El overlay no deja pasar los clics (falta WS_EX_TRANSPARENT)' }
  $r = New-Object W+R; [void][W]::GetWindowRect($h, [ref]$r)
  $c = New-Object W+P; $c.x = ($r.l + $r.r) / 2; $c.y = ($r.t + $r.b) / 2
  if ([W]::GetAncestor([W]::WindowFromPoint($c), 2) -eq $h) { throw 'El overlay se come los clics' }
  $normal = Alfa
  [W]::keybd_event(9, 0, 0, [UIntPtr]::Zero); Start-Sleep -Milliseconds 500; $conTab = Alfa
  [W]::keybd_event(9, 0, 2, [UIntPtr]::Zero); Start-Sleep -Milliseconds 500; $despues = Alfa
  "Opacidad: $normal, con Tab $conTab, al soltar $despues"
  if ($normal -notin 138..142 -or $conTab -ne 255 -or $despues -ne $normal) { throw 'La opacidad no cambia como debe' }
} finally { Stop-Process $p -ErrorAction SilentlyContinue }
