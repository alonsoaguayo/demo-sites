{
'use strict';
const E = window.DE;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const todayStr = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

// ---------------- Datos del juego ----------------
const LEVELS = [
  { n: 'Nivel 1 · Inicial', s: 'Nivel 1', elo: 800 }, { n: 'Nivel 2 · Básico', s: 'Nivel 2', elo: 1100 },
  { n: 'Nivel 3 · Intermedio', s: 'Nivel 3', elo: 1400 }, { n: 'Nivel 4 · Avanzado', s: 'Nivel 4', elo: 1700 },
  { n: 'Nivel 5 · Experto', s: 'Nivel 5', elo: 2000 }
];
// Programa de certificación: una fase por nivel de rivales
const STAGES = [
  { n: 'Fase 1 · Formación', lvl: 0, need: 2 }, { n: 'Fase 2 · Clasificatorio', lvl: 1, need: 3 }, { n: 'Fase 3 · Torneo regional', lvl: 2, need: 3 },
  { n: 'Fase 4 · Campeonato nacional', lvl: 3, need: 3 }, { n: 'Fase 5 · Campeonato mundial', lvl: 4, need: 4 }
];
const SEAT_NAMES = ['Tú', 'Rival 1', 'Compañero', 'Rival 2'];
const RANKS = [[0, 'Principiante I'], [300, 'Principiante II'], [900, 'Intermedio I'], [2000, 'Intermedio II'], [4000, 'Intermedio III'], [7000, 'Avanzado I'], [11000, 'Avanzado II'], [16000, 'Avanzado III'], [23000, 'Experto'], [32000, 'Maestro']];
const TIERS = ['Bronce', 'Plata', 'Oro', 'Platino'];
const TIER_CLS = ['bronze', 'silver', '', 'plat'];
const ACHT = [
  { id: 'cert', n: 'Certificación', d: 'Fases del programa completadas', f: () => P.stage.cur, t: [1, 3, 4, 5] },
  { id: 'wins', n: 'Victorias', d: 'Partidas ganadas', f: s => s.wins, t: [1, 10, 50, 200] },
  { id: 'opt', n: 'Jugadas óptimas', d: 'Jugadas que coinciden con la mejor opción calculada', f: s => s.maestras, t: [1, 25, 100, 500] },
  { id: 'solo', n: 'Sin asistencia', d: 'Victorias en Nivel 4 o 5 sin usar el asistente', f: s => s.soloWins || 0, t: [1, 5, 20, 50] },
  { id: 'gold', n: 'Medallas de oro', d: 'Victorias con el rival por debajo del 40% de la meta', f: () => P.medals.oro, t: [1, 5, 20, 50] },
  { id: 'str', n: 'Racha de victorias', d: 'Mejor serie de partidas ganadas seguidas', f: s => s.bestStreak, t: [3, 5, 10, 20] },
  { id: 'dom', n: 'Dominós', d: 'Manos que cerraste tú', f: s => s.dominos, t: [1, 10, 50, 200] },
  { id: 'tra', n: 'Tranques ganados', d: 'Manos cerradas ganadas por menor puntuación', f: s => s.tranquesWon, t: [1, 5, 20, 50] },
  { id: 'cap', n: 'Capicúas', d: 'Manos cerradas con capicúa', f: s => s.capicuas, t: [1, 5, 20, 50] },
  { id: 'hands', n: 'Manos jugadas', d: 'Experiencia acumulada', f: s => s.hands, t: [10, 100, 500, 2000] },
  { id: 'day', n: 'Constancia', d: 'Récord de días seguidos jugando', f: () => P.daily.best || P.daily.streak, t: [3, 7, 30, 100] }
];
const Q_LABEL = { maestra: 'Óptima', buena: 'Correcta', dudosa: 'Imprecisa', error: 'Error' };
const BOT_BOARD = [['IA · Nivel 5', 2000], ['IA · Nivel 4', 1700], ['IA · Nivel 3', 1400], ['IA · Nivel 2', 1100], ['IA · Nivel 1', 800]];

// ---------------- Lecciones visuales ----------------
// b: tablero {c: ficha central, r: fichas hacia la derecha, l: hacia la izquierda}; h: fichas en la mano
const LESSONS = [
  { t: 'Reglas básicas', steps: [
    { say: '28 fichas. 4 jugadores. 7 fichas cada uno.', h: [[6, 6], [5, 3], [4, 1], [2, 2], [6, 0], [3, 1], [5, 4]] },
    { say: 'Tu compañero se sienta enfrente. Los rivales, a los lados.', table: true },
    { say: 'Cada ficha debe coincidir con uno de los dos extremos de la mesa.', b: { c: [6, 6], r: [[6, 4]], l: [[2, 6]] }, ends: true },
    { say: 'Si no tienes ficha para ningún extremo, pasas.', b: { c: [6, 6], r: [[6, 4]], l: [[2, 6]] }, h: [[5, 5], [3, 1], [0, 3]] }
  ], quiz: { say: 'Los extremos son 4 y 2. ¿Cuál puedes jugar?', b: { c: [6, 6], r: [[6, 4]], l: [[2, 6]] }, opts: [[5, 5], [4, 1], [3, 3]], ans: 1, why: 'El 4-1 entra en el extremo 4.' } },
  { t: 'Puntuación', steps: [
    { say: 'Gana la mano quien se queda sin fichas: dominó.' , b: { c: [5, 5], r: [[5, 3], [3, 1]], l: [[2, 5]] } },
    { say: 'Tu pareja suma los puntos de todas las fichas que quedan en las manos.', h: [[6, 4], [3, 2], [1, 0]], sum: true },
    { say: 'Tranque: nadie puede jugar. Gana quien tiene menos puntos.', b: { c: [4, 4], r: [[4, 2], [2, 4]], l: [[4, 1], [1, 4]] } },
    { say: 'Capicúa: la última ficha entra por los dos extremos. Vale 25 puntos más.', b: { c: [3, 3], r: [[3, 5]], l: [[1, 3]] }, ends: true }
  ], quiz: { say: 'Los extremos son 5 y 1. Te queda una ficha. ¿Cuál hace capicúa?', b: { c: [3, 3], r: [[3, 5]], l: [[1, 3]] }, opts: [[5, 1], [5, 5], [1, 2]], ans: 0, why: 'El 5-1 entra por el 5 y por el 1.' } },
  { t: 'Contar fichas', steps: [
    { say: 'Cada número aparece en 7 fichas.', h: [[5, 0], [5, 1], [5, 2], [5, 3], [5, 4], [5, 5], [6, 5]] },
    { say: 'En esta mesa ya salieron 4 fichas con el 5.', b: { c: [5, 5], r: [[5, 2], [2, 6]], l: [[3, 5], [1, 3], [5, 1]] }, mark: 5 },
    { say: 'Quedan 3 fichas con el 5. Saber cuántas quedan te dice quién puede jugar.', b: { c: [5, 5], r: [[5, 2], [2, 6]], l: [[3, 5], [1, 3], [5, 1]] }, mark: 5 }
  ], quiz: { say: '¿Cuántas fichas con el 6 quedan por salir?', b: { c: [6, 6], r: [[6, 2]], l: [[4, 6], [1, 4]] }, text: ['2', '4', '5'], ans: 1, why: 'Salieron 6-6, 6-2 y 4-6: 3 fichas. Quedan 4.' } },
  { t: 'La salida', steps: [
    { say: 'Al salir, elige el número del que tienes más fichas.', h: [[4, 4], [4, 1], [4, 6], [2, 3], [5, 0], [1, 1], [6, 2]], mark: 4 },
    { say: 'Así controlas ese número durante la mano.', b: { c: [4, 4] } },
    { say: 'Si tienes el doble de ese número, sal con él.', b: { c: [4, 4] } }
  ], quiz: { say: 'Tu mano: tres fichas con el 4. ¿Con qué sales?', h: [[4, 4], [4, 1], [4, 6], [2, 3], [5, 0], [1, 1], [6, 2]], opts: [[4, 4], [2, 3], [6, 2]], ans: 0, why: 'El 4-4 anuncia tu número fuerte y te quita un doble.' } },
  { t: 'Los pases dan información', steps: [
    { say: 'Si un rival pasa, no tiene ningún número de los extremos.', b: { c: [3, 3], r: [[3, 1]], l: [] }, ends: true },
    { say: 'Vuelve a poner esos números para que pase otra vez.', b: { c: [3, 3], r: [[3, 1], [1, 3]] }, ends: true }
  ], quiz: { say: 'El Rival 1 pasó con extremos 3 y 3. Ahora son 3 y 5. ¿Qué juegas en el 5?', b: { c: [3, 3], r: [[3, 5]] }, opts: [[5, 3], [5, 1]], ans: 0, why: 'Con el 5-3 los extremos vuelven a ser 3 y 3: el Rival 1 pasa.' } },
  { t: 'Los dobles', steps: [
    { say: 'Un doble solo entra en un número.', h: [[2, 2]] },
    { say: 'Si ese número se agota, el doble queda sin salida y suma en contra.', b: { c: [2, 6], r: [[6, 6]], l: [[1, 2], [1, 5], [5, 2]] }, mark: 2 },
    { say: 'Juega los dobles pronto, sobre todo si su número ya salió mucho.', b: { c: [2, 6], r: [[6, 6]], l: [[1, 2], [2, 2]] } }
  ], quiz: { say: 'Extremos 2 y 6. Ya salieron tres fichas con el 2. ¿Qué juegas?', b: { c: [2, 6], l: [[1, 2], [1, 5], [5, 2]] }, opts: [[2, 2], [6, 1]], ans: 0, why: 'Si esperas, el 2-2 se puede quedar sin salida.' } },
  { t: 'Juego en pareja', steps: [
    { say: 'Si tu compañero salió con un número, mantenlo en la mesa.', b: { c: [5, 5] }, ends: true },
    { say: 'No dejes en los extremos los números a los que tu compañero ya pasó.', b: { c: [5, 5], r: [[5, 0]] }, ends: true }
  ], quiz: { say: 'Tu compañero ya pasó a un 0. Extremos 5 y 5. ¿Qué juegas?', b: { c: [5, 5] }, opts: [[5, 0], [5, 4]], ans: 1, why: 'Con el 5-0 dejarías un 0, número que tu compañero no tiene.' } },
  { t: 'El tranque', steps: [
    { say: 'Trancar es cerrar la mesa para que nadie pueda jugar.', b: { c: [4, 4], r: [[4, 2], [2, 4]], l: [[4, 1], [1, 4]] } },
    { say: 'Conviene solo si tu pareja tiene menos puntos que los rivales.', h: [[1, 0], [2, 0]], sum: true },
    { say: 'Con fichas pesadas, evita el tranque.', h: [[6, 5], [6, 4]], sum: true }
  ], quiz: { say: 'Te quedan 6-5 y 6-4. ¿Te conviene trancar?', h: [[6, 5], [6, 4]], text: ['Sí', 'No'], ans: 1, why: 'Tienes 21 puntos: probablemente pierdas el tranque.' } }
];

// ---------------- Almacenamiento y sincronización ----------------
const LS = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } }
};
const hashEmail = e => { let h = 2166136261; for (const c of e) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return 'p' + (h >>> 0).toString(36); };
// Usuarios con nombre + PIN: por dentro Firebase usa un correo inventado a partir del nombre
// Cada jugador = correo + PIN. Varios jugadores pueden compartir un correo, cada uno con su PIN.
// Por dentro, Firebase usa una dirección inventada a partir de (correo, PIN), así el PIN lleva directo a su cuenta.
const SYN = '@domino-pro-e80dc.firebaseapp.com';
const normMail = m => String(m || '').trim().toLowerCase();
const fnv = (str, seed) => { let h = seed >>> 0; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
const idOf = (mail, pin) => { const k = normMail(mail) + '|' + pin; return 'j' + fnv(k, 2166136261) + fnv(k, 0x9e3779b9) + SYN; };
const pinPw = (mail, pin) => `dp|${normMail(mail)}|${pin}`;
const pinHash = (mail, pin) => hashEmail(normMail(mail) + ':' + pin);
const isLegacy = p => !!p && !String(p.email || '').endsWith(SYN);
const FB_VER = '10.12.2';
function loadScript(src) { return new Promise((ok, ko) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ko; document.head.appendChild(s); }); }
const Sync = {
  db: null, uid: null, base: null, kind: 'local', ready: false, authEmail: null, auth: null, initP: null,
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
  attach() {
    const u = this.auth.currentUser;
    this.uid = u.uid; this.authEmail = (u.email || '').toLowerCase();
    this.db = window.firebase.firestore(); this.kind = 'firebase'; this.base = `users/${this.uid}/perfiles`;
  },
  async signUp(id, pw) { await this.auth.createUserWithEmailAndPassword(id, pw); this.attach(); },
  async signIn(id, pw) { await this.auth.signInWithEmailAndPassword(id, pw); this.attach(); },
  async signOut() { try { await this.auth?.signOut(); } catch { } if (this.auth) this.kind = 'firebase-out'; this.db = null; this.uid = null; this.authEmail = null; },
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
  if (Sync.kind === 'firebase-out') return 'Sin sincronizar: cierra sesión y vuelve a entrar con tu PIN';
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
    daily: { last: null, streak: 0, best: 0 }, lessons: {},
    settings: { target: 100, rival: 0, partner: 1, speed: 0, coach: true, colors: true, sound: true, music: false, vol: 0.7, mute: false, voice: true, hl: 'auto', intro: true, capicua: true },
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

// ---------------- Sonido: efectos, música de fondo y volumen ----------------
let AC = null, MASTER = null, musicTimer = null;
function audio() {
  if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); MASTER = AC.createGain(); MASTER.connect(AC.destination); }
  if (AC.state === 'suspended') AC.resume();
  MASTER.gain.value = P ? (P.settings.mute ? 0 : (P.settings.vol ?? 0.7)) : 0.7;
  return AC;
}
function applyVolume() { if (MASTER && P) MASTER.gain.value = P.settings.mute ? 0 : (P.settings.vol ?? 0.7); syncMusic(); }
function snd(kind) {
  if (!P?.settings.sound || P.settings.mute) return;
  try {
    const A = audio(), t = A.currentTime;
    if (kind === 'clack') {
      const b = A.createBuffer(1, A.sampleRate * 0.06, A.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 4);
      const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain();
      f.type = 'bandpass'; f.frequency.value = 2200; g.gain.value = 0.9;
      s.buffer = b; s.connect(f); f.connect(g); g.connect(MASTER); s.start(t);
      return;
    }
    const notes = { win: [523, 659, 784, 1047], good: [660, 880], bad: [300, 220], pass: [420, 360], ach: [784, 988, 1175, 1568], turn: [880] }[kind] || [440];
    notes.forEach((fq, i) => {
      const o = A.createOscillator(), g = A.createGain();
      o.type = kind === 'bad' ? 'sawtooth' : 'triangle'; o.frequency.value = fq;
      const v = kind === 'turn' ? 0.08 : 0.16;
      g.gain.setValueAtTime(0.0001, t + i * 0.09); g.gain.exponentialRampToValueAtTime(v, t + i * 0.09 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.09 + 0.25);
      o.connect(g); g.connect(MASTER); o.start(t + i * 0.09); o.stop(t + i * 0.09 + 0.3);
    });
  } catch { }
}
// Música de fondo: acordes suaves y lentos
const CHORDS = [[220, 277.2, 329.6], [196, 246.9, 293.7], [174.6, 220, 261.6], [196, 246.9, 329.6]];
let chordI = 0;
function musicChord() {
  try {
    const A = audio(), t = A.currentTime, ch = CHORDS[chordI++ % CHORDS.length];
    ch.forEach(fq => {
      const o = A.createOscillator(), g = A.createGain();
      o.type = 'sine'; o.frequency.value = fq;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.035, t + 1.5); g.gain.linearRampToValueAtTime(0.0001, t + 5.8);
      o.connect(g); g.connect(MASTER); o.start(t); o.stop(t + 6);
    });
  } catch { }
}
function syncMusic() {
  const on = P && P.settings.music && !P.settings.mute;
  if (on && !musicTimer && AC) { musicChord(); musicTimer = setInterval(musicChord, 5000); }
  if (!on && musicTimer) { clearInterval(musicTimer); musicTimer = null; }
}
addEventListener('pointerdown', () => { if (P && (P.settings.music || P.settings.sound)) { audio(); syncMusic(); } }, { passive: true });
document.addEventListener('visibilitychange', () => { if (document.hidden && musicTimer) { clearInterval(musicTimer); musicTimer = null; } else if (!document.hidden) syncMusic(); });

