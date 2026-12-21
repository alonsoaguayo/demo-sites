{
'use strict';
const E = window.DE;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const todayStr = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

// ---------------- Datos del juego ----------------
const LEVELS = [
  { n: 'Principiante', elo: 800 }, { n: 'Intermedio', elo: 1100 }, { n: 'Avanzado', elo: 1400 },
  { n: 'Experto', elo: 1700 }, { n: 'Maestro', elo: 2000 }
];
const STAGES = [
  { n: 'El barrio', lvl: 0, need: 2, rivals: ['Don Chucho', 'Doña Mari'], partner: 'Tito', desc: 'Partidas de esquina contra los vecinos. Aprende a contar y a salir bien.' },
  { n: 'El club', lvl: 1, need: 3, rivals: ['Primo Rafa', 'Prima Lupe'], partner: 'Tito', desc: 'Los primos tiran pesado. Castígalos con tus dobles a tiempo.' },
  { n: 'Torneo regional', lvl: 2, need: 3, rivals: ['El Tiburón', 'La Barracuda'], partner: 'Carmen', desc: 'Rivales que leen los pases. Juega para tu compañera.' },
  { n: 'Campeonato nacional', lvl: 3, need: 3, rivals: ['El Profesor', 'La Doctora'], partner: 'Carmen', desc: 'Cuentan cada ficha. Necesitas tranques calculados.' },
  { n: 'Mundial del Caribe', lvl: 4, need: 4, rivals: ['El Maestro', 'La Leyenda'], partner: 'Don Beto', desc: 'Los mejores del mundo. Solo un profesional sale campeón.' }
];
const RANKS = [[0, 'Aprendiz'], [300, 'Novato'], [900, 'Aficionado'], [2000, 'Jugador de barrio'], [4000, 'Capitán de mesa'], [7000, 'Estratega'], [11000, 'Maestro'], [16000, 'Gran Maestro'], [23000, 'Campeón'], [32000, 'Leyenda']];
const ACH = [
  ['primera', 'Primera victoria', 'Gana tu primera partida.', 'V'],
  ['domino', '¡Dominó!', 'Pega tu última ficha y gana una mano.', 'D'],
  ['capicua', 'Capicúa', 'Gana con una ficha que entraba por los dos lados.', 'C'],
  ['tranque', 'Tranquero', 'Gana una mano trancada.', 'T'],
  ['zapato', 'Zapatero', 'Gana una partida sin que los rivales anoten.', 'Z'],
  ['remontada', 'Remontada', 'Gana una partida que ibas perdiendo por 50 o más.', 'R'],
  ['racha3', 'En racha', 'Gana 3 partidas seguidas.', '3'],
  ['racha7', 'Imparable', 'Gana 7 partidas seguidas.', '7'],
  ['maestra1', 'Ojo de maestro', 'Haz tu primera jugada maestra.', 'M'],
  ['maestra50', 'Cerebro de dominó', 'Acumula 50 jugadas maestras.', '50'],
  ['estudioso', 'Estudioso', 'Consulta al asistente 10 veces.', '?'],
  ['solo', 'Sin ayuda', 'Gana una partida nivel Experto o Maestro sin usar el asistente.', 'S'],
  ['manos100', 'Veterano', 'Juega 100 manos.', 'C'],
  ['diario3', 'Constancia', 'Juega 3 días seguidos.', 'D3'],
  ['diario7', 'Disciplina', 'Juega 7 días seguidos.', 'D7'],
  ['etapa0', 'Rey del barrio', 'Completa la etapa El barrio.', '1'],
  ['etapa1', 'Dueño del club', 'Completa la etapa El club.', '2'],
  ['etapa2', 'Campeón regional', 'Completa el Torneo regional.', '3'],
  ['etapa3', 'Campeón nacional', 'Completa el Campeonato nacional.', '4'],
  ['etapa4', 'Campeón mundial', 'Gana el Mundial del Caribe.', '5'],
  ['oro5', 'Cofre de oro', 'Gana 5 medallas de oro.', 'O']
];
const LESSONS = [
  ['Las reglas del dominó por parejas', `<p>Se juega con 28 fichas (doble seis), 4 jugadores y 7 fichas cada uno. Tu compañero se sienta enfrente; los rivales a tus lados. Se juega hacia la derecha.</p><p>La primera mano la abre quien tenga el <b>doble seis</b>. Después, la salida rota. Si no llevas ficha para ningún extremo, <b>pasas</b>.</p><p>Gana la mano quien se queda sin fichas (<b>dominó</b>): su equipo suma los puntos de todas las fichas que quedan en la mesa de los demás. Si nadie puede jugar es <b>tranque</b>: gana quien tenga menos puntos en la mano y su equipo se lleva todos los puntos. La <b>capicúa</b> (la última ficha entraba por ambos lados) vale 25 extra. Gana la partida el primer equipo en llegar a la meta (100 o 200).</p>`],
  ['Cuenta las fichas: cada número sale 7 veces', `<p>Cada número aparece en 7 fichas. Si ves que ya salieron 5 fichas con el 4, solo quedan 2 en manos de alguien. Contar te dice qué números están <b>vivos</b> y cuáles están <b>muertos</b>.</p><p>Un profesional sabe en todo momento cuántas fichas de cada número faltan y quién podría tenerlas. Esta app te muestra el conteo en el asistente para que lo memorices.</p>`],
  ['La salida: abre con tu palo fuerte', `<p>Cuando sales, elige el número del que tienes más fichas (tu <b>data</b> o palo fuerte). Así controlas ese número y tu compañero sabe qué te gusta.</p><p>Si tienes un doble de tu palo fuerte, salir con él es clásico: te quitas un doble y anuncias tu número.</p>`],
  ['Juega para tu compañero', `<p>El dominó por parejas es un juego de equipo. Si tu compañero salió con el 5, <b>no le mates el 5</b>: deja ese número vivo para él. Si tu compañero pasó a un número, evita dejarle ese número en ambos extremos.</p><p>Cuando tu compañero va ganando la mano (tiene pocas fichas), juega para abrirle camino, no para lucirte.</p>`],
  ['Los pases dan información', `<p>Cuando un rival pasa, te está diciendo qué números <b>no tiene</b>. Si el rival de tu derecha pasó al 3, ponle el 3 en la mesa cada vez que puedas: lo obligas a pasar otra vez.</p><p>Esto se llama <b>tapar</b> o castigar al rival. Es la técnica que más partidas gana entre aficionados.</p>`],
  ['Los dobles: sácalos a tiempo', `<p>Un doble solo encaja en un número; si ese número muere, el doble se queda <b>ahorcado</b> en tu mano y vale muchos puntos en contra.</p><p>Regla práctica: si el número de tu doble ya salió 4 o más veces, juega el doble en cuanto puedas.</p>`],
  ['Pesadas contra control', `<p>Soltar fichas pesadas (de muchos puntos) reduce lo que pierdes si el rival domina. Pero si sueltas todo lo pesado sin pensar, te quedas sin variedad y pasas.</p><p>El equilibrio: suelta peso cuando la mano está peligrosa; guarda variedad cuando tú o tu compañero pueden dominar.</p>`],
  ['El tranque: cuándo forzarlo', `<p>Trancar es cerrar el juego para que nadie pueda jugar. Gana quien tenga menos puntos. Fuerza el tranque solo si sabes (por conteo) que tu equipo tiene menos puntos que los rivales.</p><p>Si tus fichas son pesadas, evita el tranque y busca seguir jugando.</p>`],
  ['Leer el juego: piensa en las manos ajenas', `<p>Con los pases y las fichas jugadas puedes deducir qué tiene cada jugador. El asistente de esta app simula cientos de repartos posibles compatibles con lo que has visto y calcula qué jugada gana más veces. Así es como piensan los campeones: en probabilidades.</p>`],
  ['Cerrar la mano y la capicúa', `<p>Cuando te queden dos fichas, piensa cuál dejas para el final. Si puedes dejar una que entre por ambos lados, harás capicúa y sumarás 25 extra.</p>`]
];
const BOT_BOARD = [
  ['Maestro Cibernético', 2050, 'Bot'], ['La Leyenda', 1980, 'Bot'], ['El Profesor', 1720, 'Bot'], ['El Tiburón', 1430, 'Bot'],
  ['Primo Rafa', 1120, 'Bot'], ['Doña Mari', 820, 'Bot']
];

// ---------------- Almacenamiento y sincronización ----------------
const LS = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } }
};
const hashEmail = e => { let h = 2166136261; for (const c of e) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return 'p' + (h >>> 0).toString(36); };
const FB_VER = '10.12.2';
function loadScript(src) { return new Promise((ok, ko) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ko; document.head.appendChild(s); }); }
const Sync = {
  db: null, uid: null, base: null, kind: 'local', ready: false, authEmail: null, auth: null,
  async init() {
    try {
      if (window.claude?.use) await this.initClaude();
      else if (window.FIREBASE_CONFIG) await this.initFirebase();
    } catch (e) { this.db = null; }
    this.ready = true;
    updSyncPill();
  },
  async initClaude() {
    const to = p => Promise.race([p, sleep(20000).then(() => null)]);
    const [db, user] = await Promise.all([to(window.claude.use('db')), to(window.claude.use('user'))]);
    if (db && user) { this.uid = await user.id(); if (this.uid) { this.db = db; this.kind = 'claude'; this.base = `data/users/${this.uid}`; } }
  },
  async initFirebase() {
    const u = `https://www.gstatic.com/firebasejs/${FB_VER}/`;
    await loadScript(u + 'firebase-app-compat.js');
    await Promise.all([loadScript(u + 'firebase-auth-compat.js'), loadScript(u + 'firebase-firestore-compat.js')]);
    const fb = window.firebase;
    fb.initializeApp(window.FIREBASE_CONFIG);
    this.auth = fb.auth(); this.auth.languageCode = 'es';
    this.kind = 'firebase-out';
    // ¿Venimos del enlace del correo?
    if (this.auth.isSignInWithEmailLink(location.href)) {
      const email = LS.get('dpro_link_email');
      if (email) {
        try { await this.auth.signInWithEmailLink(email, location.href); }
        catch (e) { toast('El enlace caducó o ya se usó. Pide uno nuevo desde Ajustes.', 'bad', 5000); }
      } else toast('Abre el enlace en el mismo dispositivo donde lo pediste, o pide uno nuevo aquí.', 'info', 5000);
      history.replaceState(null, '', location.pathname);
    }
    const user = await new Promise(r => { const off = this.auth.onAuthStateChanged(x => { off(); r(x); }); });
    if (user) {
      this.uid = user.uid; this.authEmail = (user.email || '').toLowerCase();
      this.db = fb.firestore(); this.kind = 'firebase'; this.base = `users/${this.uid}/perfiles`;
    }
  },
  async sendLink(email) {
    if (!this.auth) return false;
    try {
      await this.auth.sendSignInLinkToEmail(email, { url: location.origin + location.pathname, handleCodeInApp: true });
      LS.set('dpro_link_email', email);
      return true;
    } catch (e) { console.warn(e); return false; }
  },
  needsLink(email) { return this.kind === 'firebase-out' || (this.kind === 'firebase' && this.authEmail !== email); },
  usable(email) { return this.db && (this.kind !== 'firebase' || this.authEmail === email); },
  async loadProfile(email) {
    if (!this.usable(email)) return null;
    try {
      const k = hashEmail(email);
      const [a, b] = await Promise.all([this.db.doc(`${this.base}/${k}`).get(), this.db.doc(`${this.base}/${k}h`).get()]);
      if (!a.exists) return null;
      const d = a.data();
      const p = d.json ? JSON.parse(d.json) : JSON.parse(JSON.stringify(d));
      const hd = b.exists ? b.data() : null;
      p.history = hd ? (hd.json ? JSON.parse(hd.json) : (hd.list || [])) : [];
      return p;
    } catch { return null; }
  },
  async lastEmail() {
    if (this.kind === 'firebase') return this.authEmail;
    if (!this.db) return null;
    try { const s = await this.db.doc(`${this.base}/last`).get(); return s.exists ? s.data().email : null; } catch { return null; }
  },
  timer: null, histDirty: false,
  save(P, hist) {
    P.updated = Date.now();
    const local = LS.get('dpro_profiles') || {};
    local[P.email] = P; LS.set('dpro_profiles', local); LS.set('dpro_last', P.email);
    if (hist) this.histDirty = true;
    if (!this.usable(P.email)) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.flush(P), 1500);
  },
  async flush(P) {
    if (!this.usable(P.email)) return;
    const k = hashEmail(P.email);
    const body = Object.assign({}, P); delete body.history;
    try {
      await this.db.doc(`${this.base}/${k}`).set({ json: JSON.stringify(body), updated: P.updated });
      if (this.histDirty) { this.histDirty = false; await this.db.doc(`${this.base}/${k}h`).set({ json: JSON.stringify(P.history.slice(0, 20)) }); }
      await this.db.doc(`${this.base}/last`).set({ email: P.email });
      await this.db.doc(`ranking/${this.uid}`).set({ name: P.name.slice(0, 30), elo: Math.round(P.elo), xp: P.xp, wins: P.stats.wins, games: P.stats.games, updated: Date.now() });
      this.ok = true;
    } catch (e) { this.ok = false; console.warn(e); }
    updSyncPill();
  },
  async ranking() {
    if (!this.db) return null;
    try {
      const q = await this.db.collection('ranking').orderBy('elo', 'desc').limit(50).get();
      return q.docs.map(d => Object.assign({ id: d.id }, d.data()));
    } catch { return null; }
  }
};
function syncText() {
  if (Sync.kind === 'firebase-out') return 'Falta confirmar tu email para sincronizar';
  if (Sync.db && P && Sync.usable(P.email)) return Sync.ok === false ? 'Sin conexión: se sincroniza al volver' : 'Sincronizado en la nube';
  return 'Guardado en este dispositivo';
}
function updSyncPill() {
  const el = document.getElementById('syncpill');
  if (el) el.textContent = syncText();
}

