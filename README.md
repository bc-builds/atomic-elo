<img src="ui/logo.svg" width="120" alt="Logo de Atomic Elo">

# Atomic Elo

App personal de Windows para subir de elo en League of Legends, pensada para Top y ADC. Lee los datos del propio
cliente en tu PC: sin clave de Riot, sin cuentas y sin mandar tus datos fuera (solo mira en GitHub si hay versión nueva),
salvo que actives el coach.

- **Inicio:** tu foco (la métrica más lejos de su meta), medias, evolución, LP, y qué cambia cuando ganas o pierdes.
- **Partidas:** qué mejorar en cada una, oro contra tu rival minuto a minuto, tus muertes y un diario.
- **Campeones:** la guía de cada uno de los tuyos sin estar en partida: cuándo es fuerte, combos, errores, habilidades, supports y cómo jugar contra cada rival.
- **Draft:** se abre sola en selección. Deduce el rol de cada rival (por lo que se juega en tus partidas y lo que recomienda
  Riot) y te saca tu matchup; cuando el cliente enseña los roles de verdad, usa esos.
  Te recomienda pick entre tus campeones: tu maestría, su sitio en la tier list del parche, tu línea, el rival, si vas a ciegas, tu equipo y el suyo. Ves los dos equipos en directo, qué os falta y qué trae el rival.
  Si tu campeón tiene varias builds que funcionan, salen todas con sus runas, y te recomienda la que mejor va contra ese equipo, diciéndote por qué. Si prefieres otra, la pulsas.
  Al acabar cada partida la repasa sola con los datos del cliente: qué has hecho bien, qué mejorar y en qué minuto, con la repetición a un clic.
  Te pone un objetivo a partir del fallo que más te cuesta, te lo recuerda antes de jugar y no lo cambia hasta que lo tienes.
  Cuando sale un parche te dice qué les cambia a los tuyos: lo que ha tocado Riot, quién sube o baja y si se arman de otra manera.
  Le pone una nota sobre 10 a cada partida según lo que practicas y tus metas, sin mirar si ganas, y te dice si vas a más.
  Te dice cómo jugar la línea en top: cuándo pelear, qué habilidad esperar y qué hacer con la oleada.
  Abajo, el plan es de dos contra dos: qué hacer con tu support, qué esperar del suyo y quién manda en cada tramo.
  Y qué hacer después de la línea: lateral o equipo, a quién le conviene que dure, cómo entrar en las peleas y dónde mueres tú.
  Recomienda las runas y los hechizos de esa partida y los mete en el cliente, a mano o solas al bloquear, en una página con el nombre de la partida. Si no queda hueco, usa la tuya que lleve más tiempo sin cambiar.
  También genera la build (orden de compra, core y objetos que pueden variar) según tu campeón (aunque solo lo tengas marcado), los rivales y tu equipo, y la mete en la tienda si quieres. Pulsa cualquier objeto para cambiarlo por otro en esa partida. Si siempre cambias lo mismo, lo aprende.
  En partida mira el marcador y, si un rival se dispara o se llenan de defensa, propone un cambio en el overlay de objetos: Tab y clic para aceptarlo. Tus campeones por winrate propio y tus notas de cada matchup.
