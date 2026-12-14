/* Shared constants, DOM selectors, and UI helpers */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion:reduce)').matches;

const FONT = '"Plus Jakarta Sans",sans-serif';
const GOLD = '#D5AA65';
const CREAM = '#FFF2D2';
const FOR = '#123D30';

/* Canonical die-cut card silhouette matching the reference (normalized [u, v] in 0..1, clockwise) */
const CARD_POLY = [
  [0.155, 0.000],
  [0.505, 0.000],
  [0.580, 0.056],
  [0.935, 0.056],
  [1.000, 0.105],
  [1.000, 0.850],
  [0.838, 0.980],
  [0.625, 0.980],
  [0.595, 1.000],
  [0.505, 1.000],
  [0.475, 0.976],
  [0.062, 0.976],
  [0.000, 0.928],
  [0.000, 0.308],
  [0.036, 0.275],
  [0.036, 0.242],
  [0.018, 0.225],
  [0.018, 0.065],
  [0.072, 0.016],
  [0.132, 0.016]
];

const ORG = {
  its: { n: 'ITS Creatives Team', p: '#E60012', c: '#B8000E', d: '#6E0008', g: '#FF2A1F' },
  cetso: { n: 'CETSO Media Team', p: '#FF6B00', c: '#FF4500', d: '#B83200', g: '#FFA84C' },
  none: { n: 'Select your team', p: '#1F8A52', c: '#14663C', d: '#0B3A23', g: '#54C987' }
};

const EMB = {
  its: `<img src="${LOGO_SRC.its}" alt="" class="team-logo">`,
  cetso: `<img src="${LOGO_SRC.cetso}" alt="" class="team-logo">`
};

const FR = Promise.all([
  typeof LR !== 'undefined' ? LR : Promise.resolve(),
  typeof JERSEYS_READY !== 'undefined' ? JERSEYS_READY : Promise.resolve(),
  ...[400, 600, 700, 800].map(w => document.fonts.load(w + ' 40px "Plus Jakarta Sans"'))
]).catch(() => {});

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

let _tt;
function toast(m, t) {
  const e = $('#ts');
  e.textContent = m;
  e.className = 'on ' + (t || '');
  clearTimeout(_tt);
  _tt = setTimeout(() => { e.className = ''; }, 2600);
}

const ask = (t, m, ok, one, bad, inp) => new Promise(r => {
  $('#dt').textContent = t;
  $('#dm').textContent = m;
  const k = $('#dk'), i = $('#di'), d = $('#dg');
  k.textContent = ok;
  k.style.background = bad ? '#B3202F' : '';
  k.style.color = bad ? '#fff' : '';
  $('#dc').style.display = one ? 'none' : '';
  i.style.display = inp ? '' : 'none';
  i.value = '';
  d.returnValue = '';
  d.onclose = () => r(d.returnValue == 'y' && (inp ? i.value.trim() : true));
  k.onclick = () => {
    if (inp && !i.value.trim()) return i.focus();
    d.close('y');
  };
  $('#dc').onclick = () => d.close('n');
  d.showModal();
});

$('#ts').onclick = e => { e.target.className = ''; };
