/* App router, sign-in, waiting/pack reveal, confetti, and bootstrap */
let me = sessionStorage.getItem('ixc_u'), cur, first = false, busy = 0;

const err = (m, id) => {
  const e = cur == 'sign' ? $('#se') : $('#er');
  if (e) e.textContent = m;
  const i = id && $('#' + id);
  i && i.focus();
};

function paintPublic() {
  const o = isOpen(), j = $('#join');
  j.textContent = o ? 'Join the exchange' : 'Registration is closed';
  j.disabled = false;
  j.classList.toggle('sec', !o);
  const ft = $('#sf_foot');
  if (ft) ft.style.display = o ? '' : 'none';
  $('#sj').style.display = o ? '' : 'none';
  document.title = D.cfg.name;
}

function showClosedModal() {
  const d = $('#cdg');
  if (!d || d.open) return;
  $('#cdt').textContent = 'Registration is closed';
  $('#cdm').textContent = 'Were you able to register? Sign in and see who you got!';
  $('#cd_ask').style.display = '';
  $('#cd_sorry').style.display = 'none';
  d.showModal();
}

$('#cd_yes').onclick = () => {
  $('#cdg').close();
  go('sign');
};
$('#cd_no').onclick = () => {
  $('#cdt').textContent = 'Sorry, registration is closed';
  $('#cdm').textContent = "We're sorry you missed registration for this exchange. Please reach out to the organizer if you need help, or catch us at the next one!";
  $('#cd_ask').style.display = 'none';
  $('#cd_sorry').style.display = '';
};
$('#cd_ok').onclick = $('#cd_x').onclick = () => $('#cdg').close();

function go(s) {
  paintPublic();
  if (adm) s = 'admin';
  else if (s == 'admin') s = 'sign';
  if (s == 'reg' && !isOpen()) return toast('Registration is closed.', 'er');
  if ((s == 'wait' || s == 'rev') && !user(me)) {
    if (me) toast('Sign in again.', 'er');
    me = null; sessionStorage.removeItem('ixc_u'); s = 'landing';
  }
  cur = s;
  $$('.scr').forEach(e => e.classList.toggle('on', e.id == s));
  document.body.classList.toggle('dk', s == 'landing');
  document.body.classList.toggle('landing-on', s == 'landing');
  if (s != 'wait') $('#glow').className = '';
  $('#nav').textContent = me || adm ? 'Sign out' : 'Sign in';
  $('#nav').style.visibility = s == 'sign' ? 'hidden' : '';
  V.mode({ landing: 'land', wait: 'pack', rev: 'hang' }[s] || 'off');
  if (s == 'wait') paintWait();
  if (s == 'rev') paintRev();
  if (s == 'reg') paintReg();
  if (s == 'admin') paintAdmin();
}

async function signin() {
  const u = $('#s_u').value.trim().toLowerCase(), p = $('#s_p').value.trim();
  $('#se').textContent = '';
  if (!u || !p) { err('Enter your ID number or username and password.', 's_u'); return; }
  const b = $('#sb');
  b.disabled = true;
  await STORE_READY;
  if (u == 'katadmin' && p == 'katadmin1204') {
    b.disabled = false; adm = 1; sessionStorage.setItem('ixc_a', '1');
    me = null; sessionStorage.removeItem('ixc_u');
    $('#s_u').value = $('#s_p').value = ''; tab = 'Overview'; go('admin'); return;
  }
  let x = findUser(u);
  if (!x && fbDb) {
    await refreshStore();
    x = findUser(u);
  }
  if (!x) {
    b.disabled = false; err('Incorrect ID number, username, or password.'); return;
  }
  if (!x.h && x.authProvider === 'google') {
    b.disabled = false; err('This account uses Google Sign-In. Click "Continue with Google" above.'); return;
  }
  if (x.h != await sha(p)) {
    b.disabled = false; err('Incorrect ID number, username, or password.'); return;
  }
  b.disabled = false; me = x.u; sessionStorage.setItem('ixc_u', me);
  $('#s_u').value = $('#s_p').value = ''; go('wait');
}