function newProfile(name, email) {
  return {
    name, email, created: Date.now(), updated: Date.now(), xp: 0, elo: 1000,
    stats: { games: 0, wins: 0, hands: 0, handsWon: 0, capicuas: 0, tranquesWon: 0, dominos: 0, hints: 0, streak: 0, bestStreak: 0, maestras: 0, buenas: 0, dudosas: 0, errores: 0, points: 0 },
    stage: { cur: 0, wins: [0, 0, 0, 0, 0] }, medals: { oro: 0, plata: 0, bronce: 0 }, ach: {},
    daily: { last: null, streak: 0 },
    settings: { target: 100, rival: 1, partner: 1, speed: 1, coach: true, colors: true, sound: true, capicua: true },
    history: [], current: null
  };
}
function migrate(P) {
  const d = newProfile(P.name, P.email);
  for (const k of Object.keys(d)) if (P[k] === undefined) P[k] = d[k];
  for (const k of ['stats', 'settings', 'medals', 'stage', 'daily']) P[k] = Object.assign({}, d[k], P[k]);
  if (!Array.isArray(P.history)) P.history = [];
  return P;
}

let P = null;           // perfil activo
let screen = 'home';
let G = null;           // partida en curso

// ---------------- Sonido ----------------
let AC = null;
function snd(kind) {
  if (!P?.settings.sound) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const t = AC.currentTime;
    if (kind === 'clack') {
      const b = AC.createBuffer(1, AC.sampleRate * 0.06, AC.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 4);
      const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
      f.type = 'bandpass'; f.frequency.value = 2200; g.gain.value = 0.9;
      s.buffer = b; s.connect(f); f.connect(g); g.connect(AC.destination); s.start(t);
      return;
    }
    const notes = { win: [523, 659, 784, 1047], good: [660, 880], bad: [300, 220], pass: [420, 360], ach: [784, 988, 1175, 1568] }[kind] || [440];
    notes.forEach((fq, i) => {
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = kind === 'bad' ? 'sawtooth' : 'triangle'; o.frequency.value = fq;
      g.gain.setValueAtTime(0.0001, t + i * 0.09); g.gain.exponentialRampToValueAtTime(0.18, t + i * 0.09 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.09 + 0.25);
      o.connect(g); g.connect(AC.destination); o.start(t + i * 0.09); o.stop(t + i * 0.09 + 0.3);
    });
  } catch { }
}

// ---------------- Efectos ----------------
function confetti(n = 140) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = $('#fx'), x = c.getContext('2d');
  c.width = innerWidth; c.height = innerHeight;
  const cols = ['#f5b72a', '#fbf6e9', '#e2483d', '#4aa3ff', '#1e8a43'];
  const ps = Array.from({ length: n }, () => ({ x: innerWidth / 2 + (Math.random() - .5) * 120, y: innerHeight * .45, vx: (Math.random() - .5) * 16, vy: -Math.random() * 16 - 6, r: Math.random() * 6.28, vr: (Math.random() - .5) * .4, w: 6 + Math.random() * 8, h: 4 + Math.random() * 6, c: cols[n % 5 + Math.floor(Math.random() * 5) % 5], dom: Math.random() < .25 }));
  let f = 0;
  (function tick() {
    x.clearRect(0, 0, c.width, c.height);
    for (const p of ps) {
      p.vy += .45; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.vx *= .99;
      x.save(); x.translate(p.x, p.y); x.rotate(p.r);
      if (p.dom) { x.fillStyle = '#fbf6e9'; x.fillRect(-6, -12, 12, 24); x.fillStyle = '#222'; x.fillRect(-6, -.5, 12, 1); x.beginPath(); x.arc(0, -6, 1.8, 0, 7); x.arc(0, 6, 1.8, 0, 7); x.fill(); }
      else { x.fillStyle = p.c; x.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); }
      x.restore();
    }
    if (++f < 150) requestAnimationFrame(tick); else x.clearRect(0, 0, c.width, c.height);
  })();
}
function banner(text) {
  const d = document.createElement('div'); d.className = 'banner'; d.innerHTML = `<span>${esc(text)}</span>`;
  document.body.appendChild(d); setTimeout(() => d.remove(), 1900);
}
function toast(text, kind = 'info', ms = 3600) {
  const d = document.createElement('div'); d.className = 'toast ' + kind; d.textContent = text;
  d.style.animationDuration = ms + 'ms';
  document.body.appendChild(d); setTimeout(() => d.remove(), ms);
}
let toastQ = Promise.resolve();
function queueToast(text, kind, ms = 2600) { toastQ = toastQ.then(() => { toast(text, kind, ms); return sleep(ms * .7); }); }

// ---------------- Fichas en SVG ----------------
const PIPS = {
  0: [], 1: [[.5, .5]], 2: [[.27, .27], [.73, .73]], 3: [[.25, .25], [.5, .5], [.75, .75]],
  4: [[.27, .27], [.73, .27], [.27, .73], [.73, .73]], 5: [[.25, .25], [.75, .25], [.5, .5], [.25, .75], [.75, .75]],
  6: [[.27, .22], [.27, .5], [.27, .78], [.73, .22], [.73, .5], [.73, .78]]
};
function half(v, ox, oy, U, vertical) {
  return PIPS[v].map(([a, b]) => {
    const px = vertical ? a : b, py = vertical ? b : a; // gira el 6 según orientación
    return `<circle class="pip p${v}" cx="${(ox + px * U).toFixed(1)}" cy="${(oy + py * U).toFixed(1)}" r="${(U * .095).toFixed(1)}"/>`;
  }).join('');
}
// Ficha en (x,y) con ancho w y alto h (en unidades U). a = mitad izquierda/arriba.
function tileG(x, y, w, h, a, b, U, cls = '') {
  const X = x * U, Y = y * U, W = w * U, H = h * U, vert = h > w;
  const line = vert ? `<line class="line" x1="${X + U * .12}" y1="${Y + U}" x2="${X + W - U * .12}" y2="${Y + U}"/>` : `<line class="line" x1="${X + U}" y1="${Y + U * .12}" x2="${X + U}" y2="${Y + H - U * .12}"/>`;
  const p = vert ? half(a, X, Y, U, true) + half(b, X, Y + U, U, true) : half(a, X, Y, U, false) + half(b, X + U, Y, U, false);
  return `<g class="tile ${cls}"><rect class="body" x="${X + 1}" y="${Y + 1}" width="${W - 2}" height="${H - 2}" rx="${U * .16}"/>${line}${p}</g>`;
}
function tileSVG(a, b, vertical = true) {
  const U = 40, w = vertical ? 1 : 2, h = vertical ? 2 : 1;
  return `<svg viewBox="0 0 ${w * U} ${h * U}" class="${P?.settings.colors ? 'cpip' : ''}" aria-label="Ficha ${a}-${b}">${tileG(0, 0, w, h, a, b, U)}</svg>`;
}

