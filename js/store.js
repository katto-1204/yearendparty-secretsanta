/* Cloud Firestore data store (with real-time sync), hashing, and Secret Santa matching algorithms */
const K = 'ixc2';
const CFG = {
  name: 'Year End Party',
  date: 'December 17, 2026',
  venue: 'CityMall, Cabantian',
  budget: '₱100+',
  draw: true,
  done: false
};

const blank = () => ({
  u: [],
  reg: 'open',
  as: null,
  map: null,
  draft: null,
  draftAssisted: false,
  assisted: false,
  rv: {},
  man: {},
  pub: null,
  log: [],
  cfg: { ...CFG }
});

const DEMO_META = [
  { u: 'demo0', idn: '59800001', likes: 'Cute vinyl stickers, stationery', color: 'Crimson & gold' },
  { u: 'demo1', idn: '59800002', likes: 'Matcha latte, cozy mugs', color: 'Warm cream' },
  { u: 'demo2', idn: '59800003', likes: 'Desk puzzles, fidget toys', color: 'Cobalt blue' },
  { u: 'demo3', idn: '59800004', likes: 'Travel pouches, keychains', color: 'Sunset orange' },
  { u: 'demo4', idn: '59800005', likes: 'Sketchbooks, gel pens', color: 'Forest green' },
  { u: 'demo5', idn: '59800006', likes: 'Mini succulents, ceramic pots', color: 'Sage & beige' },
  { u: 'demo6', idn: '59800007', likes: 'Tote bags, retro pins', color: 'Matte black' }
];

function normalizeCfg(c) {
  const cfg = { ...CFG, ...(c || {}) };
  if (cfg.name == 'ITSXCETSO XMAS PARTY') cfg.name = CFG.name;
  if (!cfg.date || cfg.date == 'To be announced') cfg.date = CFG.date;
  if (!cfg.venue || cfg.venue == 'To be announced') cfg.venue = CFG.venue;
  return cfg;
}

function cleanUser(x) {
  const doc = {
    u: x.u,
    idn: x.idn || '',
    real: x.real || '',
    nick: x.nick || '',
    org: x.org || 'its',
    fun: x.fun || '',
    likes: x.likes || '',
    color: x.color || '',
    h: x.h || '',
    authProvider: x.authProvider || (x.uid ? 'google' : 'password'),
    t: x.t || Date.now()
  };
  if (x.uid) doc.uid = x.uid;
  if (x.email) doc.email = String(x.email).toLowerCase();
  if (x.out) doc.out = x.out;
  return doc;
}

function statePayload() {
  return {
    reg: D.reg || 'open',
    as: D.as || null,
    map: D.map || null,
    draft: D.draft || null,
    draftAssisted: !!D.draftAssisted,
    assisted: !!D.assisted,
    rv: D.rv || {},
    man: D.man || {},
    pub: D.pub || null,
    cfg: normalizeCfg(D.cfg)
  };
}

function applyStateDoc(s) {
  const b = blank();
  const data = s || {};
  D.reg = data.reg || b.reg;
  D.as = data.as || null;
  D.map = data.map || null;
  D.draft = data.draft || null;
  D.draftAssisted = !!data.draftAssisted;
  D.assisted = !!data.assisted;
  D.rv = data.rv || {};
  D.man = data.man || {};
  D.pub = data.pub || null;
  D.cfg = normalizeCfg(data.cfg);
}

const loadLocal = () => {
  let d;
  try { d = JSON.parse(localStorage.getItem(K)); } catch (e) {}
  d = d || blank();
  d.u = Array.isArray(d.u) ? d.u : [];
  d.rv = d.rv || {};
  d.man = d.man || {};
  d.log = Array.isArray(d.log) ? d.log : [];
  d.cfg = normalizeCfg(d.cfg);
  return d;
};

let D = loadLocal();
let fbConnected = false;
let fbLastError = null;
const _listeners = [];

const cacheLocal = () => {
  try { localStorage.setItem(K, JSON.stringify(D)); } catch (e) {}
};

function notifyStore() {
  cacheLocal();
  _listeners.forEach(fn => {
    try { fn(); } catch (e) { console.error(e); }
  });
}

