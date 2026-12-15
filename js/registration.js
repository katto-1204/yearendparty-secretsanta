/* 5-step Registration flow & live interactive card preview */
const BL = { name: '', nick: '', idn: '', org: '', fun: '', likes: '', color: '', un: '', pw: '', pw2: '', uid: '', email: '', gName: '', gPhoto: '' };
let rg = { ...BL }, st = 0, dir = 1;
try {
  const k = JSON.parse(sessionStorage.getItem('ixc_r'));
  if (k) { rg = { ...BL, ...k.rg }; st = Math.min(k.st, 3); }
} catch (e) {}

const keep = () => sessionStorage.setItem('ixc_r', JSON.stringify({ rg: { ...rg, pw: '', pw2: '' }, st }));

const GOOGLE_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>`;

function suggestUsername(email, nick) {
  let base = ((email || '').split('@')[0] || nick || 'santa').toLowerCase().replace(/\W+/g, '').slice(0, 16);
  if (base.length < 3) base = (base + 'santa').slice(0, 8);
  let cand = base, n = 1;
  while (user(cand) || cand === 'katadmin') {
    cand = (base.slice(0, 17) + n++);
  }
  return cand;
}

function linkGoogleToReg(gUser) {
  rg.uid = gUser.uid || '';
  rg.email = (gUser.email || '').toLowerCase();
  rg.gName = gUser.displayName || '';
  rg.gPhoto = gUser.photoURL || '';
  if (!rg.name.trim() && rg.gName) rg.name = rg.gName;
  if (!rg.un.trim()) rg.un = suggestUsername(rg.email, rg.nick);
  rg.pw = '';
  rg.pw2 = '';
  keep();
}

const STEPS = [
  () => `<h2>Your details</h2><label>Full name<input id="f_name" autocomplete="name" value="${esc(rg.name)}"></label><label>Codename<input id="f_nick" maxlength="24" placeholder="Your secret codename" value="${esc(rg.nick)}"></label><label>ID number<input id="f_id" inputmode="numeric" maxlength="8" pattern="598[0-9]{5}" placeholder="598XXXXX" value="${esc(rg.idn)}"></label><p class="hn">8-digit ID starting with 598. You can sign in with Google, your ID number, or username.</p>`,
  () => `<h2>Select your team</h2><div class="teams">${['its', 'cetso'].map(o => `<button type="button" class="team ${rg.org == o ? 'sel' : ''}" data-o="${o}" aria-label="${ORG[o].n}">${EMB[o]}</button>`).join('')}</div>`,
  () => `<h2>Give your Santa some clues</h2>
    <label>Fun fact<textarea id="f_fun" maxlength="180" rows="3" placeholder="I collect stickers.">${esc(rg.fun)}</textarea></label>
    <label>Preferred gifts <small style="color:var(--t2);font-weight:500">(optional)</small><input id="f_likes" maxlength="100" placeholder="Iced coffee, keychains, desk toys…" value="${esc(rg.likes)}"></label>
    <label>Favorite color <small style="color:var(--t2);font-weight:500">(optional)</small><input id="f_color" maxlength="40" placeholder="Sage green, crimson, matte black…" value="${esc(rg.color)}"></label>
    <p class="hn"><span id="cnt">${rg.fun.length}</span>/180 · Shown on your card to help your Secret Santa.</p>`,
  () => rg.uid
    ? `<h2>Account connected</h2>
      <div class="g-linked">
        <div class="g-linked-info">
          ${rg.gPhoto ? `<img class="g-linked-av" src="${esc(rg.gPhoto)}" alt="" referrerpolicy="no-referrer">` : `<span class="g-linked-av">${esc((rg.gName || rg.email || 'G')[0].toUpperCase())}</span>`}
          <div class="g-linked-txt"><b>${esc(rg.gName || 'Google Account')}</b><small>${esc(rg.email)}</small></div>
        </div>
        <button type="button" class="g-unlink" id="rg_unlink">Use password instead</button>
      </div>
      <label>Username<input id="f_un" autocomplete="username" autocapitalize="none" value="${esc(rg.un)}"></label>
      <p class="hn">Protected by Google Sign-In — no password needed.</p>`
    : `<h2>Create your account</h2>
      <button type="button" class="btn-google" id="rg_google">${GOOGLE_SVG}<span>Continue with Google (Recommended)</span></button>
      <div class="auth-div"><span>or use username &amp; password</span></div>
      <label>Username<input id="f_un" autocomplete="username" autocapitalize="none" value="${esc(rg.un)}"></label><label>Password<input id="f_pw" type="password" autocomplete="new-password" value="${esc(rg.pw)}"><button type="button" class="eye" data-t="f_pw">Show</button></label><label>Confirm password<input id="f_pw2" type="password" autocomplete="new-password" value="${esc(rg.pw2)}"></label>`,
  () => `<h2>Check your details</h2>${[['Full name', rg.name], ['Codename', rg.nick], ['ID number', rg.idn], ['Team', ORG[rg.org].n], ['Fun fact', rg.fun], rg.likes.trim() && ['Gift hints', rg.likes], rg.color.trim() && ['Favorite vibe', rg.color], ['Username', rg.un], ['Sign-in', rg.uid ? 'Google (' + rg.email + ')' : 'Username & password']].filter(Boolean).map(([a, b]) => `<div class="rvi"><small>${a}</small><b>${esc(b)}</b></div>`).join('')}`
];

const IDS = { f_name: 'name', f_nick: 'nick', f_id: 'idn', f_fun: 'fun', f_likes: 'likes', f_color: 'color', f_un: 'un', f_pw: 'pw', f_pw2: 'pw2' };
const SL = ['Name', 'Team', 'About', 'Account', 'Review'];

async function finishGoogleRegistration(gUser) {
  await STORE_READY;
  let existing = userByUid(gUser.uid) || userByEmail(gUser.email);
  if (!existing && fbDb) {
    await refreshStore();
    existing = userByUid(gUser.uid) || userByEmail(gUser.email);
  }
  if (existing) {
    me = existing.u;
    sessionStorage.setItem('ixc_u', me);
    rg = { ...BL }; st = 0;
    sessionStorage.removeItem('ixc_r');
    toast('Account found! Signed in with Google.', 'ok');
    go('wait');
    return;
  }
  if (!isOpen()) {
    if (fbAuth && fbAuth.currentUser) fbAuth.signOut().catch(() => {});
    err('Registration closed while Google sign-in was in progress. Sign in with an existing account.');
    return;
  }
  linkGoogleToReg(gUser);
  paintReg();
  toast('Google account connected.', 'ok');
}

function pvDraw() {
  const g = $('#pv').getContext('2d');
  g.clearRect(0, 0, 540, 720);
  g.save();
  g.scale(.5, .5);
  drawCard(g, {
    nick: rg.nick.trim() || 'Codename',
    org: rg.org || 'none',
    fun: rg.fun.trim() || 'Your fun fact.',
    likes: rg.likes.trim(),
    color: rg.color.trim()
  });
  g.restore();
}

function paintReg() {
  keep();
  const f = $('#fm');
  if (!$('#stp')) {
    f.innerHTML = `<div id="stp" role="group" aria-label="Registration progress"><i id="stf"></i>${SL.map((n, i) => `<div class="si" data-i="${i}"><button type="button" aria-label="${n}"><b><em>${i + 1}</em><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></b><span>${n}</span></button></div>`).join('')}</div><div id="sbd"></div>`;
  }
  $('#stp').style.setProperty('--p', st / 4);
  $$('#stp .si').forEach((l, i) => {
    l.classList.toggle('done', i < st);
    l.classList.toggle('on', i == st);
    const b = l.firstChild;
    b.disabled = i >= st;
    i == st ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current');
  });

  const bd = $('#sbd');
  const fill = () => {
    bd.innerHTML = STEPS[st]() + `<p class="err" id="er" role="alert"></p><div class="row"><button type="button" class="btn sec" id="bk">Back</button><button type="button" class="btn" id="nx">${st == 4 ? 'Join the exchange' : 'Continue'}</button></div>`;
    FR.then(pvDraw);
    const i = bd.querySelector('input,textarea');
    i && i.focus({ preventScroll: true });
    if (!RM && window.gsap) gsap.from(bd.children, { opacity: 0, y: 12, duration: .45, stagger: .045, ease: 'power3.out', clearProps: 'all' });
  };

  if (RM || !window.gsap || !bd.firstChild) { fill(); return; }
  gsap.killTweensOf(bd);
  gsap.to(bd, {
    opacity: 0, x: -20 * dir, duration: .15, ease: 'power1.in',
    onComplete: () => {
      fill();
      gsap.fromTo(bd, { opacity: 0, x: 20 * dir }, { opacity: 1, x: 0, duration: .38, ease: 'power3.out', clearProps: 'all' });
    }
  });
}

function chkReg() {
  const r = rg;
  if (st == 0) {
    if (!r.name.trim()) return ['Enter your name.', 'f_name'];
    if (!r.nick.trim()) return ['Enter your codename.', 'f_nick'];
    if (!ID_RE.test(r.idn.trim())) return ['Enter a valid 8-digit ID number (598XXXXX).', 'f_id'];
    if (userById(r.idn.trim())) return ['This ID number is already registered.', 'f_id'];
  }
  if (st == 1 && !r.org) return ['Select your team.'];
  if (st == 2 && !r.fun.trim()) return ['Enter a fun fact.', 'f_fun'];
  if (st == 3) {
    if (!/^\w{3,20}$/.test(r.un)) return ['Use letters, numbers, or underscores.', 'f_un'];
    if (user(r.un.toLowerCase()) || r.un.toLowerCase() == 'katadmin') return ['This username is already in use.', 'f_un'];
    if (r.uid) {
      if (userByUid(r.uid)) return ['This Google account is already registered. Sign in instead.'];
    } else {
      if (r.pw.length < 8) return ['Use at least eight characters.', 'f_pw'];
      if (r.pw != r.pw2) return ['The passwords do not match.', 'f_pw2'];
    }
  }
}

async function nextReg() {
  const e = chkReg();
  if (e) { err(...e); return; }
  if (st < 4) { dir = 1; st++; paintReg(); return; }
  await submitReg();
}

async function submitReg() {
  if (busy) return;
  busy = 1;
  const b = $('#nx');
  b.disabled = true;
  try {
    await STORE_READY;
    if (!isOpen()) throw 'closed';
    const u = rg.un.toLowerCase(), idn = rg.idn.trim();
    if (user(u)) throw 'dup';
    if (userById(idn)) throw 'dupid';
    if (rg.uid && userByUid(rg.uid)) throw 'dupgoogle';
    const h = rg.uid ? '' : await sha(rg.pw);
    await registerUser({
      u, idn, real: rg.name.trim(), nick: rg.nick.trim(), org: rg.org,
      fun: rg.fun.trim(), likes: rg.likes.trim(), color: rg.color.trim(),
      h, uid: rg.uid || '', email: rg.email || '',
      authProvider: rg.uid ? 'google' : 'password',
      t: Date.now()
    });
    log('Participant registered' + (rg.uid ? ' (Google)' : ''), u);
    me = u;
    sessionStorage.setItem('ixc_u', me);
    rg = { ...BL }; st = 0;
    sessionStorage.removeItem('ixc_r');
    toast('Registration complete.', 'ok');
    go('wait');
  } catch (x) {
    b.disabled = false;
    err(
      x == 'closed' ? 'Registration is closed.'
      : x == 'dup' ? 'This username is already in use.'
      : x == 'dupid' ? 'This ID number is already registered.'
      : x == 'dupgoogle' ? 'This Google account is already registered. Sign in instead.'
      : x && x.code === 'permission-denied' ? 'Database permission denied. Ask the organizer to check Firebase rules.'
      : 'Could not complete the action. Try again.'
    );
  } finally {
    busy = 0;
  }
}

$('#fm').oninput = e => {
  const k = IDS[e.target.id];
  if (!k) return;
  if (k == 'idn') e.target.value = e.target.value.replace(/\D/g, '').slice(0, 8);
  rg[k] = e.target.value;
  keep();
  if (k == 'fun') $('#cnt').textContent = rg.fun.length;
  $('#er').textContent = '';
  pvDraw();
};

$('#fm').onclick = async e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id == 'bk') { st ? (dir = -1, st--, paintReg()) : go('landing'); }
  else if (b.id == 'nx') nextReg();
  else if (b.id == 'rg_google') {
    if (busy) return;
    busy = 1;
    b.disabled = true;
    $('#er').textContent = '';
    try {
      const gUser = await googlePopupAuth({ redirectOnBlocked: true, redirectFlow: 'register' });
      if (gUser) await finishGoogleRegistration(gUser);
    } catch (gErr) {
      b.disabled = false;
      const msg = googleAuthErrorText(gErr);
      if (msg) err(msg);
    } finally {
      busy = 0;
    }
  } else if (b.id == 'rg_unlink') {
    rg.uid = rg.email = rg.gName = rg.gPhoto = '';
    keep();
    if (fbAuth && fbAuth.currentUser) fbAuth.signOut().catch(() => {});
    paintReg();
  } else if (b.closest('#stp')) {
    const i = +b.closest('.si').dataset.i;
    if (i < st) { dir = -1; st = i; paintReg(); }
  } else if (b.dataset.o) {
    rg.org = b.dataset.o;
    $$('.team').forEach(x => x.classList.toggle('sel', x.dataset.o == rg.org));
    $('#er').textContent = '';
    pvDraw();
  }
};

$('#fm').onkeydown = e => {
  if (e.key == 'Enter' && e.target.tagName == 'INPUT') { e.preventDefault(); nextReg(); }
};

document.addEventListener('click', e => {
  const b = e.target.closest('.eye');
  if (!b) return;
  const ids = b.dataset.t == 'f_pw' ? ['f_pw', 'f_pw2'] : [b.dataset.t];
  const h = $('#' + ids[0]).type == 'password';
  ids.forEach(i => $('#' + i) && ($('#' + i).type = h ? 'text' : 'password'));
  b.textContent = h ? 'Hide' : 'Show';
});

const pw = $('#pvw'), pvf = $('#pvf');
pw.onpointermove = e => {
  if (e.pointerType === 'touch') return;
  const r = pvf.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width - .5;
  const y = (e.clientY - r.top) / r.height - .5;
  pvf.style.transform = `rotateY(${x * 18}deg) rotateX(${-y * 18}deg)`;
  pvf.style.setProperty('--gx', ((x + .5) * 100).toFixed(1) + '%');
  pvf.style.setProperty('--gy', ((y + .5) * 100).toFixed(1) + '%');
  pvf.style.setProperty('--go', '1');
};
pw.onpointerleave = () => {
  pvf.style.transform = '';
  pvf.style.setProperty('--go', '0');
};