// Disposición en serpiente de la cadena de fichas
function layout(chain, maxX) {
  const out = [];
  const c0 = chain.find(c => c.side === 'C');
  if (!c0) return out;
  const d0 = E.isD(c0.t);
  out.push(d0 ? { x: -.5, y: -1, w: 1, h: 2, a: c0.t[0], b: c0.t[1], i: chain.indexOf(c0) } : { x: -1, y: -.5, w: 2, h: 1, a: c0.t[0], b: c0.t[1], i: chain.indexOf(c0) });
  const arm = { R: { x: d0 ? .5 : 1, y: 0, dir: 1, v: 1, turned: false }, L: { x: d0 ? -.5 : -1, y: 0, dir: -1, v: -1, turned: false } };
  chain.forEach((c, i) => {
    if (c.side === 'C') return;
    const A = arm[c.side], d = E.isD(c.t), m = c.match, o = c.open;
    const w = d && !A.turned ? 1 : 2;
    const over = A.dir === 1 ? A.x + w > maxX : A.x - w < -maxX;
    if (over) {
      const cx = A.dir === 1 ? A.x : A.x - 1;
      if (A.v === 1) { out.push({ x: cx, y: A.y - .5, w: 1, h: 2, a: m, b: o, i }); A.y += 2; }
      else { out.push({ x: cx, y: A.y - 1.5, w: 1, h: 2, a: o, b: m, i }); A.y -= 2; }
      A.x = A.dir === 1 ? cx + 1 : cx; A.dir *= -1; A.turned = true;
      return;
    }
    if (d && !A.turned) { out.push({ x: A.dir === 1 ? A.x : A.x - 1, y: A.y - 1, w: 1, h: 2, a: m, b: o, i }); A.x += A.dir; }
    else if (A.dir === 1) { out.push({ x: A.x, y: A.y - .5, w: 2, h: 1, a: m, b: o, i }); A.x += 2; }
    else { out.push({ x: A.x - 2, y: A.y - .5, w: 2, h: 1, a: o, b: m, i }); A.x -= 2; }
    A.turned = false;
  });
  return out;
}
function boardSVG(chain, opts = {}) {
  const U = 40;
  const el = opts.el;
  const ratio = el ? Math.max(.4, el.clientWidth / Math.max(1, el.clientHeight)) : 1.4;
  const maxX = ratio > 1.5 ? 8 : ratio > 1 ? 6 : 4.2;
  const L = layout(chain, maxX);
  if (!L.length) return `<svg viewBox="-200 -120 400 240"><text x="0" y="0" text-anchor="middle" fill="rgba(255,255,255,.35)" font-family="Lilita One" font-size="26">La mesa está lista</text></svg>`;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const t of L) { x0 = Math.min(x0, t.x); y0 = Math.min(y0, t.y); x1 = Math.max(x1, t.x + t.w); y1 = Math.max(y1, t.y + t.h); }
  // centra la vista y deja margen
  const pad = .6;
  let vw = (x1 - x0 + pad * 2), vh = (y1 - y0 + pad * 2);
  const minW = maxX * 2 * .9; if (vw < minW) { x0 -= (minW - vw) / 2; vw = minW; }
  if (vh < 3.5) { y0 -= (3.5 - vh) / 2; vh = 3.5; }
  const last = opts.last ?? chain.length - 1;
  const body = L.map(t => tileG(t.x, t.y, t.w, t.h, t.a, t.b, U, (t.i === last ? 'last ' : '') + (t.i === opts.drop ? 'drop ' : '') + (t.i === opts.ghost ? 'ghost' : ''))).join('');
  return `<svg viewBox="${((x0 - pad) * U).toFixed(0)} ${((y0 - pad) * U).toFixed(0)} ${(vw * U).toFixed(0)} ${(vh * U).toFixed(0)}" class="${P?.settings.colors ? 'cpip' : ''}" preserveAspectRatio="xMidYMid meet">${body}</svg>`;
}

// ---------------- Pantallas ----------------
function render() {
  const app = $('#app');
  if (!P) { app.className = 'felt'; app.innerHTML = loginHTML(); return; }
  if (screen === 'game' && G) { app.className = 'felt'; app.innerHTML = gameHTML(); drawGame(); return; }
  if (screen === 'replay' && RP) { app.className = 'felt'; app.innerHTML = replayHTML(); drawReplay(); return; }
  app.className = '';
  app.innerHTML = shellHTML();
  if (screen === 'ranking') loadRanking();
  requestAnimationFrame(() => document.querySelectorAll('.bar i[data-w]').forEach(i => i.style.width = i.dataset.w + '%'));
}

function loginHTML() {
  const local = LS.get('dpro_profiles') || {};
  const known = Object.values(local);
  return `<div class="login felt"><form class="box" id="loginf">
    <div>${heroTiles()}</div>
    <h1>Dominó Pro</h1>
    <p class="muted">Aprende, entrena y conviértete en un jugador imbatible de dominó por parejas.</p>
    <label class="small muted" for="lname">Tu nombre</label>
    <input id="lname" name="nombre" autocomplete="given-name" placeholder="Ej.: Alonso" maxlength="30">
    <label class="small muted" for="lemail">Tu email</label>
    <input id="lemail" name="email" type="email" autocomplete="email" placeholder="tucorreo@ejemplo.com" maxlength="80" required>
    <p class="small muted">Si ya tienes cuenta, basta con tu email. Tu progreso se guarda con tu cuenta y te sigue en el teléfono y en la PC.</p>
    <button class="btn" type="submit">Entrar a la mesa</button>
    <p id="lerr" class="small" style="color:#ff8a80"></p>
    ${known.length ? `<div class="small muted">En este dispositivo: ${known.map(k => `<button type="button" class="pill" data-act="quick" data-email="${esc(k.email)}">${esc(k.name)}</button>`).join(' ')}</div>` : ''}
  </form></div>`;
}
function heroTiles() {
  return `<svg viewBox="0 0 260 90" width="220" class="cpip" aria-hidden="true">
    <g transform="rotate(-12 40 45)">${tileG(.5, .2, 1, 2, 6, 6, 36)}</g>
    <g transform="rotate(8 120 45)">${tileG(2.3, .4, 2, 1, 5, 3, 36)}</g>
    <g transform="rotate(-4 220 45)">${tileG(5.2, .1, 1, 2, 1, 4, 36)}</g></svg>`;
}

function rankOf(xp) { let r = RANKS[0], nx = null; for (let i = 0; i < RANKS.length; i++) { if (xp >= RANKS[i][0]) { r = RANKS[i]; nx = RANKS[i + 1] || null; } } return { name: r[1], min: r[0], next: nx }; }

