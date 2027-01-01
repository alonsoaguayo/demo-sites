/* ==========================================================================
   LETRO — motor del juego
   Juegos.iniciarLetro(opciones) dibuja el juego completo dentro de #app.
   Las opciones permiten crear variantes (otra lista de palabras, más intentos…) sin tocar el motor.
   Requiere: comun/nucleo.js, comun/racha.js, comun/compartir.js
   ========================================================================== */
(function (global) {
  'use strict';
  const J = global.Juegos;

  /*
   * Alfabeto del idioma actual. Por defecto, español: A–Z + Ñ.
   * `conservar` son letras con tilde/diacrítico que cuentan como letra propia
   * (la Ñ en español); el resto de tildes se eliminan (Á = A).
   */
  let ALFABETO = 'ABCDEFGHIJKLMNOPQRSTUVWXYZÑ';
  let CONSERVAR = ['Ñ'];

  /** Mayúsculas, sin tildes ni diéresis, conservando las letras propias del idioma. */
  function normalizar(texto) {
    let s = String(texto).toUpperCase();
    CONSERVAR.forEach((l, i) => (s = s.split(l).join(String.fromCharCode(1 + i))));
    s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    CONSERVAR.forEach((l, i) => (s = s.split(String.fromCharCode(1 + i)).join(l)));
    return [...s].filter((c) => ALFABETO.includes(c)).join('');
  }

  /**
   * Compara un intento con la solución. Gestiona bien las letras repetidas:
   * primero se marcan los verdes y luego los amarillos con las letras sobrantes.
   * @returns {string[]} 'verde' | 'amarillo' | 'gris' por posición
   */
  function evaluar(intento, solucion) {
    const res = Array(solucion.length).fill('gris');
    const restantes = {};
    for (let i = 0; i < solucion.length; i++) {
      if (intento[i] === solucion[i]) res[i] = 'verde';
      else restantes[solucion[i]] = (restantes[solucion[i]] || 0) + 1;
    }
    for (let i = 0; i < solucion.length; i++) {
      if (res[i] !== 'verde' && restantes[intento[i]] > 0) {
        res[i] = 'amarillo';
        restantes[intento[i]]--;
      }
    }
    return res;
  }

  /**
   * Letras repetidas: para cada posición del intento cuya letra aparece 2 o
   * más veces en la solución (y no es gris), devuelve {total, verdes}:
   * cuántas veces está en la palabra y cuántas de ellas están bien colocadas
   * en este intento. Si no aplica, null.
   */
  function repeticiones(intento, solucion, res) {
    const letras = [...intento];
    const sol = [...solucion];
    return letras.map((l, i) => {
      const total = sol.filter((x) => x === l).length;
      if (total < 2 || res[i] === 'gris') return null;
      const verdes = letras.filter((x, j) => x === l && res[j] === 'verde').length;
      return { total, verdes };
    });
  }

  // Teclado por defecto (español). Cada idioma puede traer el suyo en idiomas/<código>/letro.js
  const TECLADO_ES = [
    ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Ñ'],
    ['ENVIAR', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BORRAR'],
  ];
  const PRIORIDAD = { gris: 1, amarillo: 2, verde: 3 };
  const RETARDO_GIRO = 300; // ms entre casillas al revelar
  const NOMBRES_COLOR = { verde: 'correcta', amarillo: 'en otra posición', gris: 'no está' }; // se traducen al usarse

  J.letro = { normalizar, evaluar, repeticiones };

  J.iniciarLetro = function (opciones) {
    const C = Object.assign(
      {
        nombre: 'LETRO',
        prefijo: 'letro', // espacio de nombres en localStorage
        sal: 'letro-v1', // semilla del orden de palabras diarias
        longitud: 5,
        maxIntentos: 6,
        palabras: [],
        inicio: '../index.html',
        rutaPublica: 'letro/', // ruta del juego dentro del sitio publicado (para el enlace compartido)
        textoPractica: 'Nueva palabra',
        ejemplos: ['GATOS', 'PIANO', 'MUNDO'],
        teclado: TECLADO_ES,
        alfabeto: null, // p. ej. 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' (inglés)
        conservar: null, // p. ej. ['Ñ'] (español)
        notaLetras: 'No hacen falta tildes (Á = A). La Ñ es una letra más.',
        // Pistas: { PALABRA: ['concepto', 'concepto ampliado'] }. Si se indican,
        // solo se usan como solución las palabras que tengan pistas.
        pistas: null,
        // Intentos que hay que haber hecho para desbloquear cada pista:
        // [concepto ampliado, letra]
        desbloqueoPistas: [1, 3],
      },
      opciones
    );
    if (C.alfabeto) ALFABETO = C.alfabeto;
    if (C.conservar) CONSERVAR = C.conservar;
    const FILAS_TECLADO = C.teclado;
    const N = C.longitud;
    const M = C.maxIntentos;
    // Diccionario de pistas con claves normalizadas
    const PISTAS = {};
    if (C.pistas) Object.keys(C.pistas).forEach((k) => (PISTAS[normalizar(k)] = C.pistas[k]));
    const conPistas = Object.keys(PISTAS).length > 0;
    const TOTAL_PISTAS = 2; // concepto ampliado + letra

    let palabras = [...new Set(C.palabras.map(normalizar))].filter((p) => [...p].length === N);
    if (conPistas) palabras = palabras.filter((p) => PISTAS[p]);
    if (!palabras.length) throw new Error('LETRO: la lista de palabras está vacía');

    const logros = conPistas
      ? J.Racha.LOGROS_BASE.concat([
          { id: 'mente-pura', icono: '🧠', titulo: 'Mente pura', desc: 'Acierta sin usar ninguna pista', cumple: (d, c) => c && c.ganado && c.pistas === 0 },
        ])
      : undefined;
    const racha = new J.Racha(`${C.prefijo}:racha`, { maxIntentos: M, logros });
    const CLAVES = {
      modo: `${C.prefijo}:modo`,
      diario: `${C.prefijo}:partida:diario`,
      practica: `${C.prefijo}:partida:practica`,
      ayuda: `${C.prefijo}:ayuda-vista`,
    };

    let modo = J.almacen.leer(CLAVES.modo, 'diario') === 'practica' ? 'practica' : 'diario';
    let partida = null; // {dia?, solucion, intentos[], terminado, ganado}
    let escrito = '';
    let bloqueado = false;

    /* ---------------------------- Interfaz ---------------------------- */
    const app = document.getElementById('app');
    app.innerHTML = `
      ${J.ui.barra(C.nombre, C.inicio)}
      <nav class="pestanas" role="tablist" aria-label="${J.t('Modo de juego')}">
        <button role="tab" data-modo="diario">${J.t('Diario')}</button>
        <button role="tab" data-modo="practica">${J.t('Práctica')}</button>
      </nav>
      <p class="estado" id="estado" aria-live="polite"></p>
      ${conPistas ? '<section class="concepto" id="concepto" aria-live="polite"></section>' : ''}
      <main class="letro-zona">
        <div class="letro-tablero" id="tablero" role="grid" aria-label="${J.t('Tablero')}"></div>
        <button class="btn-enviar-fila" id="enviar-fila" aria-label="${J.t('ENVIAR')}" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button>
      </main>
      <div class="letro-teclado" id="teclado" aria-label="${J.t('Teclado en pantalla')}"></div>
      ${J.ui.modal('m-ayuda', J.t('Cómo jugar'), htmlAyuda())}
      ${J.ui.modal('m-stats', J.t('Estadísticas'), '<div id="stats-cuerpo"></div>')}
      ${J.ui.modal('m-ajustes', J.t('Ajustes'), J.ui.htmlAjustes())}
    `;
    const $ = (s) => app.querySelector(s);
    const tablero = $('#tablero');
    const teclado = $('#teclado');
    const estado = $('#estado');
    const concepto = $('#concepto');

    tablero.style.setProperty('--n', N);
    tablero.style.setProperty('--m', M);
    tablero.innerHTML = Array.from(
      { length: M },
      () => `<div class="letro-fila" role="row">${'<div class="casilla" role="gridcell"></div>'.repeat(N)}</div>`
    ).join('');
    const filas = [...tablero.children];
    const casilla = (f, c) => filas[f].children[c];

    teclado.innerHTML = FILAS_TECLADO.map(
      (fila) =>
        `<div class="fila-teclado">${fila
          .map((t) => {
            if (t === 'ENVIAR') return `<button class="tecla ancha" data-tecla="ENVIAR">${J.t('ENVIAR')}</button>`;
            if (t === 'BORRAR') return `<button class="tecla ancha" data-tecla="BORRAR" aria-label="${J.t('Borrar')}">${J.iconos.borrar}</button>`;
            return `<button class="tecla" data-tecla="${t}">${t}</button>`;
          })
          .join('')}</div>`
    ).join('');
    const teclas = {};
    teclado.querySelectorAll('[data-tecla]').forEach((b) => (teclas[b.dataset.tecla] = b));

    function htmlAyuda() {
      const [e1, e2, e3] = C.ejemplos.map(normalizar);
      const ejemplo = (palabra, pos, color) =>
        `<div class="ejemplo">${[...palabra]
          .map((l, i) => `<div class="casilla mini" data-estado="${i === pos ? color : 'llena'}">${l}</div>`)
          .join('')}</div>`;
      const [d1, d2] = C.desbloqueoPistas;
      return `
        <p>${J.t('Adivina la palabra oculta en <b>{m} intentos</b>.', { m: M })}</p>
        <ul>
          <li>${J.t('Escribe cualquier combinación de {n} letras y pulsa <b>{enviar}</b>.', { n: N, enviar: J.t('ENVIAR') })}</li>
          <li>${J.t('Los colores te dirán lo cerca que estás.')}</li>
        </ul>
        <h3>${J.t('Ejemplos')}</h3>
        ${ejemplo(e1, 0, 'verde')}<p class="suave">${J.t('<b>{l}</b> está en la palabra y en la posición correcta.', { l: [...e1][0] })}</p>
        ${ejemplo(e2, 1, 'amarillo')}<p class="suave">${J.t('<b>{l}</b> está en la palabra pero en otra posición.', { l: [...e2][1] })}</p>
        ${ejemplo(e3, 2, 'gris')}<p class="suave">${J.t('<b>{l}</b> no está en la palabra.', { l: [...e3][2] })}</p>
        ${
          conPistas
            ? `<h3>${J.t('Concepto y pistas')}</h3>
        <p>${J.t('🧠 Cada palabra llega con un <b>concepto</b>: una frase ingeniosa que la describe sin nombrarla. ¡Piensa antes de escribir!')}</p>
        <p style="margin-top:6px">${J.t('💡 Si te atascas, pulsa <b>Pista</b>:')}</p>
        <ul>
          <li>${J.tn(d1, 'Tras {n} intento: un <b>concepto ampliado</b>, más concreto.', 'Tras {n} intentos: un <b>concepto ampliado</b>, más concreto.')}</li>
          <li>${J.tn(d2, 'Tras {n} intento: una <b>letra</b> que aún no hayas descubierto.', 'Tras {n} intentos: una <b>letra</b> que aún no hayas descubierto.')}</li>
        </ul>`
            : ''
        }
        <details class="mas-ayuda">
          <summary>${J.t('Más detalles')}</summary>
        <div class="ejemplo"><div class="casilla mini" data-estado="verde">R<span class="repes"><i class="v"></i><i class="a"></i></span></div></div>
        <p class="suave">${J.t('<b>Letras repetidas:</b> si una letra aparece varias veces en la palabra, verás un puntito por cada una. <b style="color:#7ee2a8">●</b> verde = ya colocada, <b style="color:#f5cf6b">●</b> amarillo = falta por colocar. Aquí: la R está bien y <b>hay otra R</b> en algún otro sitio. En el teclado verás <b>×2</b>.')}</p>
        <p>${J.t('<b>📅 Diario:</b> una palabra al día, la misma para todos. ¡Mantén tu racha!')}</p>
        <p>${J.t('<b>🎯 Práctica:</b> palabras ilimitadas para entrenar.')}</p>
        ${C.notaLetras ? `<p class="suave" style="margin-top:8px">${J.t(C.notaLetras)}</p>` : ''}
        ${conPistas ? `<p class="suave" style="margin-top:6px">${J.t('Las pistas no rompen tu racha, pero se ven al compartir. ¿Te atreves a ganar «Sin pistas»?')}</p>` : ''}
        </details>
        <div class="pie-ayuda"><button class="btn btn-principal btn-ancho" data-cerrar>${J.t('¡A jugar!')}</button></div>`;
    }

    /* ---------------------------- Partidas ---------------------------- */
    const solucionDiaria = (dia) => J.azar.delDia(palabras, dia, C.sal);

    function nuevaPractica() {
      const evitar = new Set([solucionDiaria(J.fecha.hoy()), partida && partida.solucion]);
      let s;
      do s = palabras[Math.floor(Math.random() * palabras.length)];
      while (evitar.has(s) && palabras.length > 2);
      return { solucion: s, intentos: [], terminado: false, ganado: false, pistas: 0 };
    }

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
        partida = g && g.dia === hoy && g.solucion === sol ? g : { dia: hoy, solucion: sol, intentos: [], terminado: false, ganado: false, pistas: 0 };
        racha.actualizar(hoy);
      } else {
        const g = J.almacen.leer(CLAVES.practica, null);
        partida = g && palabras.includes(g.solucion) ? g : nuevaPractica();
      }
      guardar();
      escrito = '';
      bloqueado = false;
      logrosRecientes = [];
      pintarTodo();
      actualizarEstado();
      actualizarEnvio();
      if (abrirResultado && partida.terminado) setTimeout(abrirEstadisticas, 350);
    }

    /* ---------------------------- Dibujo ---------------------------- */
    function pintarTodo() {
      filas.forEach((f) => (f.className = 'letro-fila'));
      for (let f = 0; f < M; f++) {
        for (let c = 0; c < N; c++) {
          const el = casilla(f, c);
          el.className = 'casilla';
          el.textContent = '';
          el.removeAttribute('data-estado');
          el.removeAttribute('aria-label');
        }
      }
      Object.values(teclas).forEach((t) => {
        t.removeAttribute('data-estado');
        t.removeAttribute('data-veces');
      });
      partida.intentos.forEach((intento, f) => {
        const res = evaluar(intento, partida.solucion);
        const rep = repeticiones(intento, partida.solucion, res);
        [...intento].forEach((l, c) => pintarCasilla(casilla(f, c), l, res[c], rep[c]));
        actualizarTeclado(intento, res, rep);
      });
      pintarFilaActual();
    }

    function pintarCasilla(el, letra, color, rep = null) {
      el.textContent = letra;
      el.dataset.estado = color;
      let etiqueta = `${letra}: ${J.t(NOMBRES_COLOR[color])}`;
      if (rep) {
        // Un punto por cada vez que la letra aparece: verde = colocada, amarillo = falta por colocar
        const puntos = document.createElement('span');
        puntos.className = 'repes';
        puntos.setAttribute('aria-hidden', 'true');
        puntos.innerHTML = Array.from({ length: rep.total }, (_, i) => `<i class="${i < rep.verdes ? 'v' : 'a'}"></i>`).join('');
        el.appendChild(puntos);
        etiqueta += '. ' + J.t('Aparece {total} veces en la palabra, {verdes} en su sitio', rep);
      }
      el.setAttribute('aria-label', etiqueta);
    }

    function pintarFilaActual() {
      if (partida.terminado) return;
      const f = partida.intentos.length;
      const letras = [...escrito];
      for (let c = 0; c < N; c++) {
        const el = casilla(f, c);
        el.textContent = letras[c] || '';
        if (letras[c]) el.dataset.estado = 'llena';
        else el.removeAttribute('data-estado');
      }
    }

    function actualizarTeclado(intento, res, rep = []) {
      [...intento].forEach((l, i) => {
        const t = teclas[l];
        if (!t) return;
        const previo = t.dataset.estado;
        if (!previo || PRIORIDAD[res[i]] > PRIORIDAD[previo]) t.dataset.estado = res[i];
        if (rep[i]) t.dataset.veces = `×${rep[i].total}`; // la tecla avisa de que la letra se repite
      });
    }

    /* ---------------------------- Concepto y pistas ---------------------------- */
    const pistasDe = (p) => PISTAS[p.solucion] || ['', ''];

    /** Elige una letra que el jugador aún no tenga en verde (orden estable por partida). */
    function elegirLetraPista() {
      const verdes = new Set();
      partida.intentos.forEach((i) => evaluar(i, partida.solucion).forEach((r, c) => r === 'verde' && verdes.add(c)));
      const orden = J.azar.barajar(
        Array.from({ length: N }, (_, i) => i),
        J.azar.generador(J.azar.hash(`${partida.solucion}|${partida.dia || 'practica'}`))
      );
      const pos = orden.find((i) => !verdes.has(i));
      return pos === undefined ? null : { pos, letra: [...partida.solucion][pos] };
    }

    function estadoBotonPista() {
      const usadas = partida.pistas || 0;
      if (usadas >= TOTAL_PISTAS) return { clase: 'agotada', texto: J.t('✓ Pistas usadas'), disponible: false };
      if (partida.terminado) return { clase: 'agotada', texto: `💡 ${usadas}/${TOTAL_PISTAS}`, disponible: false };
      const faltan = C.desbloqueoPistas[usadas] - partida.intentos.length;
      if (faltan > 0)
        return { clase: 'bloqueada', texto: J.tn(faltan, '🔒 Pista en {n} intento', '🔒 Pista en {n} intentos'), disponible: false, faltan };
      return { clase: 'lista', texto: J.t('💡 Pista {a}/{b}', { a: usadas + 1, b: TOTAL_PISTAS }), disponible: true };
    }

    function pintarConcepto(animarUltima = false) {
      if (!concepto) return;
      const [frase, ampliada] = pistasDe(partida);
      const usadas = partida.pistas || 0;
      const b = estadoBotonPista();
      const items = [];
      if (usadas >= 1) items.push(`<li><span class="ico">💡</span><span>${ampliada}</span></li>`);
      if (usadas >= 2 && partida.letraPista)
        items.push(
          `<li><span class="ico">🔤</span><span>${J.t('La letra n.º <b>{p}</b> es la <b class="letra-pista">{l}</b>.', { p: partida.letraPista.pos + 1, l: partida.letraPista.letra })}</span></li>`
        );
      concepto.innerHTML = `
        <div class="concepto-cab">
          <span class="concepto-tit">🧠 ${J.t('Concepto')}</span>
          <button class="btn-pista ${b.clase}" id="btn-pista" ${partida.terminado || usadas >= TOTAL_PISTAS ? 'disabled' : ''}>${b.texto}</button>
        </div>
        <p class="concepto-txt">«${frase}»</p>
        ${items.length ? `<ul class="pistas-reveladas">${items.join('')}</ul>` : ''}`;
      if (animarUltima) {
        const ultima = concepto.querySelector('.pistas-reveladas li:last-child');
        if (ultima) ultima.classList.add('nueva');
      }
      Object.values(teclas).forEach((t) => t.classList.remove('tecla-pista'));
      if (usadas >= 2 && partida.letraPista && teclas[partida.letraPista.letra]) teclas[partida.letraPista.letra].classList.add('tecla-pista');
    }

    function pedirPista() {
      if (bloqueado || partida.terminado) return;
      const b = estadoBotonPista();
      if (!b.disponible) {
        if (b.faltan) {
          sfx('error');
          J.ui.toast(J.tn(b.faltan, '🔒 Haz {n} intento más para desbloquearla. ¡Piensa en el concepto!', '🔒 Haz {n} intentos más para desbloquearla. ¡Piensa en el concepto!'), 2200);
          const btn = concepto.querySelector('#btn-pista');
          btn.classList.remove('sacudir');
          void btn.offsetWidth;
          btn.classList.add('sacudir');
        }
        return;
      }
      partida.pistas = (partida.pistas || 0) + 1;
      if (partida.pistas === 2) partida.letraPista = elegirLetraPista();
      guardar();
      J.ui.vibrar(20);
      sfx('pista');
      pintarConcepto(true);
    }

    function actualizarEstado() {
      pintarConcepto();
      const usados = partida.intentos.length;
      if (modo === 'diario') {
        const d = racha.datos;
        const base = `${J.t('Reto <b>#{n}</b>', { n: J.fecha.numero(partida.dia) })} · ${J.fecha.legible(partida.dia)} · 🔥 <b>${d.actual}</b>`;
        if (partida.terminado) {
          estado.innerHTML = `${base} · ${J.t('Próxima en')} <b class="reloj-estado"></b>`;
          J.ui.cuentaAtras(estado.querySelector('.reloj-estado'), () => cargarModo('diario'));
        } else {
          estado.innerHTML = `${base} · ${J.t('Intento <b>{a}/{b}</b>', { a: Math.min(usados + 1, M), b: M })}`;
        }
      } else {
        estado.innerHTML = partida.terminado
          ? `${J.t('Práctica terminada')} · <button class="enlace" id="otra">${J.t(C.textoPractica)} →</button>`
          : `${J.t('Modo práctica')} · ${J.t('Intento <b>{a}/{b}</b>', { a: Math.min(usados + 1, M), b: M })}`;
        const otra = estado.querySelector('#otra');
        if (otra) otra.addEventListener('click', reiniciarPractica);
      }
    }

    /** Efecto de sonido (si sonido.js está cargado). */
    const sfx = (nombre, i) => J.sonido && J.sonido.efecto(nombre, i);

    /* ---------------------------- Entrada ---------------------------- */
    // Con la fila completa se ilumina la tecla ENVIAR y, si hay sitio al lado
    // del tablero, aparece un botón ✓ junto a la fila para enviar directamente.
    const botonFila = $('#enviar-fila');
    function actualizarEnvio() {
      const lista = !bloqueado && !partida.terminado && [...escrito].length === N;
      teclas.ENVIAR.classList.toggle('lista', lista);
      let cabe = false;
      if (lista) {
        const zona = tablero.parentElement.getBoundingClientRect();
        const fila = filas[partida.intentos.length].getBoundingClientRect();
        cabe = zona.right - fila.right >= 62;
        if (cabe) {
          botonFila.style.left = `${fila.right - zona.left + 10}px`;
          botonFila.style.top = `${fila.top + fila.height / 2 - zona.top}px`;
        }
      }
      botonFila.hidden = !cabe;
    }
    botonFila.addEventListener('click', () => {
      botonFila.blur();
      enviar();
    });
    if (global.ResizeObserver) new ResizeObserver(() => partida && actualizarEnvio()).observe(tablero.parentElement);

    function escribir(letra) {
      if (bloqueado || partida.terminado || [...escrito].length >= N) return;
      const c = [...escrito].length;
      escrito += letra;
      const el = casilla(partida.intentos.length, c);
      el.textContent = letra;
      el.dataset.estado = 'llena';
      el.classList.remove('pop');
      void el.offsetWidth; // reinicia la animación
      el.classList.add('pop');
      actualizarEnvio();
      sfx('tecla');
    }

    function borrar() {
      if (bloqueado || partida.terminado || !escrito) return;
      escrito = [...escrito].slice(0, -1).join('');
      pintarFilaActual();
      actualizarEnvio();
      sfx('borrar');
    }

    function sacudir() {
      const fila = filas[partida.intentos.length];
      fila.classList.remove('sacudir');
      void fila.offsetWidth;
      fila.classList.add('sacudir');
      J.ui.vibrar([30, 40, 30]);
      sfx('error');
    }

    function enviar() {
      if (bloqueado || partida.terminado) return;
      if ([...escrito].length < N) {
        sacudir();
        J.ui.toast(J.t('Faltan letras'));
        return;
      }
      const intento = escrito;
      sfx('enviar');
      const res = evaluar(intento, partida.solucion);
      const f = partida.intentos.length;
      partida.intentos.push(intento);
      partida.ganado = intento === partida.solucion;
      partida.terminado = partida.ganado || partida.intentos.length >= M;
      escrito = '';
      bloqueado = true;
      actualizarEnvio();

      let nuevosLogros = [];
      if (partida.terminado && modo === 'diario') {
        nuevosLogros = racha.registrar(partida.dia, { ganado: partida.ganado, intentos: partida.intentos.length, pistas: partida.pistas || 0 }).nuevosLogros;
      }
      guardar(); // se guarda antes de animar: recargar a mitad no rompe nada

      revelarFila(f, intento, res).then(() => {
        actualizarTeclado(intento, res, repeticiones(intento, partida.solucion, res));
        bloqueado = false;
        actualizarEstado();
        if (partida.ganado) celebrar(f, nuevosLogros);
        else if (partida.terminado) perder(nuevosLogros);
      });
    }

    function revelarFila(f, intento, res) {
      const letras = [...intento];
      const rep = repeticiones(intento, partida.solucion, res);
      return new Promise((resolver) => {
        letras.forEach((l, c) => {
          const el = casilla(f, c);
          setTimeout(() => el.classList.add('girar'), c * RETARDO_GIRO);
          setTimeout(() => {
            pintarCasilla(el, l, res[c], rep[c]);
            sfx(res[c], c);
            if (res[c] === 'verde') J.ui.vibrar(12);
          }, c * RETARDO_GIRO + 250);
        });
        setTimeout(() => {
          letras.forEach((_, c) => casilla(f, c).classList.remove('girar'));
          resolver();
        }, (letras.length - 1) * RETARDO_GIRO + 520);
      });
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

    function celebrar(f, nuevosLogros) {
      // Se elige el mensaje una vez y se reutiliza en la ventana de resultado
      partida.mensaje = J.Racha.mensajeVictoria(partida.intentos.length, M);
      guardar();
      J.ui.toast(partida.mensaje, 1700);
      const fila = filas[f];
      [...fila.children].forEach((el, i) => el.style.setProperty('--i', i));
      fila.classList.add('baile');
      J.ui.vibrar([40, 60, 40, 60, 120]);
      sfx('victoria');
      setTimeout(() => J.ui.confeti(), 250);
      avisarLogros(nuevosLogros);
      setTimeout(abrirEstadisticas, 1900);
    }

    function perder(nuevosLogros) {
      J.ui.toast(J.t('La palabra era {p}', { p: partida.solucion }), 3200);
      J.ui.vibrar(150);
      sfx('derrota');
      avisarLogros(nuevosLogros);
      setTimeout(abrirEstadisticas, 2000);
    }

    function reiniciarPractica() {
      J.ui.cerrar('m-stats');
      if (modo !== 'practica') return cargarModo('practica');
      partida = nuevaPractica();
      guardar();
      escrito = '';
      pintarTodo();
      actualizarEstado();
      J.ui.toast(J.t('¡Nueva palabra! 🎯'));
    }

    /* ---------------------------- Resultado ---------------------------- */
    function textoCompartir() {
      const marcador = partida.ganado ? partida.intentos.length : 'X';
      const titulo =
        modo === 'diario'
          ? `${C.nombre} #${J.fecha.numero(partida.dia)} ${marcador}/${M}`
          : `${C.nombre} (${J.t('práctica')}) ${marcador}/${M}`;
      const usadas = partida.pistas || 0;
      return J.Compartir.texto({
        titulo,
        lineas: conPistas ? [usadas ? J.t('💡 Pistas: {a}/{b}', { a: usadas, b: TOTAL_PISTAS }) : J.t('🧠 Sin pistas')] : [],
        filas: partida.intentos.map((i) => evaluar(i, partida.solucion)),
        mapa: J.Compartir.MAPAS.letras,
        pie: modo === 'diario' && racha.datos.actual > 0 ? J.t('🔥 Racha: {n}', { n: racha.datos.actual }) : '',
        enlace: J.Compartir.enlace(C.rutaPublica),
      });
    }

    function htmlResultado() {
      if (!partida.terminado) return '';
      const n = partida.intentos.length;
      const palabra = [...partida.solucion]
        .map((l, i) => `<div class="casilla mini" data-estado="${partida.ganado ? 'verde' : 'gris'}" style="--i:${i}">${l}</div>`)
        .join('');
      const titular = partida.ganado ? partida.mensaje || J.Racha.mensajeVictoria(n, M) : J.t('Esta vez no ha podido ser');
      const detalle = partida.ganado
        ? J.tn(n, 'Lo has adivinado en <b>{n}</b> intento.', 'Lo has adivinado en <b>{n}</b> intentos.')
        : `${J.Racha.mensajeDerrota()}`;
      const pie =
        modo === 'diario'
          ? `<div class="cuenta"><div class="lbl">${J.t('Próxima palabra')}</div><div class="reloj" id="reloj-modal"></div></div>`
          : `<button class="btn btn-secundario" id="btn-otra">${J.t(C.textoPractica)}</button>`;
      return `<div class="resultado">
          ${modo === 'practica' ? `<h3 class="rotulo-modo">${J.t('🎯 Resultado de la práctica')}</h3>` : ''}
          <div class="titular">${titular}</div>
          <div class="ejemplo revelada">${palabra}</div>
          <p class="detalle">${detalle}</p>
          ${conPistas ? `<p class="concepto-final">🧠 «${pistasDe(partida)[0]}»</p>` : ''}
          ${htmlLogrosRecientes()}
          <div class="pie-resultado">${pie}
            <button class="btn btn-verde" id="btn-compartir">${J.iconos.compartir} ${J.t('Compartir')}</button>
          </div>
        </div><div class="separador"></div>`;
    }

    function abrirEstadisticas() {
      const cuerpo = document.getElementById('stats-cuerpo');
      const hoy = J.fecha.hoy();
      const resaltar = modo === 'diario' && partida.ganado ? partida.intentos.length : null;
      const resumen = racha.htmlResumen(hoy, { resaltar, plegar: modo === 'diario' && partida.terminado });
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
        ${modo === 'practica' || !partida.terminado ? '' : `<button class="btn btn-secundario btn-ancho" id="btn-practica" style="margin-top:18px">${J.t('🎯 Seguir jugando en modo práctica')}</button>`}`;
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
    teclado.addEventListener('click', (e) => {
      const b = e.target.closest('[data-tecla]');
      if (!b) return;
      b.blur();
      const t = b.dataset.tecla;
      if (t === 'ENVIAR') enviar();
      else if (t === 'BORRAR') borrar();
      else escribir(t);
    });

    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || J.ui.hayModalAbierto()) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        enviar();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        borrar();
      } else if (e.key.length === 1) {
        const l = normalizar(e.key);
        if (l.length === 1) escribir(l);
      }
    });

    app.querySelectorAll('[data-modo]').forEach((b) =>
      b.addEventListener('click', () => {
        b.blur();
        if (b.dataset.modo !== modo) cargarModo(b.dataset.modo);
      })
    );
    if (concepto)
      concepto.addEventListener('click', (e) => {
        const b = e.target.closest('#btn-pista');
        if (b) {
          b.blur();
          pedirPista();
        }
      });
    app.querySelector('[data-accion="ayuda"]').addEventListener('click', () => J.ui.abrir('m-ayuda'));
    app.querySelector('[data-accion="stats"]').addEventListener('click', abrirEstadisticas);
    app.querySelector('[data-accion="ajustes"]').addEventListener('click', () => J.ui.abrir('m-ajustes'));
    J.ui.conectarAjustes(() => modo === 'diario' && cargarModo('diario'));

    // Si cambia el día con la app abierta, se carga el nuevo reto
    const comprobarNuevoDia = () => {
      if (modo === 'diario' && !bloqueado && partida.dia !== J.fecha.hoy()) {
        cargarModo('diario');
        J.ui.toast(J.t('¡Nueva palabra disponible! ✨'), 2400);
      }
    };
    setInterval(comprobarNuevoDia, 20000);
    document.addEventListener('visibilitychange', () => !document.hidden && comprobarNuevoDia());

    /* ---------------------------- Arranque ---------------------------- */
    if (/practica/.test(location.hash)) modo = 'practica';
    cargarModo(modo, { abrirResultado: true });

    /* ---------------------------- Guía por inactividad ---------------------------- */
    // Si el jugador se queda quieto 5 s, se le indica qué hacer a continuación.
    if (J.guia)
      J.guia({
        retraso: 5000,
        // El mensaje se escribe sobre la línea de estado: nunca tapa el tablero ni el teclado
        zona: estado,
        paso(veces) {
          if (bloqueado || partida.terminado) return null;
          const f = partida.intentos.length;
          const len = [...escrito].length;
          if (len === N) return { el: teclas.ENVIAR, texto: J.t('👉 ¡Pulsa {enviar}!', { enviar: J.t('ENVIAR') }) };
          if (len > 0) return { el: filas[f], suave: true, texto: J.tn(N - len, '✍️ Te falta {n} letra', '✍️ Te faltan {n} letras') };
          const pista = conPistas ? estadoBotonPista() : { disponible: false };
          if (pista.disponible && veces % 2 === 1)
            return { el: concepto.querySelector('#btn-pista'), texto: J.t('💡 ¿Atascado? Pide una pista') };
          if (f === 0) {
            const txt = concepto && concepto.querySelector('.concepto-txt');
            return veces % 2 === 0 && txt
              ? { el: txt, suave: true, texto: J.t('🧠 Lee el concepto y piensa') }
              : { el: teclado, suave: true, texto: J.t('⌨️ Escribe una palabra de {n} letras', { n: N }) };
          }
          return { el: filas[f], suave: true, texto: veces % 2 === 0 ? J.t('🟩🟨 Usa los colores en tu próxima palabra') : J.t('⌨️ Prueba otra palabra') };
        },
      });
    if (!J.almacen.leer(CLAVES.ayuda, false)) {
      J.almacen.guardar(CLAVES.ayuda, true);
      setTimeout(() => J.ui.abrir('m-ayuda'), 300);
    }
  };
})(window);
