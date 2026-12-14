/* Organizer dashboard: participants, manual/auto draw, assignments, settings, activity log */
let adm = sessionStorage.getItem('ixc_a'), tab = 'Overview', aq = '', af = '', as_ = '';

const NAV_ICONS = {
  Overview: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="9" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/><rect x="14" y="12" width="7" height="9" rx="2"/><rect x="3" y="16" width="7" height="5" rx="2"/></svg>',
  Participants: '<svg viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  Draw: '<svg viewBox="0 0 24 24"><path d="M12 3l2.4 5.2L20 10.6l-5.6 2.4L12 18.2l-2.4-5.2L4 10.6l5.6-2.4z"/></svg>',
  Assignments: '<svg viewBox="0 0 24 24"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
  Settings: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  Activity: '<svg viewBox="0 0 24 24"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>'
};

const TAB_SUB = {
  Overview: 'Monitor sign-ups, draw progress, and reveal activity at a glance.',
  Participants: 'Review registered participants, manage eligibility, or export the roster.',
  Draw: 'Generate a randomized derangement or pin manual pairings before publishing.',
  Assignments: 'Verify pairings and track who has opened their recipient card.',
  Settings: 'Configure event details, gift budget, and draw availability.',
  Activity: 'Audit log of registration, organizer actions, and card reveals.'
};

const fmt = t => t ? new Date(t).toLocaleString('en-PH', { timeZone: 'Asia/Manila', dateStyle: 'medium', timeStyle: 'short' }) : '';
const team = o => `<span class="pill ${o}"><i class="dot" style="background:${ORG[o].p}"></i>${ORG[o].n}</span>`;
const avatar = (name, o) => {
  const ch = (String(name || '?').trim()[0] || '?').toUpperCase();
  const bg = o && ORG[o] ? ORG[o].p : '#123D30';
  return `<span class="av-cell"><i class="av" style="background:${bg}">${esc(ch)}</i><span>${esc(name)}</span></span>`;
};
const pill = (text, cls = 'mute') => `<span class="pill ${cls}">${esc(text)}</span>`;
const btn = (a, label, sec, arg = '') => `<button class="btn ${sec ? 'sec' : ''}" data-a="${a}" data-u="${arg}">${label}</button>`;
const mini = (a, label, id, danger = false) => `<button class="mini ${danger ? 'danger' : ''}" data-a="${a}" data-u="${esc(id)}">${label}</button>`;

const table = (head, rows, empty) => rows.length
  ? `<div class="tw"><table><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`
  : `<div class="empty-box">${empty}</div>`;

const stats = a => `<div class="st">${a.map(([k, v, extra = '', accent = '']) => `<div${accent ? ` style="--accent:${accent}"` : ''}><span>${k}</span><b>${v}</b>${extra}</div>`).join('')}</div>`;

const stateBadge = () => {
  if (D.cfg.done) return pill('Event completed', 'gold');
  if (D.as) return pill('Draw published', 'ok');
  if (D.draft) return pill('Draft ready', 'gold');
  return D.reg == 'open' ? pill('Registration open', 'ok') : pill('Registration closed', 'mute');
};

const stateLine = () => `<p class="hn">Registration is <b>${D.reg == 'open' ? 'open' : 'closed'}</b> · Draw ${D.as ? 'published ' + fmt(D.pub) : D.draft ? 'draft is ready to publish' : 'has not been generated yet'}.</p>`;

const summary = m => {
  const ids = Object.keys(m);
  return stats([
    ['Assignments', ids.length, '', '#0C231B'],
    ['Unique recipients', new Set(Object.values(m)).size, '', '#229456'],
    ['Self-assignments', ids.filter(g => m[g] == g).length, '', '#D92D43'],
    ['Unassigned', pool().filter(x => !m[x.u]).length, '', '#D6AB63']
  ]);
};

const checks = m => {
  if (!m) return '';
  const k = Object.keys(m), v = Object.values(m);
  const items = [
    [pool().every(x => m[x.u]), 'Everyone has a recipient', 'Some participants lack an assignment'],
    [new Set(v).size == v.length, 'Every recipient is unique', 'Duplicate recipient detected'],
    [k.every(g => m[g] != g), 'Zero self-assignments', 'A participant drew themselves']
  ];
  return `<div class="chk-list">${items.map(([ok, y, n]) => `<span class="chk ${ok ? '' : 'bad'}">${ok ? '✓' : '✕'} ${ok ? y : n}</span>`).join('')}</div>`;
};

