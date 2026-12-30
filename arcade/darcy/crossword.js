// Crosswords are written by hand in crosswords.js. Here they are put on their grid, numbered, and looked over: a broken one is left out and never shown.
(function (root) {
  'use strict';
  const F = root.Folder;
  function build(q) {
    const [w, h] = q.size, letters = Array(w * h).fill(''), start = {}, words = [];
    for (const o of q.words) {
      const a = String(o.a).toUpperCase(), step = o.d === 'a' ? 1 : w; if (!/^[A-Z]{2,}$/.test(a) || !/^[ad]$/.test(o.d) || !o.c) throw new Error('word ' + o.a);
      if (!(o.x >= 0 && o.y >= 0) || o.x + (o.d === 'a' ? a.length : 1) > w || o.y + (o.d === 'd' ? a.length : 1) > h) throw new Error('outside: ' + a);
      const cells = [...a].map((_, i) => o.y * w + o.x + i * step);
      cells.forEach((c, i) => { if (letters[c] && letters[c] !== a[i]) throw new Error('crossing: ' + a); letters[c] = a[i]; });
      words.push({ a, d: o.d, clue: o.c, cells, teaches: !!o.teaches, returns: o.returns }); start[cells[0]] = 0;
    }
    let n = 0; for (let c = 0; c < w * h; c++) if (c in start) start[c] = ++n;
    words.forEach(o => o.n = start[o.cells[0]]); words.sort((a, b) => a.d === b.d ? a.n - b.n : a.d < b.d ? -1 : 1);
    return { kind: 'crossword', id: q.id, title: q.title || '', note: q.note || '', w, h, letters, start, words };
  }
  function good(list) { const l = []; for (const q of Array.isArray(list) ? list : []) { try { build(q); l.push(q); } catch (e) { console.warn('crossword ' + (q && q.id) + ' left out: ' + e.message); } } return l; }
  F.crossword = { build, good };
})(typeof window !== 'undefined' ? window : globalThis);
