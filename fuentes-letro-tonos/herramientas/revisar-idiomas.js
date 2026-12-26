#!/usr/bin/env node
/* ==========================================================================
   Revisa que cada idioma tenga traducidos TODOS los textos del juego.
   Uso:   node herramientas/revisar-idiomas.js            (resumen)
          node herramientas/revisar-idiomas.js fr --plantilla   (genera una
          plantilla con las claves que faltan para empezar un idioma nuevo)
   Busca en el código:
     - J.t('…') y J.tn(n, '…', '…')
     - elementos HTML con el atributo data-t
     - textos indirectos: títulos/descripciones de logros, mensajes de racha,
       nombres de colores y aspectos, etc. (campos listados en CAMPOS)
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const RAIZ = path.join(__dirname, '..');

const ARCHIVOS = [
  'comun/nucleo.js', 'comun/racha.js', 'comun/compartir.js', 'comun/sonido.js',
  'letro/letro.js', 'tonos/tonos.js', 'tonos/index.html', 'letro/index.html', 'index.html', 'privacidad.html',
];
// Campos de objetos cuyo valor es un texto que se traduce al mostrarse
const CAMPOS = ['titulo', 'desc', 'nombre', 'plural', 'textoPractica', 'textoExito', 'notaLetras'];
// Valores de esos campos que NO son texto visible (nombres propios de juegos, etc.)
const IGNORAR = new Set(['LETRO', 'TONOS', 'LETRO 3/6']);

const desescapar = (s) => s.replace(/\\'/g, "'").replace(/\\\\/g, '\\');
const claves = new Map(); // clave -> archivo
function anadir(k, archivo) {
  if (k && !claves.has(k)) claves.set(k, archivo);
}

for (const rel of ARCHIVOS) {
  const ruta = path.join(RAIZ, rel);
  if (!fs.existsSync(ruta)) continue;
  const s = fs.readFileSync(ruta, 'utf8');
  for (const m of s.matchAll(/J\.t\('((?:[^'\\]|\\.)*)'/g)) anadir(desescapar(m[1]), rel);
  for (const m of s.matchAll(/J\.tn\([^,]+,\s*'((?:[^'\\]|\\.)*)',\s*'((?:[^'\\]|\\.)*)'/g)) anadir(`${desescapar(m[1])}|${desescapar(m[2])}`, rel);
  for (const m of s.matchAll(/<(\w+)[^>]*\sdata-t(?:="([^"]*)")?(?=[\s>])[^>]*>([\s\S]*?)<\/\1>/g)) anadir((m[2] || m[3]).trim(), rel);
  for (const m of s.matchAll(new RegExp(`\\b(${CAMPOS.join('|')}):\\s*'((?:[^'\\\\]|\\\\.)*)'`, 'g'))) {
    const v = desescapar(m[2]);
    // Los identificadores en minúsculas (p. ej. 'tonos-v1') no son texto, salvo el campo 'plural'
    if (!IGNORAR.has(v) && /[a-záéíóúñ]/i.test(v) && (m[1] === 'plural' || !/^[a-z0-9-]+$/.test(v))) anadir(v, rel);
  }
  // Mensajes de racha.js (listas de frases)
  if (rel === 'comun/racha.js') {
    const bloque = s.slice(s.indexOf('Racha.MENSAJES = {'), s.indexOf('};', s.indexOf('Racha.MENSAJES = {')));
    for (const m of bloque.matchAll(/'((?:[^'\\]|\\.)*)'/g)) anadir(desescapar(m[1]), rel);
  }
  // Nombres de color de letro.js
  if (rel === 'letro/letro.js') {
    const m = s.match(/NOMBRES_COLOR = \{([^}]*)\}/);
    if (m) for (const x of m[1].matchAll(/'([^']*)'/g)) anadir(x[1], rel);
  }
}
// Nombres de los colores de TONOS (en tonos/index.html: nombre: 'Rojo', ...)
// y meta "titulo-es" / description de cada página
for (const rel of ['index.html', 'letro/index.html', 'tonos/index.html', 'privacidad.html']) {
  const ruta = path.join(RAIZ, rel);
  if (!fs.existsSync(ruta)) continue;
  const s = fs.readFileSync(ruta, 'utf8');
  for (const m of s.matchAll(/<meta name="(?:titulo-es|description)" content="([^"]*)"/g)) anadir(m[1], rel);
}

// Idiomas existentes
global.window = global;
global.Juegos = { TEXTOS: {}, registrarTextos: (c, t) => (global.Juegos.TEXTOS[c] = t), registrarLetro() {} };
const carpeta = path.join(RAIZ, 'idiomas');
const idiomas = fs.readdirSync(carpeta).filter((d) => fs.statSync(path.join(carpeta, d)).isDirectory());
const pedido = process.argv[2];
let total = 0;
for (const c of idiomas) {
  if (c === 'es') continue;
  const f = path.join(carpeta, c, 'textos.js');
  if (fs.existsSync(f)) require(f);
  const t = Juegos.TEXTOS[c] || {};
  const faltan = [...claves.keys()].filter((k) => !(k in t));
  const sobran = Object.keys(t).filter((k) => !claves.has(k));
  const problemas = Object.entries(t).filter(([k, v]) => {
    // Las variables {x} del español deben aparecer también en la traducción
    const vars = (x) => (String(x).match(/\{\w+\}/g) || []).sort().join();
    if (typeof v === 'object') return Object.values(v).some((f) => vars(f).replace('{n}', '') !== vars(k.split('|')[1]).replace('{n}', ''));
    return vars(v) !== vars(k);
  });
  total += faltan.length;
  console.log(`\n[${c}] ${claves.size - faltan.length}/${claves.size} textos traducidos`);
  faltan.forEach((k) => console.log(`  FALTA: ${k}   (${claves.get(k)})`));
  sobran.forEach((k) => console.log(`  (sin uso) ${k}`));
  problemas.forEach(([k]) => console.log(`  VARIABLES DISTINTAS: ${k}`));
  if (!fs.existsSync(path.join(carpeta, c, 'letro.js'))) console.log('  FALTA idiomas/' + c + '/letro.js (palabras y pistas de LETRO)');
}
if (pedido && process.argv.includes('--plantilla')) {
  const t = Juegos.TEXTOS[pedido] || {};
  const lineas = [...claves.keys()]
    .filter((k) => !(k in t))
    .map((k) => (k.includes('|') ? `  ${JSON.stringify(k)}: { one: '', other: '' },` : `  ${JSON.stringify(k)}: '',`));
  console.log(`\n// Plantilla para idiomas/${pedido}/textos.js\nJuegos.registrarTextos('${pedido}', {\n${lineas.join('\n')}\n});`);
}
process.exitCode = total ? 1 : 0;
