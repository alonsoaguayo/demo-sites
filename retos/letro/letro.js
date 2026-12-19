/* ==========================================================================
   LETRO — motor del juego
   Juegos.iniciarLetro(opciones) dibuja el juego completo dentro de #app.
   Las opciones permiten crear variantes (otra lista de palabras, más intentos…) sin tocar el motor.
   Requiere: comun/nucleo.js, comun/racha.js, comun/compartir.js
   ========================================================================== */
(function (global) {
  'use strict';
  const J = global.Juegos;

  /** Mayúsculas, sin tildes ni diéresis, conservando la Ñ. */
  function normalizar(texto) {
    return String(texto)
      .toUpperCase()
      .replace(/Ñ/g, '\u0001')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\u0001/g, 'Ñ')
      .replace(/[^A-ZÑ]/g, '');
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

  const FILAS_TECLADO = [
    ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Ñ'],
    ['ENVIAR', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BORRAR'],
  ];
  const PRIORIDAD = { gris: 1, amarillo: 2, verde: 3 };
  const RETARDO_GIRO = 300; // ms entre casillas al revelar
  const NOMBRES_COLOR = { verde: 'correcta', amarillo: 'en otra posición', gris: 'no está' };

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
        // Pistas: { PALABRA: ['concepto', 'concepto ampliado'] }. Si se indican,
        // solo se usan como solución las palabras que tengan pistas.
        pistas: null,
        // Intentos que hay que haber hecho para desbloquear cada pista:
        // [concepto ampliado, letra]
        desbloqueoPistas: [1, 3],
      },
      opciones
    );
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
      <nav class="pestanas" role="tablist" aria-label="Modo de juego">
        <button role="tab" data-modo="diario">Diario</button>
        <button role="tab" data-modo="practica">Práctica</button>
      </nav>
      <p class="estado" id="estado" aria-live="polite"></p>
      ${conPistas ? '<section class="concepto" id="concepto" aria-live="polite"></section>' : ''}
      <main class="letro-zona">
        <div class="letro-tablero" id="tablero" role="grid" aria-label="Tablero"></div>
      </main>
      <div class="letro-teclado" id="teclado" aria-label="Teclado en pantalla"></div>
      ${J.ui.modal('m-ayuda', 'Cómo jugar', htmlAyuda())}
      ${J.ui.modal('m-stats', 'Estadísticas', '<div id="stats-cuerpo"></div>')}
      ${J.ui.modal('m-ajustes', 'Ajustes', J.ui.htmlAjustes())}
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
            if (t === 'ENVIAR') return `<button class="tecla ancha" data-tecla="ENVIAR">ENVIAR</button>`;
            if (t === 'BORRAR') return `<button class="tecla ancha" data-tecla="BORRAR" aria-label="Borrar">${J.iconos.borrar}</button>`;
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
      return `
        <p>Adivina la palabra oculta en <b>${M} intentos</b>.</p>
        <ul>
          <li>Escribe cualquier combinación de ${N} letras y pulsa <b>ENVIAR</b>.</li>
          <li>Los colores te dirán lo cerca que estás.</li>
        </ul>
        ${
          conPistas
            ? `<h3>Concepto y pistas</h3>
        <p>🧠 Cada palabra llega con un <b>concepto</b>: una frase ingeniosa que la describe sin nombrarla. ¡Piensa antes de escribir!</p>
        <p style="margin-top:6px">💡 Si te atascas, pulsa <b>Pista</b>:</p>
        <ul>
          <li>Tras ${C.desbloqueoPistas[0]} ${C.desbloqueoPistas[0] === 1 ? 'intento' : 'intentos'}: un <b>concepto ampliado</b>, más concreto.</li>
          <li>Tras ${C.desbloqueoPistas[1]} intentos: una <b>letra</b> que aún no hayas descubierto.</li>
        </ul>
        <p class="suave" style="margin-top:6px">Las pistas no rompen tu racha, pero se ven al compartir. ¿Te atreves a ganar «Sin pistas»?</p>`
            : ''
        }
        <h3>Ejemplos</h3>
        ${ejemplo(e1, 0, 'verde')}<p class="suave"><b>${e1[0]}</b> está en la palabra y en la posición correcta.</p>
        ${ejemplo(e2, 1, 'amarillo')}<p class="suave"><b>${[...e2][1]}</b> está en la palabra pero en otra posición.</p>
        ${ejemplo(e3, 2, 'gris')}<p class="suave"><b>${[...e3][2]}</b> no está en la palabra.</p>
        <div class="ejemplo"><div class="casilla mini" data-estado="verde">R<span class="repes"><i class="v"></i><i class="a"></i></span></div></div>
        <p class="suave"><b>Letras repetidas:</b> si una letra aparece varias veces en la palabra, verás un puntito por cada una.
          <b style="color:#7ee2a8">●</b> verde = ya colocada, <b style="color:#f5cf6b">●</b> amarillo = falta por colocar.
          Aquí: la R está bien y <b>hay otra R</b> en algún otro sitio. En el teclado verás <b>×2</b>.</p>
        <div class="separador"></div>
        <p><b>📅 Diario:</b> una palabra al día, la misma para todos. ¡Mantén tu racha!</p>
        <p><b>🎯 Práctica:</b> palabras ilimitadas para entrenar.</p>
        <p class="suave" style="margin-top:8px">No hacen falta tildes (Á = A). La Ñ es una letra más.</p>
        <button class="btn btn-principal btn-ancho" data-cerrar style="margin-top:16px">¡A jugar!</button>`;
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
      let etiqueta = `${letra}: ${NOMBRES_COLOR[color]}`;
      if (rep) {
        // Un punto por cada vez que la letra aparece: verde = colocada, amarillo = falta por colocar
        const puntos = document.createElement('span');
        puntos.className = 'repes';
        puntos.setAttribute('aria-hidden', 'true');
        puntos.innerHTML = Array.from({ length: rep.total }, (_, i) => `<i class="${i < rep.verdes ? 'v' : 'a'}"></i>`).join('');
        el.appendChild(puntos);
        etiqueta += `. Aparece ${rep.total} veces en la palabra, ${rep.verdes} en su sitio`;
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
      if (usadas >= TOTAL_PISTAS) return { clase: 'agotada', texto: '✓ Pistas usadas', disponible: false };
      if (partida.terminado) return { clase: 'agotada', texto: `💡 ${usadas}/${TOTAL_PISTAS}`, disponible: false };
      const faltan = C.desbloqueoPistas[usadas] - partida.intentos.length;
      if (faltan > 0)
        return { clase: 'bloqueada', texto: `🔒 Pista en ${faltan} ${faltan === 1 ? 'intento' : 'intentos'}`, disponible: false, faltan };
      return { clase: 'lista', texto: `💡 Pista ${usadas + 1}/${TOTAL_PISTAS}`, disponible: true };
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
          `<li><span class="ico">🔤</span><span>La <b>${partida.letraPista.pos + 1}.ª</b> letra es la <b class="letra-pista">${partida.letraPista.letra}</b>.</span></li>`
        );
      concepto.innerHTML = `
        <div class="concepto-cab">
          <span class="concepto-tit">🧠 Concepto</span>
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
          J.ui.toast(`🔒 Haz ${b.faltan} ${b.faltan === 1 ? 'intento más' : 'intentos más'} para desbloquearla. ¡Piensa en el concepto!`, 2200);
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
        const base = `Reto <b>#${J.fecha.numero(partida.dia)}</b> · ${J.fecha.legible(partida.dia)} · 🔥 <b>${d.actual}</b>`;
        if (partida.terminado) {
          estado.innerHTML = `${base} · Próxima en <b class="reloj-estado"></b>`;
          J.ui.cuentaAtras(estado.querySelector('.reloj-estado'), () => cargarModo('diario'));
        } else {
          estado.innerHTML = `${base} · Intento <b>${Math.min(usados + 1, M)}/${M}</b>`;
        }
      } else {
        estado.innerHTML = partida.terminado
          ? `Práctica terminada · <button class="enlace" id="otra">${C.textoPractica} →</button>`
          : `Modo práctica · Intento <b>${Math.min(usados + 1, M)}/${M}</b>`;
        const otra = estado.querySelector('#otra');
        if (otra) otra.addEventListener('click', reiniciarPractica);
      }
    }

    /** Efecto de sonido (si sonido.js está cargado). */
    const sfx = (nombre, i) => J.sonido && J.sonido.efecto(nombre, i);

    /* ---------------------------- Entrada ---------------------------- */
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
      sfx('tecla');
    }

    function borrar() {
      if (bloqueado || partida.terminado || !escrito) return;
      escrito = [...escrito].slice(0, -1).join('');
      pintarFilaActual();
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
        J.ui.toast('Faltan letras');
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
        ? `<div class="nuevos-logros">${logrosRecientes.map((l) => `<span>${l.icono} ¡Logro desbloqueado! <b>${l.titulo}</b></span>`).join('')}</div>`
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
      J.ui.toast(`La palabra era ${partida.solucion}`, 3200);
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
      J.ui.toast('¡Nueva palabra! 🎯');
    }

    /* ---------------------------- Resultado ---------------------------- */
    function textoCompartir() {
      const marcador = partida.ganado ? partida.intentos.length : 'X';
      const titulo =
        modo === 'diario'
          ? `${C.nombre} #${J.fecha.numero(partida.dia)} ${marcador}/${M}`
          : `${C.nombre} (práctica) ${marcador}/${M}`;
      const usadas = partida.pistas || 0;
      return J.Compartir.texto({
        titulo,
        lineas: conPistas ? [usadas ? `💡 Pistas: ${usadas}/${TOTAL_PISTAS}` : '🧠 Sin pistas'] : [],
        filas: partida.intentos.map((i) => evaluar(i, partida.solucion)),
        mapa: J.Compartir.MAPAS.letras,
        pie: modo === 'diario' && racha.datos.actual > 0 ? `🔥 Racha: ${racha.datos.actual}` : '',
        enlace: J.Compartir.enlace(C.rutaPublica),
      });
    }

    function htmlResultado() {
      if (!partida.terminado) return '';
      const n = partida.intentos.length;
      const palabra = [...partida.solucion]
        .map((l, i) => `<div class="casilla mini" data-estado="${partida.ganado ? 'verde' : 'gris'}" style="--i:${i}">${l}</div>`)
        .join('');
      const titular = partida.ganado ? partida.mensaje || J.Racha.mensajeVictoria(n, M) : 'Esta vez no ha podido ser';
      const detalle = partida.ganado
        ? `Lo has adivinado en <b>${n}</b> ${n === 1 ? 'intento' : 'intentos'}.`
        : `${J.Racha.mensajeDerrota()}`;
      const pie =
        modo === 'diario'
          ? `<div class="cuenta"><div class="lbl">Próxima palabra</div><div class="reloj" id="reloj-modal"></div></div>`
          : `<button class="btn btn-secundario" id="btn-otra">${C.textoPractica}</button>`;
      return `<div class="resultado">
          <div class="titular">${titular}</div>
          <div class="ejemplo revelada">${palabra}</div>
          <p class="detalle">${detalle}</p>
          ${conPistas ? `<p class="concepto-final">🧠 «${pistasDe(partida)[0]}»</p>` : ''}
          ${htmlLogrosRecientes()}
          <div class="pie-resultado">${pie}
            <button class="btn btn-verde" id="btn-compartir">${J.iconos.compartir} Compartir</button>
          </div>
        </div><div class="separador"></div>`;
    }

    function abrirEstadisticas() {
      const cuerpo = document.getElementById('stats-cuerpo');
      const hoy = J.fecha.hoy();
      const resaltar = modo === 'diario' && partida.ganado ? partida.intentos.length : null;
      cuerpo.innerHTML = `${htmlResultado()}
        ${modo === 'practica' ? '<p class="suave centro">Estadísticas del modo diario</p>' : ''}
        ${racha.htmlResumen(hoy, { resaltar })}
        ${modo === 'practica' || !partida.terminado ? '' : `<button class="btn btn-secundario btn-ancho" id="btn-practica" style="margin-top:18px">🎯 Seguir jugando en modo práctica</button>`}`;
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
        J.ui.toast('¡Nueva palabra disponible! ✨', 2400);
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
          if (len === N) return { el: teclas.ENVIAR, texto: '👉 ¡Pulsa ENVIAR!' };
          if (len > 0) return { el: filas[f], suave: true, texto: `✍️ Te ${N - len === 1 ? 'falta 1 letra' : `faltan ${N - len} letras`}` };
          const pista = conPistas ? estadoBotonPista() : { disponible: false };
          if (pista.disponible && veces % 2 === 1)
            return { el: concepto.querySelector('#btn-pista'), texto: '💡 ¿Atascado? Pide una pista' };
          if (f === 0) {
            const txt = concepto && concepto.querySelector('.concepto-txt');
            return veces % 2 === 0 && txt
              ? { el: txt, suave: true, texto: '🧠 Lee el concepto y piensa' }
              : { el: teclado, suave: true, texto: `⌨️ Escribe una palabra de ${N} letras` };
          }
          return { el: filas[f], suave: true, texto: veces % 2 === 0 ? '🟩🟨 Usa los colores en tu próxima palabra' : '⌨️ Prueba otra palabra' };
        },
      });
    if (!J.almacen.leer(CLAVES.ayuda, false)) {
      J.almacen.guardar(CLAVES.ayuda, true);
      setTimeout(() => J.ui.abrir('m-ayuda'), 300);
    }
  };
})(window);
