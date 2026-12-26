# Cómo publicar LETRO y TONOS

LETRO y TONOS son **dos apps independientes**. Cada una tiene su nombre, su icono, su manifiesto, su ficha y su paquete.

| Dónde | Estado | Coste |
|---|---|---|
| **Web** (cualquier móvil o PC con navegador) | ✅ Publicado | 0 € |
| **Instalable sin tienda** (Android, iPhone, Windows, Mac) | ✅ Listo: ⚙️ Ajustes › «📲 Instalar» | 0 € |
| **Google Play** (Android) | 🟡 Todo preparado; falta tu cuenta | 25 USD, una sola vez (sirve para las dos apps) |
| **Microsoft Store** (PCs con Windows) | 🟡 Opcional, mismo método que Android | Registro gratuito para particulares (compruébalo al registrarte) |
| **App Store** (iPhone, iPad, Mac) | ⏸️ Material listo, **no se publica por ahora** | 99 USD al año + un Mac para firmar |

Enlaces públicos:
- LETRO: https://alonsoaguayo.github.io/demo-sites/retos/letro/
- TONOS: https://alonsoaguayo.github.io/demo-sites/retos/tonos/
- Política de privacidad: https://alonsoaguayo.github.io/demo-sites/retos/privacidad.html

---

## 1. Google Play (Android), paso a paso

### 1.1 Crear la cuenta de desarrollador (una vez)
1. Entra en https://play.google.com/console y crea una cuenta **personal**. Se paga una vez: 25 USD.
2. Google verifica tu identidad (documento y teléfono). Puede tardar unos días.
3. ⚠️ **Requisito para cuentas personales nuevas:** antes de publicar para todo el mundo, cada app debe pasar una
   **prueba cerrada con al menos 12 personas durante 14 días seguidos**. Sirven amigos y familiares con Android:
   tú les envías el enlace de la prueba. Este es el paso que más tiempo lleva, así que conviene empezar pronto.

### 1.2 Generar el paquete de cada app (gratis, desde el navegador)
Se usa **PWABuilder** (de Microsoft, gratuito). Convierte la web en una app de Android sin instalar nada.
1. Abre https://www.pwabuilder.com
2. Pega la dirección del juego, por ejemplo `https://alonsoaguayo.github.io/demo-sites/retos/letro/`, y pulsa *Start*.
3. Pulsa *Package for stores* › **Android** › *Generate Package*. Usa estas opciones:
   - **Package ID:** un identificador único que **no se puede cambiar nunca**, por ejemplo `com.tunombre.letro`
     (y `com.tunombre.tonos` para TONOS).
   - **App name:** `LETRO` (o `TONOS`).
   - **Signing key:** *Create new*.
4. Descarga el ZIP. Dentro encontrarás:
   - `*.aab`: el archivo que se sube a Google Play.
   - `signing.keystore` y la contraseña: 🔐 **guárdalos en un lugar seguro y con copia de seguridad.**
     Sin ellos no podrás actualizar la app nunca más.
   - `assetlinks.json`: lo necesita la web (siguiente paso).
5. Repite los pasos para TONOS.

### 1.3 Vincular la web con las apps (para que se abran sin barra del navegador)
Android comprueba que la app y la web son del mismo dueño. Lo hace leyendo un archivo en la raíz del dominio:
`https://alonsoaguayo.github.io/.well-known/assetlinks.json`
Esa raíz corresponde a un repositorio de GitHub llamado **`alonsoaguayo.github.io`**. Cuando tengas los dos
`assetlinks.json`, Claude puede crear ese archivo uniendo las dos apps. Solo hay que crear ese repositorio.
Si no se hace, la app funciona, pero muestra una barra con la dirección web arriba.

### 1.4 Crear cada app en Play Console
Para cada juego: *Crear aplicación* › nombre, idioma predeterminado español, *Juego*, *Gratis*.
Después rellena estos apartados:
- **Ficha de Play Store:** textos de `tienda/<juego>/ficha.md`. Añade la traducción al inglés como
  segundo idioma. Gráficos: `icono-512-google-play.png`, `grafico-destacado-*.png` y capturas
  `capturas/*-android-*.png` (sube las `es-` a la ficha en español y las `en-` a la inglesa).
- **Política de privacidad:** la URL de arriba.
- **Seguridad de los datos:** «Esta app no recoge ni comparte datos de usuario».
- **Clasificación de contenido:** responde el cuestionario (no hay violencia, ni apuestas, ni chat, ni compras).
  Resultado esperado: *Para todos* / PEGI 3.
- **Público objetivo:** si incluyes menores de 13 años, Google aplica la política de Familias. Los juegos ya la
  cumplen (no tienen anuncios ni recogen datos), pero la revisión es más estricta. Lo más sencillo es elegir 13+.
- **Anuncios:** «No contiene anuncios» (mientras no se añadan).
- **Prueba cerrada:** sube el `.aab`, añade los 12 testers y espera 14 días. Después, solicita el acceso a **Producción**.

### 1.5 Actualizar en el futuro
- **Cambios en el juego (textos, palabras, diseño…):** basta con publicar la web. Las apps cargan la versión nueva
  solas, sin volver a pasar por Google Play.
- **Cambios en el nombre, el icono o los permisos:** hay que generar un paquete nuevo en PWABuilder con **la misma
  clave** y subirlo como actualización.

---

## 2. Microsoft Store (Windows), opcional
En PWABuilder, *Package for stores* › **Windows**. Se sube en https://partner.microsoft.com.
Usa los mismos textos e iconos.

## 3. App Store (Apple): preparado, pendiente
No se publica por ahora: hace falta un Mac con Xcode para firmar y la cuota anual de 99 USD.
Está todo listo para cuando llegue el momento:
- Iconos de 1024×1024: `tienda/<juego>/icono-1024-app-store.png`
- Capturas de iPhone 6,7″/6,9″ (1290×2796): `tienda/<juego>/capturas/*-ios-*.png`
- Textos con nombre, subtítulo, palabras clave y descripción, en español e inglés: `tienda/<juego>/ficha.md`
- Paquete: PWABuilder › **iOS** genera el proyecto de Xcode (o Capacitor, ver README).
- ⚠️ Apple rechaza a veces apps que son «solo una web». A favor de estas: funcionan sin conexión, tienen sonido,
  vibración, se pueden compartir y no tienen enlaces externos.

---

## 4. Ganar dinero (pendiente de decidir)
Ahora mismo los juegos son gratis y sin anuncios. Si se añade publicidad o compras, habrá que:
- integrar el sistema elegido (AdMob, compras dentro de la app…);
- actualizar la política de privacidad y la sección «Seguridad de los datos» de Google Play;
- marcar «Contiene anuncios» en la ficha.
