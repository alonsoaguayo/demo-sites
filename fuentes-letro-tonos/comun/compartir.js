/* ==========================================================================
   COMPARTIR — generador genérico de resultados en texto/emojis
   Ejemplo:
     const texto = Juegos.Compartir.texto({
       titulo: 'LETRO 3/6',
       filas: [['gris','amarillo','gris','gris','gris'], ['verde','verde','verde','verde','verde']],
       mapa: Juegos.Compartir.MAPAS.letras,
       pie: '🔥 Racha: 4',
     });
     Juegos.Compartir.compartir(texto); // menú nativo en móvil o copia al portapapeles
   Requiere: nucleo.js (solo para los avisos)
   ========================================================================== */
(function (global) {
  'use strict';
  const J = global.Juegos;

  const Compartir = {
    /** Mapas de estados → emoji listos para usar. */
    MAPAS: {
      letras: { verde: '🟩', amarillo: '🟨', gris: '⬛' },
      posiciones: { si: '🟢', no: '⚪' },
      habito: { g: '🟩', p: '🟥', null: '⬛' },
    },

    /** Convierte una matriz de estados en líneas de emojis. */
    grid(filas, mapa) {
      return filas.map((f) => f.map((e) => (mapa && e in mapa ? mapa[e] : e)).join('')).join('\n');
    },

    /**
     * Enlace público para jugar. `ruta` es la ruta del juego dentro del sitio
     * (p. ej. 'letro/'). Devuelve '' si no hay una dirección pública conocida
     * (archivo local, vista previa privada o app sin urlPublica configurada).
     */
    enlace(ruta = '') {
      const base = J.config.urlPublica;
      if (base) return base.replace(/\/?$/, '/') + ruta;
      const l = global.location;
      const privada = /(^|\.)(claude\.ai|claudeusercontent\.com|localhost|127\.0\.0\.1)$/.test(l.hostname);
      return /^https?:$/.test(l.protocol) && !privada ? l.origin + l.pathname : '';
    },

    /**
     * Compone el texto final.
     * @param {Object} o {titulo, lineas:[], filas, mapa, pie, enlace}
     */
    texto({ titulo, lineas = [], filas, mapa, pie, enlace } = {}) {
      return [titulo, ...lineas, filas && filas.length ? Compartir.grid(filas, mapa) : '', pie, enlace ? J.t('Juega aquí 👉 {enlace}', { enlace }) : '']
        .filter(Boolean)
        .join('\n');
    },

    /** Copia al portapapeles con alternativa para navegadores antiguos. */
    async copiar(texto) {
      try {
        if (navigator.clipboard && global.isSecureContext !== false) {
          await navigator.clipboard.writeText(texto);
          return true;
        }
      } catch (e) {}
      try {
        const ta = document.createElement('textarea');
        ta.value = texto;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;top:-1000px;opacity:0';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        return ok;
      } catch (e) {
        return false;
      }
    },

    /**
     * Comparte el texto: plugin Share de Capacitor (app Android) → menú nativo
     * del navegador en móvil → portapapeles.
     * @returns {Promise<'compartido'|'copiado'|'cancelado'|'error'>}
     */
    async compartir(texto) {
      const cap = global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.Share;
      if (cap) {
        try {
          await cap.share({ text: texto, dialogTitle: J.t('Compartir resultado') });
          return 'compartido';
        } catch (e) {
          return 'cancelado';
        }
      }
      const esMovil = global.matchMedia && matchMedia('(pointer: coarse)').matches;
      if (navigator.share && esMovil) {
        try {
          await navigator.share({ text: texto });
          return 'compartido';
        } catch (e) {
          if (e && e.name === 'AbortError') return 'cancelado';
        }
      }
      return (await Compartir.copiar(texto)) ? 'copiado' : 'error';
    },

    /** Conecta un botón: al pulsarlo comparte y avisa del resultado. */
    conectarBoton(boton, obtenerTexto) {
      if (!boton) return;
      boton.addEventListener('click', async () => {
        const r = await Compartir.compartir(obtenerTexto());
        if (r === 'copiado') J.ui.toast(J.t('¡Resultado copiado! Pégalo en WhatsApp o Telegram 📋'), 2400);
        else if (r === 'error') J.ui.toast(J.t('No se pudo copiar. Inténtalo de nuevo.'));
      });
    },
  };

  J.Compartir = Compartir;
})(window);
