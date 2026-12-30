// Kakuro. A layout, numbers in it, and then the numbers are changed where the reasoning gets stuck until it goes through to the end.
(function (root) {
  'use strict';
  const F = root.Folder, bits = F.bits, low = F.low, ALL = 511;
  const ways = {}; // ways[length][sum] = masks of different digits
  for (let m = 1; m < 512; m++) { let s = 0; for (let d = 0; d < 9; d++) if (m >> d & 1) s += d + 1; ((ways[bits[m]] = ways[bits[m]] || {})[s] = ways[bits[m]][s] || []).push(m); }

  // grid: w*h, 1 = white. Row 0 and column 0 are always dark (they carry the sums).
  function runsOf(white, w, h) {
    const runs = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = y * w + x; if (white[c]) continue;
      for (const [dir, step, end] of [['a', 1, w - x], ['d', w, h - y]]) { const cells = []; for (let k = 1; k < end && white[c + k * step]; k++) cells.push(c + k * step); if (cells.length) runs.push({ dir, at: c, cells }); }
    }
    return runs;
  }
  function layout(R, size, longest) {
    const w = size + 1, n = w * w;
    for (let tries = 0; tries < 400; tries++) {
      const white = Array(n).fill(0); for (let y = 1; y < w; y++) for (let x = 1; x < w; x++) white[y * w + x] = 1;
      const twin = c => (w - (c / w | 0)) * w + (w - c % w);
      let fails = 0, extra = R.int(3);
      while (fails < 40) {
        const long = runsOf(white, w, w).filter(r => r.cells.length > longest); if (!long.length && extra-- <= 0) break;
        const c = long.length ? R.pick(R.pick(long).cells) : R.pick(white.map((q, i) => q ? i : 0).filter(Boolean)), t = twin(c);
        white[c] = white[t] = 0;
        if (runsOf(white, w, w).some(r => r.cells.length < 2)) { white[c] = white[t] = 1; fails++; }
      }
      const runs = runsOf(white, w, w), all = white.map((q, i) => q ? i : -1).filter(i => i >= 0);
      if (runs.some(r => r.cells.length > longest || r.cells.length < 2) || all.length < size * size * .55) continue;
      const seen = new Set([all[0]]), todo = [all[0]]; while (todo.length) { const c = todo.pop(); for (const d of [1, -1, w, -w]) if (white[c + d] && !seen.has(c + d)) { seen.add(c + d); todo.push(c + d); } }
      if (seen.size === all.length) return { w, h: w, white, runs, all };
    }
    throw new Error('no layout');
  }

  // What one run by itself allows in each of its squares. simple: only by which digits can make the sum; else every arrangement is thought through.
  const memo = new Int8Array(512);
  function look(run, m, simple) {
    const n = run.cells.length, allow = Array(n).fill(0);
    for (const way of ways[n][run.sum] || []) {
      let cover = 0, ok = true; for (const c of run.cells) { const k = m[c] & way; if (!k) { ok = false; break; } cover |= k; }
      if (!ok || cover !== way) continue;
      if (simple) {
        // digits that stand already are used up for the other squares
        let used = 0; for (const c of run.cells) if (bits[m[c]] === 1) used |= m[c];
        run.cells.forEach((c, i) => { allow[i] |= bits[m[c]] === 1 ? m[c] : m[c] & way & ~used; }); continue;
      }
      memo.fill(0);
      const go = rest => {
        if (!rest) return true; if (memo[rest]) return memo[rest] > 0;
        const i = n - bits[rest]; let any = false;
        for (let k = m[run.cells[i]] & rest; k; k &= k - 1) { const b = k & -k; if (go(rest ^ b)) { allow[i] |= b; any = true; } }
        memo[rest] = any ? 1 : -1; return any;
      };
      go(way);
    }
    return allow;
  }
  function reason(runs, m, simple, of) {
    // only runs with a changed square are looked at again
    of = of || runs.reduce((o, r) => { r.cells.forEach(c => (o[c] = o[c] || []).push(r)); return o; }, []);
    const todo = runs.slice().sort((a, b) => a.cells.length - b.cells.length), waits = new Set(todo);
    while (todo.length) {
      const r = todo.shift(); waits.delete(r); const a = look(r, m, simple);
      for (let i = 0; i < a.length; i++) { const c = r.cells[i]; if (a[i] !== m[c]) { if (!a[i]) return m.fill(0); m[c] = a[i]; for (const o of of[c]) if (!waits.has(o) && (o !== r || simple)) { waits.add(o); todo.push(o); } } }
    }
    return m;
  }
  const start = (n, all, v) => { const m = Array(n).fill(0); for (const c of all) m[c] = v && v[c] ? 1 << v[c] - 1 : ALL; return m; };
  function solve(p, simple) { const m = reason(p.runs, start(p.w * p.h, p.all), simple); return p.all.every(c => bits[m[c]] === 1) ? m.map(b => b ? low(b) + 1 : 0) : null; }

  function* make(seed, level) {
    const R = F.random(seed), size = [5, 7, 8][level], longest = [4, 5, 6][level], simple = level === 0;
    for (;;) {
      const L = layout(R, size, longest), of = Array.from({ length: L.w * L.h }, () => []); L.runs.forEach(r => r.cells.forEach(c => of[c].push(r))); yield;
      const v = Array(L.w * L.h).fill(0), free = c => { let used = 0; for (const r of of[c]) for (const o of r.cells) if (o !== c && v[o]) used |= 1 << v[o] - 1; return [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(d => !(used >> d - 1 & 1)); };
      const fill = i => { if (i === L.all.length) return true; const c = L.all[i]; for (const d of R.mix(free(c))) { v[c] = d; if (fill(i + 1)) return true; } v[c] = 0; return false; };
      if (!fill(0)) continue;
      const stuck = () => { for (const r of L.runs) r.sum = r.cells.reduce((s, c) => s + v[c], 0); const m = reason(L.runs, start(L.w * L.h, L.all), simple, of); return L.all.filter(c => bits[m[c]] !== 1); };
      let now = stuck(), idle = 0; yield;
      while (now.length && idle++ < 70) {
        const old = v.slice(), changes = 1 + R.int(2);
        for (let j = 0; j < changes; j++) { const c = R.pick(now), l = free(c).filter(d => d !== v[c]); if (l.length) v[c] = R.pick(l); }
        const next = stuck(); if (next.length <= now.length) { if (next.length < now.length) idle = 0; now = next; } else for (let i = 0; i < v.length; i++) v[i] = old[i];
        yield;
      }
      if (now.length) continue;
      stuck(); return { kind: 'kakuro', level, w: L.w, h: L.h, white: L.white, runs: L.runs, all: L.all, solution: v };
    }
  }

  // The next square from what stands there: which runs have to be looked at, in order, until one square is certain.
  function hint(p, v) {
    const begin = start(p.w * p.h, p.all, v), open = c => !v[c], done = m => p.all.find(c => open(c) && bits[m[c]] === 1);
    const see = (m, r) => { const a = look(r, m, false); let moved = false; r.cells.forEach((c, i) => { if (a[i] !== m[c]) { m[c] = a[i]; moved = true; } }); return moved; };
    if (!p.all.some(open)) return null;
    // the kindest first: a square that its own two runs settle, seen alone
    for (const simple of [true, false]) for (const c of p.all) if (open(c)) {
      const rs = p.runs.filter(r => r.cells.includes(c)), one = rs.map(r => look(r, begin, simple)[r.cells.indexOf(c)]);
      for (let i = 0; i < 2; i++) if (bits[one[i]] === 1) return { c, d: low(one[i]) + 1, first: [], runs: [rs[i]], sets: [one[i]] };
      if (bits[one[0] & one[1]] === 1) return { c, d: low(one[0] & one[1]) + 1, first: [], runs: rs, sets: one };
    }
    const m = begin.slice(); let steps = [], c;
    const order = p.runs.slice().sort((a, b) => ways[a.cells.length][a.sum].length - ways[b.cells.length][b.sum].length);
    for (let moved = true; moved && (c = done(m)) === undefined;) { moved = false; for (const r of order) if (see(m, r)) { moved = true; steps.push(r); if ((c = done(m)) !== undefined) break; } }
    if (c === undefined) return null;
    const play = l => { const m = begin.slice(); l.forEach(r => see(m, r)); return m; };
    for (let i = steps.length - 1; i >= 0; i--) { const l = steps.filter((_, j) => j !== i); if (bits[play(l)[c]] === 1) steps = l; }
    const end = play(steps); return { c, d: low(end[c]) + 1, first: steps.slice(0, -1), runs: [steps[steps.length - 1]], sets: [end[c]] };
  }
  F.kakuro = { make, solve, hint, ways, look };
})(typeof window !== 'undefined' ? window : globalThis);