// ---------------- Tamaño de la pantalla ----------------
// Si el teléfono agranda la letra o la pantalla, la página queda más estrecha y todo se amontona.
// «Automático» encoge el conjunto para que quepa como en un teléfono normal; Pequeño/Grande lo ajustan a gusto.
let UIZ = 1;
const UI_SIZES = [['small', 'Más pequeño'], ['auto', 'Automático'], ['big', 'Más grande']];
function uiChoice() { return (P && P.settings.ui) || LS.get('dpro_ui') || 'auto'; }
function applyZoom() {
  const base = Math.min(1, innerWidth / 380), f = { small: 0.86, auto: 1, big: 1.14 }[uiChoice()] || 1;
  UIZ = Math.round(base * f * 1000) / 1000;
  const r = document.documentElement;
  r.style.zoom = UIZ === 1 ? '' : UIZ;
  r.style.setProperty('--vw', (innerWidth / UIZ / 100) + 'px');
  r.style.setProperty('--vh', (innerHeight / UIZ / 100) + 'px');
}
function setUi(v) { if (P) { P.settings.ui = v; Sync.save(P); } LS.set('dpro_ui', v); applyZoom(); render(); }
function uiSeg() { const c = uiChoice(); return `<div class="seg">${UI_SIZES.map(([v, n]) => `<button type="button" data-act="ui" data-v="${v}" class="${c === v ? 'on' : ''}">${n}</button>`).join('')}</div>`; }
applyZoom();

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
  const maxX = opts.fixedMax || (ratio > 1.5 ? 8 : ratio > 1 ? 6 : 4.2);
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
  const body = L.map(t => tileG(t.x, t.y, t.w, t.h, t.a, t.b, U, (t.i === last ? 'last ' : '') + (t.i === opts.drop ? 'drop ' : '') + (t.i === opts.ghost ? 'ghost ' : '') + (t.i === opts.pending ? 'pending ' : '') + (opts.markV !== undefined && (t.a === opts.markV || t.b === opts.markV) ? 'mk' : ''))).join('');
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
  if (screen === 'clasif') loadRanking();
  if (screen === 'leccion' && LV) { const L = LESSONS[LV.i], x = LV.step >= L.steps.length ? L.quiz : L.steps[LV.step]; setTimeout(() => speak(LV.ans !== undefined ? (LV.ans === x.ans ? 'Correcto. ' : 'No es esa. ') + x.why : x.say), 250); }
  else if (window.speechSynthesis) speechSynthesis.cancel();
  const vol = $('#vol'); if (vol) vol.addEventListener('input', () => { P.settings.vol = vol.value / 100; if (P.settings.vol > 0) P.settings.mute = false; applyVolume(); Sync.save(P); });
  requestAnimationFrame(() => document.querySelectorAll('.bar i[data-w]').forEach(i => i.style.width = i.dataset.w + '%'));
}

let LOGIN = { mode: 'start', name: '', mail: '' };
function loginHTML() {
  const local = LS.get('dpro_profiles') || {};
  const known = Object.values(local).filter(k => !isLegacy(k) && k.mail);
  const legacy = Object.values(local).filter(isLegacy).sort((a, b) => (b.updated || 0) - (a.updated || 0));
  const nu = LOGIN.mode === 'new';
  if (LOGIN.mode === 'start') return `<div class="login felt"><div class="box">
    <div>${heroTiles()}</div>
    <h1>Dominó Pro</h1>
    <p class="lead">Aprende, entrena y conviértete en un jugador imbatible de dominó por parejas.</p>
    <button class="btn" data-act="lmode" data-v="in" style="width:100%;font-size:22px;padding:18px">Iniciar sesión</button>
    <button class="btn sec" data-act="lmode" data-v="new" style="width:100%;font-size:22px;padding:18px">Crear cuenta nueva</button>
    <p class="small muted" style="text-align:center">¿Ya jugaste antes? Pulsa <b>Iniciar sesión</b>.<br>¿Es tu primera vez? Pulsa <b>Crear cuenta nueva</b>.</p>
    <div class="lbl" style="margin-top:10px">Tamaño de la pantalla</div>${uiSeg()}
  </div></div>`;
  return `<div class="login felt"><form class="box" id="loginf" autocomplete="off">
    <button type="button" class="btn ghost" data-act="lmode" data-v="start" style="justify-self:start">← Volver</button>
    <h1>${nu ? 'Crear cuenta nueva' : 'Iniciar sesión'}</h1>
    <p class="lead" style="font-size:17px">${nu ? 'Escribe tu <b>nombre</b>, un <b>correo</b> y elige un <b>PIN de 4 números</b>. No hace falta abrir el correo. Varias personas pueden usar el mismo correo, cada una con su propio PIN.' : 'Escribe tu <b>correo</b> y tu <b>PIN</b> de 4 números.'}</p>
    ${nu ? `<label class="lbl" for="lname">Tu nombre (es el que verán los demás)</label>
    <input id="lname" name="nombre" autocomplete="given-name" autocapitalize="words" placeholder="Ej.: Alonso" maxlength="30" value="${esc(LOGIN.name)}">` : ''}
    <label class="lbl" for="lmail">Correo</label>
    <input id="lmail" name="email" type="email" autocomplete="email" placeholder="tucorreo@ejemplo.com" maxlength="80" value="${esc(LOGIN.mail)}">
    <label class="lbl" for="lpin">${nu ? 'Elige tu PIN (4 números)' : 'PIN (4 números)'}</label>
    <input id="lpin" name="pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="${nu ? 'new-password' : 'current-password'}" placeholder="••••" class="pin">
    ${nu ? `<label class="lbl" for="lpin2">Repite el PIN</label>
    <input id="lpin2" name="pin2" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="new-password" placeholder="••••" class="pin">
    ${legacy.length ? `<label class="setrow" style="gap:10px;text-align:left"><input type="checkbox" id="lcarry" value="${esc(legacy[0].email)}" checked style="width:28px;height:28px;flex:none"><span>Traer mi progreso de <b>${esc(legacy[0].name)}</b> (${legacy[0].stats?.games || 0} partidas jugadas)</span></label>` : ''}` : ''}
    <button class="btn" type="submit" id="lgo">${nu ? 'Crear cuenta y entrar' : 'Entrar a la mesa'}</button>
    <p id="lerr" class="lead" style="color:#ff8a80;font-size:17px"></p>
    ${!nu && known.length ? `<div class="small muted">En este aparato: ${known.map(k => `<button type="button" class="pill" data-act="quick" data-mail="${esc(k.mail)}">${esc(k.name)}</button>`).join(' ')}</div>` : ''}
    ${nu ? '' : '<button type="button" class="btn ghost" data-act="lmode" data-v="new" style="width:100%">¿No tienes cuenta? Crear cuenta nueva</button>'}
  </form></div>`;
}
function heroTiles() {
  return `<svg viewBox="0 0 260 90" width="220" class="cpip" aria-hidden="true">
    <g transform="rotate(-12 40 45)">${tileG(.5, .2, 1, 2, 6, 6, 36)}</g>
    <g transform="rotate(8 120 45)">${tileG(2.3, .4, 2, 1, 5, 3, 36)}</g>
    <g transform="rotate(-4 220 45)">${tileG(5.2, .1, 1, 2, 1, 4, 36)}</g></svg>`;
}

function rankOf(xp) { let r = RANKS[0], nx = null, i0 = 0; for (let i = 0; i < RANKS.length; i++) { if (xp >= RANKS[i][0]) { r = RANKS[i]; nx = RANKS[i + 1] || null; i0 = i; } } return { name: r[1], min: r[0], next: nx, n: i0 + 1 }; }
const RATED_AFTER = 10;
function ratingText() { return P.stats.games < RATED_AFTER ? 'Sin clasificar' : String(Math.round(P.elo)); }