async function signinGoogle(redirectUser = null) {
  if (busy) return;
  busy = 1;
  const b = $('#sg');
  b.disabled = true;
  $('#se').textContent = '';
  try {
    const gUser = redirectUser || await googlePopupAuth({ redirectOnBlocked: true });
    if (!gUser) return;
    await STORE_READY;
    let x = userByUid(gUser.uid) || userByEmail(gUser.email);
    if (!x && fbDb) {
      await refreshStore();
      x = userByUid(gUser.uid) || userByEmail(gUser.email);
    }
    if (x) {
      if (!x.uid && gUser.uid) {
        x.uid = gUser.uid;
        if (!x.email && gUser.email) x.email = gUser.email.toLowerCase();
        saveUser(x).catch(() => {});
      }
      me = x.u;
      sessionStorage.setItem('ixc_u', me);
      $('#s_u').value = $('#s_p').value = '';
      toast('Signed in with Google.', 'ok');
      go('wait');
      return;
    }
    if (isOpen()) {
      linkGoogleToReg(gUser);
      st = 0;
      keep();
      toast('Google connected! Complete your details to join.', 'ok');
      go('reg');
    } else {
      if (fbAuth && fbAuth.currentUser) fbAuth.signOut().catch(() => {});
      err('No registered account found for ' + (gUser.email || 'this Google account') + '. Registration is closed.');
    }
  } catch (gErr) {
    const msg = googleAuthErrorText(gErr);
    if (msg) err(msg);
  } finally {
    b.disabled = false;
    busy = 0;
  }
}

$('#sb').onclick = signin;
$('#sg').onclick = signinGoogle;
$('#sb').after($('#google-auth-divider'), $('.sf-sub'), $('#sg'));
$('#sj').onclick = () => go('reg');
$('#join').onmouseenter = () => {
  if (!isOpen()) showClosedModal();
};
$('#join').onclick = () => isOpen() ? go('reg') : showClosedModal();
$('#s_p').onkeydown = $('#s_u').onkeydown = e => { if (e.key == 'Enter') signin(); };
$('#nav').onclick = () => {
  if (me || adm) {
    me = null; adm = null;
    sessionStorage.removeItem('ixc_u'); sessionStorage.removeItem('ixc_a');
    if (fbAuth && fbAuth.currentUser) fbAuth.signOut().catch(() => {});
    go('landing');
  } else go('sign');
};
$('#wm').onclick = () => go(me ? 'wait' : 'landing');

$('#watermark').onclick = () => {
  const wrap = $('#watermark-wrap');
  const open = wrap.classList.toggle('open');
  $('#watermark').setAttribute('aria-expanded', String(open));
};
$('#watermark-wrap').addEventListener('mouseenter', () => $('#watermark').setAttribute('aria-expanded', 'true'));
$('#watermark-wrap').addEventListener('mouseleave', () => {
  if (!$('#watermark-wrap').classList.contains('open') && !$('#watermark-wrap').contains(document.activeElement)) {
    $('#watermark').setAttribute('aria-expanded', 'false');
  }
});
$('#watermark-wrap').addEventListener('focusin', () => $('#watermark').setAttribute('aria-expanded', 'true'));
$('#watermark-wrap').addEventListener('focusout', e => {
  if (!$('#watermark-wrap').contains(e.relatedTarget) && !$('#watermark-wrap').classList.contains('open')) {
    $('#watermark').setAttribute('aria-expanded', 'false');
  }
});
document.addEventListener('click', e => {
  const wrap = $('#watermark-wrap');
  if (!wrap.contains(e.target)) {
    wrap.classList.remove('open');
    $('#watermark').setAttribute('aria-expanded', 'false');
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    $('#watermark-wrap').classList.remove('open');
    $('#watermark').setAttribute('aria-expanded', 'false');
  }
});

