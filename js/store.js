/* LocalStorage data store, hashing, and Secret Santa derangement / matching algorithms */
const K = 'ixc2';
const CFG = {
  name: 'Year End Party',
  date: 'December 17, 2026',
  venue: 'CityMall, Cabantian',
  budget: '₱100+',
  draw: true,
  done: false
};

const blank = () => ({ u: [], reg: 'open', as: null, rv: {}, man: {}, cfg: { ...CFG } });

const DEMO_META = [
  { u: 'demo0', idn: '59800001', likes: 'Cute vinyl stickers, stationery', color: 'Crimson & gold' },
  { u: 'demo1', idn: '59800002', likes: 'Matcha latte, cozy mugs', color: 'Warm cream' },
  { u: 'demo2', idn: '59800003', likes: 'Desk puzzles, fidget toys', color: 'Cobalt blue' },
  { u: 'demo3', idn: '59800004', likes: 'Travel pouches, keychains', color: 'Sunset orange' },
  { u: 'demo4', idn: '59800005', likes: 'Sketchbooks, gel pens', color: 'Forest green' },
  { u: 'demo5', idn: '59800006', likes: 'Mini succulents, ceramic pots', color: 'Sage & beige' },
  { u: 'demo6', idn: '59800007', likes: 'Tote bags, retro pins', color: 'Matte black' }
];

const load = () => {
  let d;
  try { d = JSON.parse(localStorage.getItem(K)); } catch (e) {}
  d = d || blank();
  d.man = d.man || {};
  d.cfg = { ...CFG, ...d.cfg };
  if (d.cfg.name == 'ITSXCETSO XMAS PARTY') d.cfg.name = CFG.name;
  if (!d.cfg.date || d.cfg.date == 'To be announced') d.cfg.date = CFG.date;
  if (!d.cfg.venue || d.cfg.venue == 'To be announced') d.cfg.venue = CFG.venue;
  /* Backfill demo accounts created before ID number / preferred gifts / favorite color fields existed */
  if (Array.isArray(d.u)) {
    DEMO_META.forEach(m => {
      const x = d.u.find(u => u.u == m.u);
      if (x) {
        if (!x.idn) x.idn = m.idn;
        if (!x.likes) x.likes = m.likes;
        if (!x.color) x.color = m.color;
      }
    });
  }
  return d;
};

let D = load();
const save = () => { try { localStorage.setItem(K, JSON.stringify(D)); } catch (e) {} };
const user = n => D.u.find(x => x.u == n);
const userById = id => D.u.find(x => x.idn && x.idn === id);
const findUser = q => user(q) || userById(q);
const ID_RE = /^598\d{5}$/;

const sha = async p => {
  try {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('ixc:' + p));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  } catch (e) {
    return btoa(p);
  }
};

const rint = n => {
  const m = Math.floor(2 ** 32 / n) * n;
  let x;
  do { x = crypto.getRandomValues(new Uint32Array(1))[0]; } while (x >= m);
  return x % n;
};

function derange(ids) {
  let a;
  do {
    a = ids.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = rint(i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
  } while (a.some((v, i) => v === ids[i]));
  return a;
}

const isOpen = () => D.reg == 'open' && !D.cfg.done;
const pool = () => D.u.filter(x => !x.out);
const makeDraft = () => {
  const ids = pool().map(x => x.u), p = derange(ids);
  return Object.fromEntries(ids.map((g, i) => [g, p[i]]));
};

/* Bipartite matching: checks whether remaining unassigned givers can still form a valid draw */
function feasible(G, T) {
  const own = {};
  const tryG = (g, seen) => T.some(t => {
    if (t == g || seen[t]) return false;
    seen[t] = 1;
    if (!own[t] || tryG(own[t], seen)) { own[t] = g; return true; }
    return false;
  });
  return G.every(g => tryG(g, {}));
}

function manualCheck() {
  const ids = pool().map(x => x.u), m = D.man, used = new Set();
  for (const g in m) {
    if (!ids.includes(g) || !ids.includes(m[g])) return { e: 'Change the assignments to complete the draw.' };
    if (g == m[g]) return { e: 'A participant cannot receive their own name.' };
    if (used.has(m[g])) return { e: 'This recipient already has an assignment.' };
    used.add(m[g]);
  }
  const G = ids.filter(g => !m[g]), T = ids.filter(t => !used.has(t));
  return feasible(G, T) ? { G, T } : { e: 'Change the assignments to complete the draw.' };
}

function draftFrom() {
  const c = manualCheck();
  if (c.e) return null;
  const { G, T } = c, a = T.slice();
  do {
    for (let i = a.length - 1; i > 0; i--) {
      const j = rint(i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
  } while (G.some((g, i) => g == a[i]));
  return { ...D.man, ...Object.fromEntries(G.map((g, i) => [g, a[i]])) };
}

const valid = m => {
  const ids = pool().map(x => x.u), r = ids.map(g => m[g]);
  return ids.length > 1 && Object.keys(m).length == ids.length && new Set(r).size == ids.length && r.every((t, i) => ids.includes(t) && t != ids[i]);
};

function commit(m) {
  D.as = {};
  for (const g in m) {
    const r = user(m[g]);
    D.as[g] = { nick: r.nick, org: r.org, fun: r.fun, likes: r.likes || '', color: r.color || '' };
  }
  D.map = m;
  D.draft = null;
  D.reg = 'closed';
  D.rv = {};
  D.pub = Date.now();
  save();
}

function publish() { commit(makeDraft()); }

async function seedDemo() {
  const h = await sha('demo123');
  const N = ['Kat', 'Mika', 'Jo', 'Lia', 'Rey', 'Tin', 'Max'];
  const F = [
    'I collect stickers.',
    'I bake bread at night.',
    'I can solve a cube in one minute.',
    'I have visited twelve islands.',
    'I draw with my left hand.',
    'I keep three plants alive.',
    'I know every lyric of one old song.'
  ];
  const L = [
    'Cute vinyl stickers, stationery',
    'Matcha latte, cozy mugs',
    'Desk puzzles, fidget toys',
    'Travel pouches, keychains',
    'Sketchbooks, gel pens',
    'Mini succulents, ceramic pots',
    'Tote bags, retro pins'
  ];
  const C = ['Crimson & gold', 'Warm cream', 'Cobalt blue', 'Sunset orange', 'Forest green', 'Sage & beige', 'Matte black'];
  N.forEach((n, i) => {
    if (!user('demo' + i)) {
      D.u.push({ u: 'demo' + i, idn: '5980000' + (i + 1), real: 'Demo ' + i, nick: n, org: i < 4 ? 'its' : 'cetso', fun: F[i], likes: L[i], color: C[i], h, t: Date.now() });
    }
  });
}

const log = (a, by = 'Organizer') => {
  (D.log = D.log || []).unshift({ a, by, t: Date.now() });
  save();
};
