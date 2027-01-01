// The folder itself: the slips of the last days, the sheet, what is written on it, and keeping it.
(function () {
  'use strict';
  const F = window.Folder, W = window.FolderWords, $ = s => document.querySelector(s), KEY = 'stacks.darcy', TOP = 2;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const put = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]);
  const board = $('#board'), say = t => { $('#say').textContent = t || ''; };

  // ---- keeping
  let kept = true, memory = null;
  // Everything begins in the middle: Blissa asked for that. Whoever finds a sheet too hard can take an easier one (easier(), below).
  const empty = () => ({ v: 2, level: { sudoku: 1, kakuro: 1, logic: 1 }, met: 0, days: {} });
  const sound = days => Object.fromEntries(Object.entries(days && typeof days === 'object' ? days : {}).filter(([k, r]) => F.date(k) && r && Object.hasOwn(W.kinds, r.kind) && ['v', 'p', 's'].every(a => Array.isArray(r[a]))));
  // Kept by the first version: a level nobody chose rises to the middle, and the crosswords, which are others now, begin with the first.
  function renew(o) {
    if (o.v === 1) {
      const l = Object.values(o.days); for (const k of ['kakuro', 'logic']) if (!o.level[k] && !l.some(r => r.kind === k && r.rated !== undefined)) o.level[k] = 1;
      for (const d in o.days) if (o.days[d].kind === 'crossword') delete o.days[d]; o.met = 0;
    }
    o.v = 2; return o;
  }
  function read() {
    if (!kept) return memory;
    try { const o = JSON.parse(localStorage.getItem(KEY)), e = empty(); if (!o || typeof o !== 'object') return e; return renew({ v: o.v, level: Object.assign(e.level, o.level), met: Math.max(0, o.met | 0), days: sound(o.days) }); }
    catch (x) { if (x instanceof SyntaxError) return empty(); kept = false; return memory = memory || empty(); }
  }
  // Read again before each writing, so that a second open page does not lose the other days.
  function store(change) { const o = read(); change(o); if (!kept) return; try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (x) { kept = false; memory = o; say(W.noStore); } }

  const list = F.crossword.good(window.CROSSWORDS), asked = new URLSearchParams(location.search).get('day');
  let today = F.date(asked) ? asked : F.today(), S = null, stop = null, pencil = false;
  const kindFor = day => { const k = F.kindOf(day); return k === 'crossword' && !list.length ? 'kakuro' : k; };
  const steps = {};   // undo and redo of the sheets leafed away from, as long as the page is open
  const level = n => Math.max(0, Math.min(TOP, n | 0));

  // ---- the slips
  const icons = {
    sudoku: '<path d="M2 2h16v16H2zM7.3 2v16M12.7 2v16M2 7.3h16M2 12.7h16"/>',
    crossword: '<path d="M2 2h16v16H2zM7.3 2v16M12.7 2v16M2 7.3h16M2 12.7h16"/><path class="f" d="M2 2h5.3v5.3H2zM12.7 7.3H18v5.4h-5.3zM7.3 12.7h5.4V18H7.3z"/>',
    kakuro: '<path d="M2 2h16v16H2zM2 2l16 16M10 2v0M2 10v0"/><path class="f" d="M2 2v16h16z"/>',
    logic: '<path d="M2 2h16v16H2zM10 2v16M2 10h16M4 4l4 4M8 4L4 8M12 12l4 4M16 12l-4 4"/><circle class="f" cx="14" cy="6" r="2"/><circle class="f" cx="6" cy="14" r="2"/>' };
  function slips() {
    const o = read(), ol = $('#days ol'), had = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.day : null; ol.replaceChildren();
    for (let i = 0; i < 8; i++) {
      const day = F.shift(today, -i), d = F.date(day), r = o.days[day], kind = r ? r.kind : kindFor(day), b = el('button', 'slip'), li = el('li'); b.type = 'button'; b.dataset.day = day;
      const svg = `<svg viewBox="0 0 20 20" aria-hidden="true">${icons[kind]}</svg>`; b.innerHTML = svg;
      const t = el('span', 't'); t.append(el('b', '', i ? W.weekdays[d.getUTCDay()] : W.today), el('small', '', W.months[d.getUTCMonth()] + ' ' + d.getUTCDate())); b.append(t);
      if (r && r.solved) { b.classList.add('done'); b.append(el('i', 'wax')); }
      b.setAttribute('aria-label', `${i ? '' : W.today + ', '}${W.weekdays[d.getUTCDay()]}, ${W.months[d.getUTCMonth()]} ${d.getUTCDate()}: ${W.kinds[kind]}${r && r.solved ? ', ' + W.solved : ''}`);
      if (S && S.day === day) b.setAttribute('aria-current', 'date');
      b.addEventListener('click', e => { open(day); if (e.detail) board.focus(); }); li.append(b); ol.append(li);
      if (had === day) b.focus();
    }
  }

  // Long lists of clues are written a little smaller before they have to scroll.
  function fit() {
    const extra = $('#extra'), lists = extra.querySelectorAll('ol'); let size = 1.02;
    const long = () => [...lists].some(l => l.scrollHeight > l.clientHeight + 1); extra.classList.remove('close');
    do extra.style.fontSize = size + 'rem'; while (long() && (size -= .03) > .86); if (long()) extra.classList.add('close');
  }
  window.addEventListener('resize', () => S && S.p && fit());

  // ---- a day's sheet
  function open(day) {
    if (stop) stop(); stop = null; if (S && S.p) steps[S.day] = { now: S.rec.sig + shot(), undo: S.undo, redo: S.redo };
    const o = read(); let r = o.days[day]; const touched = r && (r.solved || r.note || [r.v, r.p, r.s].some(l => l.some(Boolean)));
    if (r && r.kind === 'crossword' && !list.some(q => q.id === r.id)) r = null;               // that crossword is gone from the file
    if (r && !touched && r.kind !== kindFor(day)) r = null;                                     // a stand-in nobody has written on
    if (r && !touched && !r.eased && r.kind !== 'crossword' && r.level !== level(o.level[r.kind])) r = null; // still blank, and she has chosen another level since
    let fresh = !r;
    if (!r) { const kind = kindFor(day); r = { kind }; if (kind === 'crossword') r.id = list[o.met % list.length].id; else r.level = level(o.level[kind]); }
    const d = F.date(day); $('#date').textContent = `${W.weekdays[d.getUTCDay()]}, ${W.months[d.getUTCMonth()]} ${d.getUTCDate()}`; $('#title').textContent = W.kinds[r.kind];
    S = { day, rec: r, p: null }; document.body.className = r.kind; $('#side').insertBefore($('#say'), $('#tools')); board.replaceChildren(); board.className = ''; $('#extra').replaceChildren(); $('#end').replaceChildren(); $('#tools').replaceChildren(); $('#about').textContent = ''; $('#easier').hidden = true; say(W.making); slips();
    const show = p => {
      stop = null; const sig = F.hash(JSON.stringify(p)), n = r.kind === 'logic' ? pairs(p).length : p.w * p.h;
      // The puzzle is not the one that was written on (a newer version of the page): a fresh sheet, never old numbers on a new grid.
      if (r.sig !== sig || !r.v || r.v.length !== n || r.p.length !== n) { r.sig = sig; r.v = Array(n).fill(0); r.p = Array(n).fill(0); r.s = []; delete r.solved; delete r.rated; delete r.note; delete r.o; }
      const newOne = fresh && r.kind === 'crossword';
      store(o => { if (newOne) o.met++; const limit = F.shift(today, -60); for (const k in o.days) if (k < limit) delete o.days[k]; if (r.kind === F.kindOf(day) || o.days[day]) o.days[day] = r; });
      S = { day, rec: r, p, K: kinds[r.kind], cur: 0, dir: 'a', wrong: new Set(), hint: null, undo: [], redo: [], at: [] };
      const old = steps[day]; if (old && old.now === r.sig + shot()) { S.undo = old.undo; S.redo = old.redo; }
      $('#about').textContent = p.intro ? '' : W.about[r.kind]; $('#side').insertBefore($('#say'), $('#tools')); board.setAttribute('aria-label', W.kinds[r.kind]); S.K.lay(); tools(); paint();
      say(!kept ? W.noStore : r.eased && !touched ? W.eased : r.kind !== F.kindOf(day) ? W.none : ''); ending(); slips(); fit();
    };
    if (r.kind === 'crossword') show(F.crossword.build(list.find(q => q.id === r.id))); else stop = F.slices(F.make(r.kind, day, r.level), show);
  }
  const keep = () => store(o => { o.days[S.day] = S.rec; });

  const shot = () => JSON.stringify([S.rec.v, S.rec.p, S.rec.s]);
  function change(f) {
    if (!S.p || S.rec.solved) return; const before = shot(); f(S.rec); const after = shot(); S.hint = null; S.sure = false; say('');
    if (before === after) { tools(); return paint(); }
    S.undo.push(before); S.redo = []; const old = JSON.parse(before)[0]; S.rec.v.forEach((x, i) => { if (x !== old[i]) S.wrong.delete(i); }); after_();
  }
  function after_() {
    keep(); if (S.K.right()) solved(); else if (S.K.full()) say(W.fullWrong); tools(); paint();
  }
  function back(from, to) { if (!S.p || S.rec.solved || !S[from].length) return; S[to].push(shot()); const [v, p, s] = JSON.parse(S[from].pop()); Object.assign(S.rec, { v, p, s }); S.wrong.clear(); S.hint = null; S.sure = false; say(''); keep(); tools(); paint(); }
  function solved() {
    S.rec.solved = true; S.hint = null; S.wrong.clear(); say(''); keep(); slips(); ending(true);
    fit(); try { if (window.parent && window.parent !== window) window.parent.postMessage({ stacks: 'puzzle', day: S.day, kind: S.rec.kind }, '*'); } catch (e) { /* no bar around the page */ }
  }
  function ending(now) {
    const end = $('#end'), r = S.rec; end.replaceChildren(); document.body.classList.toggle('solved', !!r.solved); document.body.classList.toggle('now', !!now); if (!r.solved) return;
    if (r.kind === 'crossword') {
      const t = S.p.words.find(w => w.teaches), b = S.p.words.find(w => w.returns !== undefined);
      if (t) { end.append(el('h3', '', W.teaches + ': ' + t.a)); if (S.p.note) end.append(el('p', '', S.p.note)); }
      if (b) end.append(el('p', 'back', W.returns + ': ' + b.a)); return;
    }
    end.append(el('h3', '', W.solved), el('p', '', put(W.ask, { kind: W.kinds[r.kind].toLowerCase() }))); const row = el('div', 'rate'), told = el('p', 'told'), lv = level(r.level);
    const tell = () => { [...row.children].forEach((b, i) => b.setAttribute('aria-pressed', r.rated === i - 1)); told.textContent = r.rated === undefined ? '' : lv + r.rated < 0 ? W.easiest : lv + r.rated > TOP ? W.hardest : W.rated[r.rated + 1]; };
    W.rate.forEach((t, i) => { const b = el('button', '', t); b.type = 'button'; b.addEventListener('click', () => { r.rated = i - 1; keep(); store(o => { o.level[r.kind] = level(lv + r.rated); }); tell(); }); row.append(b); });
    told.setAttribute('role', 'status'); end.append(row, told); tell();
  }

  // ---- an easier sheet: offered once for each day's sheet, quietly, and only while there is an easier one. The next days keep their level.
  const eased = () => !S.rec.solved && !S.rec.eased && level(S.rec.level) > 0;
  function easier() {
    if (!S.p || !eased()) return; const { day, rec } = S;
    if (!S.sure && (rec.note || [rec.v, rec.p, rec.s].some(l => l.some(Boolean)))) { S.sure = true; S.hint = null; tools(); paint(); say(W.easierSure); return; }   // never throw away writing on one press
    store(o => { o.days[day] = { kind: rec.kind, level: level(rec.level) - 1, eased: true, v: [], p: [], s: [] }; }); open(day); board.focus();
  }
  $('#easier').addEventListener('click', easier);

  // ---- tools
  function tools() {
    const box = $('#tools'), r = S.rec, make = (id, text, f, off) => {
      let b = box.querySelector('.' + id); if (!b) { b = el('button', id); b.type = 'button'; b.title = W.tips[id] || ''; b.addEventListener('click', e => { f(); if (e.detail) board.focus(); }); box.append(b); }
      b.textContent = text; b.setAttribute('aria-disabled', !!off); return b; };
    const e = $('#easier'); e.textContent = S.sure ? W.easierYes : W.easier; e.hidden = !eased();
    if (r.solved) { box.replaceChildren(); return; }
    make('pencil', W.pencil, swap).setAttribute('aria-pressed', pencil); make('undo', W.undo, () => back('undo', 'redo'), !S.undo.length); make('redo', W.redo, () => back('redo', 'undo'), !S.redo.length);
    make('check', W.check, check); make('hint', S.hint && S.hint.write ? W.hintAgain : W.hint, hint); make('over', W.over, () => change(r => { r.v.fill(0); r.p.fill(0); }));
  }
  function swap() { S.sure = false; pencil = !pencil; tools(); paint(); say(pencil ? W.pencilOn : W.penOn); }
  function check() {
    S.hint = null; S.sure = false; S.wrong = new Set(S.K.wrong()); const any = S.rec.v.some(Boolean), n = S.wrong.size; tools(); paint();
    say(!any ? W.nothing : !n ? W.fine : n === 1 ? W.wrongOne : put(W.wrong, { n }));
  }
  // First where to look, and only when asked again the answer.
  function hint() {
    if (S.sure) { S.sure = false; tools(); }
    if (S.hint && S.hint.write) { const w = S.hint.write; change(w); return; }
    if (S.K.wrong().length) { say(W.first); return; }
    const h = S.K.hint(); if (!h) return; S.hint = h; if (h.cur !== undefined) S.cur = h.cur; tools(); paint(); say(h.text);
  }

  // ---- painting
  function paint() { if (!S.p) return; document.body.classList.toggle('pencil', pencil); S.K.paint(); board.setAttribute('aria-activedescendant', 'c' + S.cur); }
  const flag = (e, o) => { for (const k in o) e.classList.toggle(k, !!o[k]); };
  function square(i, cls) { const e = el('div', 'sq ' + cls); e.id = 'c' + i; e.setAttribute('role', 'gridcell'); e.dataset.i = i; e.style.setProperty('--turn', (i * 37 % 7 - 3) * .8 + 'deg'); S.at[i] = e; return e; }
  function grid(cols, rows, size) { board.className = 'grid'; board.setAttribute('role', 'grid'); board.style.cssText = `--cols:${cols};--rows:${rows};--s:${size}rem`; }

  // ---- numbers: sudoku and kakuro
  const digits = l => { const d = l.slice(); return d.length < 2 ? d.join('') : d.slice(0, -1).join(', ') + W.hints.and + d[d.length - 1]; };
  const maskDigits = m => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(d => m >> d - 1 & 1);
  const numbers = {
    shown: i => S.p.given && S.p.given[i] || S.rec.v[i],
    free: i => S.p.kind === 'sudoku' ? !S.p.given[i] : S.p.white[i],
    right: () => S.p.solution.every((d, i) => !d || numbers.shown(i) === d), full: () => S.p.solution.every((d, i) => !d || numbers.shown(i)),
    wrong: () => S.rec.v.map((d, i) => d && d !== S.p.solution[i] ? i : -1).filter(i => i >= 0),
    write(d, soft) {
      const i = S.cur; if (!numbers.free(i)) return;
      change(r => { if (!d) { if (r.v[i]) r.v[i] = 0; else r.p[i] = 0; } else if (soft) { if (!r.v[i]) r.p[i] ^= 1 << d - 1; } else { r.v[i] = r.v[i] === d ? 0 : d; } });
    },
    inside(e, i) {
      const d = numbers.shown(i), m = S.rec.p[i], state = d + ':' + (d ? 0 : m); if (e.dataset.state === state) return; e.dataset.state = state; e.replaceChildren();
      if (d) e.append(el('span', 'n', d)); else if (m) { const g = el('span', 'notes'); for (let k = 1; k < 10; k++) g.append(el('i', '', m >> k - 1 & 1 ? k : '')); e.append(g); }
    },
    key(e) {
      const c = /^(?:Digit|Numpad)([0-9])$/.exec(e.code), d = c && (e.code[0] === 'D' || /^[0-9]$/.test(e.key) || e.shiftKey) ? +c[1] : /^[0-9]$/.test(e.key) ? +e.key : null;
      if (d !== null) { numbers.write(d, pencil || e.shiftKey); return true; } if (e.key === 'Backspace' || e.key === 'Delete') { numbers.write(0); return true; }
      if (/^p$/i.test(e.key)) { swap(); return true; } return arrows(e);
    },
    strip() {
      const s = el('div', 'strip'); for (let d = 1; d < 10; d++) { const b = el('button', '', d); b.type = 'button'; b.addEventListener('click', e => { numbers.write(d, pencil || e.shiftKey); if (e.detail) board.focus(); }); s.append(b); }
      const b = el('button', 'rub', W.erase); b.type = 'button'; b.title = W.tips.erase; b.addEventListener('click', e => { numbers.write(0); if (e.detail) board.focus(); }); s.append(b); return s;
    },
    label(e, i) { e.setAttribute('aria-label', numbers.shown(i) || (S.rec.p[i] ? maskDigits(S.rec.p[i]).join(' ') + ' ' + W.pencilled : W.empty)); },
  };
  function arrows(e) {
    const go = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!go) return false;
    const { w, h } = S.p; let x = S.cur % w, y = S.cur / w | 0;
    for (let k = 0; k < Math.max(w, h); k++) { x += go[0]; y += go[1]; if (x < 0 || y < 0 || x >= w || y >= h) break; if (S.K.stand(y * w + x)) { S.cur = y * w + x; break; } }
    paint(); return true;
  }
  const kinds = {};
  kinds.sudoku = Object.assign({}, numbers, {
    stand: () => true,
    lay() { grid(9, 9, 3.45); for (let i = 0; i < 81; i++) board.append(square(i, (S.p.given[i] ? 'given' : 'free') + (i % 9 % 3 === 2 && i % 9 < 8 ? ' r' : '') + ((i / 9 | 0) % 3 === 2 && i < 72 ? ' b' : ''))); S.cur = 40; $('#extra').append(numbers.strip()); },
    paint() {
      const d = numbers.shown(S.cur), near = new Set(F.sudoku.peers[S.cur]), h = S.hint;
      S.at.forEach((e, i) => { numbers.inside(e, i); numbers.label(e, i); flag(e, { cur: i === S.cur, near: near.has(i), same: d && numbers.shown(i) === d, wrong: S.wrong.has(i), hint: h && h.area.has(i), aim: h && h.cur === i }); });
    },
    hint() {
      const h = F.sudoku.hint(S.p.solution.map((_, i) => numbers.shown(i))); if (!h) return null; const T = W.hints, area = new Set();
      const unit = n => n < 9 ? put(T.units.row, { n: n + 1 }) : n < 18 ? put(T.units.col, { n: n - 8 }) : put(T.units.box, { place: T.boxes[n - 18] });
      const parts = h.steps.slice(0, 2).map(s => { s.cells.forEach(c => area.add(c)); return put(T[s.rule], { unit: unit(s.unit), other: s.other === undefined ? '' : unit(s.other), d: F.low(s.set) + 1, digits: digits(maskDigits(s.set)), cells: T.count[s.cells.length] }); });
      if (h.unit >= 0) F.sudoku.units[h.unit].forEach(c => area.add(c)); const last = h.unit >= 0 ? put(T.place, { unit: unit(h.unit), d: h.d }) : T.only;
      return { cur: h.c, area, text: [...parts, (parts.length ? T.then : '') + last].join(' '), write: r => { r.v[h.c] = h.d; } };
    } });
  kinds.kakuro = Object.assign({}, numbers, {
    stand: i => S.p.white[i],
    lay() {
      const { w, h, white, runs } = S.p; grid(w, h, Math.min(30.9 / w, 4.4)); const sums = {}; runs.forEach(r => (sums[r.at] = sums[r.at] || {})[r.dir] = r.sum);
      for (let i = 0; i < w * h; i++) { if (white[i]) board.append(square(i, 'free')); else { const e = el('div', 'dark'), s = sums[i]; if (s) { e.classList.add('sum'); for (const k of ['a', 'd']) if (s[k]) { const t = el('span', k, s[k]); t.dataset.sum = i + k; e.append(t); } } board.append(e); } }
      S.cur = S.p.all[0]; S.ways = el('div', 'ways'); $('#extra').append(numbers.strip(), S.ways);
    },
    paint() {
      const mine = S.p.runs.filter(r => r.cells.includes(S.cur)), near = new Set(mine.flatMap(r => r.cells)), h = S.hint;
      S.p.all.forEach(i => { const e = S.at[i]; numbers.inside(e, i); numbers.label(e, i); flag(e, { cur: i === S.cur, near: near.has(i), wrong: S.wrong.has(i), hint: h && h.area.has(i), aim: h && h.cur === i }); });
      board.querySelectorAll('[data-sum]').forEach(t => t.classList.toggle('on', mine.some(r => r.at + r.dir === t.dataset.sum)));
      S.ways.replaceChildren(...mine.sort((a, b) => a.dir < b.dir ? -1 : 1).map(r => {
        const box = el('div'), all = F.kakuro.ways[r.cells.length][r.sum], used = r.cells.reduce((m, c) => S.rec.v[c] ? m | 1 << S.rec.v[c] - 1 : m, 0); box.append(el('b', '', (r.dir === 'a' ? W.across : W.down) + ': ' + put(all.length > 9 ? W.sums : W.sets, { sum: r.sum, n: r.cells.length })));
        const l = el('p'); if (all.length > 9) l.textContent = put(W.ways, { n: all.length }); else all.forEach(m => { const fits = (m & used) === used, t = el('span', fits ? '' : 'gone', maskDigits(m).join(' ')); if (!fits) t.title = W.gone; l.append(t); }); box.append(l); return box; }));
    },
    hint() {
      const h = F.kakuro.hint(S.p, S.rec.v); if (!h) return null; const T = W.hints, dir = r => T.dirs[r.dir], item = r => put(T.item, { sum: r.sum, dir: dir(r) }); let text;
      if (h.first.length) { const l = [...new Set([...h.first, ...h.runs])], some = l.slice(0, 3); text = put(l.length > 3 ? T.chainMore : T.chain, { list: digits(some.map(item)) }); h.runs = some; }
      else if (h.runs.length === 2) { const a = h.runs.find(r => r.dir === 'a'), d = h.runs.find(r => r.dir === 'd'); text = put(T.runs, { sum: a.sum, sum2: d.sum }); } else text = put(T.run, { sum: h.runs[0].sum, dir: dir(h.runs[0]), n: h.runs[0].cells.length });
      return { cur: h.c, area: new Set(h.runs.flatMap(r => r.cells)), text, write: r => { r.v[h.c] = h.d; } };
    } });

  // ---- crossword
  const word = () => S.words[S.dir][S.cur] || S.words[S.dir === 'a' ? 'd' : 'a'][S.cur];
  const face = () => { const w = word(); if (w) S.dir = w.d; return w; };
  kinds.crossword = {
    stand: i => !!S.p.letters[i],
    lay() {
      const { w, h, letters, start, words } = S.p; grid(w, h, Math.min(30.9 / Math.max(w, h), 3.4)); S.words = { a: {}, d: {} }; words.forEach(o => o.cells.forEach(c => S.words[o.d][c] = o));
      for (let i = 0; i < w * h; i++) { if (letters[i]) { const e = square(i, 'free'); if (start[i]) e.append(el('small', '', start[i])); e.append(el('span', 'n')); board.append(e); } else board.append(el('div', 'dark')); }
      if (S.p.title) $('#title').append(el('span', 'sub', S.p.title));
      const box = el('div', 'clues'); S.clue = new Map();
      for (const d of ['a', 'd']) { const part = el('section'), ol = el('ol'); part.append(el('h3', '', d === 'a' ? W.across : W.down), ol); words.filter(o => o.d === d).forEach(o => { const li = el('li'), b = el('button'); b.type = 'button'; b.tabIndex = -1; b.append(el('b', '', o.n), el('span', '', o.clue)); b.addEventListener('click', () => { S.dir = o.d; S.cur = o.cells.find(c => !S.rec.v[c]) ?? o.cells[0]; paint(); board.focus(); }); li.append(b); ol.append(li); S.clue.set(o, b); }); box.append(part); }
      $('#extra').append(box); S.cur = words[0].cells[0]; S.dir = words[0].d;
    },
    paint() {
      const now = face(), h = S.hint;
      S.at.forEach((e, i) => { const n = e.querySelector('.n'); n.textContent = S.rec.v[i] || ''; e.setAttribute('aria-label', (S.rec.v[i] || W.empty) + (now && now.cells.includes(i) ? ', ' + now.n + ' ' + (now.d === 'a' ? W.across : W.down) + ': ' + now.clue : '')); flag(e, { cur: i === S.cur, near: now && now.cells.includes(i), soft: S.rec.p[i], wrong: S.wrong.has(i), aim: h && h.cur === i, key: S.rec.solved && S.p.words.some(w => w.teaches && w.cells.includes(i)) }); });
      S.clue.forEach((b, o) => { const on = o === now; flag(b, { on, full: o.cells.every(c => S.rec.v[c]), cross: !on && o.cells.includes(S.cur) }); if (on) { const box = b.closest('section').querySelector('ol'), li = b.parentElement; if (li.offsetTop < box.scrollTop) box.scrollTop = li.offsetTop; else if (li.offsetTop + li.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = li.offsetTop + li.offsetHeight - box.clientHeight; } });
    },
    right: () => S.p.letters.every((a, i) => !a || S.rec.v[i] === a), full: () => S.p.letters.every((a, i) => !a || S.rec.v[i]),
    wrong: () => S.rec.v.map((a, i) => a && a !== S.p.letters[i] ? i : -1).filter(i => i >= 0),
    hint() {
      // the chosen square, or the next empty one: in this word, then in the words after it
      const T = W.hints, l = S.p.words, w = word(), at = l.indexOf(w), gap = o => o.cells.find(c => !S.rec.v[c]); let c = S.rec.v[S.cur] ? gap(w) : S.cur;
      for (let k = 1; c === undefined && k < l.length; k++) { const o = l[(at + k) % l.length]; c = gap(o); if (c !== undefined) S.dir = o.d; } if (c === undefined) return null;
      return { cur: c, area: new Set(), text: T.letter, write: r => { r.v[c] = S.p.letters[c]; r.p[c] = 0; } };
    },
    key(e) {
      const w = face(), at = w.cells.indexOf(S.cur);
      if (/^[a-z]$/i.test(e.key)) { const a = e.key.toUpperCase(), i = S.cur; change(r => { r.v[i] = a; r.p[i] = pencil ? 1 : 0; }); if (at + 1 < w.cells.length) S.cur = w.cells[at + 1]; paint(); return true; }
      if (e.key === 'Backspace') { if (!S.rec.v[S.cur] && at > 0) S.cur = w.cells[at - 1]; const i = S.cur; change(r => { r.v[i] = 0; r.p[i] = 0; }); return true; }
      if (e.key === 'Delete') { const i = S.cur; change(r => { r.v[i] = 0; r.p[i] = 0; }); return true; }
      if (e.key === ' ') { turn(); return true; }
      if (e.key === 'Enter') { const l = S.p.words, o = l[(l.indexOf(w) + (e.shiftKey ? l.length - 1 : 1)) % l.length]; S.dir = o.d; S.cur = o.cells.find(c => !S.rec.v[c]) ?? o.cells[0]; paint(); return true; }
      // The first arrow across the word only turns, as solvers are used to.
      if (/^Arrow/.test(e.key)) { const d = /Left|Right/.test(e.key) ? 'a' : 'd'; if (d !== S.dir && S.words[d][S.cur]) { S.dir = d; paint(); return true; } }
      return arrows(e);
    } };
  function turn() { const d = S.dir === 'a' ? 'd' : 'a'; if (S.words[d][S.cur]) S.dir = d; paint(); }

  // ---- logic grid. v: 0 nothing, 1 cross, 2 dot, 3 cross in pencil, 4 dot in pencil
  function pairs(p) { const N = p.cats.length * p.n, l = []; for (let i = 0; i < N; i++) for (let j = (F.logic.cat(p, i) + 1) * p.n; j < N; j++) l.push([i, j]); return l; }
  kinds.logic = {
    lay() {
      const p = S.p, C = p.cats.length, n = p.n, tops = [...Array(C - 1).keys()].map(k => k + 1), sides = [0, ...tops.slice(1).reverse()]; $('#title').append(el('span', 'sub', p.intro)); S.pairs = pairs(p); S.index = new Map(S.pairs.map(([a, b], i) => [a * 100 + b, i])); S.spot = new Map(); S.pos = [];
      const s = Math.min(24.1 / ((C - 1) * n), 3), room = 6.4; board.className = 'logic'; board.setAttribute('role', 'grid'); board.style.cssText = `--s:${s}rem;grid-template:1.5rem ${room - .6}rem repeat(${(C - 1) * n},${s}rem)/1.5rem ${room - .6}rem repeat(${(C - 1) * n},${s}rem)`;
      S.heads = {}; S.names = []; S.laid = []; S.sides = []; S.lit = -1; const put = (e, y, x, h = 1, w = 1) => { e.style.gridArea = `${y}/${x}/span ${h}/span ${w}`; board.append(e); return e; };
      // Her own order of the names in a category: only where they are shown, never what they mean. The category that counts something (evenings, hours) stays in its order.
      const old = Array.isArray(S.rec.o) ? S.rec.o : []; S.order = p.cats.map((c, k) => !c.steps && Array.isArray(old[k]) && old[k].length === n && [...old[k]].sort((a, b) => a - b).every((x, i) => x === i) ? old[k].slice() : [...Array(n).keys()]);
      const head = (e, c, i, k, top) => { board.append(e); e.dataset.h = c * n + i; if (!p.cats[c].steps) { e.classList.add('can'); e.title = W.tips.move; } (S.heads[c * n + i] = S.heads[c * n + i] || []).push(e); S.laid.push(() => { const at = S.order[c].indexOf(i); e.style.gridArea = top ? `2/${3 + k * n + at}` : `${3 + k * n + at}/2`; e.classList.toggle('first', !at); }); };
      tops.forEach((c, k) => { S.names.push([c, put(el('b', 'cat', p.cats[c].name), 1, 3 + k * n, 1, n)]); for (let i = 0; i < n; i++) { const e = el('span', 'top'); e.append(el('i', '', p.cats[c].labels[i])); head(e, c, i, k, true); } });
      sides.forEach((c, k) => { const b = put(el('b', 'cat side'), 3 + k * n, 1, n, 1); b.append(el('i', '', p.cats[c].name)); S.names.push([c, b]); for (let i = 0; i < n; i++) head(el('span', 'left', p.cats[c].labels[i]), c, i, k, false); });
      sides.forEach((r, a) => tops.forEach((c, b) => { if (r && c >= r) return; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = r * n + y, j = c * n + x, q = S.index.get(Math.min(i, j) * 100 + Math.max(i, j)), e = square(q, 'free'); board.append(e); S.sides[q] = [j, i]; S.laid.push(() => { const u = S.order[c].indexOf(x), w = S.order[r].indexOf(y), Y = a * n + w, X = b * n + u; e.style.gridArea = `${3 + Y}/${3 + X}`; flag(e, { r: u === n - 1, b: w === n - 1, l: !u, t: !w }); S.pos[q] = [X, Y]; S.spot.set(X + ',' + Y, q); }); } })); S.laid.forEach(f => f());
      S.cur = S.spot.get('0,0'); const ol = el('ol', 'told'); S.lines = p.text.map((t, i) => { const li = el('li'), b = el('button'); b.type = 'button'; b.append(el('b', '', i + 1), el('span', '', t)); b.addEventListener('click', e => { if (S.lit !== i) { S.lit = i; paint(); } else { S.lit = -1; paint(); change(r => { r.s = r.s || []; r.s[i] = r.s[i] ? 0 : 1; for (let k = 0; k < p.text.length; k++) r.s[k] = r.s[k] || 0; }); } if (e.detail) board.focus(); }); li.append(b); ol.append(li); return b; }); $('#extra').append(ol);
      // the staircase leaves a corner of the sheet free: room for her notes, for how it works as long as there are none, and for what is said
      const free = el('div', 'corner'); free.style.gridArea = `${3 + (C - 2) * n}/${3 + n}/span ${n}/span ${(C - 2) * n}`; const note = el('textarea'); note.id = 'note'; note.placeholder = W.noteHere; note.maxLength = 2000; note.spellcheck = false; note.setAttribute('aria-label', W.notes); note.title = W.about.logic + ' ' + W.tips.logic; note.value = S.rec.note = typeof S.rec.note === 'string' ? S.rec.note : ''; if (!S.rec.note) delete S.rec.note;
      note.addEventListener('focus', () => { if (!S.sure) say(''); });
      note.addEventListener('input', () => { if (note.value) S.rec.note = note.value; else delete S.rec.note; if (S.sure) { S.sure = false; say(''); tools(); } keep(); }); free.append($('#say'), note); board.append(free);
    },
    // What a clue speaks of: the things named in it, and their categories; where it compares two by the evening or the hour, that category too.
    named(i) { const p = S.p, k = p.clues[i]; if (!k) return [new Set(), new Set()]; const l = [k.a, k.b, k.x, k.y].filter(x => x !== undefined), c = new Set(l.map(x => F.logic.cat(p, x))); if (F.logic.fits[k.t]) c.add(p.order); return [new Set(l), c]; },
    // Puts a name at another place in its category, in every block at once.
    move(i, to) { const p = S.p, c = F.logic.cat(p, i), l = S.order[c], at = l.indexOf(i % p.n); if (p.cats[c].steps || to < 0 || to >= p.n || to === at) return false; l.splice(to, 0, l.splice(at, 1)[0]); S.rec.o = S.order; S.laid.forEach(f => f()); paint(); return true; },
    // A dot crosses out the rest of its row and column by itself, lightly.
    implied() { const p = S.p, r = new Set(), full = (i, c) => r.add(i * 100 + c); S.pairs.forEach(([a, b], q) => { if (S.rec.v[q] === 2) { full(a, F.logic.cat(p, b)); full(b, F.logic.cat(p, a)); } }); return q => { const [a, b] = S.pairs[q]; return r.has(a * 100 + F.logic.cat(p, b)) || r.has(b * 100 + F.logic.cat(p, a)); }; },
    paint() {
      const p = S.p, auto = kinds.logic.implied(), h = S.hint, [a, b] = S.pairs[S.cur], [X, Y] = S.pos[S.cur];
      S.at.forEach((e, q) => { const v = S.rec.v[q], x = v || (auto(q) ? 5 : 0), [i, j] = S.pairs[q], [u, w] = S.pos[q]; e.dataset.v = x; e.setAttribute('aria-label', p.cats[F.logic.cat(p, i)].labels[i % p.n] + ', ' + p.cats[F.logic.cat(p, j)].labels[j % p.n] + ': ' + [W.empty, W.cross, W.dot, W.cross + ' ' + W.pencilled, W.dot + ' ' + W.pencilled, W.cross][x]); flag(e, { cur: q === S.cur, near: u === X && w < Y || w === Y && u < X, wrong: S.wrong.has(q), aim: h && h.area.has(q) }); });
      const [lit, cats] = kinds.logic.named(S.lit); S.names.forEach(([c, e]) => flag(e, { lit: cats.has(c) }));
      for (const i in S.heads) S.heads[i].forEach(e => flag(e, { on: +i === a || +i === b, lit: lit.has(+i), held: S.drag && S.drag.i === +i })); S.lines.forEach((e, i) => { const off = !!(S.rec.s && S.rec.s[i]), on = S.lit === i; flag(e, { struck: off, lit: on, hint: h && h.clue === i }); e.setAttribute('aria-pressed', off); e.title = on ? off ? W.tips.unstrike : W.tips.strike : W.tips.light; });
    },
    good: q => { const [a, b] = S.pairs[q]; return S.p.solution.includes(a * 100 + b); },
    right: () => S.rec.v.every((v, q) => kinds.logic.good(q) ? v === 2 || S.pairs[q][0] >= S.p.n : v !== 2), full: () => S.rec.v.filter((v, q) => v === 2 && S.pairs[q][0] < S.p.n).length >= S.p.n * (S.p.cats.length - 1),
    wrong: () => S.rec.v.map((v, q) => v && (v === 2 || v === 4) !== kinds.logic.good(q) ? q : -1).filter(q => q >= 0),
    hint() {
      const p = S.p, T = W.hints, L = F.logic, marks = []; S.rec.v.forEach((v, q) => { if (v === 1 || v === 2) marks.push([...S.pairs[q], v === 2]); });
      const h = L.hint(p, marks); if (!h) return null; const at = ([i, j]) => S.index.get(Math.min(i, j) * 100 + Math.max(i, j)), yes = h.yes.map(at), no = h.no.map(at), area = new Set([...yes, ...no]), thing = L.themes.find(t => t.key === p.theme).thing;
      const text = h.why === 'clue' ? put(T.clue, { n: h.clue + 1 }) : h.why === 'left' ? put(T.left, { a: L.name(p, h.a), cat: p.cats[L.cat(p, h.b)].name }) : put(T.third, { a: L.name(p, h.a), b: L.name(p, h.b), cat: p.cats[h.c].name, thing });
      return { cur: (yes[0] ?? no[0]), area, clue: h.clue, text, write: r => { no.forEach(q => r.v[q] = 1); yes.forEach(q => r.v[q] = 2); } };
    },
    set(q, v) { S.cur = q; change(r => { r.v[q] = r.v[q] === v ? 0 : v; }); },
    click(q, right) { const v = S.rec.v[q], k = kinds.logic; S.cur = q; if (S.rec.solved) return paint(); if (right) return k.set(q, pencil ? 4 : 2); change(r => { r.v[q] = pencil ? { 0: 3, 3: 4 }[v] || 0 : { 0: 1, 1: 2, 3: 1, 4: 2 }[v] || 0; }); },
    key(e) {
      const go = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], k = kinds.logic;
      if (go && e.shiftKey) { const i = S.sides[S.cur][go[0] ? 0 : 1]; if (k.move(i, S.order[F.logic.cat(S.p, i)].indexOf(i % S.p.n) + go[0] + go[1])) keep(); return true; }
      if (go) { let [x, y] = S.pos[S.cur]; const q = S.spot.get(x + go[0] + ',' + (y + go[1])); if (q !== undefined) S.cur = q; paint(); return true; }
      if (/^x$/i.test(e.key)) { k.set(S.cur, pencil ? 3 : 1); return true; } if (/^o$/i.test(e.key)) { k.set(S.cur, pencil ? 4 : 2); return true; }
      if (e.key === ' ' || e.key === 'Enter') { k.click(S.cur); return true; } if (e.key === 'Backspace' || e.key === 'Delete') { change(r => { r.v[S.cur] = 0; }); return true; }
      if (/^p$/i.test(e.key)) { swap(); return true; } return false;
    } };

  // ---- hands
  board.addEventListener('mousedown', e => {
    const c = e.target.closest('.sq'); if (!c || !S.p) return; const i = +c.dataset.i; e.preventDefault(); board.focus();
    if (S.p.kind === 'logic') { if (e.button === 0 || e.button === 2) kinds.logic.click(i, e.button === 2); return; }
    if (S.p.kind === 'crossword') { if (i === S.cur) turn(); else { S.cur = i; if (!S.words[S.dir][i]) S.dir = S.dir === 'a' ? 'd' : 'a'; } } else S.cur = i; paint();
  });
  // A name in the logic grid is taken by the hand and laid down elsewhere in its category.
  board.addEventListener('pointerdown', e => {
    const h = e.target.closest('.can'); if (!h || e.button || !S.p || S.p.kind !== 'logic') return; e.preventDefault(); board.focus();
    S.drag = { i: +h.dataset.h, top: h.classList.contains('top'), box: h, was: JSON.stringify(S.order) }; board.setPointerCapture(e.pointerId); board.classList.add('moving'); paint();
  });
  board.addEventListener('pointermove', e => {
    const g = S && S.drag; if (!g) return; const n = S.p.n, c = F.logic.cat(S.p, g.i), x = g.top ? e.clientX : e.clientY, side = r => g.top ? [r.left, r.right] : [r.top, r.bottom];
    const l = S.order[c].map(i => side(S.heads[c * n + i].find(h => h.classList.contains('top') === g.top).getBoundingClientRect())); let to = l.findIndex(r => x < r[1]); if (to < 0) to = n - 1; kinds.logic.move(g.i, to);
  });
  const drop = () => { const g = S && S.drag; if (!g) return; S.drag = null; board.classList.remove('moving'); if (JSON.stringify(S.order) !== g.was) keep(); paint(); };
  board.addEventListener('pointerup', drop); board.addEventListener('pointercancel', drop); board.addEventListener('lostpointercapture', drop);
  board.addEventListener('contextmenu', e => { if (e.target.id !== 'note') e.preventDefault(); });
  document.addEventListener('keydown', e => {
    if (!S || !S.p || e.altKey || e.target.id === 'note') return; const button = e.target.closest && e.target.closest('button');
    if (e.ctrlKey || e.metaKey) { const k = e.key.toLowerCase(); if (k === 'z' || k === 'y') { e.preventDefault(); k === 'y' || e.shiftKey ? back('redo', 'undo') : back('undo', 'redo'); } return; }
    if (button && (e.key === 'Enter' || e.key === ' ' || /^Arrow/.test(e.key))) return;
    if (e.key === '.' || e.code === 'NumpadDecimal' && e.key !== 'Delete') { if (!S.rec.solved) swap(); e.preventDefault(); return; }
    if (S.K.key(e)) e.preventDefault();
  });
  // Esc shuts the folder where it lies over the bar. On letting go, so that the bar does not take the same press for its own menu.
  document.addEventListener('keyup', e => { if (e.key === 'Escape' && window.parent !== window) window.parent.postMessage({ stacks: 'close' }, '*'); });
  // Past midnight a new slip lies on top; the sheet in hand stays.
  const look = () => { if (F.date(asked)) return; const t = F.today(); if (t !== today) { today = t; slips(); } };
  setInterval(look, 60000); window.addEventListener('focus', look); document.addEventListener('visibilitychange', look);

  $('#days h2').textContent = W.days; open(today); board.focus();
})();