- **Coach con IA (opcional):** pregúntale a Claude por una partida o por cómo vas. Necesita tu propia clave de la API, que se guarda cifrada; solo entonces se mandan datos tuyos fuera, sin nombres, y puedes ver cuáles. No funciona en partida.
- **Semana:** metas semanales y los errores que más repites. Avisa de parar si encadenas derrotas.
- **Baneos:** a quién banear según el campeón que marques, cómo te va contra cada rival y cuánto te sale.
- **Aprende de ti:** corrige el matchup, el plan de línea y las runas con tus partidas de ese cruce, y te dice qué se te repite. Las viejas pesan menos.
- **Maneja el cliente:** busca partida, acéptala, banea y bloquea desde la app, que se pone delante cuando te toca. Nunca acepta ni bloquea sola: siempre lo pulsas tú.
- **Counters de top:** los tres de cada campeón salen de la tabla «Toplane counterpick» de CherkessADC. Donde hay cifras del parche mandan las cifras.
- **Cifras al día:** los cruces, los supports, las parejas y dónde se juega cada campeón se actualizan solos con los datos públicos de [RiftMind](https://riftmind.gg), sin instalar nada. Las builds y las runas de cada campeón están contrastadas con [MetaBot](https://metabot.gg/en/league/builds): cada una lleva el enlace a su página.
- **Overlays a tu gusto:** en Ajustes eliges qué sale en cada uno, su tamaño y su opacidad, o los quitas.
- **Repaso de bot:** compara tu línea de ADC con el plan, tramo a tramo, y separa las muertes del 2 contra 2 de las del jungla.
- **Chequeo:** al acabar cada partida te dice qué ha funcionado de la app y qué no, y lo copias para mandarlo.
- **Tu rival de línea:** al cargar la partida te dice cuánto juega ese campeón, cómo viene y si muere pronto. Con el perfil oculto no se mira, y no se guarda nada suyo.
- **Los diez de la partida:** rango, cuántas llevan con su campeón, si es su main, si van fuera de rol o en racha. Los perfiles ocultos no se miran.
- **Qué habilidad subir:** el orden de los 18 niveles en el draft, y en partida la que toca, adaptándose a lo que lleves.
- **Plan de sesión:** con qué campeón te va mejor ahora, qué practicar y cuántas jugar según tus propias partidas. Avisa cuando toca parar y al acabar te resume la sesión.
- **Qué te hace ganar:** qué separa tus ganadas de tus perdidas en lo que decides tú, cuántas partidas hay detrás y si es claro o solo una pista. También cuenta para elegir tu objetivo.
- **Todo plegado:** en cada pantalla se abre lo que toca en ese momento y el resto queda en una línea.
- **Tú contra tu elo:** tus números al lado de los de tus rivales de línea, que son los que hay a tu nivel.
- **Avisos por voz:** objetivos, tu plan contra el rival, tus CS cada cinco minutos, qué comprar, qué cambiar de la build y qué hacer al morir. Los eliges y los escuchas en Ajustes; de serie, callados. La voz es natural y se genera en tu PC: se baja una vez (122 MB) y, si no está, habla la de Windows.
- **Tus muertes seguidas:** con las partidas grabadas, una detrás de otra, por causa o por rival. Al llenarse el espacio, las viejas se quedan solo en eso.
- **Overlay:** CS/min contra tu meta, nivel, CS y objetos de tu rival de línea, oro sin gastar, visión y tiempos de dragón, larvas, heraldo y barón.

## Usarla

**Instalador:** baja `Atomic-Elo-Instalador-….exe` de [Releases](https://github.com/bc-builds/atomic-elo/releases/latest)
y ábrelo. Luego se actualiza sola: baja las versiones nuevas por detrás y las instala al cerrarla. GitHub lo compila, lo prueba y lo publica con cada cambio en `main`.

**Desde el código:** con [Node.js](https://nodejs.org) 22 o más nuevo: doble clic en `iniciar.bat` (la primera vez tarda, baja lo que falta).

    npm run demo     datos inventados, sin el LoL
    npm test         pruebas
    npm run dist     crea el instalador en salida/

Abre el cliente del LoL y las partidas entran solas. Si no lo encuentra, elige su carpeta en Ajustes.

**Overlay:** pon el juego en «Sin bordes». Sale solo al entrar en partida y los clics lo atraviesan. Mantén Tab
para verlo del todo y arrastrarlo (las opacidades se cambian en Ajustes). `Ctrl+Shift+L` lo oculta. Hay otro **de objetos**: para qué piezas
de tu build te da el oro ahora, en orden, y cuánto te falta para cada una de las siguientes.

Los datos están en `%APPDATA%/Atomic Elo/datos.json`. Copia ese archivo para tener una copia de seguridad.
Si no se actualiza, el porqué queda en `actualizar.log`, en esa misma carpeta.

## A saber

- Las metas de serie están puestas a ojo. En Ajustes, «Usar mis medias al ganar» las cambia por las tuyas.
- El historial del cliente no dice bien el rol. Con la app abierta en partida se guarda el de verdad; en las antiguas
  se deduce, y se puede corregir dentro de cada partida.
- El juego solo da los CS en directo de 10 en 10. Para tenerlos exactos, la app lee el número del marcador en la pantalla: hace falta el juego en ventana sin bordes. Si no puede, los calcula con el oro y lo marca con «≈».
- La voz natural es [Supertonic 3](https://github.com/supertone-inc/supertonic), de Supertone, y funciona con [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) (`licencias/voz.txt`).
- La lectura de la pantalla usa las medidas y la forma de los números de [Farmy](https://github.com/JamyH/farmy), de Jamy Haas (MIT, `licencias/farmy.txt`).
- Los tiempos de objetivos son los de la temporada 2026 y están en `src/vivo.ts`.
- No lee memoria, no toca el juego y no enseña nada oculto (por ejemplo, ultis enemigas), que es lo que
  [prohíbe Riot](https://developer.riotgames.com/policies/general). Aun así no está aprobada por Riot, y las rutas del
  cliente no son una API con soporte: un parche puede romperlas.

Atomic Elo no está avalada por Riot Games.
Fuente JetBrains Mono (OFL).
- Si activas la grabación, la app graba la ventana del juego (hasta 1080p, 30 imágenes por segundo, sin sonido) y el vídeo se ve en la propia partida, con tus fallos marcados. Se guarda en `Vídeos/Atomic Elo` y no sale de tu PC.
