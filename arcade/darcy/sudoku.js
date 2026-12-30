// Sudoku. One set of reasoning rules makes the puzzles and gives the hints, so a hint can always be explained.
(function (root) {
  'use strict';
  const F = root.Folder, bits = F.bits, low = F.low, ALL = 511;
  const units = [], of = Array.from({ length: 81 }, () => []), peers = [];
  for (let k = 0; k < 9; k++) units.push(Array.from({ length: 9 }, (_, i) => k * 9 + i));
  for (let k = 0; k < 9; k++) units.push(Array.from({ length: 9 }, (_, i) => i * 9 + k));
  for (let k = 0; k < 9; k++) units.push(Array.from({ length: 9 }, (_, i) => (k / 3 | 0) * 27 + (i / 3 | 0) * 9 + k % 3 * 3 + i % 3));
  units.forEach((u, n) => u.forEach(c => of[c].push(n)));
  for (let c = 0; c < 81; c++) peers.push([...new Set(of[c].flatMap(n => units[n]))].filter(x => x !== c));
  const BOXFIRST = [18, 19, 20, 21, 22, 23, 24, 25, 26, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17];

  function marks(v) { return v.map((d, c) => d ? 0 : peers[c].reduce((m, p) => v[p] ? m & ~(1 << v[p] - 1) : m, ALL)); }
  function put(v, m, c, d) { v[c] = d; m[c] = 0; const b = ~(1 << d - 1); for (const p of peers[c]) m[p] &= b; }

  // A number with one place left in a box, row or column; or a square with one number left.
  function single(m, naked) {
    for (const n of BOXFIRST) {
      let once = 0, twice = 0; for (const c of units[n]) { twice |= once & m[c]; once |= m[c]; }
      once &= ~twice; if (once) { const d = low(once), c = units[n].find(c => m[c] >> d & 1); return { c, d: d + 1, unit: n }; }
    }
    if (naked) for (let c = 0; c < 81; c++) if (bits[m[c]] === 1) return { c, d: low(m[c]) + 1, unit: -1 };
    return null;
  }
  // Rules that only rule numbers out: {rule, unit, cells, set (mask), out: [[cell, mask]]}
  const outs = (m, cells, mask) => cells.filter(c => m[c] & mask).map(c => [c, m[c] & mask]);
  function strike(m) {
    for (let n = 0; n < 27; n++) for (let d = 0; d < 9; d++) {
      const at = units[n].filter(c => m[c] >> d & 1); if (at.length < 2 || at.length > 3) continue;
      for (const o of of[at[0]]) if (o !== n && (n > 17 || o > 17) && at.every(c => of[c].includes(o))) {
        const out = outs(m, units[o].filter(c => !at.includes(c)), 1 << d);
        if (out.length) return { rule: 'line', unit: n, other: o, cells: at, set: 1 << d, out };
      }
    }
    for (const size of [2, 3]) for (let n = 0; n < 27; n++) {
      const free = units[n].filter(c => m[c]); if (free.length <= size) continue;
      const small = free.filter(c => bits[m[c]] <= size);
      for (let i = 0; i < small.length; i++) for (let j = i + 1; j < small.length; j++) for (let k = size === 2 ? j : j + 1; k < (size === 2 ? j + 1 : small.length); k++) {
        const cells = size === 2 ? [small[i], small[j]] : [small[i], small[j], small[k]], set = cells.reduce((s, c) => s | m[c], 0);
        if (bits[set] !== size) continue;
        const out = outs(m, free.filter(c => !cells.includes(c)), set); if (out.length) return { rule: 'set', unit: n, cells, set, out };
      }
      if (size === 2) for (let a = 0; a < 9; a++) for (let b = a + 1; b < 9; b++) {
        const set = 1 << a | 1 << b, cells = free.filter(c => m[c] & set);
        if (cells.length !== 2 || !(cells.some(c => m[c] >> a & 1) && cells.some(c => m[c] >> b & 1))) continue;
        const out = outs(m, cells, ALL & ~set); if (out.length) return { rule: 'pair', unit: n, cells, set, out };
      }
    }
    return null;
  }
  const strikeOut = (m, e) => { for (const [c, b] of e.out) m[c] &= ~b; };
  // Is a rule still sound if some of the steps before it are left away?
  function holds(m, e) {
    if (e.rule === 'set') return e.cells.every(c => !(m[c] & ~e.set));
    return units[e.unit].every(c => e.cells.includes(c) || !(m[c] & e.set));
  }

  // power 0: one place left; 1: also one number left; 2: also the rules that rule out.
  function solve(given, power) {
    const v = given.slice(), m = marks(v); let hard = 0;
    for (;;) {
      const s = single(m, power > 0); if (s) { put(v, m, s.c, s.d); continue; }
      if (v.every(d => d)) return { v, hard };
      const e = power > 1 && strike(m); if (!e) return null;
      hard++; strikeOut(m, e);
    }
  }

  function full(R) {
    const v = Array(81).fill(0), m = Array(81).fill(ALL);
    const go = () => {
      let best = -1, n = 10; for (let c = 0; c < 81; c++) if (!v[c]) { const k = bits[m[c]]; if (k < n) { n = k; best = c; } }
      if (best < 0) return true; if (!n) return false;
      for (const d of R.mix([1, 2, 3, 4, 5, 6, 7, 8, 9])) if (m[best] >> d - 1 & 1) {
        const old = m.slice(); put(v, m, best, d); if (go()) return true; v[best] = 0; for (let i = 0; i < 81; i++) m[i] = old[i];
      }
      return false;
    };
    go(); return v;
  }
  function* make(seed, level) {
    const R = F.random(seed), least = [37, 30, 23][level]; let best = null;
    for (let tries = 0; tries < 25; tries++) {
      const sol = full(R), g = sol.slice(); let left = 81; yield;
      for (const c of R.mix(Array.from({ length: 41 }, (_, i) => i))) {
        const o = 80 - c, n = c === o ? 1 : 2; if (left - n < least) continue;
        const a = g[c], b = g[o]; g[c] = g[o] = 0;
        if (solve(g, level)) left -= n; else { g[c] = a; g[o] = b; }
        yield;
      }
      const hard = solve(g, level).hard, p = { kind: 'sudoku', level, w: 9, h: 9, given: g, solution: sol, hard };
      if (level < 2 || hard > 1) return p;           // the hard one must need more than plain looking
      if (!best || hard > best.hard) best = p;
    }
    return best;
  }

  // The next step from what stands there (all of it right): the square, the number, and the steps before that are really needed.
  function hint(v) {
    const start = marks(v), m = start.slice(); let steps = [], s;
    while (!(s = single(m, true))) { const e = strike(m); if (!e) return null; steps.push(e); strikeOut(m, e); }
    const replay = l => { const m = start.slice(); for (const e of l) { if (!holds(m, e)) return null; strikeOut(m, e); } 
      for (const n of of[s.c].slice().reverse()) if (units[n].every(c => c === s.c || !(m[c] >> s.d - 1 & 1))) return { c: s.c, d: s.d, unit: n };
      return m[s.c] === 1 << s.d - 1 ? { c: s.c, d: s.d, unit: -1 } : null; };
    for (let i = steps.length - 1; i >= 0; i--) { const l = steps.filter((_, j) => j !== i); if (replay(l)) steps = l; }
    return Object.assign(replay(steps), { steps });
  }
  F.sudoku = { make, solve, hint, units, peers };
})(typeof window !== 'undefined' ? window : globalThis);
