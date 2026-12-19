/* ==========================================================================
   GUÍA — ayuda contextual cuando el jugador se queda quieto
   Tras `retraso` ms sin tocar nada, pregunta al juego qué conviene hacer
   (función `paso`) y lo señala: el elemento late, el móvil vibra, suena un
   aviso y aparece un globo con el texto. Cualquier toque lo oculta.

   Uso:
     Juegos.guia({
       retraso: 5000,
       paso: (veces) => ({ el: botonEnviar, texto: '¡Pulsa ENVIAR!', mano: [a, b] }),
     });
   `paso` puede devolver null si ahora no procede ayudar (animaciones, fin…).
   `veces` cuenta cuántas ayudas se han mostrado (para alternar consejos).
   `mano` (opcional): dos elementos entre los que se anima una mano 👆.
   `suave` (opcional): el elemento solo brilla, sin agrandarse.
   Opción `zona`: si se indica un elemento, el texto se escribe DENTRO de él
   (encima de su contenido) en lugar de en un globo flotante, para no tapar
   nada útil del juego. Úsala con una zona prescindible (p. ej. la línea de estado).
   Requiere: nucleo.js (sonido.js opcional)
   ========================================================================== */
(function (global) {
  'use strict';
  const J = global.Juegos;

  J.guia = function ({ retraso = 5000, paso, zona = null }) {
    let ultima = Date.now();
    let visible = null; // { el, globo, mano }
    let veces = 0;

    function ocultar() {
      if (!visible) return;
      [visible.el, ...(visible.extra || [])].forEach((x) => x.classList.remove('guia-latido', 'guia-brillo'));
      visible.globo.remove();
      if (visible.mano) visible.mano.remove();
      visible = null;
    }

    function colocar() {
      if (!visible || zona) return;
      const r = visible.el.getBoundingClientRect();
      const g = visible.globo;
      const ancho = g.offsetWidth;
      const alto = g.offsetHeight;
      const x = Math.min(innerWidth - ancho - 10, Math.max(10, r.left + r.width / 2 - ancho / 2));
      // Por encima del elemento si cabe; si no, por debajo
      const arriba = r.top - alto - 14 > 8;
      g.style.left = `${x}px`;
      g.style.top = `${arriba ? r.top - alto - 12 : r.bottom + 12}px`;
      g.classList.toggle('abajo', !arriba);
      g.style.setProperty('--flecha', `${Math.min(ancho - 16, Math.max(16, r.left + r.width / 2 - x))}px`);
    }

    function animarMano(a, b) {
      const mano = document.createElement('div');
      mano.className = 'guia-mano';
      mano.textContent = '👆';
      document.body.appendChild(mano);
      const ra = a.getBoundingClientRect();
      const rb = b.getBoundingClientRect();
      mano.style.setProperty('--x1', `${ra.left + ra.width / 2 - 14}px`);
      mano.style.setProperty('--y1', `${ra.top + ra.height * 0.55}px`);
      mano.style.setProperty('--x2', `${rb.left + rb.width / 2 - 14}px`);
      mano.style.setProperty('--y2', `${rb.top + rb.height * 0.55}px`);
      return mano;
    }

    function mostrar(p) {
      const globo = document.createElement('div');
      globo.className = zona ? 'guia-linea' : 'guia-globo';
      globo.setAttribute('role', 'status');
      globo.textContent = p.texto;
      (zona || document.body).appendChild(globo);
      const clase = p.suave ? 'guia-brillo' : 'guia-latido';
      [p.el, ...(p.extra || [])].forEach((x) => x.classList.add(clase));
      visible = { el: p.el, extra: p.extra, globo, mano: p.mano ? animarMano(p.mano[0], p.mano[1]) : null };
      colocar();
      veces++;
      J.ui.vibrar([40, 70, 40]);
      if (J.sonido) J.sonido.efecto('guia');
    }

    function interaccion() {
      ultima = Date.now();
      ocultar();
    }
    ['pointerdown', 'keydown', 'wheel'].forEach((ev) => document.addEventListener(ev, interaccion, { capture: true, passive: true }));
    addEventListener('resize', colocar);

    setInterval(() => {
      if (visible || J.config.guia === false || document.hidden || J.ui.hayModalAbierto()) {
        if (J.ui.hayModalAbierto()) ultima = Date.now();
        return;
      }
      if (Date.now() - ultima < retraso) return;
      const p = paso(veces);
      if (p && p.el && p.el.isConnected) mostrar(p);
      else ultima = Date.now();
    }, 400);

    return { ocultar, reiniciar: interaccion };
  };
})(window);
