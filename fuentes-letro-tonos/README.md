# Retos diarios: LETRO y TONOS

Dos juegos diarios en español, hechos con HTML, CSS y JavaScript puro.
No usan servidor, base de datos, APIs de pago, librerías, fuentes externas ni archivos de audio.
Todo se guarda en `localStorage`, en el propio dispositivo.

**Versión pública:** https://alonsoaguayo.github.io/demo-sites/retos/

## 1. Cómo ejecutarlo
- **Opción rápida:** abre `index.html` con doble clic. Funciona con `file://`.
- **En tu red local:**
  ```bash
  cd juegos
  python3 -m http.server 8080
  ```
  Después abre `http://localhost:8080`.

## 2. Estructura
```
juegos/
├── index.html              Portada web (enlaza a los dos juegos; no es una app)
├── privacidad.html         Política de privacidad (ES/EN), obligatoria en las tiendas
├── sw.js                   Modo sin conexión e instalación de las apps
├── comun/                  Código compartido por los dos juegos
│   ├── base.css            Diseño común
│   ├── nucleo.js           Fechas, azar determinista, almacenamiento, avisos, ventanas, ajustes, instalación
│   ├── idioma.js           Sistema de idiomas: J.t(), J.tn(), carga de idiomas, selector
│   ├── sonido.js           Efectos y música generados con Web Audio
│   ├── guia.js             Ayuda cuando el jugador se queda quieto
│   ├── racha.js            Rachas, estadísticas, logros y mensajes
│   └── compartir.js        Texto con emojis + enlace + compartir/copiar
├── idiomas/
│   ├── es/letro.js         Palabras, conceptos, pistas y teclado de LETRO en español
│   ├── en/letro.js         LETRO en inglés (contenido original para angloparlantes)
│   └── en/textos.js        Traducción de toda la interfaz al inglés
├── letro/                  App LETRO: index.html, letro.js, letro.css, manifest.webmanifest, iconos/
├── tonos/                  App TONOS: index.html, tonos.js, tonos.css, manifest.webmanifest, iconos/
├── herramientas/
│   ├── revisar-idiomas.js  Comprueba que cada idioma tenga todos los textos
│   └── preparar-web.py     Genera la copia para publicar (sellos de versión y caché)
├── tienda/                 Material de las tiendas por juego: fichas, iconos, gráficos, capturas
└── PUBLICAR.md             Guía paso a paso para Google Play (y Apple/Windows)
```

## 2.1 Idiomas (español e inglés; preparado para más)
- El idioma se elige en ⚙️ Ajustes de cada juego o en la portada. La primera vez se usa el del dispositivo.
- **Toda** la interfaz está traducida: menús, ayudas, globos de guía, logros, mensajes, privacidad…
- **LETRO tiene contenido propio en cada idioma.** No es una traducción: son palabras, conceptos y pistas pensados
  para esa cultura. Cada idioma tiene su propia racha y su palabra del día.
- **TONOS** comparte el reto diario en todos los idiomas, así que la racha es la misma.
- **Añadir un idioma (p. ej. francés):**
  1. Añade `fr` a la lista `IDIOMAS` de `comun/idioma.js`: nombre, bandera, locale y hora de cambio de día.
  2. Genera la plantilla de textos: `node herramientas/revisar-idiomas.js fr --plantilla`.
     Tradúcela en `idiomas/fr/textos.js`.
  3. Crea `idiomas/fr/letro.js` (copia la estructura de `idiomas/en/letro.js`): palabras de 5 letras,
     conceptos, pistas ampliadas, teclado y alfabeto. Si el idioma tiene letras propias, como la Ñ, añádelas en `conservar`.
  4. Comprueba que no falte nada: `node herramientas/revisar-idiomas.js`.
  5. Añade `./idiomas/fr/...` a la lista `PRECARGA` de `sw.js`, para que funcione sin conexión.

## 3. LETRO
- Palabra real de 5 letras en 6 intentos. Se puede escribir cualquier combinación de 5 letras.
- Colores: 🟩 posición correcta, 🟨 está en otra posición, ⬛ no está. Las letras repetidas se evalúan bien.
- No hacen falta tildes. La Ñ es una letra propia.
- **Letras repetidas:** si una letra (verde o amarilla) aparece 2 o más veces en la palabra, su casilla muestra
  un puntito por cada aparición: ● verde = ya colocada en este intento, ● amarillo = falta por colocar.
  La tecla muestra «×2» (o ×3).