const regCard = () => {
  const o = D.reg == 'open';
  const cls = D.as ? 'is-pub' : o ? '' : 'is-closed';
  const ico = D.as ? '✦' : o ? '●' : '■';
  return `<div class="rc ${cls}"><div class="rc-l"><div class="rc-ico">${ico}</div><div><b>Registration is ${o ? 'open' : 'closed'}</b><span>${D.as ? 'The draw is published and participants can open their packs.' : o ? 'Participants can register and preview their cards.' : 'New registrations are paused while preparing the draw.'}</span></div></div><button class="btn" data-a="reg">${o ? 'Close registration' : 'Open registration'}</button></div>`;
};

const actions = () => D.as
  ? btn('go', 'View assignments', 0, 'Assignments')
  : D.reg == 'open'
    ? ''
    : !D.cfg.draw
      ? '<p class="hn">The draw is currently turned off in Settings.</p>'
      : D.draft
        ? btn('pub', 'Publish draw') + btn('go', 'Review assignments', 1, 'Assignments') + btn('gen', 'Regenerate', 1)
        : btn('gen', 'Generate draw');

function manual() {
  if (D.as || D.reg == 'open' || !D.cfg.draw) return '';
  const P = pool(), c = manualCheck(), used = new Set(Object.values(D.man));
  return `<div class="adm-card"><h3>Manual assignments</h3><p class="hn">Pin specific pairings below. Any row left on Random will be paired automatically.</p>` +
    table(
      ['Gift giver', 'Recipient', 'State'],
      P.map(g => [
        avatar(g.nick, g.org),
        `<select data-g="${g.u}" aria-label="Recipient for ${esc(g.nick)}"><option value="">Random</option>${P.filter(t => t != g).map(t => `<option value="${t.u}" ${D.man[g.u] == t.u ? 'selected' : ''} ${used.has(t.u) && D.man[g.u] != t.u ? 'disabled' : ''}>${esc(t.nick)} (${t.u})</option>`).join('')}</select>`,
        D.man[g.u] ? pill('Pinned', 'gold') : pill('Random', 'mute')
      ]),
      'No eligible participants yet.'
    ) +
    (c.e ? `<p class="err" role="alert">${c.e}</p>` : '') + `</div>`;
}

const filters = () => `<div class="fl"><input id="aq" placeholder="Search by name, codename, or username…" aria-label="Search" value="${esc(aq)}"><select id="af" aria-label="Team"><option value="">All teams</option>${['its', 'cetso'].map(o => `<option value="${o}" ${af == o ? 'selected' : ''}>${ORG[o].n}</option>`).join('')}</select><select id="as" aria-label="Status"><option value="">All statuses</option>${(tab == 'Participants' ? [['in', 'Eligible'], ['out', 'Excluded']] : [['in', 'Revealed'], ['out', 'Not revealed']]).map(([v, n]) => `<option value="${v}" ${as_ == v ? 'selected' : ''}>${n}</option>`).join('')}</select></div><div id="al"></div>`;

