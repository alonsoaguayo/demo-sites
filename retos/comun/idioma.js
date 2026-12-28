/* ==========================================================================
   IDIOMAS — traducción de toda la interfaz y carga del contenido por idioma
   --------------------------------------------------------------------------
   El español es el idioma "fuente": los textos se escriben en español en el
   código y se traducen con:
       Juegos.t('Faltan letras')                       → "Not enough letters"
       Juegos.t('Reto #{n}', { n: 718 })               → "Puzzle #718"
       Juegos.tn(3, '{n} intento', '{n} intentos')     → "3 attempts"
   Cada idioma tiene su carpeta en /idiomas/<código>/ con:
       textos.js  →  Juegos.registrarTextos('en', { 'texto en español': 'translation', ... })
       letro.js   →  Juegos.registrarLetro('en', { palabras, pistas, teclado, ... })

   AÑADIR UN IDIOMA NUEVO (p. ej. francés):
     1. Añadir su entrada en IDIOMAS (abajo).
     2. Crear idiomas/fr/textos.js (traducir todas las claves de idiomas/en/textos.js).
     3. Crear idiomas/fr/letro.js con sus palabras, pistas y teclado.
     4. Ejecutar: node herramientas/revisar-idiomas.js  (avisa de lo que falte).
   Requiere: nucleo.js
   ========================================================================== */
