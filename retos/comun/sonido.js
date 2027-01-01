/* ==========================================================================
   SONIDO — efectos y música generados con Web Audio (sin archivos, gratis)
   Uso:
     Juegos.sonido.efecto('tecla');         // efecto puntual
     Juegos.sonido.efecto('verde', 2);      // algunos aceptan un índice (tono creciente)
     Juegos.sonido.musica.activar(true);    // música de fondo on/off
   Preferencias: Juegos.config.sonido (efectos) y Juegos.config.musica.
   Los navegadores solo permiten sonar tras el primer toque del usuario:
   este módulo se "desbloquea" solo en la primera interacción.
   Requiere: nucleo.js
   ========================================================================== */
(function (global) {
  'use strict';
  const J = global.Juegos;

  let ctx = null;
  let salidaEfectos = null;
  let salidaMusica = null;

  function contexto() {
    if (ctx) return ctx;
    const AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    salidaEfectos = ctx.createGain();
    salidaEfectos.gain.value = 0.9;
    salidaEfectos.connect(ctx.destination);
    salidaMusica = ctx.createGain();
    salidaMusica.gain.value = 0;
    // Filtro suave para que la música quede "de fondo"
    const filtro = ctx.createBiquadFilter();
    filtro.type = 'lowpass';
    filtro.frequency.value = 1800;
    salidaMusica.connect(filtro).connect(ctx.destination);
    return ctx;
  }

  /** Nota con envolvente rápida. */
  function tono({ f, f2, tipo = 'sine', dur = 0.12, vol = 0.12, cuando = 0, ataque = 0.005, destino }) {
    const c = contexto();
    if (!c) return;
    const t = c.currentTime + cuando;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = tipo;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + ataque);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(destino || salidaEfectos);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  /** Ráfaga de ruido filtrado (para "whoosh" y golpes). */
  function ruido({ dur = 0.2, vol = 0.08, desde = 400, hasta = 2400, cuando = 0 }) {
    const c = contexto();
    if (!c) return;
    const t = c.currentTime + cuando;
    const buf = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.2;
    bp.frequency.setValueAtTime(desde, t);
    bp.frequency.exponentialRampToValueAtTime(hasta, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bp).connect(g).connect(salidaEfectos);
    src.start(t);
  }

  // Escala pentatónica mayor (Do): suena bien en cualquier orden
  const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];

  /* ---------------------------- Catálogo de efectos ---------------------------- */
  const EFECTOS = {
    boton: () => tono({ f: 660, f2: 520, dur: 0.06, vol: 0.05 }),
    tecla: () => tono({ f: 820 + Math.random() * 120, f2: 620, dur: 0.05, vol: 0.07, tipo: 'triangle' }),
    borrar: () => tono({ f: 420, f2: 260, dur: 0.08, vol: 0.07, tipo: 'triangle' }),
    enviar: () => {
      tono({ f: 520, dur: 0.07, vol: 0.08, tipo: 'triangle' });
      tono({ f: 780, dur: 0.1, vol: 0.08, tipo: 'triangle', cuando: 0.06 });
    },
    verde: (i = 0) => {
      tono({ f: PENTA[Math.min(i + 2, PENTA.length - 1)], dur: 0.35, vol: 0.11, tipo: 'triangle' });
      tono({ f: PENTA[Math.min(i + 2, PENTA.length - 1)] * 2, dur: 0.25, vol: 0.03 });
    },
    amarillo: (i = 0) => tono({ f: PENTA[Math.min(i, PENTA.length - 1)] * 0.75, dur: 0.22, vol: 0.08, tipo: 'triangle' }),
    gris: () => tono({ f: 180, f2: 140, dur: 0.12, vol: 0.07 }),
    error: () => {
      tono({ f: 160, dur: 0.09, vol: 0.06, tipo: 'square' });
      tono({ f: 140, dur: 0.12, vol: 0.06, tipo: 'square', cuando: 0.11 });
    },
    victoria: () => {
      [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => tono({ f, dur: 0.5, vol: 0.1, tipo: 'triangle', cuando: i * 0.09 }));
      [2093, 2637, 3136].forEach((f, i) => tono({ f, dur: 0.3, vol: 0.025, cuando: 0.5 + i * 0.07 }));
    },
    derrota: () => {
      [392, 349.23, 311.13, 261.63].forEach((f, i) => tono({ f, dur: 0.4, vol: 0.08, tipo: 'triangle', cuando: i * 0.16 }));
    },
    pista: () => {
      [1318.51, 1567.98, 2093].forEach((f, i) => tono({ f, dur: 0.5, vol: 0.05, cuando: i * 0.08 }));
      tono({ f: 1320, dur: 0.6, vol: 0.02, cuando: 0.02 });
    },
    seleccion: () => tono({ f: 700, f2: 980, dur: 0.09, vol: 0.08, tipo: 'triangle' }),
    intercambio: () => {
      ruido({ dur: 0.18, vol: 0.06, desde: 500, hasta: 3000 });
      tono({ f: 600, f2: 900, dur: 0.12, vol: 0.06, tipo: 'triangle', cuando: 0.08 });
    },
    comprobar: () => {
      tono({ f: 160, f2: 60, dur: 0.18, vol: 0.18 });
      ruido({ dur: 0.08, vol: 0.05, desde: 2000, hasta: 4000 });
    },
    acierto: (i = 0) => tono({ f: PENTA[Math.min(i + 1, PENTA.length - 1)], dur: 0.4, vol: 0.1, tipo: 'triangle' }),
    guia: () => {
      tono({ f: 1046.5, dur: 0.25, vol: 0.05 });
      tono({ f: 1318.51, dur: 0.35, vol: 0.05, cuando: 0.12 });
    },
    logro: () => [783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => tono({ f, dur: 0.45, vol: 0.06, cuando: i * 0.07 })),
  };

  /* ---------------------------- Música generativa ---------------------------- */
  // Progresión suave en Do: Cmaj7 – Am7 – Fmaj7 – G6 (un compás cada una)
  const ACORDES = [
    [130.81, 261.63, 329.63, 392.0, 493.88],
    [110.0, 220.0, 261.63, 329.63, 392.0],
    [87.31, 174.61, 220.0, 261.63, 329.63],
    [98.0, 196.0, 246.94, 293.66, 329.63],
  ];
  const TEMPO = 78; // pulsos por minuto
  const CORCHEA = 60 / TEMPO / 2;
  let reloj = null;
  let siguiente = 0;
  let paso = 0;

  function programarPaso(t, n) {
    const acorde = ACORDES[Math.floor(n / 8) % ACORDES.length];
    const cuando = t - ctx.currentTime;
    if (n % 8 === 0) {
      // Colchón armónico (pad) al empezar cada compás
      acorde.slice(1, 4).forEach((f) => tono({ f, dur: CORCHEA * 8.5, vol: 0.022, tipo: 'sine', ataque: 0.5, cuando, destino: salidaMusica }));
      tono({ f: acorde[0], dur: CORCHEA * 3.5, vol: 0.05, tipo: 'sine', ataque: 0.02, cuando, destino: salidaMusica });
    }
    if (n % 8 === 4) tono({ f: acorde[0], dur: CORCHEA * 3, vol: 0.035, tipo: 'sine', ataque: 0.02, cuando, destino: salidaMusica });
    // Arpegio ligero con algo de azar para que no canse
    if (Math.random() < 0.55) {
      const f = acorde[1 + Math.floor(Math.random() * 4)] * 2;
      tono({ f, dur: CORCHEA * 1.6, vol: 0.022, tipo: 'triangle', ataque: 0.01, cuando, destino: salidaMusica });
    }
  }

  function bucle() {
    while (siguiente < ctx.currentTime + 0.35) {
      programarPaso(siguiente, paso++);
      siguiente += CORCHEA;
    }
  }

  const musica = {
    sonando: false,
    iniciar() {
      // Las páginas con <body data-sin-musica> (p. ej. la portada) no ponen música
      if (this.sonando || !J.config.musica || document.hidden || document.body.hasAttribute('data-sin-musica')) return;
      const c = contexto();
      if (!c || c.state !== 'running') return;
      this.sonando = true;
      salidaMusica.gain.cancelScheduledValues(c.currentTime);
      salidaMusica.gain.setValueAtTime(salidaMusica.gain.value, c.currentTime);
      salidaMusica.gain.linearRampToValueAtTime(0.9, c.currentTime + 2.5);
      siguiente = c.currentTime + 0.1;
      reloj = setInterval(bucle, 100);
    },
    detener() {
      if (!this.sonando) return;
      this.sonando = false;
      clearInterval(reloj);
      const c = ctx;
      salidaMusica.gain.cancelScheduledValues(c.currentTime);
      salidaMusica.gain.setValueAtTime(salidaMusica.gain.value, c.currentTime);
      salidaMusica.gain.linearRampToValueAtTime(0, c.currentTime + 0.6);
    },
    activar(si) {
      J.guardarConfig({ musica: !!si });
      if (si) this.iniciar();
      else this.detener();
      actualizarBotones();
    },
  };

  /* ---------------------------- Desbloqueo y botón de la cabecera ---------------------------- */
  function desbloquear() {
    const c = contexto();
    if (!c) return;
    const continuar = () => musica.iniciar();
    if (c.state === 'suspended') c.resume().then(continuar);
    else continuar();
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach((ev) => document.addEventListener(ev, desbloquear, { passive: true }));
  // Si el navegador ya lo permite (p. ej. al llegar desde la portada con un toque), el sonido funciona desde el inicio
  try {
    const c = contexto();
    if (c && c.state === 'suspended') c.resume().catch(() => {});
  } catch (e) {}
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return desbloquear();
    musica.detener();
    // Tras el fundido se suspende el audio: en segundo plano no debe gastar batería
    setTimeout(() => {
      if (document.hidden && ctx && ctx.state === 'running') ctx.suspend().catch(() => {});
    }, 700);
  });

  function actualizarBotones() {
    document.querySelectorAll('[data-accion="sonido"]').forEach((b) => {
      b.innerHTML = J.config.musica ? J.iconos.musica : J.iconos.musicaNo;
      b.setAttribute('aria-label', J.config.musica ? J.t('Silenciar música') : J.t('Activar música'));
      b.setAttribute('aria-pressed', !!J.config.musica);
    });
  }
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-accion="sonido"]')) {
      musica.activar(!J.config.musica);
      J.ui.toast(J.config.musica ? J.t('🎵 Música activada') : J.t('🔇 Música en silencio'));
    }
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', actualizarBotones);
  else setTimeout(actualizarBotones);

  // Sonido genérico para botones de la interfaz (los juegos ponen el suyo
  // en sus propias acciones; marca un elemento con data-sonido-propio para excluirlo)
  document.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('.icono-btn, .pestanas button, .btn, .chip, .juego');
    if (b && !b.hasAttribute('data-sonido-propio') && !b.closest('[data-sonido-propio]')) J.sonido.efecto('boton');
  });

  J.sonido = {
    /** ¿Puede sonar ya? (los navegadores exigen un primer toque del usuario) */
    listo: () => !!ctx && ctx.state === 'running',
    efecto(nombre, i) {
      if (!J.config.sonido || !EFECTOS[nombre]) return;
      try {
        if (!contexto() || ctx.state !== 'running') return;
        EFECTOS[nombre](i);
      } catch (e) {}
    },
    musica,
    actualizarBotones,
  };

})(window);
