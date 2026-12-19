/* ==========================================================================
   TONOS — motor de "descubre el orden"
   Juegos.iniciarOrden(opciones) dibuja el juego completo dentro de #app.
   El mismo motor sirve para TONOS (colores) y para variantes como ARMONÍA
   (voces de un coro): solo cambian las piezas y los textos.

   Regla de feedback (Opción B): tras cada intento se marcan SOLO las
   posiciones correctas. Las incorrectas no dan ninguna información.

   Requiere: comun/nucleo.js, comun/racha.js, comun/compartir.js
   ========================================================================== */
(function (global) {
  'use strict';
  const J = global.Juegos;

  J.iniciarOrden = function (opciones) {
    const C = Object.assign(
      {
        nombre: 'TONOS',
        prefijo: 'tonos',
        sal: 'tonos-v1',
        maxIntentos: 8,
        piezas: [], // [{id, nombre, color, etiqueta?, frecuencia?}]
        forma: 'tubo', // 'tubo' (botellas de color) | 'disco' (círculos con etiqueta)
        inicio: '../index.html',
        rutaPublica: 'tonos/', // ruta del juego dentro del sitio publicado (para el enlace compartido)
        nombrePieza: 'colores', // texto: "ordena los 6 colores"
        textoPractica: 'Nueva secuencia',
        textoExito: '¡Secuencia descubierta!',
        ayudaExtra: '',
        sonido: false, // las piezas suenan al tocarlas (usa pieza.frecuencia)
      },
      opciones
    );
    const P = C.piezas;
    const N = P.length;
    const M = C.maxIntentos;
    const porId = Object.fromEntries(P.map((p) => [p.id, p]));
    const idsBase = P.map((p) => p.id);

    const racha = new J.Racha(`${C.prefijo}:racha`, { maxIntentos: M });
    const CLAVES = {
      modo: `${C.prefijo}:modo`,
      diario: `${C.prefijo}:partida:diario`,
      practica: `${C.prefijo}:partida:practica`,
      ayuda: `${C.prefijo}:ayuda-vista`,
    };

    let modo = J.almacen.leer(CLAVES.modo, 'diario') === 'practica' ? 'practica' : 'diario';
    let partida = null; // {dia?, solucion[], orden[], intentos:[{orden[], aciertos[]}], terminado, ganado}
    let seleccion = null;
    let bloqueado = false;
    let arrastre = null;

    /* ---------------------------- Interfaz ---------------------------- */
    const app = document.getElementById('app');
    app.classList.add('tonos-app');
    app.innerHTML = `
      ${J.ui.barra(C.nombre, C.inicio)}
      <nav class="pestanas" role="tablist" aria-label="Modo de juego">
        <button role="tab" data-modo="diario">Diario</button>
        <button role="tab" data-modo="practica">Práctica</button>
      </nav>
      <p class="estado" id="estado" aria-live="polite"></p>
      <section class="historial" id="historial" aria-label="Intentos anteriores"></section>
      <main class="tonos-zona">
        <div class="progreso" id="progreso" aria-live="polite"></div>
        <div class="fila-piezas forma-${C.forma}" id="fila" style="--n:${N}"></div>
        <p class="pista" id="pista"></p>
        <button class="btn btn-principal btn-comprobar" id="comprobar">Comprobar</button>
      </main>
      ${J.ui.modal('m-ayuda', 'Cómo jugar', htmlAyuda())}
      ${J.ui.modal('m-stats', 'Estadísticas', '<div id="stats-cuerpo"></div>')}
      ${J.ui.modal('m-ajustes', 'Ajustes', J.ui.htmlAjustes())}
    `;
    const $ = (s) => app.querySelector(s);
    const fila = $('#fila');
    const historial = $('#historial');
    const progreso = $('#progreso');
    const estado = $('#estado');
    const pista = $('#pista');
    const btnComprobar = $('#comprobar');

    // Ranuras fijas; las piezas se mueven entre ellas
    fila.innerHTML = Array.from({ length: N }, (_, i) => `<div class="ranura" data-pos="${i}"><span class="num-pos">${i + 1}</span></div>`).join('');
    const ranuras = [...fila.children];
    const elPieza = {};
    P.forEach((p) => {
      const b = document.createElement('button');
      b.className = 'pieza';
      b.dataset.id = p.id;
      b.style.setProperty('--c', p.color);
      b.innerHTML =
        C.forma === 'disco'
          ? `<span class="disco"><span>${p.etiqueta || p.nombre[0]}</span></span><span class="nombre">${p.nombre}</span><span class="marca" aria-hidden="true">✓</span>`
          : `<span class="tubo"><span class="liquido"></span><span class="brillo"></span></span><span class="nombre">${p.nombre}</span><span class="marca" aria-hidden="true">✓</span>`;
      elPieza[p.id] = b;
    });

    progreso.innerHTML = `<div class="segmentos">${'<i></i>'.repeat(N)}</div><span class="progreso-txt"></span>`;
    const segmentos = [...progreso.querySelectorAll('i')];

    function htmlAyuda() {
      const muestra = P.map((p) => `<span class="punto" style="--c:${p.color}" title="${p.nombre}"></span>`).join('');
      return `
        <p>Hay una <b>secuencia oculta</b> con estos ${N} ${C.nombrePieza}, cada uno una sola vez:</p>
        <div class="muestra">${muestra}</div>
        <ul>
          <li><b>Arrastra</b> una pieza sobre otra, o <b>toca dos</b>, para intercambiarlas.</li>
          <li>Pulsa <b>Comprobar</b>. Las posiciones correctas se marcan con <span class="chip-ok">✓</span>.</li>
          <li>Las incorrectas <b>no se marcan</b>: ¡tendrás que deducirlo!</li>
          <li>Tienes <b>${M} intentos</b> para descubrir el orden completo.</li>
        </ul>
        ${C.ayudaExtra}
        <div class="separador"></div>
        <p><b>📅 Diario:</b> una secuencia al día, la misma para todos. ¡Mantén tu racha!</p>
        <p><b>🎯 Práctica:</b> secuencias ilimitadas para entrenar.</p>
        <button class="btn btn-principal btn-ancho" data-cerrar style="margin-top:16px">¡A jugar!</button>`;
    }

    /* ---------------------------- Partidas ---------------------------- */
    const solucionDiaria = (dia) => J.azar.barajar(idsBase, J.azar.generador(J.azar.hash(`${C.sal}|${dia}`)));
    const nuevaPartida = (solucion, extra = {}) =>
      Object.assign({ solucion, orden: idsBase.slice(), intentos: [], terminado: false, ganado: false }, extra);
    const esValida = (g) =>
      g && Array.isArray(g.solucion) && g.solucion.length === N && g.solucion.every((id) => porId[id]) &&
      Array.isArray(g.orden) && g.orden.length === N;

    function guardar() {
      J.almacen.guardar(modo === 'diario' ? CLAVES.diario : CLAVES.practica, partida);
    }

    function cargarModo(m, { abrirResultado = false } = {}) {
      modo = m;
      J.almacen.guardar(CLAVES.modo, modo);
      app.querySelectorAll('[data-modo]').forEach((b) => {
        const activa = b.dataset.modo === modo;
        b.classList.toggle('activa', activa);
        b.setAttribute('aria-selected', activa);
      });
      if (modo === 'diario') {
        const hoy = J.fecha.hoy();
        const sol = solucionDiaria(hoy);
        const g = J.almacen.leer(CLAVES.diario, null);
        partida = esValida(g) && g.dia === hoy && g.solucion.join() === sol.join() ? g : nuevaPartida(sol, { dia: hoy });
        racha.actualizar(hoy);
      } else {
        const g = J.almacen.leer(CLAVES.practica, null);
        partida = esValida(g) ? g : nuevaPartida(J.azar.barajar(idsBase));
      }
      guardar();
      seleccion = null;
      bloqueado = false;
      logrosRecientes = [];
      pintarTodo();
      if (abrirResultado && partida.terminado) setTimeout(abrirEstadisticas, 350);
    }

    /* ---------------------------- Dibujo ---------------------------- */
    /** ¿Se sabe (por algún intento) que esta pieza va en esta posición? */
    const confirmada = (id, pos) => partida.intentos.some((t) => t.aciertos[pos] && t.orden[pos] === id);

    function pintarTodo() {
      partida.orden.forEach((id, pos) => {
        const el = elPieza[id];
        el.classList.remove('seleccionada', 'arrastrando', 'ola');
        el.style.transform = '';
        ranuras[pos].appendChild(el);
      });
      historial.innerHTML = partida.intentos.length
        ? partida.intentos.map((t, i) => htmlIntento(t, i)).join('')
        : `<p class="historial-vacio">Tus intentos aparecerán aquí.<br>Las posiciones correctas se marcarán con ✓</p>`;
      historial.scrollTop = historial.scrollHeight;
      actualizarMarcas();
      actualizarProgreso();
      actualizarEstado();
      actualizarControles();
    }

    function htmlIntento(t, i, nuevo = false) {
      const n = t.aciertos.filter(Boolean).length;
      return `<div class="h-fila ${nuevo ? 'nueva' : ''}">
        <span class="h-num">${i + 1}</span>
        <div class="h-piezas">${t.orden
          .map(
            (id, p) =>
              `<span class="h-punto ${t.aciertos[p] ? 'ok' : ''} ${C.forma === 'disco' ? 'con-etiqueta' : ''}" style="--c:${porId[id].color};--d:${p * 60}ms" title="${porId[id].nombre}${t.aciertos[p] ? ' ✓' : ''}">${
                C.forma === 'disco' ? porId[id].etiqueta || '' : ''
              }</span>`
          )
          .join('')}</div>
        <span class="h-cuenta">${n}/${N}</span>
      </div>`;
    }

    function actualizarMarcas() {
      partida.orden.forEach((id, pos) => {
        const el = elPieza[id];
        const ok = confirmada(id, pos);
        el.classList.toggle('correcta', ok);
        el.setAttribute('aria-label', `${porId[id].nombre}, posición ${pos + 1}${ok ? ', correcta' : ''}`);
        el.setAttribute('aria-pressed', seleccion === pos);
      });
    }

    function actualizarProgreso() {
      const ultimo = partida.intentos[partida.intentos.length - 1];
      const n = ultimo ? ultimo.aciertos.filter(Boolean).length : 0;
      segmentos.forEach((s, i) => s.classList.toggle('on', i < n));
      progreso.querySelector('.progreso-txt').innerHTML = ultimo
        ? `<b>${n}</b> de ${N} en su sitio`
        : `Ordena los ${C.nombrePieza} y comprueba`;
    }

    function actualizarEstado() {
      const usados = partida.intentos.length;
      const intento = `Intento <b>${Math.min(usados + 1, M)}/${M}</b>`;
      if (modo === 'diario') {
        const base = `Reto <b>#${J.fecha.numero(partida.dia)}</b> · ${J.fecha.legible(partida.dia)} · 🔥 <b>${racha.datos.actual}</b>`;
        if (partida.terminado) {
          estado.innerHTML = `${base} · Próxima en <b class="reloj-estado"></b>`;
          J.ui.cuentaAtras(estado.querySelector('.reloj-estado'), () => cargarModo('diario'));
        } else estado.innerHTML = `${base} · ${intento}`;
      } else {
        estado.innerHTML = partida.terminado ? 'Práctica terminada' : `Modo práctica · ${intento}`;
      }
    }

    function actualizarControles() {
      fila.classList.toggle('terminada', partida.terminado);
      if (partida.terminado) {
        btnComprobar.textContent = modo === 'practica' ? C.textoPractica : 'Ver resultado';
        pista.textContent = partida.ganado ? C.textoExito : 'Se acabaron los intentos';
      } else {
        btnComprobar.textContent = 'Comprobar';
        pista.textContent =
          seleccion !== null ? 'Ahora toca otra pieza para intercambiarlas' : 'Arrastra o toca dos piezas para intercambiarlas';
      }
    }

    /* ---------------------------- Intercambios ---------------------------- */
    /** Intercambia dos posiciones con animación FLIP. */
    function intercambiar(a, b) {
      if (a === b) return;
      const idA = partida.orden[a];
      const idB = partida.orden[b];
      const elA = elPieza[idA];
      const elB = elPieza[idB];
      const antes = new Map([elA, elB].map((el) => [el, el.getBoundingClientRect()]));
      partida.orden[a] = idB;
      partida.orden[b] = idA;
      [elA, elB].forEach((el) => {
        el.classList.remove('arrastrando');
        el.style.transition = 'none';
        el.style.transform = '';
      });
      ranuras[a].appendChild(elB);
      ranuras[b].appendChild(elA);
      [elA, elB].forEach((el) => {
        const r0 = antes.get(el);
        const r1 = el.getBoundingClientRect();
        el.style.transform = `translate(${r0.left - r1.left}px, ${r0.top - r1.top}px)`;
      });
      void fila.offsetWidth;
      [elA, elB].forEach((el) => {
        el.style.transition = 'transform .32s cubic-bezier(.2,.9,.3,1.25)';
        el.style.transform = '';
        el.addEventListener('transitionend', () => (el.style.transition = ''), { once: true });
      });
      J.ui.vibrar(15);
      if (C.sonido) J.audio.nota(porId[idA].frecuencia || 440, 0.35);
      guardar();
      actualizarMarcas();
    }

    function tocar(pos) {
      if (bloqueado || partida.terminado) return;
      const id = partida.orden[pos];
      if (C.sonido && porId[id].frecuencia) J.audio.nota(porId[id].frecuencia, 0.45);
      if (seleccion === null) {
        seleccion = pos;
        elPieza[id].classList.add('seleccionada');
        J.ui.vibrar(8);
      } else {
        const previa = seleccion;
        elPieza[partida.orden[previa]].classList.remove('seleccionada');
        seleccion = null;
        if (previa !== pos) intercambiar(previa, pos);
      }
      actualizarMarcas();
      actualizarControles();
    }

    function limpiarSeleccion() {
      if (seleccion === null) return;
      elPieza[partida.orden[seleccion]].classList.remove('seleccionada');
      seleccion = null;
      actualizarControles();
    }

    const posDe = (el) => +el.parentElement.dataset.pos;

    function ranuraBajo(x, y) {
      let mejor = null;
      let distMin = Infinity;
      ranuras.forEach((r, i) => {
        const b = r.getBoundingClientRect();
        if (y < b.top - 60 || y > b.bottom + 60) return;
        const d = Math.abs(x - (b.left + b.width / 2));
        if (d < distMin && d < b.width) {
          distMin = d;
          mejor = i;
        }
      });
      return mejor;
    }

    // Arrastrar y soltar con Pointer Events (ratón y táctil)
    fila.addEventListener('pointerdown', (e) => {
      const pz = e.target.closest('.pieza');
      if (!pz || bloqueado || partida.terminado || arrastre) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      arrastre = { pz, id: e.pointerId, x0: e.clientX, y0: e.clientY, movido: false, origen: posDe(pz), destino: null };
      try {
        pz.setPointerCapture(e.pointerId);
      } catch (err) {}
    });
    fila.addEventListener('pointermove', (e) => {
      if (!arrastre || e.pointerId !== arrastre.id) return;
      const dx = e.clientX - arrastre.x0;
      const dy = e.clientY - arrastre.y0;
      if (!arrastre.movido && Math.hypot(dx, dy) < 8) return;
      if (!arrastre.movido) {
        arrastre.movido = true;
        limpiarSeleccion();
        arrastre.pz.classList.add('arrastrando');
      }
      arrastre.pz.style.transform = `translate(${dx}px, ${dy}px) scale(1.1)`;
      const destino = ranuraBajo(e.clientX, e.clientY);
      ranuras.forEach((r, i) => r.classList.toggle('objetivo', i === destino && i !== arrastre.origen));
      arrastre.destino = destino;
    });
    const terminarArrastre = (e, cancelado) => {
      if (!arrastre || e.pointerId !== arrastre.id) return;
      const a = arrastre;
      arrastre = null;
      ranuras.forEach((r) => r.classList.remove('objetivo'));
      if (!a.movido) {
        if (!cancelado) tocar(a.origen);
        return;
      }
      if (!cancelado && a.destino !== null && a.destino !== a.origen) {
        intercambiar(a.origen, a.destino);
      } else {
        a.pz.classList.remove('arrastrando');
        a.pz.style.transition = 'transform .25s ease';
        a.pz.style.transform = '';
        a.pz.addEventListener('transitionend', () => (a.pz.style.transition = ''), { once: true });
      }
    };
    fila.addEventListener('pointerup', (e) => terminarArrastre(e, false));
    fila.addEventListener('pointercancel', (e) => terminarArrastre(e, true));
    // Teclado (accesibilidad): Enter/Espacio sobre una pieza = tocarla
    fila.addEventListener('click', (e) => {
      const pz = e.target.closest('.pieza');
      if (pz && e.detail === 0) tocar(posDe(pz));
    });

    /* ---------------------------- Comprobar ---------------------------- */
    function comprobar() {
      if (bloqueado) return;
      if (partida.terminado) {
        if (modo === 'practica') return reiniciarPractica();
        return abrirEstadisticas();
      }
      limpiarSeleccion();
      const orden = partida.orden.slice();
      if (partida.intentos.some((t) => t.orden.join() === orden.join())) {
        J.ui.toast('Ya probaste este orden');
        fila.classList.remove('sacudir');
        void fila.offsetWidth;
        fila.classList.add('sacudir');
        J.ui.vibrar([30, 40, 30]);
        return;
      }
      const aciertos = orden.map((id, i) => id === partida.solucion[i]);
      partida.intentos.push({ orden, aciertos });
      partida.ganado = aciertos.every(Boolean);
      partida.terminado = partida.ganado || partida.intentos.length >= M;
      let nuevosLogros = [];
      if (partida.terminado && modo === 'diario') {
        nuevosLogros = racha.registrar(partida.dia, { ganado: partida.ganado, intentos: partida.intentos.length }).nuevosLogros;
      }
      guardar();
      bloqueado = true;
      btnComprobar.disabled = true;

      // Revelado escalonado: cada pieza "late" y las correctas se iluminan
      const n = aciertos.filter(Boolean).length;
      orden.forEach((id, pos) => {
        const el = elPieza[id];
        setTimeout(() => {
          el.classList.remove('revisar');
          void el.offsetWidth;
          el.classList.add('revisar');
          if (aciertos[pos]) {
            el.classList.add('correcta');
            J.ui.vibrar(12);
            if (C.sonido && porId[id].frecuencia) J.audio.nota(porId[id].frecuencia, 0.3, 0, 0.1);
          }
        }, pos * 140);
      });
      setTimeout(() => {
        const vacio = historial.querySelector('.historial-vacio');
        if (vacio) vacio.remove();
        historial.insertAdjacentHTML('beforeend', htmlIntento(partida.intentos[partida.intentos.length - 1], partida.intentos.length - 1, true));
        historial.scrollTo({ top: historial.scrollHeight, behavior: 'smooth' });
        P.forEach((p) => elPieza[p.id].classList.remove('revisar'));
        bloqueado = false;
        btnComprobar.disabled = false;
        actualizarMarcas();
        actualizarProgreso();
        actualizarEstado();
        actualizarControles();
        if (partida.ganado) celebrar(nuevosLogros);
        else if (partida.terminado) perder(nuevosLogros);
        else if (n === N - 2) J.ui.toast('¡Casi! Solo te faltan dos 🔥');
        else if (n > 0 && n >= Math.max(...partida.intentos.slice(0, -1).map((t) => t.aciertos.filter(Boolean).length), 0) + 2)
          J.ui.toast('¡Gran avance! 💪');
      }, N * 140 + 380);
    }

    // Los logros recién conseguidos se muestran dentro de la ventana de resultado
    let logrosRecientes = [];
    function avisarLogros(lista) {
      logrosRecientes = lista;
    }
    const htmlLogrosRecientes = () =>
      logrosRecientes.length
        ? `<div class="nuevos-logros">${logrosRecientes.map((l) => `<span>${l.icono} ¡Logro desbloqueado! <b>${l.titulo}</b></span>`).join('')}</div>`
        : '';

    function celebrar(nuevosLogros) {
      // Se elige el mensaje una vez y se reutiliza en la ventana de resultado
      partida.mensaje = J.Racha.mensajeVictoria(partida.intentos.length, M);
      guardar();
      J.ui.toast(partida.mensaje, 1700);
      partida.orden.forEach((id, i) => {
        const el = elPieza[id];
        el.style.setProperty('--i', i);
        el.classList.add('ola');
      });
      if (C.sonido) J.audio.arpegio(partida.solucion.map((id) => porId[id].frecuencia).filter(Boolean));
      J.ui.vibrar([40, 60, 40, 60, 120]);
      setTimeout(() => J.ui.confeti(), 200);
      avisarLogros(nuevosLogros);
      setTimeout(abrirEstadisticas, 1900);
    }

    function perder(nuevosLogros) {
      J.ui.toast('¡Se acabaron los intentos!', 2400);
      J.ui.vibrar(150);
      avisarLogros(nuevosLogros);
      setTimeout(abrirEstadisticas, 1700);
    }

    function reiniciarPractica() {
      J.ui.cerrar('m-stats');
      if (modo !== 'practica') return cargarModo('practica');
      let sol;
      do sol = J.azar.barajar(idsBase);
      while (sol.join() === partida.solucion.join());
      partida = nuevaPartida(sol);
      guardar();
      seleccion = null;
      pintarTodo();
      J.ui.toast('¡Nueva secuencia! 🎯');
    }

    /* ---------------------------- Resultado ---------------------------- */
    function textoCompartir() {
      const n = partida.intentos.length;
      const titulo = modo === 'diario' ? `${C.nombre} #${J.fecha.numero(partida.dia)}` : `${C.nombre} (práctica)`;
      const linea = partida.ganado
        ? `Resuelto en ${n} ${n === 1 ? 'intento' : 'intentos'}`
        : `Sin resolver (X/${M})`;
      return J.Compartir.texto({
        titulo,
        lineas: [linea],
        filas: partida.intentos.map((t) => t.aciertos.map((a) => (a ? 'si' : 'no'))),
        mapa: J.Compartir.MAPAS.posiciones,
        pie: modo === 'diario' && racha.datos.actual > 0 ? `🔥 Racha: ${racha.datos.actual}` : '',
        enlace: J.Compartir.enlace(C.rutaPublica),
      });
    }

    function htmlResultado() {
      if (!partida.terminado) return '';
      const n = partida.intentos.length;
      const sol = partida.solucion
        .map(
          (id, i) =>
            `<span class="sol-pieza" style="--c:${porId[id].color};--i:${i}"><span class="punto ${C.forma === 'disco' ? 'con-etiqueta' : ''}">${
              C.forma === 'disco' ? porId[id].etiqueta || '' : ''
            }</span><small>${porId[id].nombre}</small></span>`
        )
        .join('');
      const pie =
        modo === 'diario'
          ? `<div class="cuenta"><div class="lbl">Próximo reto</div><div class="reloj" id="reloj-modal"></div></div>`
          : `<button class="btn btn-secundario" id="btn-otra">${C.textoPractica}</button>`;
      return `<div class="resultado">
          <div class="titular">${partida.ganado ? partida.mensaje || J.Racha.mensajeVictoria(n, M) : 'Esta vez no ha podido ser'}</div>
          <p class="detalle">${
            partida.ganado ? `Resuelto en <b>${n}</b> ${n === 1 ? 'intento' : 'intentos'}.` : `${J.Racha.mensajeDerrota()} La secuencia era:`
          }</p>
          <div class="solucion">${sol}</div>
          ${htmlLogrosRecientes()}
          <div class="pie-resultado">${pie}
            <button class="btn btn-verde" id="btn-compartir">${J.iconos.compartir} Compartir</button>
          </div>
        </div><div class="separador"></div>`;
    }

    function abrirEstadisticas() {
      const cuerpo = document.getElementById('stats-cuerpo');
      const resaltar = modo === 'diario' && partida.ganado ? partida.intentos.length : null;
      cuerpo.innerHTML = `${htmlResultado()}
        ${modo === 'practica' ? '<p class="suave centro">Estadísticas del modo diario</p>' : ''}
        ${racha.htmlResumen(J.fecha.hoy(), { resaltar })}
        ${modo === 'diario' && partida.terminado ? `<button class="btn btn-secundario btn-ancho" id="btn-practica" style="margin-top:18px">🎯 Seguir jugando en modo práctica</button>` : ''}`;
      J.ui.cuentaAtras(document.getElementById('reloj-modal'), () => cargarModo('diario'));
      J.Compartir.conectarBoton(document.getElementById('btn-compartir'), textoCompartir);
      const otra = document.getElementById('btn-otra');
      if (otra) otra.addEventListener('click', reiniciarPractica);
      const prac = document.getElementById('btn-practica');
      if (prac)
        prac.addEventListener('click', () => {
          J.ui.cerrar('m-stats');
          cargarModo('practica');
        });
      J.ui.abrir('m-stats');
    }

    /* ---------------------------- Eventos ---------------------------- */
    btnComprobar.addEventListener('click', comprobar);
    app.querySelectorAll('[data-modo]').forEach((b) =>
      b.addEventListener('click', () => {
        b.blur();
        if (b.dataset.modo !== modo && !bloqueado) cargarModo(b.dataset.modo);
      })
    );
    app.querySelector('[data-accion="ayuda"]').addEventListener('click', () => J.ui.abrir('m-ayuda'));
    app.querySelector('[data-accion="stats"]').addEventListener('click', abrirEstadisticas);
    app.querySelector('[data-accion="ajustes"]').addEventListener('click', () => J.ui.abrir('m-ajustes'));
    J.ui.conectarAjustes(() => modo === 'diario' && cargarModo('diario'));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !J.ui.hayModalAbierto()) limpiarSeleccion();
    });

    const comprobarNuevoDia = () => {
      if (modo === 'diario' && !bloqueado && !arrastre && partida.dia !== J.fecha.hoy()) {
        cargarModo('diario');
        J.ui.toast('¡Nuevo reto disponible! ✨', 2400);
      }
    };
    setInterval(comprobarNuevoDia, 20000);
    document.addEventListener('visibilitychange', () => !document.hidden && comprobarNuevoDia());

    /* ---------------------------- Arranque ---------------------------- */
    if (/practica/.test(location.hash)) modo = 'practica';
    cargarModo(modo, { abrirResultado: true });
    if (!J.almacen.leer(CLAVES.ayuda, false)) {
      J.almacen.guardar(CLAVES.ayuda, true);
      setTimeout(() => J.ui.abrir('m-ayuda'), 300);
    }
  };
})(window);
