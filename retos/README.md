# Retos diarios: LETRO · TONOS · Módulos para coros

Juegos diarios en español, hechos con HTML, CSS y JavaScript puro.
No usan servidor, base de datos, APIs de pago, librerías ni fuentes externas.
Todo se guarda en `localStorage`, en el propio dispositivo.

## 1. Cómo ejecutarlo

**Opción rápida:** abre `index.html` con doble clic. Funciona con `file://` porque no hay módulos ES ni peticiones de red.

**Opción recomendada (para probar desde el móvil en tu red):**

```bash
cd juegos
python3 -m http.server 8080
```

Después abre `http://localhost:8080`, o `http://IP-de-tu-PC:8080` desde el móvil.

## 2. Estructura

```
juegos/
├── index.html              Portada con todos los juegos, rachas y retos pendientes
├── comun/                  Código reutilizable (se usa en todos los juegos)
│   ├── base.css            Diseño común: colores, botones, ventanas, estadísticas
│   ├── nucleo.js           Fechas por zona horaria, azar determinista, almacenamiento,
│   │                       avisos, ventanas, confeti, vibración y sonido (Web Audio)
│   ├── racha.js            Componente de rachas, estadísticas, logros y mensajes
│   └── compartir.js        Generador de resultados con emojis + compartir/copiar
├── letro/
│   ├── index.html          LETRO
│   ├── letro.js            Motor (Juegos.iniciarLetro), configurable para variantes
│   ├── letro.css
│   ├── palabras.js         548 palabras objetivo + vocabulario musical
│   └── pistas.js           Concepto y concepto ampliado de cada palabra
├── tonos/
│   ├── index.html          TONOS
│   ├── tonos.js            Motor de "descubre el orden" (Juegos.iniciarOrden)
│   └── tonos.css
└── coros/                  Módulos para GESTIÓN DE COROS
    ├── armonia.html        Mini-reto diario: formación secreta de las 6 voces (con sonido)
    ├── letro-coral.html    LETRO con vocabulario musical (racha independiente)
    └── diario-ensayo.html  Racha de práctica diaria + logros + compartir
```

## 3. Reglas implementadas

### LETRO
- Palabra real de 5 letras. El jugador puede escribir cualquier combinación de 5 letras.
- 6 intentos. Colores: 🟩 posición correcta, 🟨 está en otra posición, ⬛ no está.
  Las letras repetidas se evalúan bien: primero los verdes y luego los amarillos con las letras que quedan.
- El teclado (en pantalla y físico) se colorea con el mejor estado de cada letra.
- No hace falta escribir tildes (`Á` cuenta como `A`). La `Ñ` es una letra propia.
- Al acertar: la fila salta, cae confeti, el móvil vibra y aparece el resultado con el número de intentos.

#### Concepto y pistas (LETRO)
- **🧠 Concepto:** se ve desde el principio. Es una frase ingeniosa y verdadera que describe la palabra sin nombrarla, para que pienses antes del primer intento.
- **💡 Botón Pista:** es una escalera de pistas:
  1. Tras **1 intento**: un *concepto ampliado*, más concreto y al estilo de un crucigrama.
  2. Tras **3 intentos**: una **letra** que aún no tienes en verde, con su posición. La tecla se resalta en el teclado.
- Usar pistas no rompe la racha, pero aparece al compartir (`🧠 Sin pistas` o `💡 Pistas: 1/2`). Ganar sin pistas desbloquea el logro **Mente pura**.
- Los textos están en `letro/pistas.js` (`PALABRA: [concepto, ampliado]`). Solo salen como solución las palabras que tienen pistas.
- Los umbrales de desbloqueo se configuran con `desbloqueoPistas: [1, 3]` en `iniciarLetro`.

### TONOS
- Secuencia oculta con 6 colores distintos: Rojo, Naranja, Amarillo, Verde, Azul y Morado.
- Para reordenar: arrastra una pieza sobre otra, o toca dos piezas para intercambiarlas.
- Feedback de la **Opción B**: solo se marcan con ✓ las posiciones correctas. Las incorrectas no dan ninguna pista.
- 8 intentos. Simulé un jugador que razona bien y resuelve casi siempre en 3–5 intentos (nunca más de 6), así que 8 deja margen para errores sin regalar la partida.

### Común
- **Diario:** el mismo reto para todos ese día. Cambia a medianoche **hora de España** por defecto. En ⚙️ Ajustes se puede elegir la medianoche del dispositivo.
  Para cambiar el valor por defecto, define antes de `nucleo.js`:
  `<script>window.JUEGOS_CONFIG = { zonaHoraria: 'America/Mexico_City' }</script>`