const ICONS = {
  home: '<path d="M8 5v14l11-7z"/>',
  progreso: '<path d="M4 20V10h4v10zm6 0V4h4v16zm6 0v-7h4v7z"/>',
  clasif: '<path d="M7 4h10v3a5 5 0 0 1-10 0zM5 5h2v2a2 2 0 0 1-2-2zm14 0h-2v2a2 2 0 0 0 2-2zM10 13h4v3h3v4H7v-4h3z"/>',
  aprender: '<path d="M3 6l9-3 9 3-9 3zm3 3v5c0 2 3 4 6 4s6-2 6-4V9l-6 2z"/>',
  ajustes: '<path d="M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm-1-6h2l.5 3 2 1 2.5-2 1.5 1.5-2 2.5 1 2 3 .5v2l-3 .5-1 2 2 2.5-1.5 1.5-2.5-2-2 1-.5 3h-2l-.5-3-2-1-2.5 2L4 18.5l2-2.5-1-2-3-.5v-2l3-.5 1-2-2-2.5L5.5 4 8 6l2-1z"/>'
};
const TABS = [['home', 'Jugar'], ['progreso', 'Progreso'], ['clasif', 'Clasificación'], ['aprender', 'Aprender'], ['ajustes', 'Ajustes']];
const TAB_OF = { historial: 'progreso', leccion: 'aprender' };

