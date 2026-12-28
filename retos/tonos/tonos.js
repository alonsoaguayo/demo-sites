/* ==========================================================================
   TONOS — motor de "descubre el orden"
   Juegos.iniciarOrden(opciones) dibuja el juego completo dentro de #app.
   Las piezas (colores) y su aspecto (refrescos, pelotas, gatitos, piruletas)
   se configuran sin tocar el motor.

   Regla de feedback (Opción B): tras cada intento se marcan SOLO las
   posiciones correctas. Las incorrectas no dan ninguna información.
   Nivel EXPERTO: solo se dice CUÁNTAS están en su sitio, no cuáles.

   Requiere: comun/nucleo.js, comun/racha.js, comun/compartir.js
   ========================================================================== */
(function (global) {
  'use strict';
  const J = global.Juegos;

  /* ------------------------------------------------------------------------
     ASPECTOS de las piezas (elegibles en Ajustes). Dibujados en SVG/CSS y
     coloreados con la variable --c de cada pieza: no usan imágenes externas.
     ------------------------------------------------------------------------ */
  const oscuro = (p) => `color-mix(in srgb,var(--c) ${p}%,#000)`;
  const ASPECTOS = {
    refresco: {
      nombre: 'Botellas de refresco',
      plural: 'botellas',
      html: () => `<svg class="figura fig-refresco" viewBox="0 0 40 100" aria-hidden="true">
        <rect x="14" y="1" width="12" height="7" rx="2" style="fill:${oscuro(55)}"/>
        <path d="M15 8h10v7c0 5 9 9 9 20v10c0 4-3 6-3 9s3 5 3 9v26c0 5-3 8-8 8H14c-5 0-8-3-8-8V63c0-4 3-6 3-9s-3-5-3-9V35c0-11 9-15 9-20z" style="fill:var(--c)"/>
        <path d="M27 40v52c4 0 6-2 6-6V64c-2-3-2-7 0-10V36c0-6-3-10-6-13z" style="fill:${oscuro(78)}"/>
        <rect x="6.5" y="64" width="27" height="14" style="fill:#fff;opacity:.9"/>
        <path d="M7 72c5-5 9 3 14-1s8-4 12 0" style="fill:none;stroke:var(--c);stroke-width:2.6"/>
        <path d="M11 36c0-7 4-10 6-14M10 84v8" style="fill:none;stroke:#fff;stroke-opacity:.5;stroke-width:2.6;stroke-linecap:round"/>
      </svg>`,
    },
    pelota: {
      nombre: 'Pelotas',
      plural: 'pelotas',
      html: () => `<span class="figura fig-pelota" aria-hidden="true"><span class="costura"></span></span>`,
    },
    gatito: {
      nombre: 'Gatitos',
      plural: 'gatitos',
      html: () => `<svg class="figura fig-gato" viewBox="0 0 60 74" aria-hidden="true">
        <path d="M45 64c11 2 14-8 9-14" style="fill:none;stroke:${oscuro(80)};stroke-width:5;stroke-linecap:round"/>
        <ellipse cx="30" cy="54" rx="18" ry="16" style="fill:var(--c)"/>
        <ellipse cx="30" cy="58" rx="9" ry="10" style="fill:#fff;opacity:.35"/>
        <ellipse cx="22" cy="69" rx="6" ry="3.6" style="fill:${oscuro(80)}"/>
        <ellipse cx="38" cy="69" rx="6" ry="3.6" style="fill:${oscuro(80)}"/>
        <path d="M13 22L15 3l13 11zM47 22L45 3L32 14z" style="fill:var(--c)"/>
        <path d="M17 16l1-8 6 5zM43 16l-1-8-6 5z" style="fill:#ffb3c7;opacity:.85"/>
        <circle cx="30" cy="27" r="17" style="fill:var(--c)"/>
        <ellipse cx="23.5" cy="26" rx="3.8" ry="4.6" fill="#fff"/><ellipse cx="36.5" cy="26" rx="3.8" ry="4.6" fill="#fff"/>
        <circle cx="24.2" cy="27" r="2.3" fill="#1b1b2b"/><circle cx="37.2" cy="27" r="2.3" fill="#1b1b2b"/>
        <circle cx="25" cy="26" r=".8" fill="#fff"/><circle cx="38" cy="26" r=".8" fill="#fff"/>
        <path d="M28 33h4l-2 2.4z" fill="#ff7aa2"/>
        <path d="M30 35.4c-1 2-3 2-4.2 1M30 35.4c1 2 3 2 4.2 1" stroke="#1b1b2b" stroke-width="1" fill="none" stroke-linecap="round"/>
        <path d="M21 33l-10-1.5M21 35.5l-10 2M39 33l10-1.5M39 35.5l10 2" stroke="#fff" stroke-opacity=".75" stroke-width="1"/>
      </svg>`,
    },
    piruleta: {
      nombre: 'Piruletas',
      plural: 'piruletas',
      html: () => `<svg class="figura fig-piruleta" viewBox="0 0 50 100" aria-hidden="true">
        <rect x="23" y="42" width="4" height="56" rx="2" fill="#eef0f7"/>
        <circle cx="25" cy="25" r="23" style="fill:var(--c)"/>
        <path d="M25 25a2.5 2.5 0 0 1 5 0a5 5 0 0 1-10 0a7.5 7.5 0 0 1 15 0a10 10 0 0 1-20 0a12.5 12.5 0 0 1 25 0a15 15 0 0 1-30 0a17.5 17.5 0 0 1 35 0" stroke="#fff" stroke-opacity=".75" stroke-width="3" fill="none" stroke-linecap="round"/>
        <ellipse cx="16" cy="13" rx="5" ry="3" fill="#fff" opacity=".5" transform="rotate(-35 16 13)"/>
      </svg>`,
    },
  };
  J.ASPECTOS_TONOS = ASPECTOS;

  J.iniciarOrden = function (opciones) {
    const C = Object.assign(
      {
        nombre: 'TONOS',
        prefijo: 'tonos',
        sal: 'tonos-v1',
        maxIntentos: 8,
        piezas: [], // [{id, nombre, color}]
        aspecto: 'refresco', // aspecto por defecto
        inicio: '../index.html',
        rutaPublica: 'tonos/', // ruta del juego dentro del sitio publicado (para el enlace compartido)
        nombrePieza: 'colores', // texto: "ordena los 6 colores"
        textoPractica: 'Nueva secuencia',
        textoExito: '¡Secuencia descubierta!',
        ayudaExtra: '',
      },
      opciones
    );
    const P = C.piezas;
    const N = P.length;
    // Niveles de dificultad: cada uno con su reto diario, su racha y sus intentos
    const NIVELES = {
      normal: { nombre: 'Normal', max: C.maxIntentos, prefijo: C.prefijo, sal: C.sal },
      experto: { nombre: 'Experto', max: C.maxIntentosExperto || 12, prefijo: `${C.prefijo}-experto`, sal: `${C.sal}-experto` },
    };
    let nivel = J.almacen.leer(`${C.prefijo}:nivel`, 'normal') === 'experto' ? 'experto' : 'normal';
    if (/experto/.test(location.hash)) nivel = 'experto';
    else if (/normal/.test(location.hash)) nivel = 'normal';
    const esExperto = () => nivel === 'experto';
    let M = NIVELES[nivel].max;
    const porId = Object.fromEntries(P.map((p) => [p.id, p]));
    const idsBase = P.map((p) => p.id);

    const rachas = {
      normal: new J.Racha(`${NIVELES.normal.prefijo}:racha`, { maxIntentos: NIVELES.normal.max }),
      experto: new J.Racha(`${NIVELES.experto.prefijo}:racha`, { maxIntentos: NIVELES.experto.max }),
    };
    let racha = rachas[nivel];
    const CLAVES = {
      modo: `${C.prefijo}:modo`,
      nivel: `${C.prefijo}:nivel`,
      ayuda: `${C.prefijo}:ayuda-vista`,
      get diario() {
        return `${NIVELES[nivel].prefijo}:partida:diario`;
      },
      get practica() {
        return `${NIVELES[nivel].prefijo}:partida:practica`;
      },
    };

    let modo = J.almacen.leer(CLAVES.modo, 'diario') === 'practica' ? 'practica' : 'diario';
    let partida = null; // {dia?, solucion[], orden[], intentos:[{orden[], aciertos[]}], terminado, ganado}
    let seleccion = null;
    let bloqueado = false;
    let arrastre = null;
    const CLAVE_ASPECTO = `${C.prefijo}:aspecto`;
    let aspecto = J.almacen.leer(CLAVE_ASPECTO, C.aspecto);
    if (!ASPECTOS[aspecto]) aspecto = 'refresco';
    const pluralPiezas = () => J.t(ASPECTOS[aspecto].plural);
    const nombreDe = (id) => J.t(porId[id].nombre); // nombre del color traducido
    const sfx = (nombre, i) => J.sonido && J.sonido.efecto(nombre, i);

    /* ---------------------------- Interfaz ---------------------------- */
    const app = document.getElementById('app');
    app.classList.add('tonos-app');
    app.innerHTML = `
      ${J.ui.barra(C.nombre, C.inicio)}
      <nav class="pestanas" role="tablist" aria-label="${J.t('Modo de juego')}">
        <button role="tab" data-modo="diario">${J.t('Diario')}</button>
        <button role="tab" data-modo="practica">${J.t('Práctica')}</button>
      </nav>
      <div class="niveles" role="radiogroup" aria-label="${J.t('Nivel de dificultad')}">
        <button role="radio" data-nivel="normal">🟢 ${J.t('Normal')}</button>
        <button role="radio" data-nivel="experto">🔥 ${J.t('Experto')}</button>
      </div>
      <p class="estado" id="estado" aria-live="polite"></p>
      <section class="secreto" id="secreto" aria-label="${J.t('Secuencia secreta')}"></section>
      <section class="historial" id="historial" aria-label="${J.t('Intentos anteriores')}"></section>
      <main class="tonos-zona">
        <div class="progreso" id="progreso" aria-live="polite"></div>
        <div class="fila-piezas" id="fila" style="--n:${N}"></div>
        <p class="pista" id="pista"></p>
        <button class="btn btn-principal btn-comprobar" id="comprobar" data-sonido-propio>${J.t('Comprobar')}</button>
      </main>
      ${J.ui.modal('m-ayuda', J.t('Cómo jugar'), htmlAyuda())}
      ${J.ui.modal('m-stats', J.t('Estadísticas'), '<div id="stats-cuerpo"></div>')}
      ${J.ui.modal(
        'm-ajustes',
        J.t('Ajustes'),
        J.ui.htmlAjustes(
          `<div class="ajuste">
                <div><b>${J.t('Aspecto de las piezas')}</b><p class="suave">${J.t('Elige cómo se ven tus colores.')}</p></div>
                <select id="aj-aspecto" aria-label="${J.t('Aspecto de las piezas')}">${Object.entries(ASPECTOS)
                  .map(([k, a]) => `<option value="${k}">${J.t(a.nombre)}</option>`)
                  .join('')}</select>
              </div>`
        )
      )}
    `;
    const $ = (s) => app.querySelector(s);
    const fila = $('#fila');
    const historial = $('#historial');
    const progreso = $('#progreso');
    const estado = $('#estado');
    const pista = $('#pista');
    const btnComprobar = $('#comprobar');
    const secreto = $('#secreto');

    // Ranuras fijas; las piezas se mueven entre ellas
    fila.innerHTML = Array.from({ length: N }, (_, i) => `<div class="ranura" data-pos="${i}"><span class="num-pos">${i + 1}</span></div>`).join('');
    const ranuras = [...fila.children];
    const elPieza = {};
    P.forEach((p) => {
      const b = document.createElement('button');
      b.className = 'pieza';
      b.dataset.id = p.id;
      b.style.setProperty('--c', p.color);
      elPieza[p.id] = b;
    });
    function dibujarPiezas() {
      P.forEach((p, i) => {
        elPieza[p.id].style.setProperty('--d', i * 430); // desfase de la animación "respira"
        const figura = ASPECTOS[aspecto].html();
        elPieza[p.id].innerHTML = `<span class="cuerpo">${figura}</span><span class="nombre">${J.t(p.nombre)}</span><span class="marca" aria-hidden="true">✓</span>`;
      });
      fila.dataset.aspecto = aspecto;
    }
    dibujarPiezas();

    progreso.innerHTML = `<div class="segmentos">${'<i></i>'.repeat(N)}</div><span class="progreso-txt"></span>`;
    const segmentos = [...progreso.querySelectorAll('i')];

    function htmlAyuda() {
      const muestra = P.map((p) => `<span class="punto" style="--c:${p.color}" title="${J.t(p.nombre)}"></span>`).join('');
      return `
        <p>${J.t('<b>🎯 Tu objetivo:</b> poner estos {n} colores en el <b>orden secreto</b>. Cada uno sale una sola vez:', { n: N })}</p>
        <div class="muestra">${muestra}</div>
        <ul>
          <li>${J.t('<b>Arrastra</b> una pieza sobre otra, o <b>toca dos</b>, para intercambiarlas.')}</li>
          <li>${J.t('Pulsa <b>Comprobar</b>. Las posiciones correctas se marcan con <span class="chip-ok">✓</span>.')}</li>
          <li>${J.t('Ejemplo: si el rojo está el primero y sale ✓, el orden secreto <b>empieza por rojo</b>.')}</li>
          <li>${J.t('Las incorrectas <b>no se marcan</b>: ¡tendrás que deducirlo!')}</li>
          <li>${J.t('Tienes <b>{n} intentos</b> para descubrir el orden completo.', { n: NIVELES.normal.max })}</li>
        </ul>
        <p style="margin-top:10px">${J.t('<b>🔥 Nivel Experto:</b> solo te decimos <b>cuántas</b> están en su sitio, nunca cuáles. Tienes {n} intentos y una racha propia. ¡Deducción pura!', { n: NIVELES.experto.max })}</p>
        <div class="separador"></div>
        <p>${J.t('<b>📅 Diario:</b> una secuencia al día, la misma para todos. ¡Mantén tu racha!')}</p>
        <p>${J.t('<b>🎯 Práctica:</b> secuencias ilimitadas para entrenar.')}</p>
        <button class="btn btn-principal btn-ancho" data-cerrar style="margin-top:16px">${J.t('¡A jugar!')}</button>`;
    }

    /* ---------------------------- Partidas ---------------------------- */
    const solucionDiaria = (dia) => J.azar.barajar(idsBase, J.azar.generador(J.azar.hash(`${NIVELES[nivel].sal}|${dia}`)));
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
      // Aplicar el nivel de dificultad
      M = NIVELES[nivel].max;
      racha = rachas[nivel];
      app.classList.toggle('nivel-experto', esExperto());
      app.querySelectorAll('[data-nivel]').forEach((b) => {
        const activo = b.dataset.nivel === nivel;
        b.classList.toggle('activa', activo);
        b.setAttribute('aria-checked', activo);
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
      if (!partida.terminado) chocolatear();
      if (abrirResultado && partida.terminado) setTimeout(abrirEstadisticas, 350);
    }

    /* ---------------------------- Dibujo ---------------------------- */
    /** ¿Se sabe (por algún intento) que esta pieza va en esta posición? */
    const confirmada = (id, pos) => !esExperto() && partida.intentos.some((t) => t.aciertos[pos] && t.orden[pos] === id);

    function pintarTodo() {
      partida.orden.forEach((id, pos) => {
        const el = elPieza[id];
        el.classList.remove('seleccionada', 'arrastrando', 'ola');
        el.style.transform = '';
        ranuras[pos].appendChild(el);
      });
      historial.innerHTML = partida.intentos.length ? partida.intentos.map((t, i) => htmlIntento(t, i)).join('') : htmlInstrucciones();
      historial.scrollTop = partida.intentos.length ? historial.scrollHeight : 0; // sin intentos, que se vea el objetivo
      pintarSecreto(false);
      actualizarMarcas();
      actualizarProgreso();
      actualizarEstado();
      actualizarControles();
    }

    /** Instrucciones visuales mientras no hay intentos. */
    function htmlInstrucciones() {
      return `<div class="historial-vacio">
        <p class="pasos-obj">${J.t('🎯 Pon los {n} colores en el <b>orden secreto</b>', { n: N })}</p>
        <ol class="pasos">
          <li><b>1</b><span>${J.t('Toca dos {piezas} para <b>intercambiar su posición</b> 🔄', { piezas: pluralPiezas() })}</span></li>
          <li><b>2</b><span>${J.t('Pulsa <b>Comprobar</b> ✅')}</span></li>
          ${
            esExperto()
              ? `<li><b>3</b><span>${J.t('Solo verás <b>cuántas</b> están en su sitio, no cuáles. ¡Compara tus intentos y deduce! 🧠')}</span></li>`
              : `<li><b>3</b><span>${J.t('Las que estén en su sitio se marcan con ✓ y <b>se destapan arriba</b> 🔓')}</span></li>`
          }
        </ol>
      </div>`;
    }

    /** Fila de la secuencia secreta: "?" que se destapan al acertar. */
    let conocidasAntes = new Set();
    function pintarSecreto(animar = true) {
      const conocidas = new Set();
      const huecos = partida.solucion.map((idSol, pos) => {
        const t = esExperto() ? null : partida.intentos.find((x) => x.aciertos[pos]);
        const id = partida.terminado ? idSol : t ? t.orden[pos] : null;
        if (!id) return `<span class="hueco" title="${J.t('Posición {n}: desconocida', { n: pos + 1 })}">?</span>`;
        conocidas.add(pos);
        const nuevo = animar && !conocidasAntes.has(pos);
        const p = porId[id];
        return `<span class="hueco destapado ${nuevo ? 'nuevo' : ''}" style="--c:${p.color};--d:${pos * 80}ms" title="${J.t('Posición {n}', { n: pos + 1 })}: ${J.t(p.nombre)}"></span>`;
      });
      conocidasAntes = conocidas;
      const total = conocidas.size;
      secreto.innerHTML = `<span class="secreto-tit">${partida.terminado ? (partida.ganado ? J.t('🔓 ¡Secuencia descubierta!') : J.t('🔓 La secuencia era')) : esExperto() ? J.t('🔒 Secuencia secreta · nivel experto') : J.t('🔒 Secuencia secreta · {a}/{b}', { a: total, b: N })}</span>
        <div class="secreto-fila">${huecos.join('')}</div>`;
    }

    function htmlIntento(t, i, nuevo = false) {
      const n = t.aciertos.filter(Boolean).length;
      return `<div class="h-fila ${nuevo ? 'nueva' : ''}">
        <span class="h-num">${i + 1}</span>
        <div class="h-piezas">${t.orden
          .map(
            (id, p) =>
              `<span class="h-punto ${t.aciertos[p] && !esExperto() ? 'ok' : ''}" style="--c:${porId[id].color};--d:${p * 60}ms" title="${nombreDe(id)}${t.aciertos[p] && !esExperto() ? ' ✓' : ''}"></span>`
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
        el.setAttribute('aria-label', `${nombreDe(id)}, ${J.t('Posición {n}', { n: pos + 1 })}${ok ? ', ' + J.t('correcta') : ''}`);
        el.setAttribute('aria-pressed', seleccion === pos);
      });
    }

    function actualizarProgreso() {
      const ultimo = partida.intentos[partida.intentos.length - 1];
      const n = ultimo ? ultimo.aciertos.filter(Boolean).length : 0;
      segmentos.forEach((s, i) => s.classList.toggle('on', i < n));
      progreso.querySelector('.progreso-txt').innerHTML = ultimo
        ? J.t('<b>{a}</b> de {b} en su sitio', { a: n, b: N })
        : J.t('Ordena los colores y comprueba');
    }

    function actualizarEstado() {
      const usados = partida.intentos.length;
      const intento = J.t('Intento <b>{a}/{b}</b>', { a: Math.min(usados + 1, M), b: M });
      if (modo === 'diario') {
        const base = `${J.t('Reto <b>#{n}</b>', { n: J.fecha.numero(partida.dia) })} · ${J.fecha.legible(partida.dia)} · 🔥 <b>${racha.datos.actual}</b>`;
        if (partida.terminado) {
          estado.innerHTML = `${base} · ${J.t('Próxima en')} <b class="reloj-estado"></b>`;
          J.ui.cuentaAtras(estado.querySelector('.reloj-estado'), () => cargarModo('diario'));
        } else estado.innerHTML = `${base} · ${intento}`;
      } else {
        estado.innerHTML = partida.terminado ? J.t('Práctica terminada') : `${J.t('Modo práctica')} · ${intento}`;
      }
    }

    function actualizarControles() {
      fila.classList.toggle('terminada', partida.terminado);
      if (partida.terminado) {
        btnComprobar.textContent = modo === 'practica' ? J.t(C.textoPractica) : J.t('Ver resultado');
        pista.textContent = partida.ganado ? J.t(C.textoExito) : J.t('Se acabaron los intentos');
      } else {
        btnComprobar.textContent = J.t('Comprobar');
        pista.textContent =
          seleccion !== null ? J.t('Ahora toca otra pieza para intercambiarlas') : J.t('Arrastra o toca dos piezas para intercambiarlas');
      }
    }

    /* ---------------------------- Chocolateo inicial ---------------------------- */
    /**
     * Baraja visualmente las piezas durante ~1,3 s antes de empezar, para que se
     * entienda que hay que moverlas hasta dar con el orden oculto. Es solo una
     * animación: al terminar, las piezas quedan en el orden inicial real.
     */
    let chocolateando = false;
    let chocolateoPendiente = null;
    /**
     * Programa el chocolateo: espera a que no haya ventanas abiertas (p. ej. «Cómo
     * jugar» la primera vez) para que se vea. Si el navegador aún no permite
     * sonido (no se ha tocado la pantalla), el barajado se ve igualmente en silencio.
     */
    function chocolatear() {
      clearTimeout(chocolateoPendiente);
      const intentar = () => {
        if (chocolateando) return;
        if (J.ui.hayModalAbierto()) return (chocolateoPendiente = setTimeout(intentar, 250));
        ejecutarChocolateo();
      };
      chocolateoPendiente = setTimeout(intentar, 450);
    }
    function ejecutarChocolateo() {
      if (chocolateando || partida.terminado) return;
      if (global.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      chocolateando = true;
      limpiarSeleccion();
      bloqueado = true;
      fila.classList.add('chocolateo');
      const PASOS = 6;
      const RITMO = 190; // ms entre movimientos
      // Coloca las piezas en el orden dado animando el desplazamiento (técnica FLIP)
      const colocarEn = (orden, dur) => {
        const antes = new Map(P.map((p) => [p.id, elPieza[p.id].getBoundingClientRect()]));
        orden.forEach((id, pos) => ranuras[pos].appendChild(elPieza[id]));
        P.forEach((p) => {
          const el = elPieza[p.id];
          const r0 = antes.get(p.id);
          const r1 = el.getBoundingClientRect();
          el.style.transition = 'none';
          el.style.transform = `translate(${r0.left - r1.left}px, ${r0.top - r1.top}px)`;
        });
        void fila.offsetWidth;
        P.forEach((p) => {
          const el = elPieza[p.id];
          const salto = -14 - Math.random() * 22; // cada pieza "vuela" a distinta altura
          el.style.transition = `transform ${dur}ms cubic-bezier(.3,.7,.4,1)`;
          el.style.transform = `translateY(${salto}px) rotate(${(Math.random() - 0.5) * 24}deg)`;
          setTimeout(() => (el.style.transform = ''), dur * 0.55);
        });
      };
      for (let k = 0; k < PASOS; k++) {
        setTimeout(() => {
          colocarEn(J.azar.barajar(idsBase), RITMO);
          sfx('intercambio');
          J.ui.vibrar(8);
        }, 250 + k * RITMO);
      }
      // Último paso: orden real de la partida
      setTimeout(() => {
        colocarEn(partida.orden, 260);
        sfx('seleccion');
      }, 250 + PASOS * RITMO);
      setTimeout(() => {
        P.forEach((p) => (elPieza[p.id].style.transition = ''));
        fila.classList.remove('chocolateo');
        chocolateando = false;
        bloqueado = false;
        actualizarMarcas();
      }, 250 + PASOS * RITMO + 420);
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
      sfx('intercambio');
      movimientos++;
      guardar();
      actualizarMarcas();
    }

    let movimientos = 0; // intercambios hechos desde el último "Comprobar"
    function tocar(pos) {
      if (bloqueado || partida.terminado) return;
      const id = partida.orden[pos];
      if (seleccion === null) sfx('seleccion');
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
        J.ui.toast(J.t('Ya probaste este orden'));
        sfx('error');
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
      movimientos = 0;
      sfx('comprobar');

      // Revelado escalonado: cada pieza "late" y las correctas se iluminan
      const n = aciertos.filter(Boolean).length;
      let contados = 0;
      orden.forEach((id, pos) => {
        const el = elPieza[id];
        setTimeout(() => {
          el.classList.remove('revisar');
          void el.offsetWidth;
          el.classList.add('revisar');
          // En experto no se delata qué piezas aciertan (ni con brillo, ni sonido, ni vibración)
          if (aciertos[pos] && !esExperto()) {
            el.classList.add('correcta');
            J.ui.vibrar(12);
            sfx('acierto', contados);
            contados++;
          }
        }, pos * 140);
      });
      if (esExperto())
        for (let k = 0; k < n; k++) setTimeout(() => (sfx('acierto', k), J.ui.vibrar(12)), N * 140 + k * 160);
      setTimeout(() => {
        const vacio = historial.querySelector('.historial-vacio');
        if (vacio) vacio.remove();
        if (n === 0) sfx('gris');
        pintarSecreto(true);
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
        else if (n === N - 2) J.ui.toast(J.t('¡Casi! Solo te faltan dos 🔥'));
        else if (n > 0 && n >= Math.max(...partida.intentos.slice(0, -1).map((t) => t.aciertos.filter(Boolean).length), 0) + 2)
          J.ui.toast(J.t('¡Gran avance! 💪'));
      }, N * 140 + 380);
    }

    // Los logros recién conseguidos se muestran dentro de la ventana de resultado
    let logrosRecientes = [];
    function avisarLogros(lista) {
      logrosRecientes = lista;
    }
    const htmlLogrosRecientes = () =>
      logrosRecientes.length
        ? `<div class="nuevos-logros">${logrosRecientes.map((l) => `<span>${l.icono} ${J.t('¡Logro desbloqueado!')} <b>${J.t(l.titulo)}</b></span>`).join('')}</div>`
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
      sfx('victoria');
      J.ui.vibrar([40, 60, 40, 60, 120]);
      setTimeout(() => J.ui.confeti(), 200);
      avisarLogros(nuevosLogros);
      setTimeout(abrirEstadisticas, 1900);
    }

    function perder(nuevosLogros) {
      J.ui.toast(J.t('¡Se acabaron los intentos!'), 2400);
      J.ui.vibrar(150);
      sfx('derrota');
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
      movimientos = 0;
      pintarTodo();
      chocolatear();
      J.ui.toast(J.t('¡Nueva secuencia! 🎯'));
    }

    /* ---------------------------- Resultado ---------------------------- */
    function textoCompartir() {
      const n = partida.intentos.length;
      const nombre = esExperto() ? `${C.nombre} ${J.t('EXPERTO')}` : C.nombre;
      const titulo = modo === 'diario' ? `${nombre} #${J.fecha.numero(partida.dia)}` : `${nombre} (${J.t('práctica')})`;
      const linea = partida.ganado
        ? J.tn(n, 'Resuelto en {n} intento', 'Resuelto en {n} intentos')
        : J.t('Sin resolver (X/{m})', { m: M });
      return J.Compartir.texto({
        titulo,
        lineas: [linea],
        // En experto solo se comparte el número de aciertos de cada intento
        filas: partida.intentos.map((t) =>
          esExperto()
            ? t.aciertos.map((_, i) => (i < t.aciertos.filter(Boolean).length ? 'si' : 'no'))
            : t.aciertos.map((a) => (a ? 'si' : 'no'))
        ),
        mapa: J.Compartir.MAPAS.posiciones,
        pie: modo === 'diario' && racha.datos.actual > 0 ? J.t('🔥 Racha: {n}', { n: racha.datos.actual }) : '',
        enlace: J.Compartir.enlace(C.rutaPublica),
      });
    }

    function htmlResultado() {
      if (!partida.terminado) return '';
      const n = partida.intentos.length;
      const sol = partida.solucion
        .map(
          (id, i) =>
            `<span class="sol-pieza" style="--c:${porId[id].color};--i:${i}"><span class="punto"></span><small>${nombreDe(id)}</small></span>`
        )
        .join('');
      const pie =
        modo === 'diario'
          ? `<div class="cuenta"><div class="lbl">${J.t('Próximo reto')}</div><div class="reloj" id="reloj-modal"></div></div>`
          : `<button class="btn btn-secundario" id="btn-otra">${J.t(C.textoPractica)}</button>`;
      return `<div class="resultado">
          ${modo === 'practica' ? `<h3 class="rotulo-modo">${J.t('🎯 Resultado de la práctica')}</h3>` : ''}
          <div class="titular">${partida.ganado ? partida.mensaje || J.Racha.mensajeVictoria(n, M) : J.t('Esta vez no ha podido ser')}</div>
          <p class="detalle">${
            partida.ganado ? J.tn(n, 'Resuelto en <b>{n}</b> intento.', 'Resuelto en <b>{n}</b> intentos.') : `${J.Racha.mensajeDerrota()} ${J.t('La secuencia era:')}`
          }</p>
          <div class="solucion">${sol}</div>
          ${htmlLogrosRecientes()}
          <div class="pie-resultado">${pie}
            <button class="btn btn-verde" id="btn-compartir">${J.iconos.compartir} ${J.t('Compartir')}</button>
          </div>
        </div><div class="separador"></div>`;
    }

    function abrirEstadisticas() {
      const cuerpo = document.getElementById('stats-cuerpo');
      const resaltar = modo === 'diario' && partida.ganado ? partida.intentos.length : null;
      const resumen = racha.htmlResumen(J.fecha.hoy(), { resaltar, plegar: modo === 'diario' && partida.terminado });
      const titulo = J.t('Estadísticas del modo diario');
      const nota = `<p class="suave centro nota-practica">${J.t('Las partidas de práctica no cuentan aquí.')}</p>`;
      // Tras una práctica solo se ve su resultado; las diarias quedan plegadas para no tener que deslizar
      const htmlDiarias =
        modo === 'diario'
          ? resumen
          : partida.terminado
            ? `<details class="diarias"><summary>📊 ${titulo}</summary>${nota}${resumen}</details>`
            : `<h3 class="rotulo-modo">${titulo}</h3>${nota}${resumen}`;
      cuerpo.innerHTML = `${htmlResultado()}
        ${htmlDiarias}
        ${modo === 'diario' && partida.terminado ? `<button class="btn btn-secundario btn-ancho" id="btn-practica" style="margin-top:18px">${J.t('🎯 Seguir jugando en modo práctica')}</button>` : ''}`;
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
    app.querySelectorAll('[data-nivel]').forEach((b) =>
      b.addEventListener('click', () => {
        b.blur();
        if (b.dataset.nivel === nivel || bloqueado) return;
        nivel = b.dataset.nivel;
        J.almacen.guardar(CLAVES.nivel, nivel);
        cargarModo(modo);
        J.ui.toast(esExperto() ? J.t('🔥 Nivel Experto: solo sabrás cuántas aciertas') : J.t('🟢 Nivel Normal'), 2200);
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
        J.ui.toast(J.t('¡Nuevo reto disponible! ✨'), 2400);
      }
    };
    setInterval(comprobarNuevoDia, 20000);
    document.addEventListener('visibilitychange', () => !document.hidden && comprobarNuevoDia());

    /* ---------------------------- Arranque ---------------------------- */
    if (/practica/.test(location.hash)) modo = 'practica';
    cargarModo(modo, { abrirResultado: true });

    const selAspecto = document.getElementById('aj-aspecto');
    if (selAspecto) {
      selAspecto.value = aspecto;
      selAspecto.addEventListener('change', () => {
        aspecto = selAspecto.value;
        J.almacen.guardar(CLAVE_ASPECTO, aspecto);
        dibujarPiezas();
        actualizarMarcas();
        if (!partida.intentos.length) historial.innerHTML = htmlInstrucciones();
        sfx('seleccion');
      });
    }

    /* ---------------------------- Guía por inactividad ---------------------------- */
    // Si el jugador se queda quieto 5 s, se le indica qué hacer a continuación.
    if (J.guia)
      J.guia({
        retraso: 5000,
        paso(veces) {
          if (bloqueado || arrastre || partida.terminado) return null;
          const piezaEn = (pos) => elPieza[partida.orden[pos]];
          if (seleccion !== null) return { el: fila, texto: J.t('Ahora toca otra pieza para intercambiarla con la elegida') };
          if (movimientos > 0) return { el: btnComprobar, texto: J.t('¡Pulsa Comprobar para ver cuántas están en su sitio!') };
          // Dos piezas no confirmadas para la demostración de la "mano"
          const libres = partida.orden.map((id, pos) => pos).filter((pos) => !confirmada(partida.orden[pos], pos));
          const a = libres[0];
          const b = libres[Math.min(libres.length - 1, 2)];
          if (!partida.intentos.length) {
            return veces % 2 === 0 && a !== b
              ? { el: piezaEn(a), extra: [piezaEn(b)], mano: [piezaEn(a), piezaEn(b)], texto: J.t('Toca dos {piezas} para intercambiar su posición 🔄', { piezas: pluralPiezas() }) }
              : { el: secreto, texto: J.t('Adivina el orden secreto de estos {n} colores 🔒', { n: N }) };
          }
          return a !== b && veces % 2 === 0
            ? {
                el: piezaEn(a),
                extra: [piezaEn(b)],
                mano: [piezaEn(a), piezaEn(b)],
                texto: esExperto() ? J.t('Cambia dos de sitio y fíjate si sube o baja el número de aciertos') : J.t('Mueve las que no tienen ✓ y vuelve a comprobar'),
              }
            : { el: btnComprobar, texto: J.t('Cambia algo de sitio y pulsa Comprobar') };
        },
      });
    if (!J.almacen.leer(CLAVES.ayuda, false)) {
      J.almacen.guardar(CLAVES.ayuda, true);
      setTimeout(() => J.ui.abrir('m-ayuda'), 300);
    }
  };
})(window);
