/* ==========================================================================
   RACHAS, ESTADÍSTICAS Y LOGROS — componente reutilizable
   Uso:
     const racha = new Juegos.Racha('mi-juego:racha', { maxIntentos: 6 });
     racha.registrar(Juegos.fecha.hoy(), { ganado: true, intentos: 3 });
     racha.actualizar(hoy).actual   // racha vigente
   Se puede reutilizar en cualquier juego diario.
   Requiere: nucleo.js
   ========================================================================== */
(function (global) {
  'use strict';
  const J = global.Juegos;

  /* Logros por defecto (se pueden sustituir con opciones.logros).
     Título y descripción se escriben en español y se traducen al mostrarlos. */
  const LOGROS_BASE = [
    { id: 'primera', icono: '🌱', titulo: 'Primer paso', desc: 'Completa tu primer reto diario', cumple: (d) => d.ganadas >= 1 },
    { id: 'racha3', icono: '🔥', titulo: 'En marcha', desc: '3 días seguidos', cumple: (d) => d.maxima >= 3 },
    { id: 'racha7', icono: '📅', titulo: 'Semana perfecta', desc: '7 días seguidos', cumple: (d) => d.maxima >= 7 },
    { id: 'racha30', icono: '🏅', titulo: 'Un mes de constancia', desc: '30 días seguidos', cumple: (d) => d.maxima >= 30 },
    { id: 'racha100', icono: '👑', titulo: 'Leyenda', desc: '100 días seguidos', cumple: (d) => d.maxima >= 100 },
    { id: 'ganadas10', icono: '⭐', titulo: 'Diez de diez', desc: '10 retos superados', cumple: (d) => d.ganadas >= 10 },
    { id: 'ganadas50', icono: '🌟', titulo: 'Veterano', desc: '50 retos superados', cumple: (d) => d.ganadas >= 50 },
    { id: 'primera-vez', icono: '🎯', titulo: 'A la primera', desc: 'Acierta en un solo intento', cumple: (d, c) => c && c.ganado && c.intentos === 1 },
    { id: 'por-los-pelos', icono: '😅', titulo: 'Por los pelos', desc: 'Acierta en el último intento', cumple: (d, c) => c && c.ganado && c.max && c.intentos === c.max },
  ];

  const VACIO = () => ({
    actual: 0, maxima: 0, jugadas: 0, ganadas: 0,
    ultimoDiaGanado: null, ultimoDiaJugado: null,
    distribucion: {}, historial: {}, logros: [],
  });

  class Racha {
    constructor(clave, opciones = {}) {
      this.clave = clave;
      this.maxIntentos = opciones.maxIntentos || 6;
      this.logrosDisponibles = opciones.logros || LOGROS_BASE;
      this.datos = Object.assign(VACIO(), J.almacen.leer(clave, {}));
    }

    guardar() {
      J.almacen.guardar(this.clave, this.datos);
    }

    /** Pone la racha a 0 si se ha saltado algún día. Devuelve los datos. */
    actualizar(hoy) {
      const d = this.datos;
      const ayer = J.fecha.desplazar(hoy, -1);
      if (d.actual > 0 && d.ultimoDiaGanado !== hoy && d.ultimoDiaGanado !== ayer) {
        d.actual = 0;
        this.guardar();
      }
      return d;
    }

    yaJugado(hoy) {
      return this.datos.ultimoDiaJugado === hoy;
    }

    /**
     * Registra el resultado del día (solo cuenta una vez por día).
     * @returns {{datos:Object, nuevosLogros:Array, yaRegistrado:boolean}}
     */
    registrar(hoy, resultado = {}) {
      const { ganado, intentos } = resultado;
      const d = this.actualizar(hoy);
      if (d.ultimoDiaJugado === hoy) return { datos: d, nuevosLogros: [], yaRegistrado: true };
      const ayer = J.fecha.desplazar(hoy, -1);
      d.jugadas++;
      d.ultimoDiaJugado = hoy;
      if (ganado) {
        d.ganadas++;
        d.actual = d.ultimoDiaGanado === ayer ? d.actual + 1 : 1;
        d.maxima = Math.max(d.maxima, d.actual);
        d.ultimoDiaGanado = hoy;
        if (intentos) d.distribucion[intentos] = (d.distribucion[intentos] || 0) + 1;
      } else {
        d.actual = 0;
      }
      d.historial[hoy] = ganado ? 'g' : 'p';
      // Conservamos solo los últimos 120 días de historial
      const dias = Object.keys(d.historial).sort();
      while (dias.length > 120) delete d.historial[dias.shift()];

      // El contexto incluye cualquier dato extra del juego (p. ej. pistas usadas)
      const contexto = Object.assign({ max: this.maxIntentos }, resultado);
      const nuevosLogros = this.logrosDisponibles.filter(
        (l) => !d.logros.includes(l.id) && l.cumple(d, contexto)
      );
      nuevosLogros.forEach((l) => d.logros.push(l.id));
      this.guardar();
      return { datos: d, nuevosLogros, yaRegistrado: false };
    }

    porcentajeVictorias() {
      const d = this.datos;
      return d.jugadas ? Math.round((d.ganadas / d.jugadas) * 100) : 0;
    }

    /** Estado de los últimos `n` días: [{dia, estado:'g'|'p'|null, esHoy}] */
    ultimosDias(hoy, n = 7) {
      return Array.from({ length: n }, (_, i) => {
        const dia = J.fecha.desplazar(hoy, i - n + 1);
        return { dia, estado: this.datos.historial[dia] || null, esHoy: dia === hoy };
      });
    }

    /* ---------------- Componentes visuales (HTML) ---------------- */

    htmlCifras(hoy, etiquetas = {}) {
      const d = this.actualizar(hoy);
      const e = Object.assign({ jugadas: J.t('Jugadas'), victorias: J.t('% Victorias'), actual: J.t('Racha actual'), maxima: J.t('Racha máxima') }, etiquetas);
      return `<div class="stats">
        <div><div class="num">${d.jugadas}</div><div class="lbl">${e.jugadas}</div></div>
        <div><div class="num">${this.porcentajeVictorias()}</div><div class="lbl">${e.victorias}</div></div>
        <div><div class="num">${d.actual}${d.actual > 0 ? '<span class="llama">🔥</span>' : ''}</div><div class="lbl">${e.actual}</div></div>
        <div><div class="num">${d.maxima}</div><div class="lbl">${e.maxima}</div></div>
      </div>`;
    }

    htmlSemana(hoy) {
      return `<div class="semana">${this.ultimosDias(hoy, 7)
        .map(
          (x) => `<div class="dia-punto ${x.estado || ''} ${x.esHoy ? 'hoy' : ''}" title="${J.fecha.legible(x.dia)}">
            <i>${x.estado === 'g' ? '✓' : x.estado === 'p' ? '✕' : ''}</i>${J.fecha.inicialDia(x.dia)}</div>`
        )
        .join('')}</div>`;
    }

    htmlDistribucion(resaltar) {
      const d = this.datos;
      const valores = Array.from({ length: this.maxIntentos }, (_, i) => d.distribucion[i + 1] || 0);
      const max = Math.max(1, ...valores);
      return `<div class="distribucion">${valores
        .map(
          (v, i) => `<div class="dist-fila ${resaltar === i + 1 ? 'actual' : ''}">
            <span class="n">${i + 1}</span>
            <span class="barra-d" style="width:${Math.max(7, (v / max) * 100)}%">${v}</span></div>`
        )
        .join('')}</div>`;
    }

    htmlLogros() {
      const d = this.datos;
      return `<div class="logros">${this.logrosDisponibles
        .map(
          (l) => `<span class="logro ${d.logros.includes(l.id) ? '' : 'bloqueado'}" title="${J.t(l.desc)}">${l.icono} ${J.t(l.titulo)}</span>`
        )
        .join('')}</div>`;
    }

    /** Bloque completo de estadísticas listo para insertar en un modal. */
    htmlResumen(hoy, { resaltar, plegar = false } = {}) {
      const dist = J.t('Distribución de intentos');
      const logros = J.t('Logros');
      const extra = `<h3>${dist}</h3>${this.htmlDistribucion(resaltar)}<h3>${logros}</h3>${this.htmlLogros()}`;
      return `${this.htmlCifras(hoy)}
        <p class="mensaje-racha">${Racha.mensajeRacha(this.datos.actual, this.yaJugado(hoy))}</p>
        <h3>${J.t('Últimos 7 días')}</h3>${this.htmlSemana(hoy)}
        ${plegar ? `<details class="diarias"><summary>📊 ${dist} · ${logros}</summary>${extra}</details>` : extra}`;
    }
  }

  /* ---------------- Mensajes motivadores en español ---------------- */
  // Los mensajes se escriben en español y se traducen al elegirlos
  const elegir = (lista) => J.t(lista[Math.floor(Math.random() * lista.length)]);

  Racha.MENSAJES = {
    victoria: [
      ['¡Increíble! ¡A la primera!', '¡Pura intuición!', '¡Asombroso!'],
      ['¡Magnífico!', '¡Brillante!', '¡Qué nivel!'],
      ['¡Excelente!', '¡Muy bien jugado!', '¡Impecable!'],
      ['¡Bien hecho!', '¡Conseguido!', '¡Gran deducción!'],
      ['¡Lo lograste!', '¡Bien resuelto!', '¡Así se hace!'],
      ['¡Uf, por los pelos!', '¡Justo a tiempo!', '¡Qué emoción!'],
    ],
    derrota: [
      'Mañana será otro día. ¡No te rindas!',
      'Casi… la próxima es tuya.',
      'Cada intento te hace más fuerte.',
      'Hoy no, pero mañana vuelves con más ganas.',
    ],
    constancia: [
      'La constancia vence al talento.',
      'Un poco cada día suena mejor que mucho un solo día.',
      'Cada día cuenta.',
      'Las grandes rachas se construyen día a día.',
      'Pequeños pasos, grandes logros.',
      'Hoy también suma.',
      'La disciplina es el puente entre las metas y los logros.',
    ],
  };

  /** Mensaje de victoria según lo pronto que se acertó. */
  Racha.mensajeVictoria = function (intentos, max) {
    const grupos = Racha.MENSAJES.victoria;
    if (intentos <= 1) return elegir(grupos[0]);
    if (intentos >= max) return elegir(grupos[grupos.length - 1]);
    const t = (intentos - 1) / Math.max(1, max - 1); // 0..1
    return elegir(grupos[Math.min(grupos.length - 2, Math.max(1, Math.round(t * (grupos.length - 1))))]);
  };
  Racha.mensajeDerrota = () => elegir(Racha.MENSAJES.derrota);
  /** Frase de constancia estable para todo el día (no cambia al recargar). */
  Racha.fraseDelDia = (hoy) => J.t(J.azar.delDia(Racha.MENSAJES.constancia, hoy, 'frases'));
  Racha.mensajeRacha = function (n, yaJugado = false) {
    // Si el de hoy ya se ha perdido, la racha solo puede empezar mañana
    if (!n && yaJugado) return J.t('¡Acierta el reto de mañana para empezar una racha! 🔥');
    if (!n) return J.t('¡Supera el reto de hoy para empezar una racha! 🔥');
    if (n === 1) return J.t('¡Racha iniciada! Vuelve mañana para mantenerla.');
    if (n < 7) return J.t('🔥 {n} días seguidos. ¡Sigue así!', { n });
    if (n < 30) return J.t('🔥 ¡{n} días! Tu constancia es admirable.', { n });
    return J.t('👑 ¡{n} días seguidos! Eres imparable.', { n });
  };

  Racha.LOGROS_BASE = LOGROS_BASE;
  J.Racha = Racha;
})(window);
