// Shared by all kinds: days, a random stream that is the same for the same day on every machine, and work in small slices.
(function (root) {
  'use strict';
  const F = root.Folder = root.Folder || {};
  F.hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return h >>> 0; };
  F.random = seed => {
    let a = F.hash(seed);
    const next = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const R = { next, int: n => Math.floor(next() * n), pick: l => l[Math.floor(next() * l.length)],
      mix: l => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; } };
    return R;
  };
  F.bits = new Uint8Array(1024); for (let i = 1; i < 1024; i++) F.bits[i] = F.bits[i >> 1] + (i & 1);
  F.low = m => 31 - Math.clz32(m & -m);

  // Days are plain 'YYYY-MM-DD' strings; the sums are done in UTC so that the clock change cannot skip or double a day.
  const two = n => (n < 10 ? '0' : '') + n;
  F.today = () => { const d = new Date(); return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()); };
  F.date = day => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(day || ''); if (!m) return null; const d = new Date(Date.UTC(+m[1], m[2] - 1, +m[3])); return d.toISOString().slice(0, 10) === day ? d : null; };
  F.shift = (day, n) => { const d = F.date(day); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  F.kindOf = day => ['sudoku', 'crossword', 'sudoku', 'logic', 'kakuro', 'crossword', 'logic'][F.date(day).getUTCDay()];

  // The generators are generator functions that yield now and then: run() does one in a go, slices() lets the page breathe in between.
  F.run = g => { let s; do s = g.next(); while (!s.done); return s.value; };
  F.slices = (g, done) => {
    let off = false;
    const go = () => { if (off) return; const t = performance.now(); let s; do s = g.next(); while (!s.done && performance.now() - t < 10); if (s.done) done(s.value); else setTimeout(go, 0); };
    go(); return () => { off = true; };
  };
  F.make = (kind, day, level) => F[kind].make('stacks ' + kind + ' ' + day + ' ' + level, level);
})(typeof window !== 'undefined' ? window : globalThis);