function list() {
  const f = x => (!af || x.org == af) && (x.real + ' ' + x.nick + ' ' + x.u + ' ' + (x.idn || '')).toLowerCase().includes(aq);
  if (tab == 'Participants') {
    return table(
      ['Participant', 'ID Number', 'Codename', 'Username', 'Team', 'Status', 'Actions'],
      D.u.filter(x => f(x) && (!as_ || (as_ == 'out') == !!x.out)).map(x => [
        avatar(x.real, x.org), x.idn ? `<code>${esc(x.idn)}</code>` : '—', esc(x.nick), `<code>${esc(x.u)}</code>`, team(x.org),
        x.out ? pill('Excluded', 'warn') : pill('Eligible', 'ok'),
        mini('view', 'View', x.u) + (D.as ? '' : mini('edit', 'Edit', x.u)) + (D.reg == 'open' && !D.as ? mini('elig', x.out ? 'Include' : 'Exclude', x.u) + mini('del', 'Remove', x.u, true) : '')
      ]),
      'No matching participants found.'
    );
  }
  const src = D.as || D.draft || {};
  return table(
    ['Gift giver', 'Recipient', 'Giver team', 'Recipient team', 'Reveal status', 'Reveal time', 'Actions'],
    Object.keys(src).filter(g => user(g) && f(user(g)) && (!as_ || (as_ == 'in') == !!D.rv[g])).map(g => {
      const a = user(g), r = D.as ? D.as[g] : user(src[g]);
      return [
        avatar(a.nick, a.org), avatar(r.nick, r.org), team(a.org), team(r.org),
        D.rv[g] ? pill('Revealed', 'ok') : pill('Not revealed', 'mute'),
        fmt(D.rv[g]) || '—',
        mini('view', 'View giver', g)
      ];
    }),
    'No matching assignments found.'
  );
}

const VIEWS = {
  Overview: () => {
    const total = D.as ? Object.keys(D.as).length : D.u.length;
    const rev = Object.keys(D.rv).length;
    const pct = total ? Math.round(rev / total * 100) : 0;
    return regCard() +
      stats([
        ['Participants', D.u.length, `<span class="st-sub">${pool().length} eligible</span>`, '#0C231B'],
        ['ITS Creatives', D.u.filter(x => x.org == 'its').length, '', '#D92D43'],
        ['CETSO Media', D.u.filter(x => x.org == 'cetso').length, '', '#F47827'],
        ['Revealed', rev, `<div class="st-bar"><i style="width:${pct}%"></i></div><span class="st-sub">${pct}% opened</span>`, '#229456']
      ]) +
      stateLine() +
      `<div class="row">${actions()}</div>` +
      `<div class="row">${btn('seed', 'Add sample participants', 1)}${btn('rst', 'Reset data', 1)}</div>` +
      `<div class="adm-note"><b>Firebase Cloud Firestore ${fbConnected ? 'Connected' : '(Offline / Fallback)'}:</b> Accounts, draw state, and reveals sync in real time via project <code>yep-santa</code>. Sample accounts: <code>demo0</code>–<code>demo6</code> · Password: <code>demo123</code></div>`;
  },
  Participants: () => `<div class="row">${D.reg == 'open' && !D.as ? btn('add', 'Add participant') : ''}${btn('pcsv', 'Export CSV', 1)}</div>` + filters(),
  Draw: () => regCard() +
    stats([
      ['Eligible pool', pool().length, '', '#0C231B'],
      ['ITS Creatives', pool().filter(x => x.org == 'its').length, '', '#D92D43'],
      ['CETSO Media', pool().filter(x => x.org == 'cetso').length, '', '#F47827']
    ]) +
    (D.draft || D.map && D.as ? summary(D.draft || D.map) + ((D.as ? D.assisted : D.draftAssisted) ? '<p class="hn">Organizer-assisted draw (includes pinned manual pairings).</p>' : '') : '') +
    (D.as ? stateLine() + stats([['Revealed', Object.keys(D.rv).length + ' / ' + Object.keys(D.as).length, '', '#229456']]) + checks(D.map) : '') +
    `<div class="row">${actions()}</div>` + manual(),
  Assignments: () => D.as || D.draft
    ? checks(D.as ? D.map : D.draft) + filters() + `<div class="row">${btn('csv', 'Export CSV', 1)}</div>`
    : '<div class="empty-box">No draw assignments yet. Close registration and generate a draw first.</div>',
  Settings: () => {
    const C = D.cfg;
    return regCard() + `<div class="adm-card sf"><div class="sf-grid">${[['name', 'Event name'], ['budget', 'Gift budget'], ['date', 'Event date'], ['venue', 'Event venue']].map(([k, n]) => `<label>${n}<input id="c_${k}" maxlength="80" value="${esc(C[k])}"></label>`).join('')}</div><div class="ck-group"><label class="ck"><input type="checkbox" id="c_draw" ${C.draw ? 'checked' : ''}><span><b>Allow the draw</b><br><small style="color:var(--t2)">Enable generating and publishing Secret Santa pairings</small></span></label><label class="ck"><input type="checkbox" id="c_done" ${C.done ? 'checked' : ''} ${D.as ? '' : 'disabled'}><span><b>Mark event completed</b><br><small style="color:var(--t2)">Locks registration after the draw is published</small></span></label></div><p class="err" id="ce" role="alert"></p><div class="row">${btn('cfg', 'Save settings')}</div></div>`;
  },
  Activity: () => table(
    ['Action', 'By', 'Time'],
    (D.log || []).map(l => [esc(l.a), pill(l.by, l.by == 'Organizer' ? 'gold' : 'mute'), fmt(l.t)]),
    'No activity logged yet.'
  )
};

