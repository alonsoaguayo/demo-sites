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
├── index.html          Portada: rachas y retos pendientes de hoy
├── comun/              Código reutilizable
│   ├── base.css        Diseño común
│   ├── nucleo.js       Fechas por zona horaria, azar determinista, almacenamiento,
│   │                   avisos, ventanas, ajustes, confeti y vibración
│   ├── sonido.js       Efectos y música generados con Web Audio
│   ├── guia.js         Ayuda cuando el jugador se queda quieto
│   ├── racha.js        Rachas, estadísticas, logros y mensajes
│   └── compartir.js    Texto con emojis + enlace + compartir/copiar
├── letro/              index.html, letro.js, letro.css,
│                       palabras.js (548 palabras), pistas.js (concepto y concepto ampliado)
└── tonos/              index.html, tonos.js, tonos.css
```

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
Los archivos de esta carpeta se copian en `retos/` del repositorio `alonsoaguayo/demo-sites`, rama `main`.
GitHub Pages los publica en uno o dos minutos.

## 7. Empaquetar para Android con Capacitor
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
En Android Studio, genera el archivo `.aab` en **Build › Generate Signed App Bundle**.
`@capacitor/share` abre el menú nativo para compartir; `compartir.js` lo detecta solo.
Publicar en Google Play requiere una **cuota única de 25 USD** como desarrollador. Es el único coste.
