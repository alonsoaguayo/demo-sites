/* ==========================================================================
   NÚCLEO COMÚN — utilidades compartidas por todos los juegos
   Sin dependencias, sin módulos ES (para que funcione abriendo el HTML
   directamente con file:// y dentro de Capacitor/Cordova).
   Todo se publica en el espacio de nombres global `Juegos`.
   ========================================================================== */
(function (global) {
  'use strict';

  const J = (global.Juegos = global.Juegos || {});

  /* ------------------------------------------------------------------------
     Almacenamiento (localStorage con tolerancia a errores)
     ------------------------------------------------------------------------ */
  J.almacen = {
    leer(clave, porDefecto) {
      try {
        const v = localStorage.getItem(clave);
        return v === null ? porDefecto : JSON.parse(v);
      } catch (e) {
        return porDefecto;
      }
    },
    guardar(clave, valor) {
      try {
        localStorage.setItem(clave, JSON.stringify(valor));
      } catch (e) {
        /* almacenamiento lleno o bloqueado: el juego sigue funcionando */
      }
    },
    borrar(clave) {
      try {
        localStorage.removeItem(clave);
      } catch (e) {}
    },
  };

  /* ------------------------------------------------------------------------
     Configuración global (editable desde Ajustes o con window.JUEGOS_CONFIG)
     zonaHoraria: 'Europe/Madrid' (medianoche de España) o 'local'.
     ------------------------------------------------------------------------ */
  const CLAVE_CONFIG = 'juegos:config';
  J.config = Object.assign(
    // urlPublica: dirección donde está publicado el juego (p. ej. GitHub Pages).
    // Se añade al texto compartido. Si se deja vacía y la página se abre desde
    // una web pública, se usa la dirección de la propia página.
    { zonaHoraria: 'Europe/Madrid', vibracion: true, sonido: true, musica: true, guia: true, urlPublica: '' },
    global.JUEGOS_CONFIG || {},
    J.almacen.leer(CLAVE_CONFIG, {})
  );
  J.guardarConfig = function (cambios) {
    Object.assign(J.config, cambios);
    J.almacen.guardar(CLAVE_CONFIG, {
      zonaHoraria: J.config.zonaHoraria,
      vibracion: J.config.vibracion,
      sonido: J.config.sonido,
      musica: J.config.musica,
      guia: J.config.guia,
    });
  };

  /* ------------------------------------------------------------------------
     Fechas: el "día de juego" es una clave 'AAAA-MM-DD' en la zona elegida.
     ------------------------------------------------------------------------ */
  function partesFecha(fecha, zona) {
    const opciones = {
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
    };
    if (zona && zona !== 'local') opciones.timeZone = zona;
    let formato;
    try {
      formato = new Intl.DateTimeFormat('en-US', opciones);
    } catch (e) {
      delete opciones.timeZone; // zona no soportada: usamos la del dispositivo
      formato = new Intl.DateTimeFormat('en-US', opciones);
    }
    const p = {};
    formato.formatToParts(fecha).forEach((x) => (p[x.type] = x.value));
    return { a: +p.year, m: +p.month, d: +p.day, h: +p.hour % 24, mi: +p.minute, s: +p.second };
  }
  const dos = (n) => String(n).padStart(2, '0');
  const localeActual = () => (J.idioma ? J.idioma.info.locale : 'es-ES');
  const EPOCA = Date.UTC(2025, 0, 1); // día nº 1 de los retos

  J.fecha = {
    /** Clave del día actual según la zona configurada. */
    hoy() {
      const p = partesFecha(new Date(), J.config.zonaHoraria);
      return `${p.a}-${dos(p.m)}-${dos(p.d)}`;
    },
    /** Suma (o resta) días a una clave. */
    desplazar(clave, n) {
      const [a, m, d] = clave.split('-').map(Number);
      return new Date(Date.UTC(a, m - 1, d + n)).toISOString().slice(0, 10);
    },
    /** Número de reto (1, 2, 3…) para mostrar y compartir. */
    numero(clave) {
      const [a, m, d] = clave.split('-').map(Number);
      return Math.round((Date.UTC(a, m - 1, d) - EPOCA) / 864e5) + 1;
    },
    /** Milisegundos hasta la próxima medianoche en la zona configurada. */
    msHastaManana() {
      const p = partesFecha(new Date(), J.config.zonaHoraria);
      return Math.max(0, (86400 - (p.h * 3600 + p.mi * 60 + p.s)) * 1000 - new Date().getMilliseconds());
    },
    formatoCuenta(ms) {
      const t = Math.ceil(ms / 1000);
      return `${dos(Math.floor(t / 3600))}:${dos(Math.floor((t % 3600) / 60))}:${dos(t % 60)}`;
    },
    legible(clave) {
      const [a, m, d] = clave.split('-').map(Number);
      return new Date(Date.UTC(a, m - 1, d)).toLocaleDateString(localeActual(), {
        timeZone: 'UTC', day: 'numeric', month: 'long',
      });
    },
    inicialDia(clave) {
      const [a, m, d] = clave.split('-').map(Number);
      // Inicial del día de la semana en el idioma actual (L M X… / S M T…)
      return new Date(Date.UTC(a, m - 1, d))
        .toLocaleDateString(localeActual(), { timeZone: 'UTC', weekday: 'narrow' })
        .toUpperCase();
    },
  };

  /* ------------------------------------------------------------------------
     Azar determinista (mismo reto para todos el mismo día, sin servidor)
     ------------------------------------------------------------------------ */
  J.azar = {
    hash(texto) {
      let h = 2166136261 >>> 0; // FNV-1a
      for (let i = 0; i < texto.length; i++) {
        h ^= texto.charCodeAt(i);
        h = Math.imul(h, 16777619) >>> 0;
      }
      return h;
    },
    /** Generador mulberry32: devuelve una función () => [0,1). */
    generador(semilla) {
      let a = semilla >>> 0;
      return function () {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    },
    barajar(lista, rnd = Math.random) {
      const a = lista.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(rnd() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
    /**
     * Elemento del día: baraja la lista con una semilla fija (`sal`) y avanza
     * un puesto por día. No se repite hasta recorrer la lista entera.
     */
    delDia(lista, claveDia, sal) {
      const orden = J.azar.barajar(lista, J.azar.generador(J.azar.hash(sal)));
      const n = J.fecha.numero(claveDia);
      return orden[((n % orden.length) + orden.length) % orden.length];
    },
  };

  /* ------------------------------------------------------------------------
     Iconos SVG (sin fuentes externas)
     ------------------------------------------------------------------------ */
  const svg = (d) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  J.iconos = {
    inicio: svg('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>'),
    ayuda: svg('<circle cx="12" cy="12" r="9.5"/><path d="M9.3 9.2a2.8 2.8 0 0 1 5.4 1c0 1.9-2.7 2.4-2.7 4.1"/><circle cx="12" cy="17.6" r=".6" fill="currentColor"/>'),
    estadisticas: svg('<path d="M5 20V11"/><path d="M12 20V4"/><path d="M19 20v-6"/>'),
    ajustes: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
    cerrar: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
    compartir: svg('<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/>'),
    musica: svg('<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>'),
    musicaNo: svg('<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/><path d="M3 3l18 18"/>'),
    borrar: svg('<path d="M21 5H9l-6 7 6 7h12z"/><path d="M17 9l-5 6M12 9l5 6"/>'),
  };

  /* ------------------------------------------------------------------------
     Interfaz: avisos, ventanas, vibración, confeti, cuenta atrás, sonido
     ------------------------------------------------------------------------ */
  let modalesActivos = false;

  /* Botón «atrás» del móvil: con una ventana abierta, la cierra en vez de salir
     del juego. Al abrirla se añade una entrada al historial (misma dirección) y
     al cerrarla se retira. */
  const atras = {
    retirando: false, // history.back() pedido por el juego, a la espera de popstate
    enHistorial: () => !!(history.state && history.state.juegosModal),
    poner() {
      if (atras.retirando || atras.enHistorial()) return;
      history.pushState(Object.assign({}, history.state, { juegosModal: true }), '');
    },
    quitar() {
      if (atras.retirando || !atras.enHistorial() || J.ui.hayModalAbierto()) return;
      atras.retirando = true;
      history.back();
    },
  };
  window.addEventListener('popstate', () => {
    const abiertas = document.querySelectorAll('.modal.abierto, .modal[data-abriendo]');
    if (atras.retirando) {
      atras.retirando = false;
      if (abiertas.length) atras.poner(); // se abrió otra ventana mientras tanto
    } else if (!atras.enHistorial()) {
      abiertas.forEach((m) => J.ui.cerrar(m));
    }
  });

  J.ui = {
    /** Aviso breve en la parte superior. */
    toast(mensaje, duracion = 1800) {
      let c = document.querySelector('.toasts');
      if (!c) {
        c = document.createElement('div');
        c.className = 'toasts';
        c.setAttribute('role', 'status');
        c.setAttribute('aria-live', 'polite');
        document.body.appendChild(c);
      }
      const t = document.createElement('div');
      t.className = 'toast';
      t.textContent = mensaje;
      c.prepend(t);
      setTimeout(() => {
        t.classList.add('saliendo');
        setTimeout(() => t.remove(), 300);
      }, duracion);
    },

    /** Cabecera estándar de un juego. */
    barra(nombre, inicio) {
      return `<header class="barra">
        <a class="icono-btn" href="${inicio}" aria-label="${J.t('Volver al inicio')}" ${J.ui.esApp() ? 'style="visibility:hidden"' : ''}>${J.iconos.inicio}</a>
        <button class="icono-btn" data-accion="ayuda" aria-label="${J.t('Cómo jugar')}">${J.iconos.ayuda}</button>
        <h1 class="logo">${nombre}</h1>
        <button class="icono-btn" data-accion="sonido" aria-label="${J.t('Música')}">${J.config.musica ? J.iconos.musica : J.iconos.musicaNo}</button>
        <button class="icono-btn" data-accion="stats" aria-label="${J.t('Estadísticas')}">${J.iconos.estadisticas}</button>
        <button class="icono-btn" data-accion="ajustes" aria-label="${J.t('Ajustes')}">${J.iconos.ajustes}</button>
      </header>`;
    },

    /** HTML de una ventana modal. */
    modal(id, titulo, cuerpo) {
      return `<div class="modal" id="${id}" hidden role="dialog" aria-modal="true" aria-labelledby="${id}-t">
        <div class="modal-caja" tabindex="-1">
          <button class="icono-btn modal-cerrar" data-cerrar aria-label="${J.t('Cerrar')}">${J.iconos.cerrar}</button>
          <h2 id="${id}-t">${titulo}</h2>
          <div class="modal-cuerpo">${cuerpo}</div>
        </div>
      </div>`;
    },
    abrir(id) {
      const m = document.getElementById(id);
      if (!m) return;
      J.ui.activarModales();
      m.hidden = false;
      m.dataset.abriendo = '1';
      atras.poner();
      // Se calcula la posición inicial y se abre ya, sin esperar a requestAnimationFrame:
      // si el móvil se atascaba con el confeti, la ventana quedaba invisible y tapaba los toques
      void m.offsetWidth;
      delete m.dataset.abriendo;
      m.classList.add('abierto');
      const caja = m.querySelector('.modal-caja');
      if (caja) caja.scrollTop = 0;
      // El foco va a la caja (accesible con lector de pantalla, sin anillo visual)
      if (caja) caja.focus({ preventScroll: true });
    },
    cerrar(idOElemento) {
      const m = typeof idOElemento === 'string' ? document.getElementById(idOElemento) : idOElemento;
      if (!m) return;
      delete m.dataset.abriendo;
      m.classList.remove('abierto');
      setTimeout(() => {
        if (!J.ui.estaAbierta(m)) m.hidden = true;
      }, 260);
      atras.quitar();
      if (document.activeElement && m.contains(document.activeElement)) document.activeElement.blur();
    },
    estaAbierta(m) {
      return m.classList.contains('abierto') || 'abriendo' in m.dataset;
    },
    hayModalAbierto() {
      return !!document.querySelector('.modal.abierto, .modal[data-abriendo]');
    },
    activarModales() {
      if (modalesActivos) return;
      modalesActivos = true;
      document.addEventListener('click', (e) => {
        const c = e.target.closest('[data-cerrar]');
        if (c) return J.ui.cerrar(c.closest('.modal'));
        if (e.target.classList && e.target.classList.contains('modal')) J.ui.cerrar(e.target);
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          const m = document.querySelector('.modal.abierto');
          if (m) J.ui.cerrar(m);
        }
      });
    },

    /** Contenido del modal de ajustes (compartido). */
    htmlAjustes(extra = '') {
      return `${
        J.idioma
          ? `<div class="ajuste"><div><b>🌐 ${J.t('Idioma')}</b><p class="suave">Language · Idioma</p></div>${J.idioma.htmlSelector()}</div>`
          : ''
      }${extra}
        <div class="ajuste">
          <div><b>${J.t('Cambio de día')}</b><p class="suave">${J.t('Cuándo aparece el nuevo reto diario.')}</p></div>
          <select id="aj-zona" aria-label="${J.t('Cambio de día')}">
            <option value="Europe/Madrid">${J.t('Medianoche en España')}</option>
            <option value="local">${J.t('Medianoche en mi dispositivo')}</option>
          </select>
        </div>
        <label class="ajuste">
          <div><b>${J.t('Vibración')}</b><p class="suave">${J.t('Respuesta táctil en el móvil.')}</p></div>
          <input type="checkbox" class="interruptor" id="aj-vibracion">
        </label>
        <label class="ajuste">
          <div><b>${J.t('Efectos de sonido')}</b><p class="suave">${J.t('Al tocar botones, letras y piezas.')}</p></div>
          <input type="checkbox" class="interruptor" id="aj-sonido">
        </label>
        <label class="ajuste">
          <div><b>${J.t('Música')}</b><p class="suave">${J.t('Melodía suave de fondo.')}</p></div>
          <input type="checkbox" class="interruptor" id="aj-musica">
        </label>
        <label class="ajuste">
          <div><b>${J.t('Ayudas en pantalla')}</b><p class="suave">${J.t('Si te quedas quieto unos segundos, te indicamos qué hacer.')}</p></div>
          <input type="checkbox" class="interruptor" id="aj-guia">
        </label>
        <div class="ajuste-instalar" id="aj-instalar" hidden>
          <button class="btn btn-principal btn-ancho" id="aj-btn-instalar">${J.t('📲 Instalar {app} en este dispositivo', { app: document.title.split(' ')[0] })}</button>
          <p class="suave" id="aj-instalar-ios" hidden>${J.t('En iPhone o iPad: toca <b>Compartir</b> <span aria-hidden="true">⬆️</span> en Safari y luego <b>«Añadir a pantalla de inicio»</b>.')}</p>
        </div>
        <p class="suave centro" style="margin-top:14px">${J.t('Tus datos se guardan solo en este dispositivo.')}</p>
        <p class="suave centro"><a class="enlace-suave" href="${J.idioma ? J.idioma.raiz : '../'}privacidad.html" target="_blank" rel="noopener">${J.t('Política de privacidad')}</a></p>`;
    },
    conectarAjustes(alCambiarZona) {
      const zona = document.getElementById('aj-zona');
      const vib = document.getElementById('aj-vibracion');
      const son = document.getElementById('aj-sonido');
      zona.value = J.config.zonaHoraria === 'local' ? 'local' : 'Europe/Madrid';
      vib.checked = !!J.config.vibracion;
      son.checked = !!J.config.sonido;
      zona.addEventListener('change', () => {
        J.guardarConfig({ zonaHoraria: zona.value });
        if (alCambiarZona) alCambiarZona();
      });
      vib.addEventListener('change', () => {
        J.guardarConfig({ vibracion: vib.checked });
        J.ui.vibrar(20);
      });
      son.addEventListener('change', () => J.guardarConfig({ sonido: son.checked }));
      J.ui.prepararInstalacion();
      const idi = document.getElementById('aj-idioma');
      if (idi) idi.addEventListener('change', () => J.idioma.cambiar(idi.value));
      const mus = document.getElementById('aj-musica');
      const gui = document.getElementById('aj-guia');
      mus.checked = !!J.config.musica;
      gui.checked = J.config.guia !== false;
      mus.addEventListener('change', () => (J.sonido ? J.sonido.musica.activar(mus.checked) : J.guardarConfig({ musica: mus.checked })));
      gui.addEventListener('change', () => J.guardarConfig({ guia: gui.checked }));
      // Mantener sincronizado el interruptor si se cambia desde la cabecera
      document.addEventListener('click', (e) => {
        if (e.target.closest('[data-accion="sonido"]')) setTimeout(() => (mus.checked = !!J.config.musica));
      });
    },

    /**
     * Botón «Instalar» de Ajustes: en Android, Windows y Mac usa el aviso de
     * instalación del navegador; en iPhone/iPad explica cómo añadirla a la
     * pantalla de inicio. No aparece si el juego ya está instalado.
     */
    prepararInstalacion() {
      const caja = document.getElementById('aj-instalar');
      const boton = document.getElementById('aj-btn-instalar');
      if (!caja || J.ui.esApp()) return;
      if (!/^https?:$/.test(location.protocol)) return;
      const esIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      if (esIOS) caja.hidden = false;
      if (J.ui._avisoInstalar) caja.hidden = false;
      addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        J.ui._avisoInstalar = e;
        caja.hidden = false;
      });
      boton.addEventListener('click', async () => {
        if (J.ui._avisoInstalar) {
          J.ui._avisoInstalar.prompt();
          await J.ui._avisoInstalar.userChoice;
          J.ui._avisoInstalar = null;
          caja.hidden = true;
        } else if (esIOS) document.getElementById('aj-instalar-ios').hidden = false;
      });
      addEventListener('appinstalled', () => (caja.hidden = true));
    },
    /** ¿Se está usando como app instalada (no en una pestaña del navegador)? */
    esApp() {
      return (global.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true || /origen=app/.test(location.search);
    },

    vibrar(patron) {
      if (!J.config.vibracion || !navigator.vibrate) return;
      // El navegador solo permite vibrar después del primer toque del usuario
      if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
      try {
        navigator.vibrate(patron);
      } catch (e) {}
    },

    /** Lluvia de confeti en un <canvas> temporal. */
    confeti() {
      if (global.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const lienzo = document.createElement('canvas');
      lienzo.className = 'confeti';
      document.body.appendChild(lienzo);
      const ctx = lienzo.getContext('2d');
      const dpr = Math.min(1.5, global.devicePixelRatio || 1); // más resolución no se nota y pesa mucho
      const W = innerWidth, H = innerHeight;
      lienzo.width = W * dpr;
      lienzo.height = H * dpr;
      ctx.scale(dpr, dpr);
      const colores = ['#8b5cf6', '#ec4899', '#2fb36b', '#e2b23a', '#3b82f6', '#f97316'];
      const piezas = Array.from({ length: 110 }, (_, i) => ({
        x: W / 2 + (Math.random() - 0.5) * W * 0.4,
        y: H * 0.38,
        vx: (Math.random() - 0.5) * 15,
        vy: -Math.random() * 15 - 5,
        r: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.35,
        w: 6 + Math.random() * 6,
        h: 9 + Math.random() * 8,
        c: colores[i % colores.length],
      }));
      const DURACION = 3200;
      const t0 = performance.now();
      let previo = t0;
      setTimeout(() => lienzo.remove(), DURACION + 300); // por si dejan de llegar fotogramas
      function paso(t) {
        const dt = Math.min(32, t - previo) / 16.67;
        previo = t;
        const edad = t - t0;
        ctx.clearRect(0, 0, W, H);
        ctx.globalAlpha = edad > DURACION - 700 ? Math.max(0, (DURACION - edad) / 700) : 1;
        for (const p of piezas) {
          p.vy += 0.38 * dt;
          p.vx *= 0.985;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.r += p.vr * dt;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.r);
          ctx.fillStyle = p.c;
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2)));
          ctx.restore();
        }
        if (edad < DURACION) requestAnimationFrame(paso);
        else lienzo.remove();
      }
      requestAnimationFrame(paso);
    },

    /** Mantiene un reloj "HH:MM:SS" hasta medianoche dentro de `el`. */
    cuentaAtras(el, alTerminar) {
      if (!el) return;
      clearInterval(el._intervalo);
      const tic = () => {
        if (!el.isConnected) return clearInterval(el._intervalo);
        const ms = J.fecha.msHastaManana();
        el.textContent = J.fecha.formatoCuenta(ms);
        if (ms <= 1000) {
          clearInterval(el._intervalo);
          if (alTerminar) setTimeout(alTerminar, 1200);
        }
      };
      tic();
      el._intervalo = setInterval(tic, 1000);
    },
  };

  // Página recargada con una ventana abierta (p. ej. al cambiar de idioma): sobra su entrada
  atras.quitar();

  // El sonido (efectos, música y J.audio) vive en sonido.js
})(window);