function paintAdmin() {
  const counts = {
    Participants: D.u.length || '',
    Assignments: D.as ? Object.keys(D.as).length : D.draft ? Object.keys(D.draft).length : '',
    Activity: (D.log || []).length || ''
  };
  const dotCls = D.as ? 'pub' : D.reg == 'open' ? '' : 'closed';
  $('#an').innerHTML =
    `<div class="an-brand"><b>Organizer</b><i class="an-dot ${dotCls}" title="${D.as ? 'Published' : D.reg == 'open' ? 'Open' : 'Closed'}"></i></div>` +
    Object.keys(VIEWS).map(k => `<button class="${k == tab ? 'sel' : ''}" data-a="go" data-u="${k}">${NAV_ICONS[k] || ''}<span>${k}</span>${counts[k] !== undefined && counts[k] !== '' ? `<em class="an-cnt" style="font-style:normal">${counts[k]}</em>` : ''}</button>`).join('');

  $('#am').innerHTML =
    `<div class="adm-hd"><div><h2>${tab}</h2><p>${TAB_SUB[tab] || ''}</p></div>${stateBadge()}</div>` +
    VIEWS[tab]();
  const l = $('#al');
  if (l) l.innerHTML = list();
}

function downloadCSV(name, rows) {
  const c = v => '"' + String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""') + '"';
  const l = document.createElement('a');
  l.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(c).join(',')).join('\n')], { type: 'text/csv' }));
  l.download = name;
  l.click();
}

function editUser(x) {
  if (D.as || (!x && D.reg != 'open')) return;
  const d = $('#ed'), f = $('#ef'), v = x || { real: '', nick: '', idn: '', org: '', fun: '', likes: '', color: '' };
  $('#et').textContent = x ? 'Edit participant' : 'Add participant';
  f.innerHTML = `<label>Full name<input name="real" value="${esc(v.real)}"></label><label>Codename<input name="nick" maxlength="24" value="${esc(v.nick)}"></label><label>ID number<input name="idn" inputmode="numeric" maxlength="8" placeholder="598XXXXX" value="${esc(v.idn || '')}"></label><label>Team<select name="org"><option value="">Select team</option>${['its', 'cetso'].map(o => `<option value="${o}" ${v.org == o ? 'selected' : ''}>${ORG[o].n}</option>`).join('')}</select></label><label>Fun fact<textarea name="fun" maxlength="180" rows="3">${esc(v.fun)}</textarea></label><label>Gift hints (optional)<input name="likes" maxlength="100" value="${esc(v.likes || '')}"></label><label>Favorite color / vibe (optional)<input name="color" maxlength="40" value="${esc(v.color || '')}"></label>${x ? '' : '<label>Username<input name="un" autocapitalize="none" autocomplete="off"></label><label>Password<input name="pw" type="password" autocomplete="new-password"></label>'}<p class="err" role="alert"></p><div class="row"><button type="button" class="btn sec">Cancel</button><button class="btn">Save</button></div>`;
  return new Promise(res => {
    d.onclose = () => res();
    f.querySelector('.sec').onclick = () => d.close();
    f.onsubmit = async e => {
      e.preventDefault();
      const q = Object.fromEntries(new FormData(f)), bad = m => f.querySelector('.err').textContent = m;
      const real = q.real.trim(), nick = q.nick.trim(), idn = (q.idn || '').replace(/\D/g, '').trim(), fun = q.fun.trim(), likes = (q.likes || '').trim(), color = (q.color || '').trim();
      if (!real) return bad('Enter the full name.');
      if (!nick) return bad('Enter a codename.');
      if (!ID_RE.test(idn)) return bad('Enter a valid 8-digit ID number (598XXXXX).');
      const dupId = userById(idn);
      if (dupId && dupId !== x) return bad('This ID number is already registered.');
      if (!q.org) return bad('Select a team.');
      if (!fun) return bad('Enter a fun fact.');
      const b = f.querySelector('.btn:not(.sec)');
      b.disabled = true;
      try {
        if (x) {
          Object.assign(x, { real, nick, idn, org: q.org, fun, likes, color });
          await saveUser(x);
          await log('Participant updated: ' + nick);
        } else {
          const u = q.un.trim().toLowerCase();
          if (!/^\w{3,20}$/.test(u)) { b.disabled = false; return bad('Use letters, numbers, or underscores.'); }
          if (user(u) || u == 'katadmin') { b.disabled = false; return bad('This username is already in use.'); }
          if (q.pw.length < 8) { b.disabled = false; return bad('Use at least eight characters.'); }
          await saveUser({ u, idn, real, nick, org: q.org, fun, likes, color, h: await sha(q.pw), t: Date.now() });
          await log('Participant added: ' + nick);
        }
        d.close();
        toast('Saved.', 'ok');
      } catch (errObj) {
        b.disabled = false;
        bad(errObj && errObj.code === 'permission-denied' ? 'Firestore permission denied.' : 'Could not save participant. Try again.');
      }
    };
    d.showModal();
  });
}

