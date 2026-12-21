/* Motor de dominó por parejas (doble seis). Sin dependencias.
   Asientos: 0 = Tú (sur), 1 = Este (rival, a tu derecha), 2 = Norte (compañero), 3 = Oeste (rival).
   Equipos: 0 y 2 (equipo 0) contra 1 y 3 (equipo 1). El turno pasa a la derecha: 0 → 1 → 2 → 3. */
(function (G) {
  'use strict';
  const TILES = [];
  for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) TILES.push([a, b]);
  const pips = t => t[0] + t[1];
  const isD = t => t[0] === t[1];
  const kid = t => (t[0] <= t[1] ? t[0] * 7 + t[1] : t[1] * 7 + t[0]);
  const has = (t, v) => t[0] === v || t[1] === v;
  const sumHand = h => h.reduce((s, t) => s + pips(t), 0);

  function shuffle(a, r) {
    r = r || Math.random;
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const x = a[i]; a[i] = a[j]; a[j] = x; }
    return a;
  }

  // Nueva mano. starter: quién sale (null = el que tenga el doble seis, primera mano).
  function deal(starter, opts) {
    opts = opts || {};
    const d = shuffle(TILES.map(t => t.slice()), opts.rng);
    const hands = [0, 1, 2, 3].map(i => d.slice(i * 7, i * 7 + 7));
    let turn = starter, must66 = false;
    if (starter === null || starter === undefined) {
      turn = hands.findIndex(h => h.some(t => t[0] === 6 && t[1] === 6));
      must66 = true;
    }
    return fromHands(hands, turn, must66, opts.capicua !== false);
  }

  function fromHands(hands, turn, must66, capicua) {
    return {
      hands: hands.map(h => h.map(t => t.slice())),
      initial: hands.map(h => h.map(t => t.slice())),
      starter: turn, must66: !!must66, capicuaBonus: capicua !== false,
      L: null, R: null, chain: [], moves: [], turn, passes: 0,
      voids: [0, 1, 2, 3].map(() => [false, false, false, false, false, false, false]),
      gone: new Array(28).fill(false), cnt: [0, 0, 0, 0, 0, 0, 0],
      over: false, result: null
    };
  }

  // Copia ligera para simulación (sin cadena ni historial).
  function clone(s, sim) {
    return {
      hands: s.hands.map(h => h.slice()), initial: sim ? null : s.initial, starter: s.starter,
      must66: s.must66, capicuaBonus: s.capicuaBonus, L: s.L, R: s.R,
      chain: sim ? null : s.chain.slice(), moves: sim ? null : s.moves.slice(),
      turn: s.turn, passes: s.passes, voids: s.voids.map(v => v.slice()),
      gone: s.gone.slice(), cnt: s.cnt.slice(), over: s.over, result: s.result
    };
  }

  function legal(s, p) {
    if (p === undefined) p = s.turn;
    const h = s.hands[p], out = [];
    if (s.L === null) {
      for (const t of h) {
        if (s.must66 && !(t[0] === 6 && t[1] === 6)) continue;
        out.push({ t, side: 'C' });
      }
      return out;
    }
    for (const t of h) {
      const l = has(t, s.L), r = has(t, s.R);
      if (l) out.push({ t, side: 'L' });
      if (r && !(l && s.L === s.R)) out.push({ t, side: 'R' });
    }
    return out;
  }

  function canPlay(s, p) {
    if (s.L === null) return true;
    for (const t of s.hands[p]) if (has(t, s.L) || has(t, s.R)) return true;
    return false;
  }

  // Extremos que quedan tras una jugada.
  function endsAfter(s, mv) {
    const t = mv.t;
    if (mv.side === 'C') return [t[0], t[1]];
    if (mv.side === 'L') return [t[0] === s.L ? t[1] : t[0], s.R];
    return [s.L, t[0] === s.R ? t[1] : t[0]];
  }

  function play(s, mv) {
    const p = s.turn;
    if (s.over) return s;
    if (!mv || mv.pass) {
      if (s.L !== null) { s.voids[p][s.L] = true; s.voids[p][s.R] = true; }
      s.passes++;
      if (s.moves) s.moves.push({ p, pass: true, L: s.L, R: s.R });
      if (s.passes >= 4) finishTranque(s);
      else s.turn = (p + 1) % 4;
      return s;
    }
    const t = mv.t, h = s.hands[p];
    const i = h.findIndex(x => (x[0] === t[0] && x[1] === t[1]) || (x[0] === t[1] && x[1] === t[0]));
    if (i < 0) throw new Error('Ficha no está en la mano');
    h.splice(i, 1);
    const oL = s.L, oR = s.R;
    const [nL, nR] = endsAfter(s, mv);
    if (s.chain) {
      const match = mv.side === 'C' ? null : (mv.side === 'L' ? oL : oR);
      const open = mv.side === 'C' ? null : (mv.side === 'L' ? nL : nR);
      s.chain.push({ t: t.slice(), side: mv.side, p, match, open });
    }
    if (s.moves) s.moves.push({ p, t: t.slice(), side: mv.side });
    s.L = nL; s.R = nR; s.must66 = false;
    s.gone[kid(t)] = true; s.cnt[t[0]]++; if (t[1] !== t[0]) s.cnt[t[1]]++;
    s.passes = 0;
    if (h.length === 0) {
      const capicua = oL !== null && oL !== oR && ((t[0] === oL && t[1] === oR) || (t[1] === oL && t[0] === oR));
      let pts = 0;
      for (const hh of s.hands) pts += sumHand(hh);
      if (capicua && s.capicuaBonus) pts += 25;
      s.over = true;
      s.result = { type: 'domino', winner: p, team: p % 2, points: pts, capicua };
      return s;
    }
    s.turn = (p + 1) % 4;
    // Si nadie puede jugar, el tranque se resuelve con los pases naturales.
    return s;
  }

  function finishTranque(s) {
    const sums = s.hands.map(sumHand);
    const min = Math.min.apply(null, sums);
    const who = [0, 1, 2, 3].filter(i => sums[i] === min);
    const teams = new Set(who.map(i => i % 2));
    const total = sums.reduce((a, b) => a + b, 0);
    s.over = true;
    if (teams.size > 1) s.result = { type: 'tranque', winner: null, team: null, points: 0, sums };
    else s.result = { type: 'tranque', winner: who[0], team: who[0] % 2, points: total, sums };
  }

  // ---------- Heurística (nivel avanzado y simulaciones) ----------
  function hScore(s, p, mv) {
    const t = mv.t, h = s.hands[p];
    const [nL, nR] = endsAfter(s, mv);
    let sc = pips(t) * 0.9;
    if (isD(t)) sc += 5;
    let mine = 0, suitL = 0, suitR = 0;
    for (const r of h) {
      if (r === t || (r[0] === t[0] && r[1] === t[1])) continue;
      if (has(r, nL) || has(r, nR)) mine++;
      if (has(r, nL)) suitL++;
      if (has(r, nR)) suitR++;
    }
    sc += mine * 2.5 + Math.max(suitL, suitR) * 1.2;
    const nx = (p + 1) % 4, pr = (p + 2) % 4, pv = (p + 3) % 4;
    const vn = s.voids[nx];
    if (vn[nL] && vn[nR]) sc += 14; else if (vn[nL] || vn[nR]) sc += 4;
    const vp = s.voids[pv];
    if (vp[nL] && vp[nR]) sc += 5;
    const vpa = s.voids[pr];
    if (vpa[nL] && vpa[nR]) sc -= 7; else if (vpa[nL] || vpa[nR]) sc -= 2;
    return sc;
  }

  function pickHeur(s, p, noise, r) {
    const ms = legal(s, p);
    if (!ms.length) return null;
    r = r || Math.random;
    let best = null, bv = -1e9;
    for (const m of ms) {
      const v = hScore(s, p, m) + (noise ? r() * noise : 0);
      if (v > bv) { bv = v; best = m; }
    }
    return best;
  }

  function rollout(s, r) {
    let guard = 200;
    while (!s.over && guard--) {
      const m = pickHeur(s, s.turn, 3, r);
      play(s, m);
    }
    return s;
  }

  // Reparte fichas desconocidas respetando cantidades y los números a los que cada jugador pasó.
  function determinize(s, me, r) {
    r = r || Math.random;
    const mine = new Set(s.hands[me].map(kid));
    const unknown = TILES.filter(t => !s.gone[kid(t)] && !mine.has(kid(t)));
    const others = [0, 1, 2, 3].filter(q => q !== me);
    const need = others.map(q => s.hands[q].length);
    for (let tries = 0; tries < 40; tries++) {
      const u = shuffle(unknown.slice(), r);
      const elig = u.map(t => others.map((q, i) => !(s.voids[q][t[0]] || s.voids[q][t[1]])));
      const order = u.map((t, i) => i).sort((a, b) => elig[a].filter(Boolean).length - elig[b].filter(Boolean).length);
      const cap = need.slice(), res = others.map(() => []);
      let ok = true;
      for (const i of order) {
        const opts = [];
        for (let k = 0; k < others.length; k++) if (elig[i][k] && cap[k] > 0) opts.push(k);
        if (!opts.length) { ok = false; break; }
        // pesa por capacidad restante
        let tot = 0; for (const k of opts) tot += cap[k];
        let x = r() * tot, pick = opts[0];
        for (const k of opts) { x -= cap[k]; if (x <= 0) { pick = k; break; } }
        res[pick].push(u[i]); cap[pick]--;
      }
      if (ok) {
        const d = clone(s, true);
        others.forEach((q, k) => { d.hands[q] = res[k]; });
        return d;
      }
    }
    // Sin solución exacta: reparto ignorando los pases.
    const u = shuffle(unknown.slice(), r), d = clone(s, true);
    let o = 0;
    others.forEach((q, k) => { d.hands[q] = u.slice(o, o + need[k]); o += need[k]; });
    return d;
  }

  // Monte Carlo: valora cada jugada legal del jugador `me`.
  function analyze(s, me, samples, r) {
    r = r || Math.random;
    const ms = legal(s, me);
    const team = me % 2;
    const stats = ms.map(m => ({ mv: m, sum: 0, wins: 0, loss: 0, n: 0, nextPass: 0, partnerPass: 0, ends: endsAfter(s, m) }));
    if (ms.length === 0) return stats;
    for (let k = 0; k < samples; k++) {
      const det = determinize(s, me, r);
      for (const st of stats) {
        const sim = clone(det, true);
        play(sim, st.mv);
        if (!sim.over) {
          if (!canPlay(sim, (me + 1) % 4)) st.nextPass++;
          if (!canPlay(sim, (me + 2) % 4)) st.partnerPass++;
        }
        rollout(sim, r);
        const res = sim.result;
        let v = 0;
        if (res && res.team === team) { v = res.points + 30; st.wins++; }
        else if (res && res.team !== null) { v = -res.points - 30; st.loss++; }
        st.sum += v; st.n++;
      }
    }
    for (const st of stats) {
      st.value = st.n ? st.sum / st.n : 0;
      st.winRate = st.n ? st.wins / st.n : 0;
      st.nextPassP = st.n ? st.nextPass / st.n : 0;
      st.partnerPassP = st.n ? st.partnerPass / st.n : 0;
    }
    stats.sort((a, b) => b.value - a.value);
    return stats;
  }

  // Jugada de un bot según nivel 0..4
  function botMove(s, lvl, r) {
    r = r || Math.random;
    const p = s.turn, ms = legal(s, p);
    if (!ms.length) return null;
    if (ms.length === 1) return ms[0];
    if (lvl <= 0) {
      if (r() < 0.3) return ms.slice().sort((a, b) => pips(b.t) - pips(a.t))[0];
      return ms[Math.floor(r() * ms.length)];
    }
    if (lvl === 1) {
      return ms.slice().sort((a, b) => (pips(b.t) + (isD(b.t) ? 2 : 0)) - (pips(a.t) + (isD(a.t) ? 2 : 0)) || r() - 0.5)[0];
    }
    if (lvl === 2) return pickHeur(s, p, 1.5, r);
    const a = analyze(s, p, lvl === 3 ? 60 : 200, r);
    return a[0].mv;
  }

  G.DE = { TILES, pips, isD, kid, has, sumHand, shuffle, deal, fromHands, clone, legal, canPlay, endsAfter, play, hScore, analyze, botMove, determinize };
})(typeof window !== 'undefined' ? window : globalThis);
