// Logic grids about harmless things of a bar with books. Every clue is a small record; its sentence is put together from the theme's words.
(function (root) {
  'use strict';
  const F = root.Folder, bits = F.bits, low = F.low;
  const evenings = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], places = ['first', 'second', 'third', 'fourth', 'fifth'];
  // A category: name; is / not (the verb both ways); np (how to speak of the thing by this property); items; short (labels); steps for the one that has an order.
  const evening = verb => ({ name: 'Evening', is: `was ${verb} on`, not: `was not ${verb} on`, items: evenings, steps: {
    next: `{a} was ${verb} on the evening right after {b}.`, later: `{a} was ${verb} on a later evening than {b}.`, two: `{a} was ${verb} exactly two evenings after {b}.`, near: `{a} and {b} were ${verb} just one evening apart.` } });
  const C = (name, is, not, np, items, short) => ({ name, is, not, np, items, short });
  const themes = [
    { key: 'books', thing: 'book', intro: '{n} books were borrowed, each on a different evening.', cats: [
      Object.assign(evening('borrowed'), { np: 'the book borrowed on *' }),
      C('Cover', 'is', 'is not', 'the * book', ['green', 'red', 'blue', 'gray', 'black']),
      C('Drink', 'was read over', 'was not read over', 'the book read over *', ['cocoa', 'port', 'black tea', 'coffee', 'cider']),
      C('Bookmark', 'is marked with', 'is not marked with', 'the book marked with *', ['a ribbon', 'a feather', 'a pressed fern', 'a train ticket', 'a playing card'], ['ribbon', 'feather', 'fern', 'ticket', 'card'])] },
    { key: 'candles', thing: 'candle', intro: '{n} candles burn in the bar, and no two last equally long.', cats: [
      { name: 'Hours', is: 'lasts', not: 'does not last', np: 'the candle that lasts *', items: ['two hours', 'three hours', 'four hours', 'five hours', 'six hours'], short: ['2 hours', '3 hours', '4 hours', '5 hours', '6 hours'], steps: {
        next: '{a} lasts exactly one hour longer than {b}.', later: '{a} lasts longer than {b}.', two: '{a} lasts exactly two hours longer than {b}.', near: '{a} and {b} differ by exactly one hour.' } },
      C('Color', 'is', 'is not', 'the * candle', ['ivory', 'red', 'green', 'blue', 'black']),
      C('Holder', 'stands in', 'does not stand in', 'the candle in *', ['the brass holder', 'the pewter holder', 'the glass holder', 'the china holder', 'the iron holder'], ['brass', 'pewter', 'glass', 'china', 'iron']),
      C('Place', 'burns on', 'does not burn on', 'the candle on *', ['the mantel', 'the counter', 'the piano', 'the windowsill', 'the corner table'], ['mantel', 'counter', 'piano', 'windowsill', 'corner table'])] },
    { key: 'cushions', thing: 'cushion', intro: '{n} cushions were sewn for the cats, each on a different evening.', cats: [
      Object.assign(evening('sewn'), { np: 'the cushion sewn on *' }),
      C('Cloth', 'is made of', 'is not made of', 'the * cushion', ['velvet', 'linen', 'tweed', 'silk', 'corduroy']),
      C('Filling', 'is filled with', 'is not filled with', 'the cushion filled with *', ['feathers', 'wool', 'lavender', 'cotton', 'horsehair']),
      C('Place', 'lies on', 'does not lie on', 'the cushion on *', ['the window seat', 'the piano stool', 'the hearth rug', 'the top stair', 'the reading chair'], ['window seat', 'piano stool', 'hearth rug', 'top stair', 'reading chair'])] },
    { key: 'drinks', thing: 'drink', intro: '{n} drinks stand in a row on the counter, counted from left to right.', cats: [
      { name: 'Place', is: 'stands in', not: 'does not stand in', np: 'the drink in *', items: places.map(p => p + ' place'), short: places, steps: {
        next: '{a} stands directly to the right of {b}.', later: '{a} stands somewhere to the right of {b}.', two: '{a} stands exactly two places to the right of {b}.', near: '{a} and {b} stand side by side.' } },
      C('Drink', 'is', 'is not', '*', ['the cider', 'the port', 'the lemonade', 'the ginger beer', 'the iced tea'], ['cider', 'port', 'lemonade', 'ginger beer', 'iced tea']),
      C('Glass', 'comes in', 'does not come in', 'the drink in *', ['the tall glass', 'the round glass', 'the blue glass', 'the stemmed glass', 'the tin cup'], ['tall', 'round', 'blue', 'stemmed', 'tin cup']),
      C('Trimming', 'is served with', 'is not served with', 'the drink with *', ['the mint leaf', 'the slice of lemon', 'the cherry', 'the cinnamon stick', 'the orange peel'], ['mint', 'lemon', 'cherry', 'cinnamon', 'orange'])] },
    { key: 'shelves', thing: 'shelf', intro: '{n} shelves hang one above the other, numbered from the floor up.', cats: [
      { name: 'Number', is: 'is', not: 'is not', np: '*', items: ['shelf one', 'shelf two', 'shelf three', 'shelf four', 'shelf five'], short: ['one', 'two', 'three', 'four', 'five'], steps: {
        next: '{a} hangs directly above {b}.', later: '{a} hangs somewhere above {b}.', two: '{a} hangs exactly two shelves above {b}.', near: '{a} and {b} are neighbors, one directly above the other.' } },
      C('Wood', 'is made of', 'is not made of', 'the * shelf', ['oak', 'walnut', 'pine', 'cherry', 'ash']),
      C('Books', 'holds', 'does not hold', 'the shelf with *', ['the atlases', 'the poetry', 'the mysteries', 'the cookbooks', 'the sea stories'], ['atlases', 'poetry', 'mysteries', 'cookbooks', 'sea stories']),
      C('Keepsake', 'is home to', 'is not home to', 'the shelf with *', ['the brass bell', 'the snow globe', 'the china cat', 'the hourglass', 'the model ship'], ['bell', 'snow globe', 'china cat', 'hourglass', 'model ship'])] },
    { key: 'records', thing: 'record', intro: '{n} records were played one after another on a slow evening.', cats: [
      { name: 'Played', is: 'was played', not: 'was not played', np: 'the record played *', items: places, steps: {
        next: '{a} was played right after {b}.', later: '{a} was played some time after {b}.', two: '{a} was played after {b}, with exactly one record in between.', near: '{a} and {b} were played one right after the other, in one order or the other.' } },
      C('Sleeve', 'has', 'does not have', 'the record in *', ['the striped sleeve', 'the plain sleeve', 'the gold sleeve', 'the torn sleeve', 'the spotted sleeve'], ['striped', 'plain', 'gold', 'torn', 'spotted']),
      C('Tune', 'is', 'is not', '*', ['the waltz', 'the tango', 'the lullaby', 'the march', 'the polka'], ['waltz', 'tango', 'lullaby', 'march', 'polka']),
      C('Begins with', 'begins with', 'does not begin with', 'the record that begins with *', ['the piano', 'the violin', 'the trumpet', 'the clarinet', 'the drum'], ['piano', 'violin', 'trumpet', 'clarinet', 'drum'])] },
    { key: 'teapots', thing: 'teapot', intro: '{n} teapots stand ready, and each has to steep for a different time.', cats: [
      { name: 'Minutes', is: 'steeps for', not: 'does not steep for', np: 'the teapot that steeps for *', items: ['three minutes', 'four minutes', 'five minutes', 'six minutes', 'seven minutes'], short: ['3 minutes', '4 minutes', '5 minutes', '6 minutes', '7 minutes'], steps: {
        next: '{a} steeps exactly one minute longer than {b}.', later: '{a} steeps longer than {b}.', two: '{a} steeps exactly two minutes longer than {b}.', near: '{a} and {b} differ by exactly one minute.' } },
      C('Painted with', 'is painted with', 'is not painted with', 'the teapot painted with *', ['roses', 'swallows', 'stripes', 'ivy', 'stars']),
      C('Tea', 'holds', 'does not hold', 'the teapot with *', ['the mint tea', 'the black tea', 'the green tea', 'the chamomile tea', 'the ginger tea'], ['mint', 'black', 'green', 'chamomile', 'ginger']),
      C('Beside it', 'is served with', 'is not served with', 'the teapot served with *', ['the honey', 'the shortbread', 'the lemon cake', 'the scones', 'the plum jam'], ['honey', 'shortbread', 'lemon cake', 'scones', 'plum jam'])] },
    { key: 'postcards', thing: 'postcard', intro: '{n} old postcards turned up between the pages, each on a different evening.', cats: [
      Object.assign(evening('found'), { np: 'the postcard found on *' }),
      C('Picture', 'shows', 'does not show', 'the postcard of *', ['a lighthouse', 'a bridge', 'a castle', 'a harbor', 'a mountain'], ['lighthouse', 'bridge', 'castle', 'harbor', 'mountain']),
      C('Stamp', 'has', 'does not have', 'the postcard with *', ['the red stamp', 'the blue stamp', 'the green stamp', 'the violet stamp', 'the brown stamp'], ['red', 'blue', 'green', 'violet', 'brown']),
      C('Book', 'was tucked into', 'was not tucked into', 'the postcard from *', ['the atlas', 'the cookbook', 'the dictionary', 'the poetry book', 'the almanac'], ['atlas', 'cookbook', 'dictionary', 'poetry book', 'almanac'])] },
  ];

  // An item is a number: category * n + place in the category.
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const cat = (p, i) => i / p.n | 0, item = (p, i) => p.cats[cat(p, i)].items[i % p.n];
  const name = (p, i) => p.cats[cat(p, i)].np.replace('*', item(p, i));
  function say(p, k) {
    const is = i => p.cats[cat(p, i)].is + ' ' + item(p, i), a = name(p, k.a);
    if (k.t === 'is') return cap(`${a} ${is(k.b)}.`);
    if (k.t === 'not') return cap(`${a} ${p.cats[cat(p, k.b)].not} ${item(p, k.b)}.`);
    if (k.t === 'or') return cap(`${a} ${p.cats[cat(p, k.x)].is} either ${item(p, k.x)} or ${item(p, k.y)}.`);
    if (k.t === 'pair') return `Of ${a} and ${name(p, k.b)}, one ${is(k.x)} and the other ${is(k.y)}.`;
    return cap(p.cats[p.order].steps[k.t].replace('{a}', a).replace('{b}', name(p, k.b)));
  }
  const fits = { next: d => d === 1, later: d => d > 0, two: d => d === 2, near: d => d === 1 || d === -1 };

  // What is known: can[i][c] = which of category c the item i may still belong to; yes = pairs that are settled (i*100+j, i<j).
  function blank(p) { const N = p.cats.length * p.n, one = (1 << p.n) - 1; return { can: Array.from({ length: N }, (_, i) => p.cats.map((_, c) => c === cat(p, i) ? 1 << i % p.n : one)), yes: new Set() }; }
  const key = (i, j) => i < j ? i * 100 + j : j * 100 + i;
  const may = (p, s, i, j) => s.can[i][cat(p, j)] >> j % p.n & 1;
  function rule(p, s, i, j) { s.can[i][cat(p, j)] &= ~(1 << j % p.n); s.can[j][cat(p, i)] &= ~(1 << i % p.n); }
  // Settling a pair crosses out the rest of its row and column, as the page does by itself.
  function settle(p, s, i, j) { s.yes.add(key(i, j)); for (let k = 0; k < p.n; k++) { const x = cat(p, i) * p.n + k, y = cat(p, j) * p.n + k; if (x !== i) rule(p, s, x, j); if (y !== j) rule(p, s, i, y); } }

  // One clue looked at by itself: pairs it settles, pairs it rules out.
  function look(p, s, k) {
    const yes = [], no = [], out = (i, j) => { if (cat(p, i) !== cat(p, j) && may(p, s, i, j)) no.push([i, j]); };
    const sure = (i, j) => { if (!s.yes.has(key(i, j))) yes.push([i, j]); };
    if (k.t === 'is') sure(k.a, k.b); else if (k.t === 'not') out(k.a, k.b);
    else if (k.t === 'or') { for (let i = 0; i < p.n; i++) { const j = cat(p, k.x) * p.n + i; if (j !== k.x && j !== k.y) out(k.a, j); } }
    else if (k.t === 'pair') {
      const one = may(p, s, k.a, k.x) && may(p, s, k.b, k.y), two = may(p, s, k.a, k.y) && may(p, s, k.b, k.x);
      out(k.a, k.b);
      if (one && !two) { sure(k.a, k.x); sure(k.b, k.y); } else if (two && !one) { sure(k.a, k.y); sure(k.b, k.x); }
      else for (let i = 0; i < p.n; i++) { const j = cat(p, k.x) * p.n + i; if (j !== k.x && j !== k.y) { out(k.a, j); out(k.b, j); } }
      if (!yes.length) for (const z of [k.x, k.y]) for (let i = 0; i < p.n; i++) if (cat(p, k.a) === cat(p, k.b)) { const x = cat(p, k.a) * p.n + i; if (x !== k.a && x !== k.b) out(x, z); }
    } else {
      const o = p.order, f = fits[k.t]; out(k.a, k.b);
      for (let i = 0; i < p.n; i++) {
        if (s.can[k.a][o] >> i & 1 && ![...Array(p.n).keys()].some(j => s.can[k.b][o] >> j & 1 && f(i - j))) out(k.a, o * p.n + i);
        if (s.can[k.b][o] >> i & 1 && ![...Array(p.n).keys()].some(j => s.can[k.a][o] >> j & 1 && f(j - i))) out(k.b, o * p.n + i);
      }
    }
    return yes.length || no.length ? { yes, no } : null;
  }
  // The next thing that can be known. The same function solves and gives hints.
  function next(p, s) {
    const N = p.cats.length * p.n;
    for (let i = 0; i < N; i++) for (let c = 0; c < p.cats.length; c++) if (c !== cat(p, i) && bits[s.can[i][c]] === 1) { const j = c * p.n + low(s.can[i][c]); if (!s.yes.has(key(i, j))) return { why: 'left', a: i, b: j, yes: [[i, j]], no: [] }; }
    for (let q = 0; q < p.clues.length; q++) { const r = look(p, s, p.clues[q]); if (r) return Object.assign(r, { why: 'clue', clue: q }); }
    for (let i = 0; i < N; i++) for (let j = (cat(p, i) + 1) * p.n; j < N; j++) if (may(p, s, i, j) && !s.yes.has(key(i, j))) for (let c = 0; c < p.cats.length; c++) if (c !== cat(p, i) && c !== cat(p, j) && !(s.can[i][c] & s.can[j][c])) return { why: 'third', a: i, b: j, c, yes: [], no: [[i, j]] };
    return null;
  }
  const take = (p, s, r) => { r.no.forEach(([i, j]) => rule(p, s, i, j)); r.yes.forEach(([i, j]) => settle(p, s, i, j)); };
  const goal = p => p.cats.length * (p.cats.length - 1) / 2 * p.n;
  function solve(p, s) { s = s || blank(p); for (let r; (r = next(p, s));) take(p, s, r); return s.yes.size === goal(p) ? s : null; }

  function* make(seed, level) {
    const R = F.random(seed), n = [4, 4, 5][level], T = R.pick(themes), words = ['', '', '', '', 'Four', 'Five'][n];
    const chosen = R.mix([T.cats[0], ...R.mix(T.cats.slice(1)).slice(0, level ? 3 : 2)]);
    const cats = chosen.map(c => {
      let at = [...Array(c.items.length).keys()]; at = c.steps ? at.slice(0, n) : R.mix(at).slice(0, n);
      return { name: c.name, is: c.is, not: c.not, np: c.np, steps: c.steps, items: at.map(i => c.items[i]), labels: at.map(i => (c.short || c.items)[i]) };
    });
    const p = { kind: 'logic', level, theme: T.key, intro: T.intro.replace('{n}', words), n, cats, order: cats.findIndex(c => c.steps), clues: [] }, N = cats.length * n;
    // who[i] = which of the n things the item belongs to
    const who = cats.flatMap(() => R.mix([...Array(n).keys()])), same = (i, j) => who[i] === who[j], pos = i => who.slice(p.order * n, p.order * n + n).indexOf(who[i]);
    p.solution = []; for (let i = 0; i < N; i++) for (let j = (cat(p, i) + 1) * n; j < N; j++) if (same(i, j)) p.solution.push(key(i, j));
    yield;
    const pool = { is: [], not: [], or: [], pair: [], next: [], later: [], two: [], near: [] };
    for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) {
      if (cat(p, a) !== cat(p, b)) {
        if (a < b || R.next() < .5) (same(a, b) ? pool.is : pool.not).push({ t: same(a, b) ? 'is' : 'not', a, b });
        if (same(a, b)) for (let y = cat(p, b) * n; y < (cat(p, b) + 1) * n; y++) if (y !== b) pool.or.push({ t: 'or', a, x: Math.min(b, y), y: Math.max(b, y) });
      }
      if (cat(p, a) !== p.order && cat(p, b) !== p.order && !same(a, b)) for (const t of ['next', 'later', 'two', 'near']) if (fits[t](pos(a) - pos(b)) && (t !== 'near' || a < b)) pool[t].push({ t, a, b });
      if (a < b && !same(a, b)) for (let c = 0; c < cats.length; c++) if (c !== cat(p, a) && c !== cat(p, b)) { let x, y; for (let i = c * n; i < c * n + n; i++) { if (same(i, a)) x = i; if (same(i, b)) y = i; } pool.pair.push(x < y ? { t: 'pair', a, b, x, y } : { t: 'pair', a, b, x: y, y: x }); }
    }
    for (const t in pool) pool[t] = R.mix(pool[t]);
    const share = [{ is: 3, not: 4, or: 2, next: 2, later: 1, two: 1, near: 0, pair: 0 }, { is: 1, not: 3, or: 3, next: 2, later: 2, two: 2, near: 1, pair: 2 }, { is: 0, not: 2, or: 2, next: 2, later: 3, two: 2, near: 2, pair: 3 }][level];
    const bag = Object.keys(share).flatMap(t => Array(share[t]).fill(t));
    let s = blank(p), dull = 0;
    while (s.yes.size < goal(p)) {
      const t = dull > 60 ? 'not' : R.pick(bag), k = pool[t].pop(); if (!k) { dull++; if (dull > 400) { const e = pool.is.pop() || pool.not.pop() || pool.or.pop(); p.clues.push(e); solve2(p, s); } continue; }
      if (!look(p, s, k)) { dull++; continue; }
      p.clues.push(k); solve2(p, s); yield;
    }
    // Leave away what is not needed, the plain clues first.
    const plain = { is: 0, not: 1, or: 2 }, l = R.mix(p.clues).sort((a, b) => (plain[a.t] ?? 3) - (plain[b.t] ?? 3));
    for (const k of l) { const all = p.clues; p.clues = all.filter(q => q !== k); if (!solve(p)) p.clues = all; yield; }
    p.clues = R.mix(p.clues); p.text = p.clues.map(k => say(p, k)); return p;
  }
  function solve2(p, s) { for (let r; (r = next(p, s));) take(p, s, r); }

  // From her own marks (all right ones): [i, j, true|false]...
  function hint(p, marks) {
    const s = blank(p); marks.forEach(([i, j, yes]) => yes ? settle(p, s, i, j) : rule(p, s, i, j)); return next(p, s);
  }
  F.logic = { make, solve, hint, blank, next, take, name, cat, item, key, cap, themes, fits };
})(typeof window !== 'undefined' ? window : globalThis);