/* Dark / Light Theme Toggle */
function syncThemeBtn() {
  const dk = document.documentElement.dataset.theme === 'dark';
  const b = $('#th');
  if (b) {
    b.setAttribute('aria-label', dk ? 'Switch to light mode' : 'Switch to dark mode');
    b.title = dk ? 'Switch to light mode' : 'Switch to dark mode';
  }
}
syncThemeBtn();
$('#th').onclick = () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem('ixc_theme', next); } catch (e) {}
  syncThemeBtn();
};

/* Waiting / Pack tear & Reveal */
const wstate = () => D.as ? (D.rv[me] ? 'seen' : D.as[me] ? 'ready' : 'out') : D.reg == 'open' ? 'open' : 'closed';

function paintWait(replay = false) {
  const u = user(me);
  if (!u) return go('landing');
  _lastWaitState = wstate();
  $('#wait .txt').classList.toggle('away', !!replay);
  const s = replay ? 'ready' : wstate();
  /* Show the animated 3D claw-machine picking scene while gathering registrants / preparing draw */
  V.mode((s == 'open' || s == 'closed') ? 'claw' : 'pack');
  const M = {
    open: ["You're registered.", "Wait for the draw."],
    closed: ["Registration is closed.", "Preparing the draw."],
    ready: ["Your pack is ready.", "Slide the zipper across to open."],
    seen: ["Your recipient", ""],
    out: ["Not in this draw.", "Ask the organizer."]
  }[s];
  const o = ORG[u.org] || ORG.none;
  $('#wn').innerHTML = `<i style="background:${o.p}"></i>${esc(u.nick)}`;
  $('#wh').textContent = M[0];
  $('#wp').textContent = M[1];
  $('#wp').style.display = M[1] ? '' : 'none';

  const b = $('#wb');
  b.style.display = s == 'ready' || s == 'seen' ? '' : 'none';
  b.textContent = s == 'ready' ? 'Open my pack' : 'View my card';
  $('#wr').style.display = s == 'seen' && D.as && D.as[me] ? '' : 'none';
  $('#pb-wrap').style.display = s == 'ready' ? '' : 'none';
  $('#pb i').style.width = '0%';
  $('#pb-pct').textContent = '0%';

  const m = $('#sm');
  m.style.display = /^demo\d$/.test(me) && (s == 'open' || s == 'seen') ? '' : 'none';
  m.textContent = s == 'seen' ? 'Simulate: open it again' : 'Simulate: see who you got';
  if (s == 'ready' && D.as && D.as[me]) FR.then(() => V.prep(getRecipientData()));

  V.pack(u.nick, s == 'ready', ev => {
    const t = $('#wait .txt'), gl = $('#glow');
    if (typeof ev == 'number') {
      const pct = Math.round(ev * 100);
      $('#pb i').style.width = pct + '%';
      $('#pb-pct').textContent = pct + '%';
    } else if (ev == 'start') {
      /* Blur & fade out screen texts as the pack moves to center and opens */
      t.classList.add('away');
      document.body.classList.add('dk');
    } else if (ev == 'glow') {
      if (!RM) gl.className = 'on';
    } else if (ev == 'reveal') {
      if (!RM) {
        gl.className = 'peak';
        setTimeout(() => { gl.className = ''; }, 420);
      }
      navigator.vibrate && navigator.vibrate(40);
      if (!RM) confetti();
    }
  }, () => {
    /* Zero-lag transition directly into the hanging 3D lanyard */
    if (cur == 'wait' && me) {
      if (!D.rv[me]) {
        markRevealed(me, Date.now());
        log('Recipient revealed', me);
      }
      $('#wait .txt').classList.remove('away');
      $('#glow').className = '';
      first = true;
      go('rev');
    }
  });
}

async function replayOpening() {
  if (busy || !me || !D.as || !D.as[me]) return;
  busy = 1;
  try {
    go('wait');
    paintWait(true);
    document.body.classList.add('dk');
    await FR;
    V.open();
  } finally {
    busy = 0;
  }
}