function shellHTML() {
  const rk = rankOf(P.xp);
  const prog = rk.next ? Math.round((P.xp - rk.min) / (rk.next[0] - rk.min) * 100) : 100;
  const tabs = [['home', 'Jugar'], ['perfil', 'Mi carrera'], ['logros', 'Logros'], ['ranking', 'Ranking'], ['historial', 'Historial'], ['academia', 'Academia'], ['ajustes', 'Ajustes']];
  return `<header class="hero felt">${decoSVG()}<div class="wrap in">
      <div class="row" style="justify-content:space-between"><span class="pill" id="syncpill">${syncText()}</span><span class="pill">Racha: ${P.daily.streak} ${P.daily.streak === 1 ? 'día' : 'días'}</span></div>
      <h1>¡Hola, ${esc(P.name)}!</h1>
      <div class="row"><span class="badge">${esc(rk.name[0])}</span><div style="flex:1;min-width:200px"><div class="lil" style="font-size:22px">${esc(rk.name)} · ${Math.round(P.elo)} ELO</div>
      <div class="bar" style="margin-top:6px"><i data-w="${prog}" style="width:0"></i></div>
      <div class="small muted">${P.xp} XP${rk.next ? ` · faltan ${rk.next[0] - P.xp} para ${esc(rk.next[1])}` : ' · rango máximo'}</div></div></div>
    </div></header>
    <nav class="nav">${tabs.map(([k, n]) => `<button data-act="tab" data-tab="${k}" class="${screen === k ? 'on' : ''}">${n}</button>`).join('')}</nav>
    <main class="wrap">${({ home: homeHTML, perfil: perfilHTML, logros: logrosHTML, ranking: rankingHTML, historial: histHTML, academia: academiaHTML, ajustes: ajustesHTML }[screen] || homeHTML)()}</main>`;
}
function decoSVG() {
  const t = [[8, 20, -20, 6, 1], [82, 14, 25, 3, 3], [90, 70, -8, 5, 5], [15, 78, 14, 2, 4], [60, 85, 40, 6, 0]];
  return `<svg class="deco" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${t.map(([x, y, r, a, b]) => `<g opacity=".14" transform="translate(${x} ${y}) rotate(${r}) scale(.09)"><rect x="-20" y="-40" width="40" height="80" rx="6" fill="#fbf6e9"/></g>`).join('')}</svg>`;
}
function homeHTML() {
  const st = STAGES[Math.min(P.stage.cur, STAGES.length - 1)];
  const done = P.stage.cur >= STAGES.length;
  const s = P.settings;
  return `${installBtn()}${P.current ? `<div class="card row" style="justify-content:space-between;margin-bottom:14px;border-color:var(--gold)"><div><b>Tienes una partida en curso</b><div class="small muted">${esc(P.current.title || '')} · ${P.current.match.score[0]} a ${P.current.match.score[1]}</div></div><button class="btn" data-act="resume">Continuar</button></div>` : ''}
  <div class="modes">
    <button class="mode" data-act="career"><span class="small muted">Modo carrera · Etapa ${Math.min(P.stage.cur + 1, 5)} de 5</span><b>${done ? 'Campeón mundial: revancha' : esc(st.n)}</b><span class="small">${esc(done ? 'Ya conquistaste el Mundial. Defiende tu título contra los maestros.' : st.desc)}</span><span class="small muted">Rivales: ${esc(st.rivals.join(' y '))} · Nivel ${LEVELS[st.lvl].n}${done ? '' : ` · Victorias ${P.stage.wins[P.stage.cur]}/${st.need}`}</span></button>
    <button class="mode" data-act="free"><span class="small muted">Partida libre</span><b>Elige tu mesa</b><span class="small">Rivales ${LEVELS[s.rival].n}, compañero ${LEVELS[s.partner].n}, a ${s.target} puntos.</span><span class="small muted">Cámbialo abajo.</span></button>
    <button class="mode" data-act="tab" data-tab="academia"><span class="small muted">Academia</span><b>Aprende como un pro</b><span class="small">${LESSONS.length} lecciones de estrategia, del conteo al tranque.</span></button>
  </div>
  <h3 style="margin:22px 0 8px">Camino al campeonato</h3>
  ${roadHTML()}
  <h3 style="margin:22px 0 8px">Configura la partida libre</h3>
  <div class="card" style="display:grid;gap:12px">
    <div><div class="small muted">Rivales</div><div class="seg">${LEVELS.map((l, i) => `<button data-act="set" data-k="rival" data-v="${i}" class="${s.rival === i ? 'on' : ''}">${l.n}</button>`).join('')}</div></div>
    <div><div class="small muted">Tu compañero</div><div class="seg">${LEVELS.map((l, i) => `<button data-act="set" data-k="partner" data-v="${i}" class="${s.partner === i ? 'on' : ''}">${l.n}</button>`).join('')}</div></div>
    <div><div class="small muted">Meta</div><div class="seg">${[100, 150, 200].map(v => `<button data-act="set" data-k="target" data-v="${v}" class="${s.target === v ? 'on' : ''}">${v} puntos${v === 200 ? ' (campeonato)' : ''}</button>`).join('')}</div></div>
  </div>`;
}
function roadHTML() {
  return `<div class="road">${STAGES.map((st, i) => `${i ? '<span class="link"></span>' : ''}<div class="stop ${i < P.stage.cur ? 'done' : i === P.stage.cur ? 'cur' : ''}"><span class="dot">${i + 1}</span>${esc(st.n)}<span class="muted">${LEVELS[st.lvl].n}</span></div>`).join('')}</div>`;
}
function perfilHTML() {
  const s = P.stats;
  const q = s.maestras + s.buenas + s.dudosas + s.errores;
  const acc = q ? Math.round((s.maestras + s.buenas) / q * 100) : 0;
  const items = [['Partidas', s.games], ['Victorias', s.wins], ['% victorias', s.games ? Math.round(s.wins / s.games * 100) + '%' : '—'], ['Manos ganadas', s.handsWon + '/' + s.hands], ['Dominós', s.dominos], ['Capicúas', s.capicuas], ['Tranques ganados', s.tranquesWon], ['Mejor racha', s.bestStreak], ['Jugadas maestras', s.maestras], ['Precisión', q ? acc + '%' : '—'], ['Consultas al asistente', s.hints], ['Puntos anotados', s.points]];
  return `<h2>Mi carrera</h2>${roadHTML()}
   <div class="row" style="margin:12px 0"><div class="row"><span class="badge">${P.medals.oro}</span>Oro</div><div class="row"><span class="badge silver">${P.medals.plata}</span>Plata</div><div class="row"><span class="badge bronze">${P.medals.bronce}</span>Bronce</div></div>
   <div class="grid">${items.map(([k, v]) => `<div class="card stat"><span class="small muted">${k}</span><b>${esc(v)}</b></div>`).join('')}</div>
   <h3 style="margin:20px 0 8px">Calidad de tus jugadas</h3>
   <div class="card" style="display:grid;gap:8px">${[['Maestras', s.maestras, 'q-maestra'], ['Buenas', s.buenas, 'q-buena'], ['Dudosas', s.dudosas, 'q-dudosa'], ['Errores', s.errores, 'q-error']].map(([k, v, c]) => `<div class="meter"><span class="${c}">${k}</span><div class="bar"><i data-w="${q ? Math.round(v / q * 100) : 0}" style="width:0"></i></div><span>${v}</span></div>`).join('')}
   <p class="small muted">Con el modo entrenador activo, cada jugada tuya se compara con cientos de simulaciones. Tu meta: más del 85% de jugadas buenas o maestras.</p></div>`;
}
function logrosHTML() {
  const got = ACH.filter(a => P.ach[a[0]]).length;
  return `<h2>Logros <span class="muted small">${got}/${ACH.length}</span></h2><div class="grid" style="margin-top:12px">${ACH.map(([id, n, d, l]) => `<div class="ach ${P.ach[id] ? '' : 'off'}"><span class="badge ${P.ach[id] ? '' : 'off'}">${esc(l)}</span><div><b>${esc(n)}</b><div class="small muted">${esc(d)}</div>${P.ach[id] ? `<div class="small" style="color:var(--gold)">Conseguido el ${new Date(P.ach[id]).toLocaleDateString('es')}</div>` : ''}</div></div>`).join('')}</div>`;
}
function rankingHTML() { return `<h2>Ranking</h2><p class="small muted">Por ELO. Los bots de cada etapa están marcados como bot para que midas tu nivel.</p><div id="rk"><p class="muted">Cargando…</p></div>`; }
async function loadRanking() {
  const real = await Sync.ranking();
  let rows = BOT_BOARD.map(([n, e]) => ({ name: n, elo: e, bot: true }));
  if (real && real.length) rows = rows.concat(real.map(r => ({ name: String(r.name || 'Jugador'), elo: Number(r.elo) || 0, wins: r.wins, me: r.id === Sync.uid })));
  if (!real || !real.some(r => r.id === Sync.uid)) rows.push({ name: P.name, elo: Math.round(P.elo), wins: P.stats.wins, me: true });
  rows.sort((a, b) => b.elo - a.elo);
  const el = $('#rk'); if (!el) return;
  el.innerHTML = rows.map((r, i) => `<div class="lb ${r.me ? 'me' : ''}"><span class="pos">${i + 1}</span><div><b>${esc(r.name)}</b>${r.bot ? ' <span class="pill small">bot</span>' : ''}${r.me ? ' <span class="pill small">tú</span>' : ''}${r.wins !== undefined ? `<div class="small muted">${esc(r.wins)} victorias</div>` : ''}</div><span class="lil" style="font-size:22px">${esc(Math.round(r.elo))}</span></div>`).join('') + (real ? '' : '<p class="small muted">El ranking con otros jugadores aparece cuando el juego está conectado a la nube.</p>');
}
function histHTML() {
  if (!P.history.length) return `<h2>Historial</h2><p class="muted">Aún no hay partidas. Juega una y aquí podrás ver la repetición jugada a jugada.</p>`;
  return `<h2>Historial</h2><p class="small muted">Toca una partida para ver la repetición con el análisis de tus jugadas.</p>${P.history.map((h, i) => `<button class="lb" style="width:100%;text-align:left" data-act="replay" data-i="${i}"><span class="pos" style="color:${h.won ? 'var(--gold)' : '#ff8a80'}">${h.won ? 'G' : 'P'}</span><div><b>${esc(h.title)}</b><div class="small muted">${new Date(h.date).toLocaleString('es')} · ${h.hands.length} manos${h.medal ? ' · medalla de ' + h.medal : ''}</div></div><span class="lil" style="font-size:20px">${h.score[0]}–${h.score[1]}</span></button>`).join('')}`;
}
function academiaHTML() {
  const s = P.stats, q = s.maestras + s.buenas + s.dudosas + s.errores;
  let tip = 'Juega con el modo entrenador activo para que te diga qué mejorar.';
  if (q > 20) {
    const errRate = (s.dudosas + s.errores) / q;
    tip = errRate > .3 ? 'Tienes muchas jugadas dudosas. Antes de jugar, mira qué números pasó el rival de tu derecha y repasa la lección "Los pases dan información".' :
      errRate > .15 ? 'Vas bien. Para subir de nivel, cuenta las fichas de cada número (lección 2) y usa el asistente solo cuando dudes.' : 'Tu precisión es de profesional. Prueba el Mundial del Caribe sin usar el asistente.';
  }
  return `<h2>Academia</h2><div class="card" style="margin-top:12px;border-color:var(--gold)"><b>Tu consejo personalizado</b><p class="small" style="margin:.4em 0 0">${esc(tip)}</p></div>
  ${LESSONS.map(([t, h], i) => `<details class="lesson"><summary>${i + 1}. ${t}</summary>${h}</details>`).join('')}`;
}
function ajustesHTML() {
  const s = P.settings;
  const tg = (k, n, d) => `<div class="row" style="justify-content:space-between"><div><b>${n}</b><div class="small muted">${d}</div></div><button class="btn ${s[k] ? '' : 'ghost'}" data-act="toggle" data-k="${k}">${s[k] ? 'Sí' : 'No'}</button></div>`;
  return `<h2>Ajustes</h2><div class="card" style="display:grid;gap:16px;margin-top:12px">
   ${tg('coach', 'Modo entrenador', 'Califica cada jugada tuya y te explica si había una mejor.')}
   ${tg('colors', 'Puntos de colores', 'Cada número con su color: ayuda a contar más rápido.')}
   ${tg('sound', 'Sonido', 'Golpe de ficha y fanfarrias.')}
   ${tg('capicua', 'Capicúa vale 25', 'Regla caribeña: 25 puntos extra por capicúa.')}
   <div><b>Velocidad de los rivales</b><div class="seg" style="margin-top:6px">${[['Lenta', 0], ['Normal', 1], ['Rápida', 2]].map(([n, v]) => `<button data-act="set" data-k="speed" data-v="${v}" class="${s.speed === v ? 'on' : ''}">${n}</button>`).join('')}</div></div>
   <div class="small muted">Cuenta: ${esc(P.name)} · ${esc(P.email)}</div>
   <div class="row" style="justify-content:space-between"><div><b>Sincronización</b><div class="small muted">${esc(syncText())}</div></div>${Sync.auth && Sync.needsLink(P.email) ? '<button class="btn" data-act="sendlink">Enviarme el enlace</button>' : ''}</div>
   ${installBtn()}
   <div class="row"><button class="btn ghost" data-act="logout">Cambiar de cuenta</button></div></div>`;
}