function onStoreChange(fn) {
  _listeners.push(fn);
}

const stateRef = () => fbDb ? fbDb.collection('exchange').doc('state') : null;
const usersCol = () => fbDb ? fbDb.collection('users') : null;
const logsCol = () => fbDb ? fbDb.collection('logs') : null;

function handleFbError(e) {
  fbLastError = e;
  console.error('Firestore error:', e);
  if (e && e.code === 'permission-denied') {
    toast('Firestore permission denied. Check your Firebase security rules.', 'er');
  }
}

/* Initialize real-time Cloud Firestore listeners */
const STORE_READY = new Promise(resolve => {
  if (!fbDb) {
    resolve(false);
    return;
  }
  let gotState = false, gotUsers = false, settled = false;
  const finish = ok => {
    if (settled) return;
    settled = true;
    fbConnected = ok;
    resolve(ok);
  };
  const checkReady = () => {
    if (gotState && gotUsers) finish(true);
  };
  /* Safety timeout so UI never hangs if offline */
  const timer = setTimeout(() => finish(fbConnected), 6000);

  stateRef().onSnapshot(snap => {
    fbConnected = true;
    fbLastError = null;
    if (snap.exists) {
      applyStateDoc(snap.data());
    } else {
      applyStateDoc(null);
    }
    if (!gotState) {
      gotState = true;
      checkReady();
      if (settled) clearTimeout(timer);
    } else {
      notifyStore();
    }
  }, err => {
    handleFbError(err);
    clearTimeout(timer);
    finish(false);
  });

  usersCol().onSnapshot(snap => {
    fbConnected = true;
    fbLastError = null;
    const list = [];
    snap.forEach(doc => list.push(cleanUser({ u: doc.id, ...doc.data() })));
    list.sort((a, b) => (a.t || 0) - (b.t || 0));
    D.u = list;
    if (!gotUsers) {
      gotUsers = true;
      checkReady();
      if (settled) clearTimeout(timer);
    } else {
      notifyStore();
    }
  }, err => {
    handleFbError(err);
    clearTimeout(timer);
    finish(false);
  });

  logsCol().orderBy('t', 'desc').limit(200).onSnapshot(snap => {
    const items = [];
    snap.forEach(doc => items.push(doc.data()));
    D.log = items;
    if (settled) notifyStore();
  }, err => {
    console.warn('Firestore logs listener error:', err);
  });
});

async function refreshStore() {
  if (!fbDb) {
    D = loadLocal();
    return D;
  }
  try {
    const [sSnap, uSnap] = await Promise.all([stateRef().get(), usersCol().get()]);
    if (sSnap.exists) applyStateDoc(sSnap.data());
    else applyStateDoc(null);
    const list = [];
    uSnap.forEach(doc => list.push(cleanUser({ u: doc.id, ...doc.data() })));
    list.sort((a, b) => (a.t || 0) - (b.t || 0));
    D.u = list;
    fbConnected = true;
    cacheLocal();
  } catch (e) {
    handleFbError(e);
  }
  return D;
}

const load = () => D;

async function save() {
  cacheLocal();
  if (!fbDb) return;
  try {
    await stateRef().set(statePayload());
  } catch (e) {
    handleFbError(e);
    throw e;
  }
}

async function saveUser(uObj) {
  const clean = cleanUser(uObj);
  const idx = D.u.findIndex(x => x.u === clean.u);
  if (idx >= 0) D.u[idx] = clean;
  else D.u.push(clean);
  cacheLocal();
  if (!fbDb) return clean;
  try {
    await usersCol().doc(clean.u).set(clean);
    return clean;
  } catch (e) {
    handleFbError(e);
    throw e;
  }
}