function shellHTML() {
  const rk = rankOf(P.xp);
  const prog = rk.next ? Math.round((P.xp - rk.min) / (rk.next[0] - rk.min) * 100) : 100;
  const cur = TAB_OF[screen] || screen;
  const body = ({ home: homeHTML, progreso: progresoHTML, clasif: clasifHTML, historial: histHTML, aprender: aprenderHTML, leccion: lessonHTML, ajustes: ajustesHTML }[screen] || homeHTML)();
  return `<header class="head felt"><div class="wrap">
      <div class="row" style="justify-content:space-between"><h2>Hola, ${esc(P.name)}</h2><button class="icon" data-act="mute" aria-label="${P.settings.mute ? 'Activar sonido' : 'Silenciar'}">${speakerSVG()}</button></div>
      <button class="rankline" data-act="tab" data-tab="progreso"><span class="badge">${rk.n}</span><span style="flex:1;text-align:left"><b>${esc(rk.name)}</b> · Rango ${rk.n} de ${RANKS.length}<span class="bar" style="display:block;margin-top:6px"><i data-w="${prog}" style="width:0"></i></span></span></button>
      <div class="small muted" id="syncpill" style="margin-top:6px">${esc(syncText())}</div>
    </div></header>
    <main class="wrap page">${body}</main>
    <nav class="bnav">${TABS.map(([k, n]) => `<button data-act="tab" data-tab="${k}" class="${cur === k ? 'on' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg><span>${n}</span></button>`).join('')}</nav>`;
}
function speakerSVG() {
  return P.settings.mute ? '<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor"><path d="M3 9h4l5-4v14l-5-4H3z"/><path d="M16 9l5 6m0-6l-5 6" stroke="currentColor" stroke-width="2"/></svg>'
    : '<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor"><path d="M3 9h4l5-4v14l-5-4H3z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
}
function phaseLine() {
  if (P.stage.cur >= STAGES.length) return { title: 'Programa completado', sub: 'Revancha contra Nivel 5 · Experto' };
  const st = STAGES[P.stage.cur];
  return { title: st.n, sub: `Rivales ${LEVELS[st.lvl].n} · ${P.stage.wins[P.stage.cur]} de ${st.need} victorias` };
}
function homeHTML() {
  const s = P.settings, ph = phaseLine();
  const chips = (k, list) => `<div class="seg">${list.map(([v, n]) => `<button data-act="set" data-k="${k}" data-v="${v}" class="${s[k] === v ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  return `${P.current ? `<div class="card stack-gap" style="border-color:var(--gold);margin-top:12px"><div><b>Partida en curso</b><div class="small muted">${esc(P.current.title || '')} · ${P.current.match.score[0]} a ${P.current.match.score[1]}</div></div><div class="row"><button class="btn" data-act="resume" style="flex:1">Continuar</button><button class="btn ghost" data-act="abandon" style="flex:1">Abandonar</button></div></div>` : ''}
  <button class="big" data-act="career"><b>${esc(ph.title)}</b><span>${esc(ph.sub)}</span></button>
  <button class="btn ghost" data-act="tab" data-tab="progreso" style="width:100%;margin-top:10px">Ver todas las fases</button>
  <h3 class="sec">Partida libre</h3>
  <button class="big gold" data-act="free"><b>Empezar partida libre</b><span>Rivales ${esc(LEVELS[s.rival].s)} · Compañero ${esc(LEVELS[s.partner].s)} · a ${s.target} puntos</span></button>
  <div class="lbl" style="margin-top:14px">Cambiar los niveles o los puntos (se recuerda para la próxima vez):</div>
  <div class="card stack-gap">
    <div><div class="lbl">Nivel de los rivales</div>${chips('rival', LEVELS.map((l, i) => [i, l.s]))}<div class="small muted">${esc(LEVELS[s.rival].n)}</div></div>
    <div><div class="lbl">Nivel de tu compañero</div>${chips('partner', LEVELS.map((l, i) => [i, l.s]))}</div>
    <div><div class="lbl">Partida a</div>${chips('target', [[100, '100 puntos'], [150, '150 puntos'], [200, '200 puntos']])}</div>
  </div>
  ${installBtn()}
  <button class="btn ghost" data-act="quit" style="width:100%;margin-top:18px">Salir de la app</button>
  <button class="btn ghost" data-act="logout" style="width:100%;margin-top:10px">Cerrar sesión / Cambiar de cuenta</button>`;
}
function quitApp() {
  if (G) saveCurrent();
  Sync.save(P, true);
  try { window.close(); } catch (e) {}
  // Si el teléfono no deja cerrar la app desde dentro, explicamos cómo hacerlo
  setTimeout(() => {
    const sh = document.createElement('div'); sh.className = 'sheet';
    sh.innerHTML = `<div style="text-align:center"><h2>Todo guardado</h2>
      <p class="lead">Ya puedes salir con tranquilidad: ${P.current ? 'tu progreso y la partida en curso quedan guardados' : 'tu progreso queda guardado'}.</p>
      <p class="lead">Para salir, pulsa el botón de <b>inicio</b> del teléfono (el círculo o la raya de abajo del todo), o desliza el dedo hacia arriba desde el borde inferior de la pantalla. En el ordenador, cierra la ventana o la pestaña.</p>
      <button class="btn" data-ok style="width:100%">Entendido</button></div>`;
    document.body.appendChild(sh);
    sh.querySelector('[data-ok]').onclick = () => sh.remove();
  }, 300);
}
function phasesHTML(intro) {
  return `${intro ? `<div class="card lead" style="font-size:17px">Para subir de fase debes <b>ganar partidas</b> en el modo Certificación (botón grande de <b>Jugar</b>) contra los rivales del nivel de esa fase. Al llegar al número de victorias pedido, se abre la fase siguiente. Las derrotas no restan.</div>` : ''}
  <div class="phases">${STAGES.map((st, i) => {
    const state = i < P.stage.cur ? 'done' : i === P.stage.cur ? 'cur' : 'lock';
    const w = i < P.stage.cur ? st.need : i === P.stage.cur ? P.stage.wins[i] : 0;
    return `<div class="ph ${state}"><span class="dot">${i < P.stage.cur ? '✓' : i + 1}</span><div style="flex:1"><b>${esc(st.n)}</b>
      <div class="small">Requisito: ganar <b>${st.need} partidas</b> contra rivales ${esc(LEVELS[st.lvl].n)}.</div>
      <div class="bar" style="margin:6px 0 2px"><i data-w="${Math.round(w / st.need * 100)}" style="width:0"></i></div>
      <div class="small muted">${state === 'done' ? 'Completada' : state === 'cur' ? `Progreso: ${w} de ${st.need} victorias` : 'Bloqueada hasta completar la fase anterior'}</div></div></div>`;
  }).join('')}</div>`;
}
function achTier(a) { const v = a.f(P.stats); let k = -1; a.t.forEach((x, i) => { if (v >= x) k = i; }); return { v, k }; }
function checkAch() {
  for (const a of ACHT) {
    const { k } = achTier(a);
    for (let i = 0; i <= k; i++) {
      const id = a.id + i;
      if (!P.ach[id]) { P.ach[id] = Date.now(); queueToast(`Logro: ${a.n} · ${TIERS[i]}`, 'good', 3200); setTimeout(() => snd('ach'), 300); }
    }
  }
}
function progresoHTML() {
  const s = P.stats, q = s.maestras + s.buenas + s.dudosas + s.errores;
  const acc = q ? Math.round((s.maestras + s.buenas) / q * 100) : 0;
  const items = [['Partidas', s.games], ['Victorias', s.games ? `${s.wins} (${Math.round(s.wins / s.games * 100)}%)` : '0'], ['Manos ganadas', `${s.handsWon} de ${s.hands}`], ['Precisión', q ? acc + '%' : '—']];
  return `<button class="card rating" data-act="rating"><span class="lbl">Puntuación</span><b class="lil" style="font-size:34px">${esc(ratingText())}</b><span class="small muted">${s.games < RATED_AFTER ? `Partidas para clasificar: ${s.games} de ${RATED_AFTER}. ` : ''}Toca para saber qué significa.</span></button>
   <h3 class="sec">Certificación</h3>${phasesHTML(true)}
   <h3 class="sec">Medallas</h3><div class="row"><div class="row"><span class="badge">${P.medals.oro}</span>Oro</div><div class="row"><span class="badge silver">${P.medals.plata}</span>Plata</div><div class="row"><span class="badge bronze">${P.medals.bronce}</span>Bronce</div></div>
   <div class="small muted" style="margin-top:8px;font-size:15px">Se ganan al vencer una partida. Oro: el rival termina con menos del 40% de la meta. Plata: menos del 70%. Bronce: cualquier otra victoria.</div>
   <h3 class="sec">Estadísticas</h3><div class="stats">${items.map(([k, v]) => `<div class="card stat"><span class="lbl">${k}</span><b>${esc(v)}</b></div>`).join('')}</div>
   <h3 class="sec">Calidad de tus jugadas</h3>
   <div class="card stack-gap">${[['maestra', s.maestras], ['buena', s.buenas], ['dudosa', s.dudosas], ['error', s.errores]].map(([k, v]) => `<div class="meter"><span class="q-${k}">${Q_LABEL[k]}</span><div class="bar"><i data-w="${q ? Math.round(v / q * 100) : 0}" style="width:0"></i></div><span>${v}</span></div>`).join('')}</div>
   <h3 class="sec">Rangos</h3>
   <div class="card small" style="font-size:16px">Tu rango sube con la experiencia (XP). Ganas XP así: victoria 100 × nivel del rival, derrota 20 × nivel, mano ganada 10, jugada óptima 5, lección completada 20.</div>
   <div class="ranks">${RANKS.map(([x, n], i) => `<div class="${P.xp >= x ? 'got' : ''} ${rankOf(P.xp).n === i + 1 ? 'cur' : ''}"><span>${i + 1}. ${esc(n)}</span><span>${x} XP</span></div>`).join('')}</div>
   <h3 class="sec">Logros</h3>
   <div class="card small" style="font-size:16px">Cada logro tiene 4 grados. Al llegar a la cifra indicada recibes el grado: Bronce, Plata, Oro y Platino.</div>
   <div class="stack-gap">${ACHT.map(a => {
     const { v, k } = achTier(a), next = a.t[k + 1];
     const pct = next ? Math.min(100, Math.round(v / next * 100)) : 100;
     return `<div class="ach"><span class="badge ${k < 0 ? 'off' : TIER_CLS[k]}">${k < 0 ? '—' : TIERS[k][0]}</span><div style="flex:1"><b>${esc(a.n)}</b>${k >= 0 ? ` · ${TIERS[k]}` : ''}<div class="small muted">${esc(a.d)}</div><div class="tiers">${a.t.map((x, i) => `<span class="${i <= k ? 'got' : ''}">${TIERS[i]}: ${x}</span>`).join('')}</div><div class="bar" style="margin:6px 0 2px"><i data-w="${pct}" style="width:0"></i></div><div class="small">Tu progreso: <b>${v}</b>${next ? ` · faltan ${next - v} para ${TIERS[k + 1]}` : ' · grado máximo alcanzado'}</div></div></div>`;
   }).join('')}</div>
   <button class="big" data-act="tab" data-tab="historial" style="margin-top:16px"><b>Historial de partidas</b><span>Repeticiones con la calificación de cada jugada</span></button>`;
}
function showRatingInfo() {
  const me = Math.round(P.elo), rated = P.stats.games >= RATED_AFTER;
  const pos = v => Math.max(0, Math.min(100, (v - 600) / (2200 - 600) * 100));
  const sh = document.createElement('div'); sh.className = 'sheet';
  sh.innerHTML = `<div><div class="row" style="justify-content:space-between"><h2>Puntuación</h2><button class="icon" data-x aria-label="Cerrar">×</button></div>
    <p class="lead">Un número que mide tu nivel de juego.</p>
    <div class="scale">${LEVELS.map(l => `<span class="mk" style="left:${pos(l.elo)}%"><i></i>${esc(l.s)}<br>${l.elo}</span>`).join('')}${rated ? `<span class="mk me" style="left:${pos(me)}%"><i></i>Tú<br>${me}</span>` : ''}</div>
    <ul class="lead">
      <li>Las primeras ${RATED_AFTER} partidas sirven para calcularla. Hasta entonces: <b>sin clasificar</b>.</li>
      <li>Ganar <b>sube</b> la puntuación. Perder la <b>baja</b>.</li>
      <li>Ganar a rivales de nivel alto sube más. Perder contra rivales de nivel bajo baja más.</li>
      <li>Es el mismo sistema que se usa en el ajedrez de competición (sistema Elo).</li>
    </ul>
    <p class="small muted">${rated ? `Tu puntuación actual: ${me}.` : `Llevas ${P.stats.games} de ${RATED_AFTER} partidas.`}</p></div>`;
  document.body.appendChild(sh);
  sh.addEventListener('click', e => { if (e.target === sh || e.target.closest('[data-x]')) sh.remove(); });
}
function clasifHTML() { return `<h2>Clasificación</h2><p class="lead muted">Ordenada por puntuación. Las referencias de la IA muestran la puntuación de cada nivel.</p><div id="rk"><p class="muted">Cargando…</p></div>`; }
async function loadRanking() {
  const real = await Sync.ranking();
  let rows = BOT_BOARD.map(([n, e]) => ({ name: n, elo: e, bot: true }));
  const add = r => rows.push(r);
  if (real && real.length) real.forEach(r => add({ name: String(r.name || 'Jugador'), elo: Number(r.elo) || 0, games: Number(r.games) || 0, me: r.id === Sync.uid }));
  if (!real || !real.some(r => r.id === Sync.uid)) add({ name: P.name, elo: Math.round(P.elo), games: P.stats.games, me: true });
  const ranked = rows.filter(r => r.bot || r.games >= RATED_AFTER).sort((a, b) => b.elo - a.elo);
  const unr = rows.filter(r => !r.bot && r.games < RATED_AFTER);
  const el = $('#rk'); if (!el) return;
  el.innerHTML = ranked.map((r, i) => `<div class="lb ${r.me ? 'me' : ''} ${r.bot ? 'bot' : ''}"><span class="pos">${i + 1}</span><div><b>${esc(r.name)}</b>${r.me ? ' (tú)' : ''}${r.bot ? '<div class="small muted">Referencia</div>' : ''}</div><span class="lil" style="font-size:24px">${esc(Math.round(r.elo))}</span></div>`).join('')
    + (unr.length ? `<h3 class="sec">Sin clasificar</h3>${unr.map(r => `<div class="lb ${r.me ? 'me' : ''}"><span class="pos">—</span><div><b>${esc(r.name)}</b>${r.me ? ' (tú)' : ''}<div class="small muted">${esc(r.games)} de ${RATED_AFTER} partidas</div></div><span></span></div>`).join('')}` : '');
}
function histHTML() {
  const back = `<button class="btn ghost" data-act="tab" data-tab="progreso" style="margin-bottom:12px">← Progreso</button>`;
  if (!P.history.length) return `${back}<h2>Historial</h2><p class="lead muted">Aún no hay partidas.</p>`;
  return `${back}<h2>Historial</h2>${P.history.map((h, i) => `<button class="lb" style="width:100%;text-align:left" data-act="replay" data-i="${i}"><span class="pos" style="color:${h.won ? 'var(--gold)' : '#ff8a80'}">${h.won ? 'G' : 'P'}</span><div><b>${esc(h.title)}</b><div class="small muted">${new Date(h.date).toLocaleDateString('es')} · ${h.hands.length} manos</div></div><span class="lil" style="font-size:22px">${h.score[0]}–${h.score[1]}</span></button>`).join('')}`;
}
function aprenderHTML() {
  const done = P.lessons || {};
  return `<h2>Aprender</h2><p class="lead muted">Lecciones cortas con ejemplos en la mesa y un ejercicio al final.</p>
  <div class="stack-gap">${LESSONS.map((l, i) => `<button class="big lesson-b ${done[i] ? 'done' : ''}" data-act="lesson" data-i="${i}"><span class="num">${done[i] ? '✓' : i + 1}</span><span><b>${esc(l.t)}</b><span>${l.steps.length} pasos y 1 ejercicio${done[i] ? ' · completada' : ''}</span></span></button>`).join('')}</div>`;
}
function ajustesHTML() {
  const s = P.settings;
  const tg = (k, n, d) => `<div class="setrow"><div><b>${n}</b><div class="small muted">${d}</div></div><button class="switch ${s[k] ? 'on' : ''}" data-act="toggle" data-k="${k}" role="switch" aria-checked="${!!s[k]}"><i></i></button></div>`;
  return `<h2>Ajustes</h2>
  <h3 class="sec">Tamaño de todo</h3><div class="card stack-gap"><div class="small muted" style="font-size:16px">Si las letras o los botones se ven demasiado grandes o se montan unos sobre otros, elige «Automático» o «Más pequeño».</div>${uiSeg()}</div>
  <h3 class="sec">Sonido</h3><div class="card stack-gap">
   <div><b>Volumen</b><input type="range" id="vol" min="0" max="100" value="${Math.round((s.vol ?? .7) * 100)}" aria-label="Volumen"></div>
   ${tg('music', 'Música de fondo', 'Melodía suave mientras juegas.')}
   ${tg('sound', 'Efectos de sonido', 'Golpe de ficha, avisos y celebraciones.')}
   ${tg('voice', 'Voz', 'Lee en voz alta las lecciones y los consejos del entrenador.')}
   ${tg('mute', 'Silenciar todo', 'También con el botón del altavoz.')}
  </div>
  <h3 class="sec">Juego</h3><div class="card stack-gap">
   <div><b>Velocidad de los rivales</b><div class="seg" style="margin-top:8px">${[['Lenta', 0], ['Normal', 1], ['Rápida', 2]].map(([n, v]) => `<button data-act="set" data-k="speed" data-v="${v}" class="${s.speed === v ? 'on' : ''}">${n}</button>`).join('')}</div></div>
   <div><b>Resaltar fichas que puedes jugar</b><div class="small muted">Automático: solo contra rivales de Nivel 1 y 2.</div><div class="seg" style="margin-top:8px">${[['Automático', 'auto'], ['Siempre', 'on'], ['Nunca', 'off']].map(([n, v]) => `<button data-act="seth" data-v="${v}" class="${(s.hl || 'auto') === v ? 'on' : ''}">${n}</button>`).join('')}</div></div>
   ${tg('intro', 'Explicar quién sale', 'Aviso al empezar cada mano, solo en Nivel 1 y 2 o en tus primeras 10 partidas.')}
   ${tg('coach', 'Entrenador', 'Califica cada jugada tuya y te dice si había una mejor.')}
   ${tg('colors', 'Puntos de colores', 'Cada número con su color.')}
   ${tg('capicua', 'Capicúa vale 25', 'Puntos extra por capicúa.')}
  </div>
  <h3 class="sec">Cuenta</h3><div class="card stack-gap">
   <div><span class="lbl">Tu nombre</span><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><b style="font-size:20px">${esc(P.name)}</b><button class="btn sec" data-act="rename">Cambiar mi nombre</button></div>${isLegacy(P) ? '<div class="small muted">Cuenta antigua (entra con enlace por correo). <button class="btn sec" data-act="tonew" style="margin-top:8px">Pasar a correo + PIN</button></div>' : `<div class="small muted">Entras con ${esc(P.mail || 'tu correo')} y tu PIN de 4 números.</div>`}</div>
   <div class="setrow"><div><b>Sincronización</b><div class="small muted">${esc(syncText())}</div></div></div>
   ${installBtn()}
   <button class="btn ghost" data-act="logout">Cerrar sesión / Cambiar de cuenta</button>
  </div>`;
}

// ---------------- Lecciones ----------------
let LV = null;
function mkChain(b) {
  if (!b || !b.c) return [];
  const ch = [{ t: b.c, side: 'C' }];
  let L = b.c[0], R = b.c[1];
  for (const t of b.r || []) { const o = t[0] === R ? t[1] : t[0]; ch.push({ t, side: 'R', match: R, open: o }); R = o; }
  for (const t of b.l || []) { const o = t[0] === L ? t[1] : t[0]; ch.push({ t, side: 'L', match: L, open: o }); L = o; }
  return { ch, L, R };
}
function tableSVG() {
  const seat = (x, y, n, c) => `<g><circle cx="${x}" cy="${y}" r="26" fill="${c}"/><text x="${x}" y="${y + 50}" text-anchor="middle" fill="#fff" font-size="18" font-weight="800">${n}</text></g>`;
  return `<svg viewBox="0 0 320 300" style="max-height:260px"><rect x="80" y="70" width="160" height="140" rx="16" fill="#13784f" stroke="#5a2e17" stroke-width="8"/>${seat(160, 245, 'Tú', '#f5b72a')}${seat(160, 30, 'Compañero', '#1d6e4c')}${seat(285, 125, 'Rival 1', '#7a2b25')}${seat(35, 125, 'Rival 2', '#7a2b25')}</svg>`;
}
function lessonVisual(x) {
  let h = '';
  if (x.table) h += tableSVG();
  if (x.b) {
    const m = mkChain(x.b);
    h += `<div class="lboard">${boardSVG(m.ch, { markV: x.mark, last: -1, fixedMax: 4.2 })}</div>`;
    if (x.ends) h += `<div class="ends">Extremos: <b>${m.L}</b> y <b>${m.R}</b></div>`;
  }
  if (x.h) {
    h += `<div class="lhand">${x.h.map(t => `<span class="${x.mark !== undefined && E.has(t, x.mark) ? 'mk' : ''}">${tileSVG(t[0], t[1], true)}</span>`).join('')}</div>`;
    if (x.sum) h += `<div class="ends">Total: <b>${x.h.reduce((a, t) => a + t[0] + t[1], 0)} puntos</b></div>`;
  }
  return h;
}
function lessonHTML() {
  const L = LESSONS[LV.i], n = L.steps.length, inQuiz = LV.step >= n;
  const x = inQuiz ? L.quiz : L.steps[LV.step];
  const dots = Array.from({ length: n + 1 }, (_, i) => `<i class="${i === LV.step ? 'on' : i < LV.step ? 'done' : ''}"></i>`).join('');
  let body = `<div class="lvis">${lessonVisual(x)}</div><p class="say">${esc(x.say)}</p>`;
  if (inQuiz) {
    const opts = x.opts ? x.opts.map((t, i) => `<button class="qopt ${LV.ans === i ? (i === x.ans ? 'ok' : 'ko') : ''}" data-act="qans" data-i="${i}">${tileSVG(t[0], t[1], false)}</button>`).join('')
      : x.text.map((t, i) => `<button class="qopt txt ${LV.ans === i ? (i === x.ans ? 'ok' : 'ko') : ''}" data-act="qans" data-i="${i}">${esc(t)}</button>`).join('');
    body += `<div class="qopts">${opts}</div>`;
    if (LV.ans !== undefined) body += `<div class="card fb ${LV.ans === x.ans ? 'ok' : 'ko'}"><b>${LV.ans === x.ans ? 'Correcto.' : 'No es esa.'}</b> ${esc(x.why)}</div>`;
  }
  const next = inQuiz ? (LV.ans === x.ans ? `<button class="btn" data-act="lfinish">Terminar</button>` : '') : `<button class="btn" data-act="lnext">Siguiente</button>`;
  return `<button class="btn ghost" data-act="tab" data-tab="aprender">← Lecciones</button>
   <h2 style="margin-top:12px">${esc(L.t)}</h2><div class="dots">${dots}</div>${inQuiz ? '<div class="lbl" style="margin-top:8px">Ejercicio</div>' : ''}
   ${body}
   <div class="row lnav"><button class="btn ghost" data-act="lprev" ${LV.step === 0 ? 'disabled' : ''}>Anterior</button>${next}</div>`;
}
function speak(text) {
  try {
    if (!('speechSynthesis' in window) || !P || P.settings.voice === false || P.settings.mute) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text); u.lang = 'es-ES'; u.rate = 0.9;
    const v = speechSynthesis.getVoices().find(v => /^es/i.test(v.lang)); if (v) u.voice = v;
    speechSynthesis.speak(u);
  } catch { }
}

// ---------------- Partida ----------------
function startMatch(opts) {
  const names = SEAT_NAMES.slice();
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
  const teach = P.settings.intro !== false && (G.lvlR <= 1 || P.stats.games < 10);
  if (teach) { G.hold = true; setTimeout(() => handIntro(), 300); }
  else { setTimeout(() => banner('Mano ' + m.handNo), 50); setTimeout(loop, 1600); }
}
// Explicación breve de quién sale y por qué (solo para principiantes)
function handIntro() {
  if (!G) return;
  const st = G.st, s0 = st.starter, first = st.must66;
  const NM = ['tú', 'el Rival 1', 'tu compañero', 'el Rival 2'], NO = ['tú', 'Rival 1', 'tu compañero', 'Rival 2'];
  const who = NM[s0];
  const text = first
    ? `Mano ${G.match.handNo}. En la primera mano sale quien tiene el doble seis. ${s0 === 0 ? 'Lo tienes tú. Tócalo para empezar.' : `Lo tiene ${who}.`}`
    : `Mano ${G.match.handNo}. La salida rota hacia la derecha en cada mano. Esta vez sale ${who}, con la ficha que quiera.`;
  const seq = [0, 1, 2, 3].map(k => NO[(s0 + k) % 4]);
  const order = `Se juega hacia la derecha, en este orden: ${seq.slice(0, 3).join(', ')} y ${seq[3]}.`;
  const seat = (i, x, y, n, c) => `<g><circle cx="${x}" cy="${y}" r="26" fill="${i === s0 ? '#f5b72a' : c}" stroke="${i === s0 ? '#fff' : 'none'}" stroke-width="3"/><text x="${x}" y="${y + 50}" text-anchor="middle" fill="${i === s0 ? '#f5b72a' : '#fff'}" font-size="18" font-weight="800">${n}</text></g>`;
  const svg = `<svg viewBox="0 0 320 300" style="max-height:230px;width:100%"><defs><marker id="ar" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#b9cfc2"/></marker></defs><rect x="80" y="70" width="160" height="140" rx="16" fill="#13784f" stroke="#5a2e17" stroke-width="8"/>
    <path d="M200 228 Q255 215 262 160" fill="none" stroke="#b9cfc2" stroke-width="3" marker-end="url(#ar)"/><path d="M262 95 Q255 50 200 38" fill="none" stroke="#b9cfc2" stroke-width="3" marker-end="url(#ar)"/><path d="M120 38 Q65 50 58 95" fill="none" stroke="#b9cfc2" stroke-width="3" marker-end="url(#ar)"/><path d="M58 160 Q65 215 120 228" fill="none" stroke="#b9cfc2" stroke-width="3" marker-end="url(#ar)"/>
    ${seat(0, 160, 245, 'Tú', '#1d6e4c')}${seat(2, 160, 30, 'Compañero', '#1d6e4c')}${seat(1, 285, 125, 'Rival 1', '#7a2b25')}${seat(3, 35, 125, 'Rival 2', '#7a2b25')}</svg>`;
  const sh = document.createElement('div'); sh.className = 'sheet';
  sh.innerHTML = `<div><h2>Mano ${G.match.handNo}: ¿quién sale?</h2>${svg}<p class="lead">${esc(text)}</p><p class="lead">${esc(order)}</p>
    <div class="stack-gap"><button class="btn" data-ok style="width:100%">OK</button><button class="btn ghost" data-off>No volver a mostrar</button></div></div>`;
  document.body.appendChild(sh);
  speak(text + ' ' + order);
  const go = () => { if (window.speechSynthesis) speechSynthesis.cancel(); sh.remove(); if (G) { G.hold = false; loop(); } };
  sh.querySelector('[data-ok]').onclick = go;
  sh.querySelector('[data-off]').onclick = () => { P.settings.intro = false; Sync.save(P); go(); };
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
  G = { title: c.title, career: c.career, lvlR: c.lvlR, lvlP: c.lvlP, target: c.target, names: SEAT_NAMES.slice(), match: c.match, st: JSON.parse(JSON.stringify(c.st)), analysis: null, analysisFor: -1, busy: false, sel: null, quality: c.quality || {}, lastDrop: -1 };
  screen = 'game'; render();
  if (G.st.over) setTimeout(() => endHand(), 400); else setTimeout(loop, 600);
}
const delay = () => [1600, 1100, 500][P.settings.speed ?? 0];
const flyMs = () => [1100, 800, 450][P.settings.speed ?? 0];
const sideName = (st, side) => side === 'C' ? 'de salida' : side === 'L' ? 'a la izquierda' : 'a la derecha';

async function loop() {
  if (!G || screen !== 'game' || G.busy || G.moving || G.pause || G.hold) return;
  const st = G.st;
  if (st.over) { endHand(); return; }
  const p = st.turn;
  drawSeats(); drawHand(); drawCtrl();
  if (p === 0) {
    // Análisis previo para el entrenador
    if (P.settings.coach && G.analysisFor !== st.moves.length && E.legal(st, 0).length > 1) {
      G.analysis = E.analyze(st, 0, 120); G.analysisFor = st.moves.length;
    }
    return; // espera al jugador (si no lleva ficha, debe tocar Pasar)
  }
  G.busy = true;
  await sleep(delay());
  if (!G || G.st !== st || st.turn !== p || G.moving || G.hold) { if (G) G.busy = false; return; }
  const lvl = p === 2 ? G.lvlP : G.lvlR;
  const mv = E.botMove(st, lvl);
  G.busy = false;
  doMove(mv);
}
async function doMove(mv) {
  const st = G.st, p = st.turn;
  if (G.moving) return;
  G.moving = true; G.pause = true; // nadie aparece con turno mientras se resuelve la jugada
  const hEl = $('#hand'); if (hEl) hEl.classList.remove('myturn');
  if (p === 0 && mv && G.analysis && G.analysisFor === st.moves.length && P.settings.coach) gradeMove(mv);
  // origen de la ficha: el asiento del jugador o la ficha en tu mano
  let from = null;
  if (mv) {
    const src = p === 0 ? [...document.querySelectorAll('.ht')].find((b, i) => st.hands[0][i] === mv.t) : document.querySelector(`.seat[data-p="${p}"] .av`);
    if (src) from = src.getBoundingClientRect();
  }
  E.play(st, mv);
  G.sel = null;
  saveCurrent();
  const who = G.names[p];
  if (mv) {
    G.lastDrop = st.chain.length - 1;
    G.lastMsg = p === 0 ? `Jugaste ${mv.t[0]}-${mv.t[1]} ${sideName(st, mv.side)}.` : `${who} jugó ${mv.t[0]}-${mv.t[1]} ${sideName(st, mv.side)}.`;
    drawHand(); drawSeats();
    drawBoard(false, null, G.lastDrop);
    await flyTile(from);
    if (!G || G.st !== st) return;
    snd('clack');
  } else {
    G.lastMsg = p === 0 ? 'Pasaste: no tenías ficha.' : `${who} pasa: no tiene ${st.L} ni ${st.R}.`;
    bubble(p, 'Pasa'); snd('pass');
    drawHand(); drawSeats();
  }
  // Pausa: se ve la jugada terminada y, un segundo después, se ilumina el siguiente turno
  G.pause = true; drawSeats(); drawHand(); drawCtrl();
  if (G.coachMsg) { const c = G.coachMsg; G.coachMsg = null; await coachSheet(c); if (!G || G.st !== st) return; }
  await sleep(mv ? 1000 : 1600);
  if (!G || G.st !== st) return;
  G.pause = false; G.moving = false;
  if (st.over) { setTimeout(endHand, 300); return; }
  drawSeats(); drawHand(); drawCtrl();
  if (st.turn === 0) snd('turn');
  setTimeout(loop, 50);
}
// Hace volar la ficha desde su origen hasta su sitio en la mesa
function flyTile(from) {
  return new Promise(done => {
    const g = document.querySelector('#board .tile.pending');
    if (!g) return done();
    const show = () => { g.classList.remove('pending'); g.classList.add('land'); done(); };
    if (!from || matchMedia('(prefers-reduced-motion: reduce)').matches) return show();
    const to = g.getBoundingClientRect(), bb = g.getBBox();
    const fly = document.createElement('div'); fly.className = 'fly';
    fly.innerHTML = `<svg viewBox="${bb.x} ${bb.y} ${bb.width} ${bb.height}" class="${P.settings.colors ? 'cpip' : ''}">${g.outerHTML.replace('pending', '')}</svg>`;
    const z = UIZ; // las medidas de pantalla vienen ya reducidas por el tamaño elegido
    Object.assign(fly.style, { left: to.left / z + 'px', top: to.top / z + 'px', width: to.width / z + 'px', height: to.height / z + 'px' });
    document.body.appendChild(fly);
    const dx = (from.left + from.width / 2 - (to.left + to.width / 2)) / z, dy = (from.top + from.height / 2 - (to.top + to.height / 2)) / z;
    const a = fly.animate([{ transform: `translate(${dx}px,${dy}px) scale(1.6)`, opacity: .9 }, { transform: 'translate(0,0) scale(1)', opacity: 1 }], { duration: flyMs(), easing: 'cubic-bezier(.3,.7,.3,1)' });
    a.onfinish = () => { fly.remove(); show(); };
  });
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
  const pct = x => Math.round(x.winRate * 100);
  const tn = x => `${x.mv.t[0]}-${x.mv.t[1]}`;
  if (q === 'maestra') {
    s.maestras++; P.xp += 5; snd('good'); checkAch();
    const second = an[1];
    G.coachMsg = { kind: 'good', title: 'Jugada óptima · +5 XP', text: `${tn(me)} era la mejor jugada posible. Con ella tu equipo gana la mano el ${pct(me)}% de las veces${second ? `; con la siguiente mejor opción (${tn(second)}), el ${pct(second)}%` : ''}.`, tile: mv.t,
      head: 'Por qué es la mejor:', lines: explain(G.st, 0, me, an).slice(0, 3) };
  }
  else if (q === 'buena') s.buenas++;
  else {
    if (q === 'dudosa') s.dudosas++; else s.errores++;
    const diffs = contrast(G.st, best, me);
    G.coachMsg = { kind: 'bad', title: q === 'error' ? 'Error' : 'Jugada imprecisa', text: `Jugaste ${tn(me)}: tu equipo gana la mano el ${pct(me)}% de las veces. La mejor era ${tn(best)}: ${pct(best)}%.`, tile: best.mv.t,
      head: `La diferencia entre ${tn(best)} y ${tn(me)}:`, lines: diffs,
      head2: 'Además, sobre la mejor jugada:', lines2: explain(G.st, 0, best, an).filter(x => !/^Es la jugada que/.test(x)).slice(0, 2) };
    snd('bad');
  }
}
function bubble(p, text) {
  const el = document.querySelector(`.seat[data-p="${p}"]`) || (p === 0 ? document.querySelector('.ctrl') : null);
  if (!el) return;
  const b = document.createElement('span'); b.className = 'bubble'; b.textContent = text;
  el.style.position = 'relative'; el.appendChild(b); setTimeout(() => b.remove(), 2400);
}

function gameHTML() {
  return `<div class="game">
    <div class="top"><button class="icon" data-act="gmenu" aria-label="Menú de la partida">≡</button><button class="icon" data-act="mute" aria-label="Sonido">${speakerSVG()}</button><button class="icon" data-act="pausegame" aria-label="Pausa"><svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg></button>
      <div class="sc"><span class="t us">Nosotros<b id="s0">${G.match.score[0]}</b></span><span class="t them">Ellos<b id="s1">${G.match.score[1]}</b></span><span class="t">a ${G.target}</span></div>
      </div>
    <div class="table">
      <div class="seat n" data-p="2"></div><div class="seat w" data-p="3"></div>
      <div id="board"></div>
      <div class="seat e" data-p="1"></div>
    </div>
    <div class="hand" id="hand"></div>
    <div class="ctrl"><div class="msg" id="msg"><span class="turnline" id="turnline"></span><span id="lastline"></span></div><button class="btn red" id="passbtn" data-act="pass" style="display:none">Pasar</button><button class="qbtn" data-act="hint" aria-label="Consultar la mejor jugada">?</button></div>
  </div>`;
}
function drawGame() { drawBoard(false); drawSeats(); drawHand(); drawCtrl(); }
function drawBoard(anim, ghostSt, pending) {
  const el = $('#board'); if (!el) return;
  const st = ghostSt || G.st;
  el.innerHTML = boardSVG(st.chain, { el, drop: anim ? G.lastDrop : -1, pending: pending ?? -1, ghost: ghostSt ? st.chain.length - 1 : -1, last: ghostSt ? G.st.chain.length - 1 : undefined });
}
function drawSeats() {
  const st = G.st;
  for (const p of [1, 2, 3]) {
    const el = document.querySelector(`.seat[data-p="${p}"]`); if (!el) continue;
    const n = st.hands[p].length, rival = p % 2 === 1;
    const on = st.turn === p && !st.over && !G.pause && !G.hold;
    const key = `${on}|${n}`;
    if (el.dataset.k === key) continue; // sin cambios: no se redibuja (así el latido no se reinicia)
    el.dataset.k = key;
    el.classList.toggle('turn', on);
    const bub = el.querySelector('.bubble');
    el.innerHTML = `<span class="av ${rival ? 'rival' : ''}">${p === 2 ? 'C' : p === 1 ? 'R1' : 'R2'}</span><span class="nm">${esc(G.names[p])}</span>${on ? '<span class="turntag">LE TOCA</span>' : ''}<span class="backs">${'<i></i>'.repeat(n)}</span>`;
    if (bub) el.appendChild(bub);
  }
}
function drawHand() {
  const el = $('#hand'); if (!el) return;
  const st = G.st, my = st.turn === 0 && !st.over && !G.busy && !G.pause;
  const leg = my ? E.legal(st, 0) : [];
  const hl = showHL();
  el.innerHTML = st.hands[0].map((t, i) => {
    const ok = leg.some(m => m.t === t);
    return `<button class="ht ${my && hl ? (ok ? 'ok' : 'no') : ''} ${G.sel === i ? 'sel' : ''}" data-act="tile" data-i="${i}" aria-label="Ficha ${t[0]} y ${t[1]}">${tileSVG(t[0], t[1], true)}</button>`;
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
function showHL() { const h = P.settings.hl || 'auto'; return h === 'on' || (h === 'auto' && G && G.lvlR <= 1); }
// Compara la mejor jugada con la elegida, punto por punto, y devuelve las diferencias que importan
function contrast(st, best, me) {
  const tn = x => `${x.mv.t[0]}-${x.mv.t[1]}`, out = [];
  const keep = x => st.hands[0].filter(t => t !== x.mv.t && (E.has(t, x.ends[0]) || E.has(t, x.ends[1]))).length;
  const d1 = best.nextPassP - me.nextPassP;
  if (Math.abs(d1) >= .15) out.push([Math.abs(d1) * 30, `${d1 > 0 ? `Con ${tn(best)}, el Rival 1 se queda sin jugar` : `Con tu jugada, el Rival 1 se queda sin jugar`} el ${Math.round(Math.max(best.nextPassP, me.nextPassP) * 100)}% de las veces; con la otra, solo el ${Math.round(Math.min(best.nextPassP, me.nextPassP) * 100)}%.${d1 > 0 ? ' Bloquear al rival que juega después de ti es clave.' : ''}`]);
  const d2 = me.partnerPassP - best.partnerPassP;
  if (d2 >= .15) out.push([d2 * 30, `Con tu jugada, tu compañero se queda sin jugar el ${Math.round(me.partnerPassP * 100)}% de las veces (con ${tn(best)}, el ${Math.round(best.partnerPassP * 100)}%). Le cierras el juego a tu propia pareja.`]);
  const k1 = keep(best), k2 = keep(me);
  if (k1 - k2 >= 1) out.push([(k1 - k2) * 6, `Con ${tn(best)} te quedan ${k1} fichas que entran en la mesa; con tu jugada, ${k2}. Más opciones = menos riesgo de pasar.`]);
  if (E.isD(best.mv.t) && !E.isD(me.mv.t) && st.cnt[best.mv.t[0]] >= 2) out.push([8, `${tn(best)} es un doble y su número ya salió ${st.cnt[best.mv.t[0]]} veces: si esperas, se puede quedar sin salida en tu mano.`]);
  const p1 = E.pips(best.mv.t), p2 = E.pips(me.mv.t);
  if (p1 - p2 >= 4) out.push([4, `${tn(best)} suelta ${p1} puntos y tu jugada ${p2}: si los rivales cierran la mano, pierdes menos.`]);
  const left = v => 7 - st.cnt[v] - st.hands[0].filter(t => E.has(t, v)).length;
  const dead = x => [...new Set(x.ends)].filter(v => left(v) <= 1);
  if (dead(me).length && !dead(best).length) out.push([7, `Tu jugada deja en la mesa el ${dead(me)[0]}, un número casi agotado: aumenta el riesgo de tranque.`]);
  out.sort((a, b) => b[0] - a[0]);
  const r = out.slice(0, 3).map(x => x[1]);
  if (!r.length) r.push(`No hay una sola razón visible: la diferencia aparece al simular cómo sigue la mano. Con ${tn(best)} los números de la mesa favorecen más a tu pareja en las jugadas siguientes.`);
  return r;
}
function coachSheet(c) {
  return new Promise(done => {
    const sh = document.createElement('div'); sh.className = 'sheet';
    const voiceBtn = () => P.settings.voice === false ? 'Activar voz' : 'Silenciar voz';
    const list = (h, l) => l && l.length ? `<p class="lead" style="margin:10px 0 4px"><b>${esc(h)}</b></p><ul class="lead" style="margin:0;padding-left:22px">${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
    sh.innerHTML = `<div><h2 style="color:${c.kind === 'good' ? 'var(--gold)' : '#ff8a80'}">${esc(c.title)}</h2><div class="row" style="margin:10px 0">${c.tile ? tileSVG(c.tile[0], c.tile[1], false).replace('<svg', '<svg style="width:110px"') : ''}</div><p class="lead">${esc(c.text)}</p>${list(c.head, c.lines)}${list(c.head2, c.lines2)}<div style="height:12px"></div>
      <div class="stack-gap"><button class="btn" data-ok style="width:100%">OK</button><button class="btn ghost" data-v>${voiceBtn()}</button></div></div>`;
    document.body.appendChild(sh);
    speak([c.title + '.', c.text, c.head, ...(c.lines || []), c.head2 || '', ...(c.lines2 || [])].join(' '));
    sh.querySelector('[data-v]').onclick = e => { P.settings.voice = P.settings.voice === false; if (P.settings.voice === false && window.speechSynthesis) speechSynthesis.cancel(); else speak(c.text); e.target.textContent = voiceBtn(); Sync.save(P); };
    sh.querySelector('[data-ok]').onclick = () => { if (window.speechSynthesis) speechSynthesis.cancel(); sh.remove(); done(); };
  });
}
function setMsg(t) { const m = $('#turnline'); if (m) m.textContent = t; const l = $('#lastline'); if (l) l.textContent = G?.lastMsg || ''; }
function drawCtrl() {
  const st = G.st;
  const hand = $('#hand'); if (hand) hand.classList.toggle('myturn', st.turn === 0 && !st.over && !G.pause && !G.hold);
  const q0 = document.querySelector('.qbtn'); if (q0) q0.disabled = true;
  const pb0 = $('#passbtn'); if (pb0) pb0.style.display = 'none';
  if (st.over || G.pause) return setMsg('');
  if (st.turn === 0) {
    if (st.L === null) setMsg(st.must66 ? 'Tu turno: sal con el doble seis.' : 'Tu turno: elige ficha de salida.');
    else setMsg(`Tu turno. Extremos ${st.L} y ${st.R}.`);
  } else setMsg(`Turno: ${G.names[st.turn]}`);
  const q = document.querySelector('.qbtn'); if (q) q.disabled = st.turn !== 0 || E.legal(st, 0).length < 1;
  const pb = $('#passbtn');
  if (pb) {
    const mine = st.turn === 0 && st.L !== null, none = mine && !E.legal(st, 0).length;
    pb.style.display = mine && (none || !showHL()) ? '' : 'none';
    if (none && showHL()) setMsg(`No tienes ficha para ${st.L} ni ${st.R}. Toca Pasar.`);
  }
}
function tapTile(i) {
  const st = G.st;
  if (st.turn !== 0 || st.over || G.busy || G.pause || G.moving) return;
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
  const N = i => G ? G.names[i] : SEAT_NAMES[i];
  const p = E.pips(t);
  if (st.L === null) {
    const cnt = [0, 0, 0, 0, 0, 0, 0]; for (const x of st.hands[me]) { cnt[x[0]]++; if (x[1] !== x[0]) cnt[x[1]]++; }
    const strong = t[0] === t[1] ? t[0] : (cnt[t[0]] >= cnt[t[1]] ? t[0] : t[1]);
    if (cnt[strong] >= 3) out.push(`Sales con tu número fuerte: tienes ${cnt[strong]} fichas del ${strong}. Así controlas ese número y tu compañero sabe qué llevas.`);
  }
  if (st.voids[nx][nL] && st.voids[nx][nR]) out.push(`${N(nx)} (a tu derecha) ya pasó al ${nL === nR ? nL : nL + ' y al ' + nR}: con estos extremos lo obligas a pasar otra vez.`);
  else if (st.voids[nx][nL] || st.voids[nx][nR]) out.push(`${N(nx)} no tiene el ${st.voids[nx][nL] ? nL : nR}: le dejas ese número para que vuelva a pasar.`);
  if (st.voids[pa][nL] && st.voids[pa][nR]) out.push(`Cuidado: tu compañero ${N(pa)} pasó a estos números; esta jugada lo puede dejar sin juego.`);
  else if (st.L !== null && (st.voids[pa][nL] || st.voids[pa][nR]) && opt === all[0]) out.push(`Tu compañero pasó al ${st.voids[pa][nL] ? nL : nR}, así que no le conviene ese número; aun así, esta es la jugada que más gana.`);
  if (E.isD(t)) {
    const seen = st.cnt[t[0]];
    out.push(seen >= 3 ? `Te quitas el doble ${t[0]}: ya salieron ${seen} fichas con el ${t[0]} y podría quedarse sin salida en tu mano.` : `Te quitas un doble a tiempo: los dobles solo entran por un número y son difíciles de colocar después.`);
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
  P.stats.hints++; G.match.hintsUsed++; 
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
  const title = r.type === 'domino' ? (r.capicua ? 'Capicúa' : 'Dominó') : 'Tranque';
  banner(title);
  if (r.team === 0) { confetti(r.capicua ? 220 : 120); snd('win'); } else snd('bad');
  showHandEnd(st, r, m);
}
function scoreHand(st, r, m) {
  if (r.team !== null) m.score[r.team] += r.points;
  m.maxDeficit = Math.max(m.maxDeficit, m.score[1] - m.score[0]);
  const s = P.stats; s.hands++;
  if (r.team === 0) { s.handsWon++; s.points += r.points; P.xp += 10; }
  if (r.type === 'domino' && r.winner === 0) { s.dominos++; if (r.capicua) s.capicuas++; }
  if (r.type === 'tranque' && r.team === 0) s.tranquesWon++;
  checkAch();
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
      <div class="stack-gap"><button class="btn" data-next style="width:100%">${done ? 'Ver resultado final' : 'Siguiente mano'}</button>
      ${done ? '' : '<button class="btn ghost" data-out style="width:100%">Salir al menú (la partida se guarda)</button>'}</div></div>`;
    document.body.appendChild(sh);
    sh.querySelector('[data-next]').onclick = () => { sh.remove(); done ? endMatch() : startHand(); };
    const out = sh.querySelector('[data-out]');
    if (out) out.onclick = () => { sh.remove(); saveCurrent(); G = null; screen = 'home'; render(); toast('Partida guardada. Puedes seguirla con «Continuar».', 'info', 3000); };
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
    if (lvl >= 3 && m.hintsUsed === 0) s.soloWins = (s.soloWins || 0) + 1;
    const ratio = m.score[1] / G.target;
    medal = ratio < .4 ? 'oro' : ratio < .7 ? 'plata' : 'bronce';
    P.medals[medal]++;
    if (G.career !== undefined && G.career < STAGES.length && G.career === P.stage.cur) {
      P.stage.wins[G.career]++;
      if (P.stage.wins[G.career] >= STAGES[G.career].need) { stageMsg = `${STAGES[G.career].n} completada.` + (G.career + 1 < STAGES.length ? ` Siguiente: ${STAGES[G.career + 1].n} (${LEVELS[STAGES[G.career + 1].lvl].n}).` : ' Programa de certificación completado.'); P.stage.cur++; }
    }
  } else s.streak = 0;
  P.history.unshift({ date: Date.now(), title: G.title, names: G.names, score: m.score, won, medal, lvl, hands: m.hands });
  P.history = P.history.slice(0, 20);
  P.current = null; G.ended = true;
  checkAch();
  const rk = rankOf(P.xp);
  Sync.save(P, true);
  if (won) { banner('Victoria'); confetti(260); snd('win'); setTimeout(() => confetti(160), 900); }
  const sh = document.createElement('div'); sh.className = 'sheet';
  sh.innerHTML = `<div style="text-align:center"><h1>${won ? 'Victoria' : 'Derrota'}</h1>
    <p class="lil" style="font-size:40px;margin:8px 0">${m.score[0]} – ${m.score[1]}</p>
    ${medal ? `<div class="row" style="justify-content:center"><span class="badge ${medal === 'oro' ? '' : medal === 'plata' ? 'silver' : 'bronze'}" style="width:72px;height:72px;font-size:28px">${medal[0].toUpperCase()}</span><b>Medalla de ${medal}</b></div>` : '<p class="muted">Revisa la repetición en Progreso → Historial para ver qué jugadas mejorar.</p>'}
    ${stageMsg ? `<p class="lil" style="font-size:22px;color:var(--gold)">${esc(stageMsg)}</p>` : ''}
    <div class="card" style="margin:14px 0;text-align:left;display:grid;gap:6px"><div class="row" style="justify-content:space-between"><span>XP ganada</span><b class="lil" style="font-size:22px;color:var(--gold)" id="xpc">+0</b></div>
    <div class="row" style="justify-content:space-between"><span>Puntuación</span><b>${s.games < RATED_AFTER ? `Sin clasificar (${s.games} de ${RATED_AFTER})` : (s.games === RATED_AFTER ? Math.round(P.elo) : `${Math.round(oldElo)} → ${Math.round(P.elo)}`)}</b></div>
    <div class="row" style="justify-content:space-between"><span>Rango</span><b>${esc(rk.name)} (${rk.n} de ${RANKS.length})</b></div></div>
    <div class="row" style="justify-content:center"><button class="btn" data-again>Jugar otra</button><button class="btn ghost" data-menu>Salir al menú</button></div></div>`;
  document.body.appendChild(sh);
  let c = 0; const step = Math.max(1, Math.round(xp / 40));
  const iv = setInterval(() => { c = Math.min(xp, c + step); const el = $('#xpc'); if (el) el.textContent = '+' + c; if (c >= xp) clearInterval(iv); }, 30);
  const career = G.career;
  sh.querySelector('[data-menu]').onclick = () => { sh.remove(); G = null; screen = 'home'; render(); };
  sh.querySelector('[data-again]').onclick = () => { sh.remove(); G = null; career !== undefined ? startCareer() : startFree(); };
}
function unlock() { checkAch(); }
function renameSheet() {
  const sh = document.createElement('div'); sh.className = 'sheet';
  sh.innerHTML = `<form style="display:grid;gap:12px" id="rnf"><h2>Cambiar mi nombre</h2>
    <p class="lead" style="font-size:17px">Es el nombre del saludo y de la clasificación. Tu correo, tu PIN y tu progreso no cambian.</p>
    <input id="rnv" maxlength="30" autocapitalize="words" value="${esc(P.name)}">
    <p id="rne" class="small" style="color:#ff8a80"></p>
    <button class="btn" type="submit">Guardar</button><button class="btn ghost" type="button" data-no>Cancelar</button></form>`;
  document.body.appendChild(sh);
  const i = sh.querySelector('#rnv'); i.focus(); i.select();
  sh.querySelector('[data-no]').onclick = () => sh.remove();
  sh.querySelector('#rnf').onsubmit = e => {
    e.preventDefault();
    const v = i.value.trim().replace(/\s+/g, ' ');
    if (v.length < 2) { sh.querySelector('#rne').textContent = 'Escribe tu nombre.'; return; }
    P.name = v.slice(0, 30); Sync.save(P); sh.remove(); render(); toast(`Listo: ahora te llamas ${P.name}.`, 'good', 3000);
  };
}
function confirmSheet(title, text, okLabel, onOk) {
  const sh = document.createElement('div'); sh.className = 'sheet';
  sh.innerHTML = `<div><h2>${esc(title)}</h2><p class="lead">${esc(text)}</p><div class="stack-gap"><button class="btn red" data-ok>${esc(okLabel)}</button><button class="btn ghost" data-no>Cancelar</button></div></div>`;
  document.body.appendChild(sh);
  sh.querySelector('[data-ok]').onclick = () => { sh.remove(); onOk(); };
  sh.querySelector('[data-no]').onclick = () => sh.remove();
}
function pauseGame() {
  if (!G) return;
  G.hold = true; saveCurrent();
  const sh = document.createElement('div'); sh.className = 'sheet';
  sh.innerHTML = `<div style="text-align:center"><h1>Pausa</h1><p class="lead">La partida está detenida y guardada. Puedes cerrar la app y continuar más tarde desde <b>Jugar → Continuar</b>.</p><div class="stack-gap"><button class="btn" data-k="go" style="width:100%">Continuar partida</button><button class="btn ghost" data-k="exit">Salir al menú</button></div></div>`;
  document.body.appendChild(sh);
  sh.addEventListener('click', e => {
    const k = e.target.closest('[data-k]')?.dataset.k; if (!k) return;
    sh.remove();
    if (k === 'go') { if (G) { G.hold = false; G.busy = false; loop(); } }
    else { G = null; screen = 'home'; render(); }
  });
}
function gameMenu() {
  const sh = document.createElement('div'); sh.className = 'sheet';
  sh.innerHTML = `<div><h2>Partida</h2><div class="stack-gap" style="margin-top:12px"><button class="btn" data-k="go">Seguir jugando</button><button class="btn sec" data-k="exit">Salir al menú (se guarda)</button><button class="btn red" data-k="ab">Abandonar partida</button></div></div>`;
  document.body.appendChild(sh);
  sh.addEventListener('click', e => {
    const k = e.target.closest('[data-k]')?.dataset.k; if (!k && e.target !== sh) return;
    sh.remove();
    if (k === 'exit') { G = null; screen = 'home'; render(); }
    if (k === 'ab') confirmSheet('¿Abandonar la partida?', 'Se cuenta como partida perdida y podrás empezar otra.', 'Abandonar', () => abandonMatch());
  });
}
function abandonMatch() {
  const c = G || P.current; if (!c) return;
  const lvl = c.lvlR ?? 0, s = P.stats;
  s.games++; s.streak = 0;
  P.elo += 32 * (0 - 1 / (1 + Math.pow(10, (LEVELS[lvl].elo - P.elo) / 400)));
  G = null; P.current = null; Sync.save(P);
  screen = 'home'; render(); toast('Partida abandonada.', 'info', 2000);
}
function startCareer() {
  const i = Math.min(P.stage.cur, STAGES.length - 1), st = STAGES[i];
  startMatch({ title: 'Certificación · ' + st.n, career: P.stage.cur < STAGES.length ? i : undefined, lvlR: st.lvl, lvlP: Math.max(st.lvl, 1), target: P.settings.target });
}
function startFree() {
  const s = P.settings;
  startMatch({ title: 'Partida libre · ' + LEVELS[s.rival].s, lvlR: s.rival, lvlP: s.partner, target: s.target });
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
  const names = RP.h.names || SEAT_NAMES;
  let note = '';
  if (RP.step === 0) note = 'Inicio de la mano. Tu mano: ' + hd.initial[0].map(t => t[0] + '-' + t[1]).join(', ');
  else {
    const mv = hd.moves[RP.step - 1];
    note = mv[0] === 0 ? (mv.length === 1 ? 'Tú pasas.' : `Tú juegas ${mv[1]}-${mv[2]}.`) : (mv.length === 1 ? `${esc(names[mv[0]])} pasa.` : `${esc(names[mv[0]])} juega ${mv[1]}-${mv[2]}.`);
    const q = hd.quality && hd.quality[RP.step - 1];
    if (q) note += ` <span class="q-${q}">${'Jugada ' + Q_LABEL[q].toLowerCase()}</span>`;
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
const LOGIN_TRY = { n: 0, until: 0 };
function authMsg(e, name) {
  const c = e?.code || '';
  if (c === 'auth/email-already-in-use') return 'Ese PIN ya lo usa otro jugador con este correo (o ya tienes cuenta: pulsa «Volver» e «Iniciar sesión»). Si eres otra persona, elige un PIN distinto.';
  if (/invalid-credential|wrong-password|user-not-found|invalid-login|invalid-password|invalid-email/.test(c)) return 'Correo o PIN incorrecto. Revísalos y vuelve a intentarlo.';
  if (c === 'auth/too-many-requests') return 'Demasiados intentos seguidos. Espera unos minutos y vuelve a probar.';
  if (c === 'auth/network-request-failed') return 'No hay conexión a internet. Conéctate y vuelve a intentarlo.';
  if (c === 'auth/operation-not-allowed') return 'La entrada con PIN aún no está activada en el servidor. Avísale al administrador.';
  return 'No se pudo entrar ahora (' + (c || 'error') + '). Vuelve a intentarlo.';
}
document.addEventListener('submit', async e => {
  if (e.target.id !== 'loginf') return;
  e.preventDefault();
  const nu = LOGIN.mode === 'new';
  const name = nu ? $('#lname').value.trim().replace(/\s+/g, ' ') : '', mail = normMail($('#lmail').value), pin = $('#lpin').value.trim(), pin2 = ($('#lpin2')?.value || '').trim();
  const carry = $('#lcarry')?.checked ? $('#lcarry').value : null;
  const err = $('#lerr'), go = $('#lgo');
  LOGIN.name = name || LOGIN.name; LOGIN.mail = mail;
  if (nu && name.length < 2) { err.textContent = 'Escribe tu nombre.'; return; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) { err.textContent = 'Escribe un correo válido, por ejemplo nombre@gmail.com.'; return; }
  if (!/^\d{4}$/.test(pin)) { err.textContent = 'El PIN tiene que ser de 4 números.'; return; }
  if (nu && pin !== pin2) { err.textContent = 'Los dos PIN no son iguales. Escríbelos otra vez.'; return; }
  if (Date.now() < LOGIN_TRY.until) { err.textContent = `Demasiados intentos. Espera ${Math.ceil((LOGIN_TRY.until - Date.now()) / 1000)} segundos.`; return; }
  err.textContent = nu ? 'Creando tu cuenta…' : 'Entrando…'; go.disabled = true;
  await Sync.initP;
  const id = idOf(mail, pin);
  if (Sync.auth) {
    try {
      // Al pasar el progreso de la cuenta antigua (con correo), quitamos su fila del ranking para que no salga repetido
      if (carry && Sync.kind === 'firebase' && !Sync.authEmail.endsWith(SYN)) { try { await Sync.db.doc(`ranking/${Sync.uid}`).delete(); } catch { } }
      if (Sync.kind === 'firebase' && Sync.authEmail !== id) await Sync.signOut();
      if (nu) await Sync.signUp(id, pinPw(mail, pin)); else await Sync.signIn(id, pinPw(mail, pin));
    } catch (x) {
      console.warn(x); go.disabled = false;
      if (!nu && /invalid-credential|wrong-password|user-not-found|invalid-login/.test(x?.code || '') && ++LOGIN_TRY.n >= 5) { LOGIN_TRY.n = 0; LOGIN_TRY.until = Date.now() + 60000; }
      err.textContent = authMsg(x, name); return;
    }
  } else {
    // Sin conexión con el servidor: solo se puede entrar con un usuario ya usado en este aparato
    const lp = (LS.get('dpro_profiles') || {})[id];
    if (nu || !lp || lp.pinh !== pinHash(mail, pin)) { go.disabled = false; err.textContent = nu ? 'Para crear una cuenta hace falta internet. Conéctate y vuelve a intentarlo.' : 'Sin internet solo puedes entrar con una cuenta ya usada en este aparato, con su PIN correcto.'; return; }
  }
  LOGIN_TRY.n = 0;
  let base = null;
  if (nu && carry) {
    const all = LS.get('dpro_profiles') || {}, old = all[carry];
    if (old) { base = Object.assign(JSON.parse(JSON.stringify(old)), { name: name.slice(0, 30), email: id, updated: Date.now() }); delete all[carry]; LS.set('dpro_profiles', all); }
  }
  await login(id, name || 'Jugador', { pinh: pinHash(mail, pin), mail, base });
});
async function login(email, name, opt = {}) {
  const local = (LS.get('dpro_profiles') || {})[email];
  const remote = await Sync.loadProfile(email);
  let prof = null;
  if (local && remote) prof = (remote.updated || 0) > (local.updated || 0) ? remote : local;
  else prof = remote || local;
  if (opt.base && !remote) prof = opt.base;
  if (!prof) {
    if (!name) return;
    prof = newProfile(name.slice(0, 30), email);
  }
  P = migrate(prof);
  if (opt.pinh) P.pinh = opt.pinh;
  if (opt.mail) P.mail = opt.mail;
  if (!P.settings.ui && LS.get('dpro_ui')) P.settings.ui = LS.get('dpro_ui');
  applyZoom();
  LS.set('dpro_last', P.email);
  // racha diaria
  const t = todayStr();
  if (P.daily.last !== t) {
    const y = new Date(); y.setDate(y.getDate() - 1);
    const ys = y.getFullYear() + '-' + String(y.getMonth() + 1).padStart(2, '0') + '-' + String(y.getDate()).padStart(2, '0');
    P.daily.streak = P.daily.last === ys ? P.daily.streak + 1 : 1; P.daily.last = t;
    P.daily.best = Math.max(P.daily.best || 0, P.daily.streak);
  }
  checkAch();
  Sync.save(P, true);
  screen = 'home'; render();
  welcome();
}
function welcome() {
  const d = document.createElement('div'); d.className = 'sheet';
  const back = P.stats.games > 0;
  d.innerHTML = `<div style="text-align:center"><div>${heroTiles()}</div><h1>Hola, ${esc(P.name)}</h1><p class="lead">${back ? `Rango: <b>${esc(rankOf(P.xp).name)}</b>. Victorias: ${P.stats.wins}. Días seguidos: ${P.daily.streak}.` : 'Empieza por la Fase 1 del programa de certificación. Durante la partida, el botón <b>?</b> te muestra la mejor jugada y por qué.'}</p>
    <div class="stack-gap"><button class="btn" data-play style="width:100%;font-size:24px;padding:18px">${P.current ? 'Continuar la partida' : 'Jugar ahora'}</button>
    <button class="btn ghost" data-close style="width:100%">Ir al menú</button></div></div>`;
  document.body.appendChild(d);
  d.querySelector('[data-close]').onclick = () => d.remove();
  d.querySelector('[data-play]').onclick = () => { d.remove(); P.current ? resumeMatch() : startCareer(); };
  snd('good');
}

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act;
  if (a === 'quick') { $('#lmail').value = b.dataset.mail; LOGIN.mail = b.dataset.mail; $('#lpin').focus(); }
  else if (a === 'tab') { screen = b.dataset.tab; render(); scrollTo(0, 0); }
  else if (a === 'ui') setUi(b.dataset.v);
  else if (a === 'rename') renameSheet();
  else if (a === 'set') { const k = b.dataset.k; P.settings[k] = +b.dataset.v; Sync.save(P); render(); }
  else if (a === 'toggle') { const k = b.dataset.k; P.settings[k] = !P.settings[k]; if (k === 'music' && P.settings.music) { P.settings.mute = false; audio(); } applyVolume(); Sync.save(P); render(); }
  else if (a === 'logout') { if (G) saveCurrent(); P = null; G = null; LS.set('dpro_last', null); LOGIN = { mode: 'start', name: '', mail: '' }; Sync.signOut(); render(); }
  else if (a === 'lmode') { LOGIN.name = $('#lname')?.value || LOGIN.name; LOGIN.mail = $('#lmail')?.value || LOGIN.mail; LOGIN.mode = b.dataset.v; render(); if (LOGIN.mode !== 'start') setTimeout(() => (LOGIN.mode === 'new' ? $('#lname') : $('#lmail'))?.focus(), 50); }
  else if (a === 'tonew') toNewLogin();
  else if (a === 'install') { if (deferredInstall) { deferredInstall.prompt(); deferredInstall.userChoice.finally(() => { deferredInstall = null; render(); }); } }
  else if (a === 'mute') { P.settings.mute = !P.settings.mute; applyVolume(); Sync.save(P); b.innerHTML = speakerSVG(); toast(P.settings.mute ? 'Sonido desactivado' : 'Sonido activado', 'info', 1600); if (screen === 'ajustes') render(); }
  else if (a === 'rating') showRatingInfo();
  else if (a === 'seth') { P.settings.hl = b.dataset.v; Sync.save(P); render(); }
  else if (a === 'lesson') { LV = { i: +b.dataset.i, step: 0 }; screen = 'leccion'; render(); scrollTo(0, 0); }
  else if (a === 'lnext') { LV.step++; LV.ans = undefined; render(); }
  else if (a === 'lprev') { if (LV.step > 0) { LV.step--; LV.ans = undefined; render(); } }
  else if (a === 'qans') { LV.ans = +b.dataset.i; const q = LESSONS[LV.i].quiz; snd(LV.ans === q.ans ? 'good' : 'bad'); render(); }
  else if (a === 'lfinish') { P.lessons = P.lessons || {}; P.lessons[LV.i] = Date.now(); P.xp += 20; Sync.save(P); toast('Lección completada · +20 XP', 'good'); screen = 'aprender'; render(); }
  else if (a === 'career') startCareer();
  else if (a === 'free') startFree();
  else if (a === 'quit') quitApp();
  else if (a === 'resume') resumeMatch();
  else if (a === 'abandon') { confirmSheet('¿Abandonar la partida?', 'Se cuenta como partida perdida y podrás empezar otra.', 'Abandonar', () => abandonMatch()); }
  else if (a === 'gmenu') { gameMenu(); }
  else if (a === 'pausegame') pauseGame();
  else if (a === 'exit') { G = null; screen = 'home'; render(); toast('Tu partida quedó guardada. Puedes continuarla desde el menú.', 'info'); }
  else if (a === 'tile') tapTile(+b.dataset.i);
  else if (a === 'side') { const t = G.st.hands[0][G.sel]; const mv = E.legal(G.st, 0).find(m => m.t === t && m.side === b.dataset.side); if (mv) doMove(mv); }
  else if (a === 'unsel') { G.sel = null; drawHand(); }
  else if (a === 'hint') openHint();
  else if (a === 'pass') { const st = G?.st; if (!st || st.turn !== 0 || G.moving || G.pause) return; if (E.legal(st, 0).length) { toast('Tienes ficha para jugar: en el dominó solo se pasa cuando no llevas.', 'info', 3500); return; } doMove(null); }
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
addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { applyZoom(); if (screen === 'game' && G) drawBoard(false); if (screen === 'replay' && RP) drawReplay(); }, 150); });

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
if ('serviceWorker' in navigator && !window.claude && location.protocol === 'https:') {
  const hadSW = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
    reg.update();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update(); });
  }).catch(() => { });
  // Cuando se instala una versión nueva, recarga una vez (la partida en curso queda guardada)
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadSW && !reloaded) { reloaded = true; if (G) saveCurrent(); location.reload(); } });
}
// ---------------- Botón «Atrás» del teléfono ----------------
// Atrás nunca cierra la sesión ni pierde la partida: primero cierra avisos, luego vuelve a Inicio
// (guardando la partida) y, ya en Inicio, pide pulsarlo otra vez para salir.
let backExitTimer = null;
function ensureGuard() { if (!history.state || !history.state.g) history.pushState({ g: 1 }, ''); }
addEventListener('popstate', () => {
  clearTimeout(backExitTimer);
  if (window.speechSynthesis) speechSynthesis.cancel();
  const sheets = [...document.querySelectorAll('.sheet')];
  if (screen === 'game' && G) {
    if (!G.ended) { G.hold = true; saveCurrent(); }
    sheets.forEach(x => x.remove());
    G = null; screen = 'home'; render();
    toast(P && P.current ? 'Partida guardada. Para seguirla pulsa «Continuar».' : 'Has vuelto a Inicio.', 'info', 3000);
  } else if (sheets.length) {
    sheets[sheets.length - 1].remove();
  } else if (screen === 'replay' || (P && screen !== 'home')) {
    if (RP) { clearInterval(RP.timer); RP = null; }
    screen = 'home'; render();
  } else if (!P && LOGIN.mode !== 'start') {
    LOGIN.mode = 'start'; render();
  } else {
    // Ya en la pantalla principal: un segundo «Atrás» sale de la app
    toast('Pulsa «Atrás» otra vez para salir. Todo queda guardado.', 'info', 2500);
    backExitTimer = setTimeout(ensureGuard, 2500);
    return;
  }
  ensureGuard();
});
(async function boot() {
  ensureGuard();
  // Pide al navegador que no borre nunca los datos guardados (la sesión y el progreso)
  try { navigator.storage?.persist?.(); } catch { }
  render();
  // Entrada rápida con el último perfil local mientras conecta la nube
  const lastLocal = LS.get('dpro_last');
  const lu = ((LS.get('dpro_profiles') || {})[lastLocal] || {}).updated || 0;
  if (lastLocal) await login(lastLocal, '');
  await (Sync.initP = Sync.init());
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
  if (isLegacy(P) && Sync.auth && !LS.get('dpro_pin_asked')) setTimeout(legacyPrompt, 1500);
})();
function toNewLogin() { if (G) saveCurrent(); LOGIN = { mode: 'new', name: P ? P.name : '', mail: P && isLegacy(P) ? P.email : '' }; P = null; G = null; render(); }
function legacyPrompt() {
  if (!P || !isLegacy(P)) return;
  if (document.querySelector('.sheet') || G) { setTimeout(legacyPrompt, 2000); return; }
  LS.set('dpro_pin_asked', 1);
  const sh = document.createElement('div'); sh.className = 'sheet';
  sh.innerHTML = `<div style="text-align:center"><h2>Nueva forma de entrar</h2>
    <p class="lead">Ya no hace falta abrir enlaces en el correo. Ahora entras con tu <b>correo</b> y un <b>PIN de 4 números</b>, en el teléfono y en la PC.</p>
    <p class="lead">Elige tu PIN una sola vez y tu progreso actual (partidas, fases, medallas y rango) pasa con él.</p>
    <div class="stack-gap"><button class="btn" data-k="go" style="width:100%">Elegir mi PIN ahora</button><button class="btn sec" data-k="have" style="width:100%">Ya elegí mi PIN en otro aparato</button><button class="btn ghost" data-k="later" style="width:100%">Más tarde (está en Ajustes)</button></div></div>`;
  document.body.appendChild(sh);
  sh.addEventListener('click', e => { const k = e.target.closest('[data-k]')?.dataset.k; if (!k) return; sh.remove(); if (k === 'go') toNewLogin(); if (k === 'have') { toNewLogin(); LOGIN.mode = 'in'; render(); } });
}
}