- **🧠 Concepto:** acertijo lateral, verdadero y difícil. Se ve desde el principio.
- **💡 Pista:** se desbloquea por intentos (`desbloqueoPistas: [1, 3]`):
  1. Concepto ampliado, más claro.
  2. Una letra que el jugador aún no tiene en verde.
- Usar pistas no rompe la racha, pero se ve al compartir. Ganar sin pistas da el logro «Mente pura».

## 4. TONOS
- Secuencia secreta con 6 colores: Rojo, Naranja, Amarillo, Verde, Azul y Morado.
- Para reordenar: toca dos piezas o arrastra una sobre otra.
- Solo se marcan con ✓ las posiciones correctas (Opción B). 8 intentos.
- **Chocolateo inicial:** al abrir una partida sin empezar, al pedir una nueva secuencia o al cambiar de nivel, las piezas se barajan saltando durante ~1,5 s. Así se entiende que hay que moverlas.
- La fila **«Secuencia secreta»** de arriba muestra 6 «?» que se destapan al acertar cada posición.
- Mientras no hay intentos, se ven instrucciones visuales en 3 pasos.
- **Nivel 🔥 Experto** (selector bajo las pestañas): solo dice **cuántas** piezas están en su sitio, nunca cuáles.
  Tiene 12 intentos, su propio reto diario y su propia racha. Al compartir solo muestra el número de aciertos.
  Simulación: razonando a la perfección hacen falta unos 6 intentos de media (máximo 10).
- **Aspecto de las piezas** (en ⚙️ Ajustes): botellas de refresco (por defecto), pelotas, gatitos o piruletas.
  Para añadir otro, agrega una entrada a `ASPECTOS` en `tonos.js`. Es un SVG coloreado con `var(--c)`.

## 5. Común a los dos juegos
- **Diario:** el mismo reto para todos. Cambia a medianoche hora de España. En Ajustes se puede elegir la medianoche del dispositivo.
- **Práctica:** retos ilimitados que no afectan a la racha.
- **Rachas y estadísticas:** racha actual y máxima, % de victorias, distribución de intentos, últimos 7 días y logros.
- **Sonido:** cada acción tiene su efecto: tecla, revelado, acierto, error, victoria, intercambio… Además suena música suave de fondo.
  Se silencia con 🎵 en la cabecera o en Ajustes. Todo se sintetiza en el navegador, sin archivos.
- **Guía:** tras 5 segundos sin tocar nada, lo que conviene hacer se resalta, vibra y suena, y aparece un mensaje.
  En LETRO el mensaje se escribe sobre la línea de estado, así nunca tapa el tablero ni el teclado.
  En TONOS aparece un globo en una zona libre y una mano 👆 enseña cómo intercambiar. Se puede desactivar en Ajustes.
- **Compartir:** el texto incluye el enlace del juego cuando está publicado en una web.
  ```
  LETRO #718 3/6
  🧠 Sin pistas
  ⬛⬛⬛🟨⬛
  🟩🟩🟩🟩🟩
  🔥 Racha: 4
  Juega aquí 👉 https://alonsoaguayo.github.io/demo-sites/retos/letro/
  ```
  Para la app de Android, define la dirección pública antes de `nucleo.js`:
  `<script>window.JUEGOS_CONFIG = { urlPublica: 'https://alonsoaguayo.github.io/demo-sites/retos' }</script>`

## 6. Publicar cambios en la web
```bash
python3 herramientas/preparar-web.py /ruta/a/demo-sites/retos
```
Después, sube la carpeta `retos/` del repositorio `alonsoaguayo/demo-sites` a la rama `main`.
GitHub Pages lo publica en uno o dos minutos, y las apps instaladas reciben la versión nueva solas.

## 7. Tiendas de aplicaciones
Lee **[PUBLICAR.md](PUBLICAR.md)**. Explica Google Play paso a paso, con costes y requisitos, y el material preparado para Apple y Windows.
Si prefieres compilar tú la app nativa con **Capacitor** en lugar de PWABuilder:
```bash
mkdir app-letro && cd app-letro
npm init -y
npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor/share
```
```bash
python3 ../juegos/herramientas/preparar-web.py www
npx cap init "LETRO" com.tunombre.letro --web-dir=www
npx cap add android
npx cap sync android
npx cap open android
```
En la configuración de Capacitor, haz que la app arranque en `letro/index.html?origen=app`. El sufijo
`?origen=app` oculta el botón de la portada.