(function (global) {
  'use strict';
  const J = global.Juegos;

  // Carpeta raíz del sitio, deducida de la ruta de este archivo (funciona con file:// y en la web)
  const actual = document.currentScript && document.currentScript.src;
  const RAIZ = actual ? actual.replace(/comun\/idioma\.js(\?.*)?$/, '') : '';
  const VERSION = (actual && (actual.match(/\?v=[^&]+/) || [''])[0]) || '';

  /** Idiomas disponibles. `zona`: cambio de día por defecto del reto diario. */
  const IDIOMAS = {
    es: { nombre: 'Español', bandera: '🇪🇸', locale: 'es-ES', zona: 'Europe/Madrid' },
    en: { nombre: 'English', bandera: '🇬🇧', locale: 'en-US', zona: 'local' },
  };
  const FUENTE = 'es';
  const CLAVE = 'juegos:idioma';

  function detectar() {
    const guardado = J.almacen.leer(CLAVE, null);
    if (guardado && IDIOMAS[guardado]) return guardado;
    const preferidos = navigator.languages || [navigator.language || FUENTE];
    for (const l of preferidos) {
      const c = String(l).toLowerCase().split('-')[0];
      if (IDIOMAS[c]) return c;
    }
    return FUENTE;
  }

  const codigo = detectar();
  const info = IDIOMAS[codigo];
  document.documentElement.lang = codigo;

  // Si el jugador nunca eligió cuándo cambia el día, se usa el valor del idioma
  if (!('zonaHoraria' in J.almacen.leer('juegos:config', {})) && !(global.JUEGOS_CONFIG || {}).zonaHoraria) {
    J.config.zonaHoraria = info.zona;
  }

  J.TEXTOS = J.TEXTOS || {};
  J.registrarTextos = (c, textos) => (J.TEXTOS[c] = Object.assign(J.TEXTOS[c] || {}, textos));
  J.LETRO_IDIOMAS = J.LETRO_IDIOMAS || {};
  J.registrarLetro = (c, datos) => (J.LETRO_IDIOMAS[c] = datos);

  const faltan = new Set(); // claves sin traducir detectadas en uso (ayuda para traductores)
  const reglas = (() => {
    try {
      return new Intl.PluralRules(info.locale);
    } catch (e) {
      return { select: (n) => (n === 1 ? 'one' : 'other') };
    }
  })();

  function interpolar(texto, vars) {
    if (!vars) return texto;
    return texto.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
  }

  /** Traduce un texto escrito en español. */
  J.t = function (texto, vars) {
    let r = texto;
    if (codigo !== FUENTE) {
      const d = J.TEXTOS[codigo] || {};
      if (texto in d) r = d[texto];
      else faltan.add(texto);
    }
    return interpolar(r, vars);
  };

  /** Traduce con singular/plural según el número (usa las reglas de cada idioma). */
  J.tn = function (n, uno, varios, vars) {
    const v = Object.assign({ n }, vars);
    if (codigo === FUENTE) return interpolar(n === 1 ? uno : varios, v);
    const entrada = (J.TEXTOS[codigo] || {})[`${uno}|${varios}`];
    if (!entrada) {
      faltan.add(`${uno}|${varios}`);
      return interpolar(n === 1 ? uno : varios, v);
    }
    const cat = reglas.select(n);
    return interpolar(entrada[cat] || entrada.other, v);
  };

  /** Carga los archivos de idioma pedidos ('textos', 'letro'…) y resuelve al terminar. */
  function cargarScript(ruta) {
    return new Promise((ok) => {
      const s = document.createElement('script');
      s.src = RAIZ + ruta + VERSION;
      s.onload = ok;
      s.onerror = () => {
        console.warn('No se pudo cargar', ruta);
        ok();
      };
      document.head.appendChild(s);
    });
  }

  // App instalable y sin conexión: registra el service worker (solo funciona en https)
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && RAIZ) {
    const sw = navigator.serviceWorker;
    const teniaVersion = !!sw.controller;
    let registro = null;
    let hayNueva = false;
    let revisado = Date.now();
    addEventListener('load', () => sw.register(RAIZ + 'sw.js').then((r) => (registro = r)).catch(() => {}));
    // Versión nueva lista: se recarga al dejar el juego en segundo plano, nunca a mitad de una jugada
    sw.addEventListener('controllerchange', () => {
      if (!teniaVersion) return; // primera visita: ya está al día
      hayNueva = true;
      if (document.hidden) location.reload();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (hayNueva) location.reload();
      } else if (registro && Date.now() - revisado > 15 * 60 * 1000) {
        revisado = Date.now();
        registro.update().catch(() => {}); // la app puede seguir abierta varios días
      }
    });
  }

  J.idioma = {
    codigo,
    info,
    lista: IDIOMAS,
    raiz: RAIZ,
    faltan,
    cargar(partes = []) {
      const rutas = partes
        .filter((p) => !(p === 'textos' && codigo === FUENTE)) // el español no necesita traducción
        .map((p) => `idiomas/${codigo}/${p}.js`);
      return Promise.all(rutas.map(cargarScript)).then(() => {
        // Título y descripción de la página traducidos
        const titulo = document.querySelector('meta[name="titulo-es"]');
        if (titulo) document.title = J.t(titulo.content);
        const desc = document.querySelector('meta[name="description"]');
        if (desc) desc.content = J.t(desc.content);
      });
    },
    cambiar(nuevo) {
      if (!IDIOMAS[nuevo] || nuevo === codigo) return;
      J.almacen.guardar(CLAVE, nuevo);
      location.reload();
    },
    /** Traduce los elementos marcados con data-t (su contenido en español es la clave). */
    traducirDOM(raiz = document) {
      raiz.querySelectorAll('[data-t]').forEach((el) => {
        const clave = el.getAttribute('data-t') || el.innerHTML.trim();
        el.setAttribute('data-t', clave);
        el.innerHTML = J.t(clave);
      });
    },
    /** Selector de idioma (HTML) para Ajustes y la portada. */
    htmlSelector(id = 'aj-idioma') {
      return `<select id="${id}" aria-label="Language / Idioma">${Object.entries(IDIOMAS)
        .map(([c, i]) => `<option value="${c}" ${c === codigo ? 'selected' : ''}>${i.bandera} ${i.nombre}</option>`)
        .join('')}</select>`;
    },
  };
})(window);