$('#wb').onclick = () => {
  if (wstate() == 'seen') { first = true; go('rev'); }
  else V.open();
};

$('#sm').onclick = async () => {
  if (busy || !/^demo\d$/.test(me)) return;
  busy = 1;
  try {
    if (wstate() == 'seen') { await clearRevealed(me); go('wait'); }
    else { await seedDemo(); await publish(); paintWait(); }
    toast('Registration is done. See who you got.', 'ok');
    await FR;
    V.open();
  } finally {
    busy = 0;
  }
};

function getRecipientData() {
  const d = D.as && D.as[me];
  if (!d) return null;
  const live = D.map && D.map[me] ? user(D.map[me]) : null;
  return {
    nick: d.nick,
    org: d.org,
    fun: d.fun,
    likes: d.likes || (live && live.likes) || '',
    color: d.color || (live && live.color) || ''
  };
}

function guessColorHex(str) {
  const s = (str || '').toLowerCase();
  const map = [
    ['cobalt', '#1E4ED8'], ['navy', '#1E3A8A'], ['sky', '#38BDF8'], ['blue', '#2563EB'],
    ['crimson', '#DC2626'], ['maroon', '#881337'], ['red', '#EF4444'], ['coral', '#FB7185'],
    ['pink', '#EC4899'], ['rose', '#F43F5E'], ['magenta', '#D946EF'],
    ['orange', '#F97316'], ['peach', '#FDBA74'], ['amber', '#F59E0B'], ['gold', '#D97706'], ['yellow', '#EAB308'],
    ['emerald', '#10B981'], ['sage', '#6B8E78'], ['olive', '#65A30D'], ['mint', '#34D399'], ['green', '#16A34A'],
    ['teal', '#14B8A6'], ['cyan', '#06B6D4'], ['turquoise', '#2DD4BF'],
    ['lavender', '#A78BFA'], ['violet', '#7C3AED'], ['purple', '#9333EA'], ['indigo', '#4F46E5'],
    ['brown', '#854D0E'], ['beige', '#D6C7B2'], ['cream', '#EFE6D5'],
    ['white', '#F5F5F4'], ['silver', '#94A3B8'], ['gray', '#64748B'], ['grey', '#64748B'], ['black', '#18181B']
  ];
  for (const [k, hex] of map) if (s.includes(k)) return hex;
  return null;
}

function paintRev() {
  const d = getRecipientData();
  if (!d) return go('wait');
  const o = ORG[d.org] || ORG.none;
  const revEl = $('#rev');
  revEl.style.setProperty('--rev-accent', o.p);
  revEl.dataset.org = d.org || 'none';
  $('#rn').textContent = d.nick;
  $('#ro').innerHTML = `<i style="background:${o.p}"></i><span>${esc(o.n)}</span>`;
  $('#rf').textContent = d.fun;
  const C = D.cfg;
  const swatch = guessColorHex(d.color);
  const colorDot = swatch ? `<span class="rev-swatch" style="background:${swatch}"></span>` : '';
  const clues = [
    `<div class="rev-clue full">
      <div class="rev-clue-hd">
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/></svg>
        <small>Preferred gifts</small>
      </div>
      <b>${esc(d.likes || 'Surprise me!')}</b>
    </div>`,
    `<div class="rev-clue">
      <div class="rev-clue-hd">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.6-.7 1.6-1.6 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.7-1.6 1.6-1.6H16c3.3 0 6-2.7 6-6 0-4.9-4.5-8.6-10-8.6z"/></svg>
        <small>Favorite color</small>
      </div>
      <b class="rev-color-val">${colorDot}<span>${esc(d.color || 'Any color')}</span></b>
    </div>`,
    `<div class="rev-clue">
      <div class="rev-clue-hd">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>
        <small>Gift budget</small>
      </div>
      <b>${esc(C.budget)}</b>
    </div>`
  ];
  $('#rc').innerHTML = clues.join('');
  const extra = [C.date, C.venue].filter(Boolean).join(' · ');
  $('#ri').textContent = extra;
  $('#ri').style.display = extra ? '' : 'none';
  V.hang(d, first);
  if (!V.gl) {
    FR.then(() => {
      const c = document.createElement('canvas'); c.width = 540; c.height = 720;
      const g = c.getContext('2d'); g.scale(.5, .5); drawCard(g, d);
      $('#fb').src = c.toDataURL(); $('#fb').style.display = 'block';
    });
  }
  if (first) { first = false; if (!RM) confetti(); }
}