async function registerUser(uObj) {
  const clean = cleanUser(uObj);
  if (!fbDb) {
    if (!isOpen()) throw 'closed';
    if (user(clean.u)) throw 'dup';
    if (userById(clean.idn)) throw 'dupid';
    D.u.push(clean);
    cacheLocal();
    return clean;
  }
  /* Check duplicate ID number or Google UID against live Firestore before transaction */
  if (clean.idn) {
    const idSnap = await usersCol().where('idn', '==', clean.idn).limit(1).get();
    if (!idSnap.empty) throw 'dupid';
  }
  if (clean.uid) {
    const uidSnap = await usersCol().where('uid', '==', clean.uid).limit(1).get();
    if (!uidSnap.empty) throw 'dupgoogle';
  }
  const sRef = stateRef();
  const uRef = usersCol().doc(clean.u);
  await fbDb.runTransaction(async tx => {
    const [sDoc, uDoc] = await Promise.all([tx.get(sRef), tx.get(uRef)]);
    const st = sDoc.exists ? sDoc.data() : { reg: 'open', cfg: CFG };
    const cfg = normalizeCfg(st.cfg);
    if ((st.reg || 'open') !== 'open' || cfg.done) throw 'closed';
    if (uDoc.exists) throw 'dup';
    tx.set(uRef, clean);
    if (!sDoc.exists) tx.set(sRef, statePayload());
  });
  if (!user(clean.u)) D.u.push(clean);
  cacheLocal();
  return clean;
}

async function deleteUser(username) {
  D.u = D.u.filter(y => y.u !== username);
  cacheLocal();
  if (!fbDb) return;
  try {
    await usersCol().doc(username).delete();
  } catch (e) {
    handleFbError(e);
    throw e;
  }
}

async function markRevealed(username, ts = Date.now()) {
  D.rv[username] = ts;
  cacheLocal();
  if (!fbDb) return;
  try {
    await stateRef().set({ rv: { [username]: ts } }, { merge: true });
  } catch (e) {
    handleFbError(e);
  }
}

async function clearRevealed(username) {
  delete D.rv[username];
  cacheLocal();
  if (!fbDb) return;
  try {
    await stateRef().set({ rv: { [username]: firebase.firestore.FieldValue.delete() } }, { merge: true });
  } catch (e) {
    handleFbError(e);
  }
}

async function resetAllData() {
  D = blank();
  cacheLocal();
  if (!fbDb) return;
  try {
    const [uSnap, lSnap] = await Promise.all([usersCol().get(), logsCol().get()]);
    const docs = [...uSnap.docs, ...lSnap.docs];
    for (let i = 0; i < docs.length; i += 400) {
      const batch = fbDb.batch();
      docs.slice(i, i + 400).forEach(d => batch.delete(d.ref));
      await batch.commit();
    }
    await stateRef().set(statePayload());
  } catch (e) {
    handleFbError(e);
    throw e;
  }
}

const user = n => D.u.find(x => x.u == n);
const userById = id => D.u.find(x => x.idn && x.idn === id);
const userByUid = uid => D.u.find(x => x.uid && x.uid === uid);
const userByEmail = em => em ? D.u.find(x => x.email && x.email === String(em).toLowerCase()) : null;
const findUser = q => user(q) || userById(q) || userByEmail(q);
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

async function commit(m) {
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
  await save();
}

async function publish() {
  await commit(makeDraft());
}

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
  const toAdd = [];
  N.forEach((n, i) => {
    const uname = 'demo' + i;
    if (!user(uname)) {
      const uObj = cleanUser({
        u: uname,
        idn: '5980000' + (i + 1),
        real: 'Demo ' + i,
        nick: n,
        org: i < 4 ? 'its' : 'cetso',
        fun: F[i],
        likes: L[i],
        color: C[i],
        h,
        t: Date.now() + i
      });
      D.u.push(uObj);
      toAdd.push(uObj);
    }
  });
  cacheLocal();
  if (fbDb && toAdd.length) {
    const batch = fbDb.batch();
    toAdd.forEach(uObj => batch.set(usersCol().doc(uObj.u), uObj));
    await batch.commit();
  }
}

async function log(a, by = 'Organizer') {
  const entry = { a, by, t: Date.now() };
  (D.log = D.log || []).unshift(entry);
  cacheLocal();
  if (!fbDb) return;
  try {
    await logsCol().add(entry);
  } catch (e) {
    console.warn('Could not write log entry:', e);
  }
}