// ---------------- Partida ----------------
const SEATN = ['Tú', 'Este', 'Norte', 'Oeste'];
function startMatch(opts) {
  const names = ['Tú', opts.rivals[0], opts.partner, opts.rivals[1]];
  G = {
    title: opts.title, career: opts.career, lvlR: opts.lvlR, lvlP: opts.lvlP, target: opts.target, names,
    match: { score: [0, 0], handNo: 0, starter: null, maxDeficit: 0, hintsUsed: 0, hands: [] },
    st: null, analysis: null, analysisFor: -1, busy: false, sel: null, quality: {}, lastDrop: -1
  };
  startHand();
}
function startHand() {
  const m = G.match;
  const starter = m.handNo === 0 ? null : m.starter;
  G.st = E.deal(starter, { capicua: P.settings.capicua });
  m.starter = (G.st.starter + 1) % 4; // la próxima mano sale el siguiente
  m.handNo++;
  G.quality = {}; G.analysis = null; G.analysisFor = -1; G.sel = null; G.lastDrop = -1;
  saveCurrent();
  screen = 'game'; render();
  setTimeout(() => { if (m.handNo === 1) banner('¡A jugar!'); else banner('Mano ' + m.handNo); }, 50);
  setTimeout(loop, 900);
}
function saveCurrent() {
  if (!G) { P.current = null; Sync.save(P); return; }
  const st = G.st;
  P.current = { title: G.title, career: G.career, lvlR: G.lvlR, lvlP: G.lvlP, target: G.target, names: G.names, match: G.match, quality: G.quality,
    st: { hands: st.hands, initial: st.initial, starter: st.starter, must66: st.must66, capicuaBonus: st.capicuaBonus, L: st.L, R: st.R, chain: st.chain, moves: st.moves, turn: st.turn, passes: st.passes, voids: st.voids, gone: st.gone, cnt: st.cnt, over: st.over, result: st.result } };
  Sync.save(P);
}
function resumeMatch() {
  const c = P.current; if (!c) return;
  G = { title: c.title, career: c.career, lvlR: c.lvlR, lvlP: c.lvlP, target: c.target, names: c.names, match: c.match, st: JSON.parse(JSON.stringify(c.st)), analysis: null, analysisFor: -1, busy: false, sel: null, quality: c.quality || {}, lastDrop: -1 };
  screen = 'game'; render();
  if (G.st.over) setTimeout(() => endHand(), 400); else setTimeout(loop, 600);
}
const delay = () => [1100, 650, 300][P.settings.speed ?? 1];

async function loop() {
  if (!G || screen !== 'game' || G.busy) return;
  const st = G.st;
  if (st.over) { endHand(); return; }
  const p = st.turn;
  drawSeats(); drawHand(); drawCtrl();
  if (p === 0) {
    // Análisis previo para el entrenador
    if (P.settings.coach && G.analysisFor !== st.moves.length && E.legal(st, 0).length > 1) {
      await sleep(30);
      G.analysis = E.analyze(st, 0, 120); G.analysisFor = st.moves.length;
    }
    if (!E.legal(st, 0).length) {
      setMsg('No llevas ficha para ' + st.L + ' ni ' + st.R + '. Pasas.');
      G.busy = true; await sleep(1100); G.busy = false;
      if (!G || G.st !== st) return;
      doMove(null); return;
    }
    return; // espera al jugador
  }
  G.busy = true;
  await sleep(delay());
  if (!G || G.st !== st) return;
  const lvl = p === 2 ? G.lvlP : G.lvlR;
  const mv = E.botMove(st, lvl);
  G.busy = false;
  doMove(mv);
}
function doMove(mv) {
  const st = G.st, p = st.turn;
  if (p === 0 && mv && G.analysis && G.analysisFor === st.moves.length && P.settings.coach) gradeMove(mv);
  E.play(st, mv);
  if (mv) { G.lastDrop = st.chain.length - 1; snd('clack'); }
  else { bubble(p, 'Paso'); snd('pass'); }
  G.sel = null;
  saveCurrent();
  drawBoard(true); drawSeats(); drawHand(); drawCtrl();
  if (st.over) { setTimeout(endHand, 900); return; }
  setTimeout(loop, 80);
}
function sameMv(a, b) { return a.side === b.side && ((a.t[0] === b.t[0] && a.t[1] === b.t[1]) || (a.t[0] === b.t[1] && a.t[1] === b.t[0])); }
function gradeMove(mv) {
  const an = G.analysis; if (!an || an.length < 2) return;
  const best = an[0], me = an.find(x => sameMv(x.mv, mv)) || an.find(x => x.mv.t[0] === mv.t[0] && x.mv.t[1] === mv.t[1]);
  if (!me) return;
  const diff = best.value - me.value, spread = best.value - an[an.length - 1].value;
  let q;
  if (diff <= 1.5) q = spread >= 6 ? 'maestra' : 'buena';
  else if (diff <= 6) q = 'buena';
  else if (diff <= 14) q = 'dudosa';
  else q = 'error';
  G.quality[G.st.moves.length] = q;
  const s = P.stats;
  if (q === 'maestra') { s.maestras++; P.xp += 5; queueToast('¡Jugada maestra! +5 XP', 'good'); snd('good'); unlock('maestra1'); if (s.maestras >= 50) unlock('maestra50'); }
  else if (q === 'buena') s.buenas++;
  else {
    if (q === 'dudosa') s.dudosas++; else s.errores++;
    const why = explain(G.st, 0, best, an)[0] || '';
    queueToast(`${q === 'error' ? 'Error' : 'Jugada dudosa'}: mejor era ${best.mv.t[0]}-${best.mv.t[1]}. ${why}`, 'bad', 5200);
    snd('bad');
  }
}
function bubble(p, text) {
  const el = document.querySelector(`.seat[data-p="${p}"]`) || (p === 0 ? document.querySelector('.ctrl') : null);
  if (!el) return;
  const b = document.createElement('span'); b.className = 'bubble'; b.textContent = text;
  el.style.position = 'relative'; el.appendChild(b); setTimeout(() => b.remove(), 1500);
}

function gameHTML() {
  return `<div class="game">
    <div class="top"><button class="icon" data-act="exit" aria-label="Salir al menú">≡</button>
      <div class="sc"><span class="t us">Nosotros<b id="s0">${G.match.score[0]}</b></span><span class="t them">Ellos<b id="s1">${G.match.score[1]}</b></span><span class="t">a ${G.target}</span></div>
      <span class="pill small" style="background:none">${esc(G.title)}</span></div>
    <div class="table">
      <div class="seat n" data-p="2"></div><div class="seat w" data-p="3"></div>
      <div id="board"></div>
      <div class="seat e" data-p="1"></div>
    </div>
    <div class="hand" id="hand"></div>
    <div class="ctrl"><div class="msg" id="msg"></div><button class="qbtn" data-act="hint" aria-label="Consultar la mejor jugada">?</button></div>
  </div>`;
}
function drawGame() { drawBoard(false); drawSeats(); drawHand(); drawCtrl(); }
function drawBoard(anim, ghostSt) {
  const el = $('#board'); if (!el) return;
  const st = ghostSt || G.st;
  el.innerHTML = boardSVG(st.chain, { el, drop: anim ? G.lastDrop : -1, ghost: ghostSt ? st.chain.length - 1 : -1, last: ghostSt ? G.st.chain.length - 1 : undefined });
}
function drawSeats() {
  const st = G.st;
  for (const p of [1, 2, 3]) {
    const el = document.querySelector(`.seat[data-p="${p}"]`); if (!el) continue;
    const n = st.hands[p].length, rival = p % 2 === 1;
    el.classList.toggle('turn', st.turn === p && !st.over);
    const bub = el.querySelector('.bubble');
    el.innerHTML = `<span class="av ${rival ? 'rival' : ''}">${esc(G.names[p][0])}</span><span class="nm">${esc(G.names[p])}</span><span class="small muted">${rival ? 'rival' : 'compañero'}</span><span class="backs">${'<i></i>'.repeat(n)}</span>`;
    if (bub) el.appendChild(bub);
  }
}
function drawHand() {
  const el = $('#hand'); if (!el) return;
  const st = G.st, my = st.turn === 0 && !st.over && !G.busy;
  const leg = my ? E.legal(st, 0) : [];
  el.innerHTML = st.hands[0].map((t, i) => {
    const ok = leg.some(m => m.t === t);
    return `<button class="ht ${my ? (ok ? 'ok' : 'no') : ''} ${G.sel === i ? 'sel' : ''}" data-act="tile" data-i="${i}" aria-label="Ficha ${t[0]} y ${t[1]}">${tileSVG(t[0], t[1], true)}</button>`;
  }).join('');
  const old = document.querySelector('.sidepick'); if (old) old.remove();
  if (G.sel !== null && my) {
    const t = st.hands[0][G.sel];
    const opts = leg.filter(m => m.t === t);
    if (opts.length > 1) {
      const d = document.createElement('div'); d.className = 'sidepick';
      d.innerHTML = opts.map(m => `<button class="btn" data-act="side" data-side="${m.side}">${m.side === 'L' ? '◀ Al ' + st.L : 'Al ' + st.R + ' ▶'}</button>`).join('') + `<button class="btn ghost" data-act="unsel">×</button>`;
      $('.table').appendChild(d);
    }
  }
}
function setMsg(t) { const m = $('#msg'); if (m) m.textContent = t; }
function drawCtrl() {
  const st = G.st;
  if (st.over) return setMsg('');
  if (st.turn === 0) {
    if (st.L === null) setMsg(st.must66 ? 'Te toca salir con el doble seis.' : 'Te toca salir. Elige tu ficha.');
    else setMsg(`Tu turno. Extremos: ${st.L} y ${st.R}. Toca una ficha brillante.`);
  } else setMsg(`Juega ${G.names[st.turn]}…`);
  const q = document.querySelector('.qbtn'); if (q) q.disabled = st.turn !== 0 || E.legal(st, 0).length < 1;
}
function tapTile(i) {
  const st = G.st;
  if (st.turn !== 0 || st.over || G.busy) return;
  const t = st.hands[0][i];
  const opts = E.legal(st, 0).filter(m => m.t === t);
  if (!opts.length) { toast(st.L === null ? 'Debes salir con el doble seis.' : `Esa ficha no entra: los extremos son ${st.L} y ${st.R}.`, 'info', 2200); return; }
  if (opts.length === 1) { doMove(opts[0]); return; }
  G.sel = i; drawHand();
}