$('#fl').onclick = () => V.flip();
$('#rp').onclick = replayOpening;
$('#wr').onclick = replayOpening;
$('#dl').onclick = async () => {
  try {
    await FR;
    const d = getRecipientData(), c = document.createElement('canvas'); c.width = 1080; c.height = 1440;
    drawCard(c.getContext('2d'), d);
    const b = await new Promise(r => c.toBlob(r, 'image/png')), a = document.createElement('a');
    a.href = URL.createObjectURL(b);
    a.download = 'YearEndParty-recipient-card.png';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast('Card downloaded.', 'ok');
  } catch (e) {
    toast('Could not complete the action. Try again.', 'er');
  }
};

let cfRun = 0;
function confetti() {
  if (cfRun) return;
  cfRun = 1;
  const c = $('#cf'), g = c.getContext('2d');
  c.width = innerWidth; c.height = innerHeight;
  const cs = ['#D92D43', '#F47827', '#D5AA65', '#26834D', '#FFF2D2'];
  const P = Array.from({ length: 110 }, () => ({
    x: Math.random() * c.width, y: -20 - Math.random() * c.height * .5,
    vx: (Math.random() - .5) * 2, vy: 2 + Math.random() * 3,
    r: Math.random() * 6, s: 5 + Math.random() * 7, c: cs[Math.random() * 5 | 0]
  }));
  let f = 0;
  (function a() {
    g.clearRect(0, 0, c.width, c.height);
    P.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.r += .1;
      g.save(); g.translate(p.x, p.y); g.rotate(p.r);
      g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); g.restore();
    });
    if (++f < 220) requestAnimationFrame(a);
    else { g.clearRect(0, 0, c.width, c.height); cfRun = 0; }
  })();
}

let _lastWaitState = null;

onStoreChange(() => {
  paintPublic();
  if (cur == 'wait') {
    const ns = wstate();
    if (ns !== _lastWaitState && !busy && !$('#wait .txt').classList.contains('away')) {
      _lastWaitState = ns;
      paintWait();
    }
  } else {
    _lastWaitState = null;
  }
  if (cur == 'admin' && !$('#ed').open && !$('#dg').open) {
    const ae = document.activeElement;
    if (!ae || !ae.closest('#am') || ae.tagName === 'BUTTON') {
      paintAdmin();
    }
  }
});

addEventListener('storage', () => {
  if (fbConnected) return;
  D = loadLocal(); paintPublic();
  if (cur == 'wait') paintWait();
  if (cur == 'admin') paintAdmin();
});

STORE_READY.then(async () => {
  _lastWaitState = me ? wstate() : null;
  const redirectFlow = sessionStorage.getItem('ixc_google_redirect_flow');
  if (redirectFlow === 'signin' || redirectFlow === 'register') {
    sessionStorage.removeItem('ixc_google_redirect_flow');
    try {
      const result = await fbAuth.getRedirectResult();
      if (result && result.user) {
        if (redirectFlow === 'register') {
          go(isOpen() ? 'reg' : 'sign');
          await finishGoogleRegistration(result.user);
        } else {
          go('sign');
          await signinGoogle(result.user);
        }
        return;
      }
    } catch (error) {
      go(redirectFlow === 'register' && isOpen() ? 'reg' : 'sign');
      const msg = googleAuthErrorText(error);
      if (msg) err(msg);
      return;
    }
  }
  go(adm ? 'admin' : user(me) ? 'wait' : 'landing');
});