- **Práctica:** retos ilimitados. No afectan a la racha.
- **Racha actual y máxima**, % de victorias, distribución de intentos, últimos 7 días y logros.
- La partida del día se guarda en cada jugada. Si recargas, sigue donde estabas y no se puede repetir el reto.
- Si el día cambia con la app abierta, el nuevo reto se carga solo.

### Resultado compartible
```
LETRO #718 3/6
⬛⬛⬛🟨⬛
⬛🟨⬛⬛⬛
🟩🟩🟩🟩🟩
🔥 Racha: 4
```
```
TONOS #718
Resuelto en 3 intentos
⚪⚪🟢⚪⚪⚪
🟢⚪🟢⚪⚪🟢
🟢🟢🟢🟢🟢🟢
🔥 Racha: 4
```
El texto de TONOS nunca muestra los colores, para no desvelar la solución del día.
En móvil se abre el menú nativo para compartir (WhatsApp, Telegram…). En escritorio el texto se copia al portapapeles.

## 4. Módulos para GESTIÓN DE COROS

### Racha reutilizable (`comun/racha.js`)
```html
<script src="comun/nucleo.js"></script>
<script src="comun/racha.js"></script>
<script>
  const racha = new Juegos.Racha('coro:ensayo:usuario123');   // una clave por persona/coro
  const hoy = Juegos.fecha.hoy();

  // Marcar "hoy he practicado / asistido":
  const { nuevosLogros } = racha.registrar(hoy, { ganado: true });

  // Mostrarla en cualquier pantalla:
  contenedor.innerHTML = racha.htmlCifras(hoy) + racha.htmlSemana(hoy) + racha.htmlLogros();

  // Mensajes motivadores en español:
  Juegos.Racha.mensajeRacha(racha.datos.actual);   // "🔥 5 días seguidos. ¡Sigue así!"
  Juegos.Racha.fraseDelDia(hoy);                   // "Lo que se practica, se afina."
</script>
```
Puedes pasar logros propios con `new Juegos.Racha(clave, { logros: [...] })`. Hay un ejemplo en `coros/diario-ensayo.html`.

### Compartir genérico (`comun/compartir.js`)
```js
const texto = Juegos.Compartir.texto({
  titulo: '🎵 Coro Santa Cecilia',
  lineas: ['Asistencia de la semana'],
  filas: [['g','g','p','g','g','null','g']],
  mapa: Juegos.Compartir.MAPAS.habito,     // g→🟩  p→🟥  null→⬛
  pie: '¡Nos vemos el jueves!',
});
Juegos.Compartir.compartir(texto);         // menú nativo, plugin de Capacitor o portapapeles
```

### Mini-retos con los motores
- `Juegos.iniciarOrden({...})` acepta cualquier conjunto de piezas: voces, notas, secciones u obras.
  Cada pieza admite `etiqueta` y `frecuencia`, y con `forma: 'disco'` se muestran como círculos.
  Con `sonido: true`, cada pieza suena al tocarla.
- `Juegos.iniciarLetro({...})` acepta cualquier lista de palabras. Por ejemplo: obras del repertorio o términos musicales.

Usa un `prefijo` distinto en cada variante para que tenga su propia racha y sus propias estadísticas.

## 5. Añadir o cambiar palabras
Edita `letro/palabras.js`. Escribe en mayúsculas y sin tildes. Las palabras que no tengan 5 letras se descartan solas.
⚠️ Si cambias la lista, cambia también la palabra de cada día. Cuando el juego ya esté publicado, añade palabras al final y no reordenes las que ya hay.

## 6. Empaquetar para Android con Capacitor

Necesitas Node.js y Android Studio, ambos gratuitos.

```bash
mkdir app-retos && cd app-retos
npm init -y
npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor/share
```
```bash
mkdir www && cp -r ../juegos/* www/
npx cap init "Retos" com.tunombre.retos --web-dir=www
npx cap add android
npx cap sync android
npx cap open android
```

Desde Android Studio, prueba la app con ▶ en un emulador o en tu móvil. Para Google Play, genera el archivo `.aab` en **Build › Generate Signed App Bundle**.

- `@capacitor/share` es opcional. Si está instalado, el botón Compartir abre el menú nativo de Android. `compartir.js` lo detecta solo.
- `localStorage` se conserva entre sesiones dentro de la app.
- Cada vez que cambies archivos en `juegos/`, vuelve a copiarlos a `www/` y ejecuta `npx cap sync android`.
- Ten en cuenta que todo el desarrollo es gratuito, pero **Google Play cobra una cuota única de registro como desarrollador (25 USD)** para publicar. Es el único coste y no depende de este proyecto.

Cordova sigue un proceso parecido: `cordova create`, copia los archivos a `www/`, y después `cordova platform add android` y `cordova build android`.