// ---------------- Explicaciones del asistente ----------------
function explain(st, me, opt, all) {
  const mv = opt.mv, t = mv.t, out = [];
  const [nL, nR] = opt.ends;
  const hand = st.hands[me].filter(x => x !== t);
  const nx = (me + 1) % 4, pa = (me + 2) % 4, pv = (me + 3) % 4;
  const N = i => G ? G.names[i] : SEATN[i];
  const p = E.pips(t);
  if (st.L === null) {
    const cnt = [0, 0, 0, 0, 0, 0, 0]; for (const x of st.hands[me]) { cnt[x[0]]++; if (x[1] !== x[0]) cnt[x[1]]++; }
    const strong = t[0] === t[1] ? t[0] : (cnt[t[0]] >= cnt[t[1]] ? t[0] : t[1]);
    if (cnt[strong] >= 3) out.push(`Sales con tu palo fuerte: tienes ${cnt[strong]} fichas del ${strong}. Así controlas ese número y tu compañero sabe qué llevas.`);
  }
  if (st.voids[nx][nL] && st.voids[nx][nR]) out.push(`${N(nx)} (rival a tu derecha) ya pasó al ${nL === nR ? nL : nL + ' y al ' + nR}: con estos extremos lo obligas a pasar otra vez.`);
  else if (st.voids[nx][nL] || st.voids[nx][nR]) out.push(`${N(nx)} no tiene el ${st.voids[nx][nL] ? nL : nR}: le dejas ese número para castigarlo.`);
  if (st.voids[pa][nL] && st.voids[pa][nR]) out.push(`Cuidado: tu compañero ${N(pa)} pasó a estos números; esta jugada lo puede dejar sin juego.`);
  else if (st.L !== null && (st.voids[pa][nL] || st.voids[pa][nR]) && opt === all[0]) out.push(`Tu compañero pasó al ${st.voids[pa][nL] ? nL : nR}, así que no le conviene ese número; aun así, esta es la jugada que más gana.`);
  if (E.isD(t)) {
    const seen = st.cnt[t[0]];
    out.push(seen >= 3 ? `Te quitas el doble ${t[0]}: ya salieron ${seen} fichas con el ${t[0]} y podría quedarse ahorcado en tu mano.` : `Te quitas un doble a tiempo: los dobles solo entran por un número y son difíciles de colocar después.`);
  }
  const keep = hand.filter(x => E.has(x, nL) || E.has(x, nR)).length;
  if (keep >= 2) out.push(`Te quedas con ${keep} fichas que entran en los extremos ${nL} y ${nR}: no vas a pasar pronto.`);
  else if (keep === 0 && hand.length) out.push(`Ojo: después de esta jugada no tendrás fichas para el ${nL} ni el ${nR}; dependes de que cambien los extremos.`);
  if (p >= 9 && !E.isD(t)) out.push(`Sueltas ${p} puntos: si los rivales dominan, pierdes menos.`);
  const tot = [0, 0, 0, 0, 0, 0, 0]; for (let v = 0; v <= 6; v++) tot[v] = st.cnt[v] + (E.has(t, v) ? 1 : 0);
  for (const v of new Set([nL, nR])) {
    const mine = hand.filter(x => E.has(x, v)).length;
    const left = 7 - tot[v] - mine;
    if (left <= 1) out.push(`Conteo: del ${v} solo ${left === 1 ? 'queda 1 ficha' : 'no queda ninguna'} fuera de tu mano. Es un número casi muerto${nL === nR ? ': cuidado con el tranque' : ''}.`);
  }
  if (opt.nextPassP >= .5) out.push(`Proyección: ${N(nx)} pasa en el ${Math.round(opt.nextPassP * 100)}% de las simulaciones.`);
  if (!out.length) out.push(opt === all[0] ? 'Es la jugada que deja más opciones a tu equipo según las simulaciones.' : 'Jugada neutra: no castiga a nadie ni protege tu mano.');
  return out;
}
async function openHint() {
  const st = G.st;
  if (st.turn !== 0 || st.over) return;
  const leg = E.legal(st, 0);
  if (!leg.length) return;
  P.stats.hints++; G.match.hintsUsed++; if (P.stats.hints >= 10) unlock('estudioso');
  const sh = document.createElement('div'); sh.className = 'sheet';
  sh.innerHTML = `<div><h2>Analizando…</h2><p class="muted">Simulando cientos de repartos posibles de las fichas que no ves.</p><div class="bar"><i id="hbar" style="width:5%"></i></div></div>`;
  document.body.appendChild(sh);
  sh.addEventListener('click', e => { if (e.target === sh) sh.remove(); });
  await sleep(60);
  const hb = $('#hbar'); if (hb) hb.style.width = '70%';
  await sleep(250);
  const an = E.analyze(st, 0, leg.length === 1 ? 80 : 400);
  if (!sh.isConnected) return;
  const maxV = Math.max(...an.map(a => a.value)), minV = Math.min(...an.map(a => a.value));
  const cntHTML = [0, 1, 2, 3, 4, 5, 6].map(v => { const mine = st.hands[0].filter(x => E.has(x, v)).length; const left = 7 - st.cnt[v] - mine; return `<span class="pill small" title="Del ${v}">${v}: ${left} fuera</span>`; }).join(' ');
  sh.firstElementChild.innerHTML = `<div class="row" style="justify-content:space-between"><h2>Tu mejor jugada</h2><button class="icon" data-x aria-label="Cerrar">×</button></div>
    <p class="small muted">Probabilidad de que tu equipo gane esta mano con cada jugada, según ${leg.length === 1 ? 80 : 400} simulaciones compatibles con lo que has visto (pases y fichas jugadas).</p>
    <div class="small" style="margin:6px 0">Conteo de fichas que no ves: ${cntHTML}</div>
    ${an.map((a, i) => `<div class="opt ${i === 0 ? 'best' : ''}">
      <div class="hd">${tileSVG(a.mv.t[0], a.mv.t[1], false)}<div style="flex:1"><b>${i === 0 ? 'Recomendada: ' : ''}${a.mv.t[0]}-${a.mv.t[1]}${a.mv.side === 'C' ? ' (salida)' : a.mv.side === 'L' ? ' por el ' + st.L : ' por el ' + st.R}</b>
      <div class="small muted">Extremos después: ${a.ends[0]} y ${a.ends[1]} · valor esperado ${a.value >= 0 ? '+' : ''}${a.value.toFixed(1)} puntos</div></div></div>
      <div class="meter"><span>Ganas la mano</span><div class="bar"><i data-w="${Math.round(a.winRate * 100)}" style="width:0"></i></div><span>${Math.round(a.winRate * 100)}%</span></div>
      <div class="meter"><span>Rival pasa</span><div class="bar"><i data-w="${Math.round(a.nextPassP * 100)}" style="width:0"></i></div><span>${Math.round(a.nextPassP * 100)}%</span></div>
      <ul class="small">${explain(st, 0, a, an).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      <div class="row"><button class="btn ghost" data-proj="${i}">Ver proyección</button><button class="btn ${i === 0 ? '' : 'sec'}" data-playh="${i}">Jugar esta</button></div>
    </div>`).join('')}
    <p class="small muted">Diferencia entre la mejor y la peor: ${(maxV - minV).toFixed(1)} puntos. ${maxV - minV < 4 ? 'Aquí casi cualquier jugada vale lo mismo.' : 'Esta decisión importa.'}</p>`;
  requestAnimationFrame(() => sh.querySelectorAll('.bar i[data-w]').forEach(i => i.style.width = i.dataset.w + '%'));
  sh.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-x')) sh.remove();
    if (b.dataset.playh !== undefined) { sh.remove(); doMove(an[+b.dataset.playh].mv); }
    if (b.dataset.proj !== undefined) { sh.remove(); projection(an, +b.dataset.proj); }
  });
}
function projection(an, i) {
  const a = an[i], st = G.st;
  const sim = E.clone(st); E.play(sim, a.mv);
  drawBoard(false, sim);
  const d = document.createElement('div'); d.className = 'sidepick'; d.style.flexDirection = 'column'; d.style.width = 'min(94%,460px)';
  const nx = G.names[1];
  d.innerHTML = `<div class="small" style="text-align:center"><b>Proyección de ${a.mv.t[0]}-${a.mv.t[1]}</b><br>Extremos ${a.ends[0]} y ${a.ends[1]} · ${nx} pasa ${Math.round(a.nextPassP * 100)}% · tu compañero pasa ${Math.round(a.partnerPassP * 100)}% · ganas la mano ${Math.round(a.winRate * 100)}%</div>
   <div class="row" style="justify-content:center"><button class="btn" data-act="projplay">Jugar esta</button><button class="btn ghost" data-act="projback">Volver</button></div>`;
  d._mv = a.mv; d._an = an;
  const old = document.querySelector('.sidepick'); if (old) old.remove();
  $('.table').appendChild(d);
}