const ACT = {
  go: k => { tab = k; aq = af = as_ = ''; },
  add: () => editUser(),
  edit: (id, x) => editUser(x),
  cfg: async () => {
    const v = {};
    for (const k of ['name', 'date', 'venue', 'budget']) {
      v[k] = $('#c_' + k).value.trim();
      if (!v[k]) { $('#ce').textContent = 'Fill in all fields.'; $('#c_' + k).focus(); return 'keep'; }
    }
    v.draw = $('#c_draw').checked;
    v.done = !!D.as && $('#c_done').checked;
    Object.assign(D.cfg, v);
    if (!v.draw) D.draft = null;
    await save();
    log('Settings updated');
    paintPublic();
    toast('Settings saved.', 'ok');
  },
  pcsv: () => downloadCSV('ITSXCETSO-participants.csv', [['Full name', 'ID Number', 'Codename', 'Username', 'Team', 'Fun fact', 'Gift hints', 'Favorite vibe', 'Status', 'Registered'], ...D.u.map(x => [x.real, x.idn || '', x.nick, x.u, ORG[x.org].n, x.fun, x.likes || '', x.color || '', x.out ? 'Excluded: ' + x.out : 'Eligible', fmt(x.t)])]),
  reg: async () => {
    if (D.as) {
      if (!await ask('Open registration?', 'This deletes the published draw. Everyone gets a new recipient after the next draw.', 'Delete draw and open', 0, 1)) return;
      D.as = D.map = D.draft = D.pub = null; D.rv = {}; D.man = {}; D.assisted = false; D.cfg.done = false; D.reg = 'open';
      await save();
      paintPublic(); log('Published draw deleted and registration opened'); return toast('Registration opened.', 'ok');
    }
    const o = D.reg == 'open';
    if (!await ask(o ? 'Close registration?' : 'Open registration?', o ? 'Participants cannot register after this action.' : 'Participants can register again.' + (D.draft || Object.keys(D.man).length ? ' Draft and manual assignments will be deleted.' : ''), o ? 'Close registration' : 'Open registration')) return;
    D.reg = o ? 'closed' : 'open'; D.draft = null; D.man = {};
    await save();
    paintPublic(); log(o ? 'Registration closed' : 'Registration opened');
    if (o) log('Participant pool frozen: ' + pool().length);
    toast(o ? 'Registration closed.' : 'Registration opened.', 'ok');
  },
  gen: async () => {
    if (D.as || D.reg == 'open' || !D.cfg.draw) return;
    if (pool().length < 2) return toast('At least two participants are required.', 'er');
    const again = D.draft;
    if (again && !await ask('Replace the draft?', 'The current assignments will be deleted.', 'Regenerate')) return;
    const m = draftFrom();
    if (!m) return toast('Change the assignments to complete the draw.', 'er');
    D.draft = m; D.draftAssisted = Object.keys(D.man).length > 0;
    await save();
    log(again ? 'Draft regenerated' : 'Draw generated');
    toast('Draw generated.', 'ok');
  },
  pub: async () => {
    if (!D.draft || D.as || !D.cfg.draw || !valid(D.draft) || !await ask('Publish the draw?', 'Participants can reveal their recipients. Assignments cannot change after publication.', 'Publish')) return;
    D.assisted = D.draftAssisted; await commit(D.draft); log('Draw published'); toast('Draw published.', 'ok');
  },
  view: (id, x) => ask(x.nick, `Full name: ${x.real}${x.idn ? '\nID number: ' + x.idn : ''}\nUsername: ${x.u}\nSign-in: ${x.authProvider === 'google' ? 'Google' + (x.email ? ' (' + x.email + ')' : '') : 'Username & password'}\nTeam: ${ORG[x.org].n}\nFun fact: ${x.fun}${x.likes ? '\nGift hints: ' + x.likes : ''}${x.color ? '\nFavorite vibe: ' + x.color : ''}\nRegistered: ${fmt(x.t)}\nStatus: ${x.out ? 'Excluded. ' + x.out : 'Eligible'}${D.as && D.as[x.u] ? '\nReveal: ' + (D.rv[x.u] ? fmt(D.rv[x.u]) : 'Not revealed') : ''}`, 'Close', 1),
  elig: async (id, x) => {
    if (x.out) { delete x.out; await saveUser(x); return log('Participant included: ' + x.nick); }
    const why = await ask('Exclude this participant?', 'This participant will not receive an assignment.', 'Exclude', 0, 1, 1);
    if (why) { x.out = why; await saveUser(x); log('Participant excluded: ' + x.nick); }
  },
  del: async (id, x) => {
    if (await ask('Remove this participant?', 'The account will be deleted.', 'Remove', 0, 1)) {
      await deleteUser(x.u); log('Participant removed: ' + x.nick);
    }
  },
  seed: async () => {
    if (D.as || D.reg != 'open') return toast('Open registration first.', 'er');
    await seedDemo(); log('Sample participants added'); toast('Samples added. Password: demo123', 'ok');
  },
  rst: async () => {
    if (await ask('Reset all database data?', 'All participants, logs, and the draw will be permanently deleted from Firebase.', 'Reset', 0, 1)) {
      await resetAllData(); toast('Data reset.', 'ok');
    }
  },
  csv: () => {
    const src = D.as || D.draft, rows = [['Giver', 'Recipient', 'Giver team', 'Recipient team', 'Revealed']];
    for (const g in src) {
      const a = user(g), r = D.as ? D.as[g] : user(src[g]);
      rows.push([a.nick, r.nick, ORG[a.org].n, ORG[r.org].n, fmt(D.rv[g])]);
    }
    downloadCSV('ITSXCETSO-assignments.csv', rows);
  }
};

$('#admin').oninput = e => {
  const t = e.target;
  if (t.id == 'aq') aq = t.value.toLowerCase();
  else if (t.id == 'af') af = t.value;
  else if (t.id == 'as') as_ = t.value;
  else if (t.dataset.g) {
    t.value ? D.man[t.dataset.g] = t.value : delete D.man[t.dataset.g];
    D.draft = null; save().catch(() => {}); log('Manual assignment changed'); paintAdmin(); return;
  } else return;
  $('#al').innerHTML = list();
};

$('#admin').onclick = async e => {
  const b = e.target.closest('[data-a]');
  if (!b || !adm || busy) return;
  busy = 1;
  let r;
  try {
    if (!fbConnected && b.dataset.a !== 'go') await refreshStore();
    r = await ACT[b.dataset.a](b.dataset.u, user(b.dataset.u));
  } catch (errObj) {
    console.error(errObj);
    toast('Could not complete the action. Try again.', 'er');
  } finally { busy = 0; }
  if (adm && r != 'keep') paintAdmin();
};