// ---------------- Fin de mano y de partida ----------------
function endHand() {
  if (!G) return;
  const st = G.st, r = st.result, m = G.match;
  const fresh = m.scoredHand !== m.handNo;
  m.scoredHand = m.handNo;
  if (fresh) scoreHand(st, r, m);
  const title = r.type === 'domino' ? (r.capicua ? '¡CAPICÚA!' : '¡DOMINÓ!') : '¡TRANQUE!';
  banner(title);
  if (r.team === 0) { confetti(r.capicua ? 220 : 120); snd('win'); } else snd('bad');
  showHandEnd(st, r, m);
}
function scoreHand(st, r, m) {
  if (r.team !== null) m.score[r.team] += r.points;
  m.maxDeficit = Math.max(m.maxDeficit, m.score[1] - m.score[0]);
  const s = P.stats; s.hands++;
  if (r.team === 0) { s.handsWon++; s.points += r.points; P.xp += 10; }
  if (r.type === 'domino' && r.winner === 0) { s.dominos++; unlock('domino'); if (r.capicua) { s.capicuas++; unlock('capicua'); } }
  if (r.type === 'tranque' && r.team === 0) { s.tranquesWon++; unlock('tranque'); }
  if (s.hands >= 100) unlock('manos100');
  m.hands.push({ initial: st.initial, starter: st.starter, moves: st.moves.map(x => x.pass ? [x.p] : [x.p, x.t[0], x.t[1], x.side]), result: r, quality: G.quality });
  saveCurrent();
}
function showHandEnd(st, r, m) {
  const done = m.score[0] >= G.target || m.score[1] >= G.target;
  const who = r.team === null ? 'Empate en el tranque: nadie anota.' : `${r.team === 0 ? 'Tu equipo' : 'Los rivales'} ${r.team === 0 ? 'gana' : 'ganan'} ${r.points} puntos${r.type === 'domino' ? ` (dominó de ${G.names[r.winner]}${r.capicua ? ', capicúa +25' : ''})` : ` (tranque: ${G.names[r.winner]} tenía menos puntos)`}.`;
  setTimeout(() => {
    const sh = document.createElement('div'); sh.className = 'sheet';
    sh.innerHTML = `<div><h2>${r.team === 0 ? 'Mano ganada' : r.team === null ? 'Mano empatada' : 'Mano perdida'}</h2><p>${esc(who)}</p>
      <div class="reveal">${[0, 1, 2, 3].map(p => `<div class="r"><b style="width:90px">${esc(G.names[p])}</b>${st.hands[p].map(t => tileSVG(t[0], t[1], true)).join('') || '<span class="muted small">sin fichas</span>'}<span class="muted small">${E.sumHand(st.hands[p])} pts</span></div>`).join('')}</div>
      <div class="row" style="margin:14px 0"><span class="pill">Nosotros ${m.score[0]}</span><span class="pill">Ellos ${m.score[1]}</span><span class="pill">Meta ${G.target}</span></div>
      <button class="btn" data-next>${done ? 'Ver resultado final' : 'Siguiente mano'}</button></div>`;
    document.body.appendChild(sh);
    sh.querySelector('[data-next]').onclick = () => { sh.remove(); done ? endMatch() : startHand(); };
    const s0 = $('#s0'), s1 = $('#s1'); if (s0) s0.textContent = m.score[0]; if (s1) s1.textContent = m.score[1];
  }, 1500);
}
function endMatch() {
  const m = G.match, s = P.stats, won = m.score[0] > m.score[1];
  s.games++;
  const lvl = G.lvlR, botElo = LEVELS[lvl].elo;
  const exp = 1 / (1 + Math.pow(10, (botElo - P.elo) / 400));
  const oldElo = P.elo;
  P.elo += 32 * ((won ? 1 : 0) - exp);
  let xp = won ? 100 * (lvl + 1) + Math.round((m.score[0] - m.score[1]) / 2) : 20 * (lvl + 1);
  P.xp += xp;
  let medal = null, stageMsg = '';
  if (won) {
    s.wins++; s.streak++; s.bestStreak = Math.max(s.bestStreak, s.streak);
    unlock('primera'); if (s.streak >= 3) unlock('racha3'); if (s.streak >= 7) unlock('racha7');
    if (m.score[1] === 0) unlock('zapato');
    if (m.maxDeficit >= 50) unlock('remontada');
    if (lvl >= 3 && m.hintsUsed === 0) unlock('solo');
    const ratio = m.score[1] / G.target;
    medal = ratio < .4 ? 'oro' : ratio < .7 ? 'plata' : 'bronce';
    P.medals[medal]++; if (P.medals.oro >= 5) unlock('oro5');
    if (G.career !== undefined && G.career < STAGES.length && G.career === P.stage.cur) {
      P.stage.wins[G.career]++;
      if (P.stage.wins[G.career] >= STAGES[G.career].need) { unlock('etapa' + G.career); stageMsg = `¡Completaste ${STAGES[G.career].n}!` + (G.career + 1 < STAGES.length ? ` Desbloqueaste ${STAGES[G.career + 1].n}.` : ' Eres campeón mundial.'); P.stage.cur++; }
    }
  } else s.streak = 0;
  P.history.unshift({ date: Date.now(), title: G.title, names: G.names, score: m.score, won, medal, lvl, hands: m.hands });
  P.history = P.history.slice(0, 20);
  P.current = null;
  const rk = rankOf(P.xp);
  Sync.save(P, true);
  if (won) { banner('¡VICTORIA!'); confetti(260); snd('win'); setTimeout(() => confetti(160), 900); }
  const sh = document.createElement('div'); sh.className = 'sheet';
  sh.innerHTML = `<div style="text-align:center"><h1>${won ? '¡Victoria!' : 'Derrota'}</h1>
    <p class="lil" style="font-size:40px;margin:8px 0">${m.score[0]} – ${m.score[1]}</p>
    ${medal ? `<div class="row" style="justify-content:center"><span class="badge ${medal === 'oro' ? '' : medal === 'plata' ? 'silver' : 'bronze'}" style="width:72px;height:72px;font-size:28px">${medal[0].toUpperCase()}</span><b>Medalla de ${medal}</b></div>` : '<p class="muted">Cada derrota es una lección: revisa la repetición en el historial.</p>'}
    ${stageMsg ? `<p class="lil" style="font-size:22px;color:var(--gold)">${esc(stageMsg)}</p>` : ''}
    <div class="card" style="margin:14px 0;text-align:left;display:grid;gap:6px"><div class="row" style="justify-content:space-between"><span>XP ganada</span><b class="lil" style="font-size:22px;color:var(--gold)" id="xpc">+0</b></div>
    <div class="row" style="justify-content:space-between"><span>ELO</span><b>${Math.round(oldElo)} → ${Math.round(P.elo)}</b></div>
    <div class="row" style="justify-content:space-between"><span>Rango</span><b>${esc(rk.name)}</b></div></div>
    <div class="row" style="justify-content:center"><button class="btn" data-again>Jugar otra</button><button class="btn ghost" data-menu>Menú</button></div></div>`;
  document.body.appendChild(sh);
  let c = 0; const step = Math.max(1, Math.round(xp / 40));
  const iv = setInterval(() => { c = Math.min(xp, c + step); const el = $('#xpc'); if (el) el.textContent = '+' + c; if (c >= xp) clearInterval(iv); }, 30);
  const career = G.career;
  sh.querySelector('[data-menu]').onclick = () => { sh.remove(); G = null; screen = 'home'; render(); };
  sh.querySelector('[data-again]').onclick = () => { sh.remove(); G = null; career !== undefined ? startCareer() : startFree(); };
}
function unlock(id) {
  if (P.ach[id]) return;
  P.ach[id] = Date.now();
  const a = ACH.find(x => x[0] === id);
  if (a) { queueToast('Logro desbloqueado: ' + a[1], 'good', 3200); setTimeout(() => snd('ach'), 300); }
}
function startCareer() {
  const i = Math.min(P.stage.cur, STAGES.length - 1), st = STAGES[i];
  startMatch({ title: st.n, career: P.stage.cur < STAGES.length ? i : undefined, lvlR: st.lvl, lvlP: Math.max(st.lvl, 1), target: P.settings.target, rivals: st.rivals, partner: st.partner });
}
function startFree() {
  const s = P.settings;
  startMatch({ title: 'Libre · ' + LEVELS[s.rival].n, lvlR: s.rival, lvlP: s.partner, target: s.target, rivals: ['Ramón', 'Lola'], partner: 'Beto' });
}

// ---------------- Repeticiones ----------------
let RP = null;
function openReplay(i) {
  const h = P.history[i]; if (!h || !h.hands.length) return;
  RP = { h, hand: 0, step: 0, playing: false, timer: null };
  screen = 'replay'; render();
}
function rpState() {
  const hd = RP.h.hands[RP.hand];
  const st = E.fromHands(hd.initial, hd.starter, false, true);
  st.must66 = false;
  for (let k = 0; k < RP.step && k < hd.moves.length; k++) {
    const mv = hd.moves[k]; st.turn = mv[0];
    E.play(st, mv.length === 1 ? null : { t: [mv[1], mv[2]], side: mv[3] });
  }
  return st;
}
function replayHTML() {
  return `<div class="rp"><div class="top"><button class="icon" data-act="rpexit" aria-label="Volver">×</button><div class="sc"><span class="t">${esc(RP.h.title)}</span><span class="t us">Mano <b id="rph"></b></span></div></div>
   <div class="board" id="rpb"></div><div class="note" id="rpn"></div>
   <div class="ctrl" style="justify-content:center;flex-wrap:wrap"><button class="btn ghost" data-act="rpprevh">Mano ◀</button><button class="btn sec" data-act="rpback">◀</button><button class="btn" data-act="rpplay" id="rpplay">Reproducir</button><button class="btn sec" data-act="rpfwd">▶</button><button class="btn ghost" data-act="rpnexth">▶ Mano</button></div></div>`;
}
function drawReplay() {
  const hd = RP.h.hands[RP.hand], st = rpState();
  const el = $('#rpb'); el.innerHTML = boardSVG(st.chain, { el, drop: st.chain.length - 1 });
  $('#rph').textContent = (RP.hand + 1) + '/' + RP.h.hands.length;
  const names = RP.h.names || SEATN;
  let note = '';
  if (RP.step === 0) note = 'Inicio de la mano. Tu mano: ' + hd.initial[0].map(t => t[0] + '-' + t[1]).join(', ');
  else {
    const mv = hd.moves[RP.step - 1];
    note = mv[0] === 0 ? (mv.length === 1 ? 'Tú pasas.' : `Tú juegas ${mv[1]}-${mv[2]}.`) : (mv.length === 1 ? `${esc(names[mv[0]])} pasa.` : `${esc(names[mv[0]])} juega ${mv[1]}-${mv[2]}.`);
    const q = hd.quality && hd.quality[RP.step - 1];
    if (q) note += ` <span class="q-${q}">${{ maestra: 'Jugada maestra', buena: 'Buena jugada', dudosa: 'Jugada dudosa', error: 'Error' }[q]}</span>`;
  }
  if (RP.step >= hd.moves.length) { const r = hd.result; note += ' ' + (r.team === null ? 'Tranque empatado.' : `${r.team === 0 ? 'Tu equipo' : 'Rivales'} +${r.points} (${r.type}${r.capicua ? ', capicúa' : ''}).`); }
  $('#rpn').innerHTML = note;
  $('#rpplay').textContent = RP.playing ? 'Pausa' : 'Reproducir';
}
function rpTick() {
  const hd = RP.h.hands[RP.hand];
  if (RP.step < hd.moves.length) { RP.step++; snd('clack'); drawReplay(); }
  else if (RP.hand < RP.h.hands.length - 1) { RP.hand++; RP.step = 0; drawReplay(); }
  else { RP.playing = false; clearInterval(RP.timer); drawReplay(); }
}

// ---------------- Eventos ----------------
document.addEventListener('submit', async e => {
  if (e.target.id !== 'loginf') return;
  e.preventDefault();
  const name = $('#lname').value.trim(), email = $('#lemail').value.trim().toLowerCase();
  const err = $('#lerr');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { err.textContent = 'Escribe un email válido.'; return; }
  err.textContent = 'Buscando tu cuenta…';
  if (name) LS.set('dpro_link_name', name);
  await login(email, name);
  if (P && Sync.needsLink(email)) askLink(email);
});
async function askLink(email) {
  const ok = await Sync.sendLink(email);
  if (ok) queueToast(`Te enviamos un enlace a ${email}. Ábrelo en este dispositivo para sincronizar tu progreso entre el teléfono y la PC. Mientras tanto ya puedes jugar.`, 'info', 7000);
  else queueToast('No pudimos enviar el enlace ahora. Puedes reintentarlo desde Ajustes.', 'bad', 5000);
  updSyncPill();
}
async function login(email, name) {
  const local = (LS.get('dpro_profiles') || {})[email];
  const remote = await Sync.loadProfile(email);
  let prof = null;
  if (local && remote) prof = (remote.updated || 0) > (local.updated || 0) ? remote : local;
  else prof = remote || local;
  const err = $('#lerr');
  if (!prof) {
    if (!name) { if (err) err.textContent = 'No encontramos esa cuenta. Escribe tu nombre para crearla.'; return; }
    prof = newProfile(name.slice(0, 30), email);
  }
  P = migrate(prof);
  // racha diaria
  const t = todayStr();
  if (P.daily.last !== t) {
    const y = new Date(); y.setDate(y.getDate() - 1);
    const ys = y.getFullYear() + '-' + String(y.getMonth() + 1).padStart(2, '0') + '-' + String(y.getDate()).padStart(2, '0');
    P.daily.streak = P.daily.last === ys ? P.daily.streak + 1 : 1; P.daily.last = t;
    if (P.daily.streak >= 3) unlock('diario3'); if (P.daily.streak >= 7) unlock('diario7');
  }
  Sync.save(P, true);
  screen = 'home'; render();
  welcome();
}
function welcome() {
  const d = document.createElement('div'); d.className = 'sheet';
  const back = P.stats.games > 0;
  d.innerHTML = `<div style="text-align:center"><div>${heroTiles()}</div><h1>¡Hola, ${esc(P.name)}!</h1><p>${back ? `Qué bueno verte de nuevo. Llevas ${P.stats.wins} victorias y eres <b>${esc(rankOf(P.xp).name)}</b>. Racha de ${P.daily.streak} ${P.daily.streak === 1 ? 'día' : 'días'}.` : 'Te damos la bienvenida a la mesa. Empieza en El barrio y llega hasta el Mundial del Caribe. Cuando dudes, toca el signo de interrogación.'}</p><button class="btn" data-close>Vamos</button></div>`;
  document.body.appendChild(d);
  d.querySelector('[data-close]').onclick = () => d.remove();
  confetti(90); snd('ach');
}

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act;
  if (a === 'quick') { $('#lemail').value = b.dataset.email; login(b.dataset.email, ''); }
  else if (a === 'tab') { screen = b.dataset.tab; render(); scrollTo(0, 0); }
  else if (a === 'set') { const k = b.dataset.k; P.settings[k] = +b.dataset.v; Sync.save(P); render(); }
  else if (a === 'toggle') { const k = b.dataset.k; P.settings[k] = !P.settings[k]; Sync.save(P); render(); }
  else if (a === 'logout') { P = null; G = null; LS.set('dpro_last', null); if (Sync.auth && Sync.kind === 'firebase') { Sync.auth.signOut(); Sync.kind = 'firebase-out'; Sync.db = null; Sync.uid = null; } render(); }
  else if (a === 'sendlink') askLink(P.email);
  else if (a === 'install') { if (deferredInstall) { deferredInstall.prompt(); deferredInstall.userChoice.finally(() => { deferredInstall = null; render(); }); } }
  else if (a === 'career') startCareer();
  else if (a === 'free') startFree();
  else if (a === 'resume') resumeMatch();
  else if (a === 'exit') { G = null; screen = 'home'; render(); toast('Tu partida quedó guardada. Puedes continuarla desde el menú.', 'info'); }
  else if (a === 'tile') tapTile(+b.dataset.i);
  else if (a === 'side') { const t = G.st.hands[0][G.sel]; const mv = E.legal(G.st, 0).find(m => m.t === t && m.side === b.dataset.side); if (mv) doMove(mv); }
  else if (a === 'unsel') { G.sel = null; drawHand(); }
  else if (a === 'hint') openHint();
  else if (a === 'projback') { b.closest('.sidepick').remove(); drawBoard(false); }
  else if (a === 'projplay') { const sp = b.closest('.sidepick'); const mv = sp._mv; sp.remove(); doMove(mv); }
  else if (a === 'replay') openReplay(+b.dataset.i);
  else if (a === 'rpexit') { if (RP) clearInterval(RP.timer); RP = null; screen = 'historial'; render(); }
  else if (a === 'rpfwd') { const hd = RP.h.hands[RP.hand]; if (RP.step < hd.moves.length) RP.step++; drawReplay(); }
  else if (a === 'rpback') { if (RP.step > 0) RP.step--; drawReplay(); }
  else if (a === 'rpnexth') { if (RP.hand < RP.h.hands.length - 1) { RP.hand++; RP.step = 0; } drawReplay(); }
  else if (a === 'rpprevh') { if (RP.hand > 0) { RP.hand--; RP.step = 0; } drawReplay(); }
  else if (a === 'rpplay') { RP.playing = !RP.playing; clearInterval(RP.timer); if (RP.playing) RP.timer = setInterval(rpTick, 800); drawReplay(); }
});
let rz = null;
addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (screen === 'game' && G) drawBoard(false); if (screen === 'replay' && RP) drawReplay(); }, 150); });

// ---------------- Arranque ----------------
let deferredInstall = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; if (P && (screen === 'home' || screen === 'ajustes')) render(); });
addEventListener('appinstalled', () => { deferredInstall = null; toast('¡Listo! Dominó Pro ya está en tu pantalla de inicio.', 'good'); });
function installBtn() {
  if (window.claude || matchMedia('(display-mode: standalone)').matches) return '';
  if (deferredInstall) return `<div class="card row" style="justify-content:space-between;margin-bottom:14px"><div><b>Instala Dominó Pro</b><div class="small muted">Con icono en tu pantalla de inicio y sin barra del navegador.</div></div><button class="btn" data-act="install">Instalar</button></div>`;
  if (/iphone|ipad/i.test(navigator.userAgent)) return `<div class="card small muted" style="margin-bottom:14px">Para instalarla en iPhone: botón Compartir y luego "Añadir a pantalla de inicio".</div>`;
  return '';
}
if ('serviceWorker' in navigator && !window.claude && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
(async function boot() {
  render();
  // Entrada rápida con el último perfil local mientras conecta la nube
  const lastLocal = LS.get('dpro_last');
  const lu = ((LS.get('dpro_profiles') || {})[lastLocal] || {}).updated || 0;
  if (lastLocal) await login(lastLocal, '');
  await Sync.init();
  if (!P) {
    const last = await Sync.lastEmail();
    if (last && !P) await login(last, LS.get('dpro_link_name') || '');
    return;
  }
  // Ya entró con datos locales: trae la versión de la nube si es más reciente
  const remote = await Sync.loadProfile(P.email);
  if (remote && (remote.updated || 0) > lu && !G) { P = migrate(remote); render(); toast('Progreso sincronizado desde tu otro dispositivo.', 'info'); }
  else Sync.save(P, true);
  updSyncPill();
})();
}
