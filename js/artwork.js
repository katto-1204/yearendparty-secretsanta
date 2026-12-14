/* Procedural Canvas 2D artwork: shared source for 3D textures, live preview, and PNG download */
const rr = (g, x, y, w, h, r) => {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
};

const tx = (g, s, x, y, z, w, c, a, mw) => {
  g.font = `${w} ${z}px ${FONT}`;
  g.fillStyle = c;
  g.textAlign = a || 'left';
  mw ? g.fillText(s, x, y, mw) : g.fillText(s, x, y);
};

const star = (g, x, y, R, r, n, o) => {
  g.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = o + i * Math.PI / n, q = i % 2 ? r : R;
    g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  g.closePath();
};

function fit(g, s, w, mx, mn, wt) {
  let z = mx;
  g.font = `${wt} ${z}px ${FONT}`;
  while (z > mn && g.measureText(s).width > w) {
    z -= 2;
    g.font = `${wt} ${z}px ${FONT}`;
  }
  return z;
}

function wrap(g, s, w) {
  const p = [];
  for (let x of s.split(/\s+/)) {
    while (g.measureText(x).width > w) {
      let i = x.length;
      while (i > 1 && g.measureText(x.slice(0, i)).width > w) i--;
      p.push(x.slice(0, i));
      x = x.slice(i);
    }
    p.push(x);
  }
  const o = [];
  let l = '';
  for (const x of p) {
    const t = l ? l + ' ' + x : x;
    if (l && g.measureText(t).width > w) {
      o.push(l);
      l = x;
    } else l = t;
  }
  if (l) o.push(l);
  return o;
}

const seed = n => () => (n = (n * 16807) % 2147483647) / 2147483647;
const lg = (g, x0, y0, x1, y1, st) => {
  const l = g.createLinearGradient(x0, y0, x1, y1);
  st.forEach((c, i) => l.addColorStop(i / (st.length - 1), c));
  return l;
};
const rg2 = (g, x, y, r0, r1, st) => {
  const l = g.createRadialGradient(x, y, r0, x, y, r1);
  st.forEach((c, i) => l.addColorStop(i / (st.length - 1), c));
  return l;
};
const foilG = (g, x0, y0, x1, y1) => lg(g, x0, y0, x1, y1, ['#8C6428', '#F6DC9C', '#B8883E', '#FFF0C4', '#A97A32', '#EBCB85', '#8C6428']);
const poly = (g, p) => { g.beginPath(); p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); };

/* Rounded-corner path for the die-cut card silhouette (pad insets from outer edge; mirror=true for back face) */
function cardPath(g, w, h, pad = 0, rad = 16, mirror = false) {
  const pts = CARD_POLY.map(([u, v]) => [
    pad + (mirror ? 1 - u : u) * (w - pad * 2),
    pad + v * (h - pad * 2)
  ]);
  const n = pts.length;
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n];
    const d1 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1;
    const d2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) || 1;
    const r = Math.min(rad, d1 * .35, d2 * .35);
    const ax = p1[0] - (p1[0] - p0[0]) / d1 * r;
    const ay = p1[1] - (p1[1] - p0[1]) / d1 * r;
    const bx = p1[0] + (p2[0] - p1[0]) / d2 * r;
    const by = p1[1] + (p2[1] - p1[1]) / d2 * r;
    if (i === 0) g.moveTo(ax, ay);
    else g.lineTo(ax, ay);
    g.quadraticCurveTo(p1[0], p1[1], bx, by);
  }
  g.closePath();
}
const shade = (g, b, y, f) => { g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = b; g.shadowOffsetY = y; f(); g.restore(); };

const GREEN = ['#0C2E20', '#14452F', '#1D6040', '#26834D', '#3C9A5F'];

function needles(g, R, x0, y0, x1, y1, n, len, cols) {
  const a = Math.atan2(y1 - y0, x1 - x0);
  g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const t = R(), x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
    const s = R() < .5 ? -1 : 1, b = a + s * (.45 + R() * .75), l = len * (.5 + R() * .6) * (1 - t * .45);
    g.strokeStyle = cols[R() * cols.length | 0];
    g.lineWidth = 2.5 + R() * 3;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(b) * l * .5, y + Math.sin(b) * l * .5 + 4, x + Math.cos(b) * l, y + Math.sin(b) * l);
    g.stroke();
  }
}

function bough(g, R, x0, y0, x1, y1, w) {
  g.strokeStyle = '#3A2410';
  g.lineWidth = 9;
  g.beginPath();
  g.moveTo(x0, y0);
  g.lineTo(x1, y1);
  g.stroke();
  needles(g, R, x0, y0, x1, y1, w || 200, 78, GREEN);
}

function ball(g, x, y, r, c, d) {
  shade(g, 18, 10, () => {
    g.fillStyle = rg2(g, x - r * .35, y - r * .4, r * .05, r * 1.25, ['#fff', c, d]);
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  });
  g.fillStyle = foilG(g, x - r * .3, y - r * 1.3, x + r * .3, y - r);
  rr(g, x - r * .24, y - r * 1.22, r * .48, r * .3, 3);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,.55)';
  g.beginPath();
  g.ellipse(x - r * .38, y - r * .42, r * .2, r * .12, -.7, 0, 7);
  g.fill();
}

function glint(g, x, y, r, c) {
  g.fillStyle = rg2(g, x, y, 0, r, [c || 'rgba(255,240,200,.95)', 'rgba(255,210,120,0)']);
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fill();
}

function flake(g, x, y, r, c) {
  g.save();
  g.translate(x, y);
  g.strokeStyle = c;
  g.lineWidth = r / 9;
  g.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    g.rotate(Math.PI / 3);
    g.beginPath();
    g.moveTo(0, 0); g.lineTo(r, 0);
    g.moveTo(r * .55, 0); g.lineTo(r * .78, r * .22);
    g.moveTo(r * .55, 0); g.lineTo(r * .78, -r * .22);
    g.stroke();
  }
  g.restore();
}

function gift(g, x, y, w, h, c, d, rib) {
  shade(g, 22, 14, () => {
    g.fillStyle = lg(g, x, y, x + w, y + h, [c, d]);
    rr(g, x, y, w, h, 8);
    g.fill();
  });
  g.fillStyle = lg(g, x, y, x, y + 30, [c, d]);
  rr(g, x - 8, y - 6, w + 16, 30, 6);
  g.fill();
  g.fillStyle = foilG(g, x + w * .4, y, x + w * .6, y + h);
  g.fillRect(x + w * .43, y - 6, w * .14, h + 6);
  for (const m of [-1, 1]) {
    g.strokeStyle = rib || '#F0CF8A';
    g.lineWidth = 11;
    g.beginPath();
    g.moveTo(x + w / 2, y - 8);
    g.bezierCurveTo(x + w / 2 + m * w * .45, y - 62, x + w / 2 + m * w * .4, y + 6, x + w / 2, y - 8);
    g.stroke();
  }
}

function goldStar(g, x, y, r) {
  glint(g, x, y, r * 2.8, 'rgba(255,224,150,.6)');
  shade(g, 14, 6, () => {
    g.fillStyle = foilG(g, x - r, y - r, x + r, y + r);
    star(g, x, y, r, r * .44, 5, -Math.PI / 2);
    g.fill();
  });
  g.fillStyle = 'rgba(255,248,220,.75)';
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + i * 1.2566;
    poly(g, [[x, y], [x + Math.cos(a) * r * .92, y + Math.sin(a) * r * .92], [x + Math.cos(a + .628) * r * .42, y + Math.sin(a + .628) * r * .42]]);
    g.fill();
  }
}

function tree(g, x, y, s, c1, c2) {
  const R = seed(91);
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.fillStyle = lg(g, -30, 0, 30, 0, ['#2b1807', '#7a4a1e', '#2b1807']);
  g.fillRect(-28, -10, 56, 80);
  for (let i = 0; i < 6; i++) {
    const w = 215 - i * 29, yy = -i * 66, h = 148 - i * 8, edge = [[0, yy - h]];
    for (let k = 0; k <= 12; k++) {
      const u = k / 12;
      edge.push([w - 2 * w * u, yy + (k % 2 ? -24 : 8) + Math.sin(u * Math.PI) * 16]);
    }
    shade(g, 20, 12, () => {
      g.fillStyle = lg(g, -w, yy, w * .6, yy - h, ['#08251A', '#1C5C3C', '#2E8A55']);
      poly(g, edge);
      g.fill();
    });
    for (let k = 0; k < 70; k++) {
      const u = R() * 2 - 1, t = R();
      const px = u * w * t, py = yy - h * (1 - t) - R() * 8;
      g.strokeStyle = GREEN[2 + (R() * 3 | 0)];
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(px, py);
      g.lineTo(px + u * 18, py + 13 + R() * 9);
      g.stroke();
    }
  }
  g.strokeStyle = foilG(g, -200, 0, 200, -300);
  g.lineWidth = 7;
  for (const [a, b, c, d, e, f] of [[-165, -40, -20, 40, 150, -90], [-118, -170, 0, -95, 108, -215], [-68, -295, 0, -245, 56, -322]]) {
    g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(c, d, e, f); g.stroke();
  }
  [[-130, -12, 20, c1], [95, -38, 24, '#D5AA65'], [-20, -52, 17, c2], [-70, -145, 19, '#D5AA65'], [70, -162, 18, c1], [12, -218, 15, c2], [-32, -292, 14, c1], [30, -345, 11, '#D5AA65']].forEach(([px, py, r, c]) => ball(g, px, py, r, c, '#3b1405'));
  for (let k = 0; k < 26; k++) { const u = R() * 2 - 1, t = R(); glint(g, u * 190 * (1 - t * .82), -t * 390 + 10, 13); }
  goldStar(g, 0, -488, 44);
  g.restore();
}

function wreath(g, x, y, r) {
  const R = seed(37);
  shade(g, 28, 16, () => { g.strokeStyle = '#0A2A1C'; g.lineWidth = 66; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); });
  for (let i = 0; i < 34; i++) {
    const a = i / 34 * 6.283, b = a + .34;
    needles(g, R, x + Math.cos(a) * r, y + Math.sin(a) * r, x + Math.cos(b) * (r + (R() - .5) * 34), y + Math.sin(b) * (r + (R() - .5) * 34), 34, 66, GREEN);
  }
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * 6.283 + .35, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    if (Math.sin(a) > .8) continue;
    if (i % 2) ball(g, px, py, 30, i % 4 == 1 ? '#D5AA65' : '#D92D43', i % 4 == 1 ? '#4d330b' : '#3d0512');
    else for (const [dx, dy] of [[0, -12], [-13, 9], [13, 8]]) ball(g, px + dx, py + dy, 13, '#C81E35', '#3d0512');
  }
  for (let i = 0; i < 22; i++) { const a = R() * 6.283; glint(g, x + Math.cos(a) * (r + R() * 50 - 25), y + Math.sin(a) * (r + R() * 50 - 25), 14); }
}

function bow(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const red = lg(g, -160, -80, 160, 120, ['#7d0b22', '#FF5266', '#A81932', '#E8364B', '#6d0a1e']);
  for (const m of [-1, 1]) {
    shade(g, 16, 10, () => { g.fillStyle = red; poly(g, [[m * 6, 10], [m * 92, 178], [m * 62, 160], [m * 36, 196], [m * -12, 20]]); g.fill(); });
    shade(g, 18, 10, () => { g.fillStyle = red; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(m * 50, -96, m * 178, -112, m * 182, -22); g.bezierCurveTo(m * 186, 66, m * 70, 54, 0, 12); g.fill(); });
    g.fillStyle = 'rgba(50,0,10,.55)'; g.beginPath(); g.moveTo(0, 2); g.bezierCurveTo(m * 50, -46, m * 130, -56, m * 136, -16); g.bezierCurveTo(m * 120, 14, m * 50, 18, 0, 10); g.fill();
    g.strokeStyle = foilG(g, 0, -90, m * 180, 40); g.lineWidth = 5; g.beginPath(); g.moveTo(m * 14, -14); g.bezierCurveTo(m * 62, -88, m * 166, -98, m * 170, -24); g.stroke();
  }
  shade(g, 12, 6, () => { g.fillStyle = red; rr(g, -32, -28, 64, 62, 20); g.fill(); });
  g.strokeStyle = GOLD; g.lineWidth = 4; rr(g, -32, -28, 64, 62, 20); g.stroke();
  g.restore();
}

const WIN = [[86, 224], [142, 166], [938, 166], [994, 224], [994, 822], [938, 884], [142, 884], [86, 822]];

function art(g, o, k) {
  const R = seed(k == 'cetso' ? 11 : k == 'its' ? 23 : 5);
  shade(g, 36, 16, () => { g.fillStyle = '#000'; poly(g, WIN); g.fill(); });
  g.save();
  poly(g, WIN);
  g.clip();

  /* Deep obsidian-to-vibrant radial energy backdrop (true saturated color, no milky washout) */
  g.fillStyle = rg2(g, 540, 520, 40, 640, [o.p, o.c, o.d, '#0A0A0D']);
  g.fillRect(0, 120, 1080, 800);

  /* Sine-Moralis-style kinetic tapered sunburst rays */
  const cx = 540, cy = 525;
  for (let i = 0; i < 36; i++) {
    const a = i * Math.PI / 18;
    const gr = g.createLinearGradient(cx, cy, cx + Math.cos(a) * 620, cy + Math.sin(a) * 620);
    gr.addColorStop(0, 'rgba(255,255,255,.12)');
    gr.addColorStop(.55, 'rgba(255,255,255,.03)');
    gr.addColorStop(1, 'rgba(0,0,0,.42)');
    g.fillStyle = gr;
    poly(g, [[cx, cy], [cx + Math.cos(a - .038) * 700, cy + Math.sin(a - .038) * 700], [cx + Math.cos(a + .038) * 700, cy + Math.sin(a + .038) * 700]]);
    g.fill();
  }

  /* Subtle precision tech grid */
  g.strokeStyle = 'rgba(255,255,255,.055)';
  g.lineWidth = 1.5;
  for (let x = 120; x < 1000; x += 68) { g.beginPath(); g.moveTo(x, 160); g.lineTo(x, 890); g.stroke(); }
  for (let y = 200; y < 880; y += 68) { g.beginPath(); g.moveTo(80, y); g.lineTo(1000, y); g.stroke(); }

  /* Subtle diagonal specular sweep */
  g.fillStyle = lg(g, 80, 150, 980, 890, ['rgba(255,255,255,.12)', 'rgba(255,255,255,0)', 'rgba(255,230,190,.07)', 'rgba(255,255,255,0)']);
  g.fillRect(0, 140, 1080, 780);

  /* Focused spotlight halo behind official team logo (keeps red pure & deep) */
  g.fillStyle = rg2(g, 540, 525, 16, 330, ['rgba(255,255,255,.18)', 'rgba(255,120,80,.08)', 'rgba(255,255,255,0)']);
  g.beginPath(); g.arc(540, 525, 330, 0, 7); g.fill();

  /* Official team SVG logo */
  const img = typeof LOGOS !== 'undefined' && LOGOS[k];
  if (img && img.naturalWidth) {
    const size = k === 'its' ? 710 : 690;
    const lx = 540 - size / 2;
    const ly = 525 - size / 2;
    g.save();
    g.shadowColor = 'rgba(0,0,0,.45)';
    g.shadowBlur = 32;
    g.shadowOffsetY = 12;
    g.drawImage(img, lx, ly, size, size);
    g.restore();
  } else {
    goldStar(g, 540, 505, 130);
    tx(g, 'YEAR END 2026', 540, 710, 38, 800, 'rgba(255,250,235,.88)', 'center');
  }

  /* Tech crosshair & micro-barcode accents inspired by the die-cut reference */
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2.5;
  g.beginPath(); g.arc(540, 212, 14, 0, 7); g.moveTo(516, 212); g.lineTo(564, 212); g.moveTo(540, 188); g.lineTo(540, 236); g.stroke();
  for (let y = 370; y < 680; y += 9) {
    g.fillStyle = `rgba(255,255,255,${y % 27 == 0 ? .55 : .22})`;
    g.fillRect(952, y, 22, y % 18 == 0 ? 4 : 2);
  }

  /* Crisp floating glints */
  for (let i = 0; i < 36; i++) {
    const x = 115 + R() * 830, y = 195 + R() * 640, r = 1.5 + R() * R() * 4.5;
    g.fillStyle = `rgba(255,252,240,${.28 + R() * .6})`;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  [[155, 240, 15], [910, 250, 17], [155, 795, 14], [910, 790, 15]].forEach(([x, y, r]) => {
    g.fillStyle = 'rgba(255,250,235,.9)';
    star(g, x, y, r, r * .3, 4, -Math.PI / 2);
    g.fill();
  });

  g.fillStyle = rg2(g, 540, 520, 360, 640, ['rgba(0,0,0,0)', 'rgba(0,0,0,.38)']);
  g.fillRect(0, 140, 1080, 780);
  g.restore();

  /* Crisp metallic vibrant-to-gold inner window frame */
  g.lineJoin = 'round';
  poly(g, WIN);
  g.strokeStyle = lg(g, 86, 166, 994, 884, [o.g || o.p, '#FFF2CC', o.p, '#EBCB85', o.c]);
  g.lineWidth = 8;
  g.stroke();
}

function frame(g, mirror = false, o = ORG.none) {
  g.save();
  cardPath(g, 1080, 1440, 0, 14, mirror);
  g.clip();
  /* Sleek metallic team-accent + brushed titanium-gold outer trim */
  g.strokeStyle = lg(g, 0, 0, 1080, 1440, [o.p, '#FFF0C4', o.g || o.p, '#D5AA65', o.p]);
  g.lineWidth = 24;
  cardPath(g, 1080, 1440, 1, 14, mirror);
  g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.32)';
  g.lineWidth = 2.5;
  cardPath(g, 1080, 1440, 22, 11, mirror);
  g.stroke();
  g.restore();
}

function drawCard(g, d) {
  const o = ORG[d.org] || ORG.none, R = seed(7);
  g.clearRect(0, 0, 1080, 1440);
  g.save();
  cardPath(g, 1080, 1440, 0, 14);
  g.clip();

  /* High-contrast obsidian black chassis + vibrant stepped kinetic accents */
  g.fillStyle = lg(g, 0, 0, 1080, 1440, ['#14151A', '#0A0B0E', '#121318']);
  g.fillRect(0, 0, 1080, 1440);

  /* Stepped kinetic red/black or orange/black gradient bars across top & sides */
  const kBars = [
    [0, 0, 1080, 180, o.p, '#0A0B0E'],
    [0, 820, 1080, 130, '#0A0B0E', o.c]
  ];
  kBars.forEach(([x, y, w, h, cA, cB]) => {
    g.fillStyle = lg(g, x, y, x + w, y + h, [cA, cB]);
    g.globalAlpha = .32;
    g.fillRect(x, y, w, h);
    g.globalAlpha = 1;
  });

  /* Subtle diagonal carbon/tech lines */
  g.strokeStyle = 'rgba(255,255,255,.045)'; g.lineWidth = 2;
  for (let x = -1440; x < 1080; x += 22) { g.beginPath(); g.moveTo(x, 1440); g.lineTo(x + 1440, 0); g.stroke(); }

  /* Signature top-left vibrant die-cut accent tab (echoing the reference card) */
  g.fillStyle = lg(g, 0, 0, 180, 320, [o.g || o.p, o.p, o.c]);
  poly(g, [[0, 0], [176, 0], [176, 36], [96, 118], [52, 118], [52, 340], [0, 385]]);
  g.fill();

  /* Main vibrant logo artwork window */
  art(g, o, d.org);

  /* Top header metadata */
  tx(g, 'YEAR END PARTY', 112, 132, 32, 800, '#FFFFFF');
  g.fillStyle = o.p; star(g, 958, 122, 20, 7, 4, -Math.PI / 2); g.fill();

  /* Lower Identity Deck: sleek light cyber-editorial panel + vibrant bottom-right accent corner */
  shade(g, 30, -8, () => {
    g.fillStyle = lg(g, 0, 880, 1080, 1440, ['#1A1C22', '#0D0E12']);
    poly(g, [[0, 922], [1080, 862], [1080, 1440], [0, 1440]]);
    g.fill();
  });

  /* Vibrant slash divider with metallic highlight */
  g.strokeStyle = lg(g, 0, 922, 1080, 862, [o.p, o.g || '#FFF2CC', o.p]);
  g.lineWidth = 8; g.beginPath(); g.moveTo(0, 922); g.lineTo(1080, 862); g.stroke();

  /* Bold Codename on the left + Vibrant Team Ribbon on the right */
  const z = fit(g, d.nick, 490, 118, 44, 800);
  shade(g, 16, 6, () => tx(g, d.nick, 78, 1054, z, 800, '#FFFFFF', 'left', 500));

  shade(g, 14, 6, () => {
    g.fillStyle = lg(g, 598, 984, 1006, 1056, [o.p, o.c]);
    poly(g, [[620, 984], [1006, 984], [984, 1056], [598, 1056]]);
    g.fill();
  });
  g.strokeStyle = 'rgba(255,255,255,.38)'; g.lineWidth = 2;
  poly(g, [[620, 984], [1006, 984], [984, 1056], [598, 1056]]); g.stroke();
  const on = o.n.toUpperCase();
  tx(g, on, 804, 1030, fit(g, on, 340, 26, 17, 800), 800, '#FFFFFF', 'center', 348);

  /* Signature vibrant bottom-right chamfered accent corner */
  g.fillStyle = lg(g, 790, 1096, 1080, 1440, [o.g || o.p, o.p, o.c]);
  poly(g, [[838, 1104], [1080, 1104], [1080, 1440], [728, 1440]]);
  g.fill();
  tx(g, '2026', 926, 1206, 38, 800, '#FFFFFF', 'center');
  g.fillStyle = '#FFFFFF'; star(g, 926, 1262, 28, 10, 4, -Math.PI / 2); g.fill();

  /* Frosted editorial clue panel on the left-bottom */
  const fb = [[76, 1104], [818, 1104], [818, 1272], [744, 1354], [76, 1354]];
  const fbIn = [[88, 1116], [806, 1116], [806, 1266], [738, 1342], [88, 1342]];
  shade(g, 20, 8, () => { g.fillStyle = lg(g, 76, 1104, 818, 1354, ['#FAF9F5', '#ECE9E1']); poly(g, fb); g.fill(); });
  g.save(); poly(g, fb); g.clip();
  for (let i = 0; i < 520; i++) { g.fillStyle = R() < .5 ? 'rgba(0,0,0,.025)' : 'rgba(255,255,255,.45)'; g.fillRect(80 + R() * 734, 1108 + R() * 242, 2, 2); }
  g.restore();
  g.strokeStyle = 'rgba(20,24,22,.14)'; g.lineWidth = 2.5; poly(g, fbIn); g.stroke();

  const hasExtra = !!(d.likes || d.color);
  /* Left vibrant accent bar + structured clue header */
  g.fillStyle = o.p || '#D40014';
  rr(g, 106, 1134, 7, hasExtra ? 102 : 186, 4);
  g.fill();
  tx(g, 'CLUE // ABOUT ME', 128, 1152, 16, 800, '#747882', 'left');

  /* Left-aligned fun fact text */
  const maxH = hasExtra ? 82 : 148;
  let ls, s;
  for (s = hasExtra ? 34 : 40; s >= 20; s -= 2) { g.font = `700 ${s}px ${FONT}`; ls = wrap(g, d.fun, 646); if (ls.length * s * 1.2 <= maxH) break; }
  const lh = s * 1.2, mx = Math.max(1, Math.floor(maxH / lh)), n = Math.min(mx, ls.length);
  const blockCenterY = hasExtra ? 1196 : 1244;
  const top = blockCenterY - (n * lh) / 2 + s * .88;
  ls.slice(0, mx).forEach((l, i) => tx(g, l + (i == mx - 1 && ls.length > mx ? '…' : ''), 128, top + i * lh, s, 700, '#14151A', 'left', 652));

  /* Structured 2-column Preferred Gifts & Fave Color strip */
  if (hasExtra) {
    g.strokeStyle = 'rgba(20,24,22,.14)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(106, 1254); g.lineTo(786, 1254); g.stroke();
    g.beginPath(); g.moveTo(474, 1268); g.lineTo(474, 1328); g.stroke();

    const gVal = d.likes || 'Surprise me!';
    const cVal = d.color || 'Any color';
    tx(g, 'PREFERRED GIFTS', 106, 1280, 14, 800, o.c || '#B8000E', 'left');
    tx(g, gVal, 106, 1314, fit(g, gVal, 348, 24, 16, 800), 800, '#14151A', 'left', 352);

    tx(g, 'FAVE COLOR', 494, 1280, 14, 800, o.c || '#B8000E', 'left');
    tx(g, cVal, 494, 1314, fit(g, cVal, 232, 24, 16, 800), 800, '#14151A', 'left', 236);
  }

  /* Subtle glossy top-to-bottom sheen */
  g.fillStyle = lg(g, 0, 0, 1080, 1440, ['rgba(255,255,255,.09)', 'rgba(255,255,255,0)', 'rgba(0,0,0,.1)']);
  g.fillRect(0, 0, 1080, 1440);
  g.restore();
  frame(g, false, o);
}

function drawBack(g) {
  g.clearRect(0, 0, 1080, 1440);
  g.save();
  cardPath(g, 1080, 1440, 0, 14, true);
  g.clip();

  /* Deep matte obsidian-carbon base */
  g.fillStyle = lg(g, 0, 0, 1080, 1440, ['#13151B', '#090A0D', '#0E1015']);
  g.fillRect(0, 0, 1080, 1440);

  /* Precision architectural dot-matrix grid */
  g.fillStyle = 'rgba(255,255,255,.075)';
  for (let y = 120; y < 1340; y += 42) {
    for (let x = 70; x < 1020; x += 42) {
      g.fillRect(x, y, 3, 3);
    }
  }

  /* Subtle dual-team ambient edge glows (Red top-left, Orange bottom-right) */
  g.fillStyle = rg2(g, 240, 420, 20, 460, ['rgba(255,31,61,.26)', 'rgba(255,31,61,0)']);
  g.fillRect(0, 0, 1080, 1440);
  g.fillStyle = rg2(g, 840, 960, 20, 460, ['rgba(255,107,0,.24)', 'rgba(255,107,0,0)']);
  g.fillRect(0, 0, 1080, 1440);

  /* Mirrored top-right vibrant accent tab matching the die-cut notch */
  g.fillStyle = lg(g, 900, 0, 1080, 360, ['#FF1F3D', '#FF6B00']);
  poly(g, [[904, 0], [1080, 0], [1080, 380], [1028, 336], [1028, 118], [984, 118], [904, 36]]);
  g.fill();

  /* Top technical header bar */
  tx(g, 'OFFICIAL PASS', 94, 152, 24, 800, 'rgba(255,255,255,.55)');
  tx(g, 'ID // 2026', 94, 188, 28, 800, '#FFFFFF');
  /* Crosshair registration mark */
  g.strokeStyle = 'rgba(255,255,255,.42)'; g.lineWidth = 2.5;
  g.beginPath(); g.arc(540, 162, 16, 0, 7); g.moveTo(512, 162); g.lineTo(568, 162); g.moveTo(540, 134); g.lineTo(540, 190); g.stroke();
  /* Top-right status pill */
  g.fillStyle = 'rgba(255,255,255,.1)'; rr(g, 738, 136, 212, 46, 23); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.24)'; g.lineWidth = 2; rr(g, 738, 136, 212, 46, 23); g.stroke();
  tx(g, 'SECRET SANTA', 844, 167, 20, 800, '#FFFFFF', 'center');

  /* Centerpiece chamfered dark-glass panel showcasing BOTH official team logos */
  const box = [[86, 290], [148, 230], [932, 230], [994, 290], [994, 1024], [932, 1084], [148, 1084], [86, 1024]];
  shade(g, 34, 14, () => {
    g.fillStyle = lg(g, 86, 230, 994, 1084, ['rgba(24,26,34,.92)', 'rgba(11,12,16,.96)']);
    poly(g, box); g.fill();
  });
  g.save(); poly(g, box); g.clip();

  /* Kinetic diagonal gloss sweep across center panel */
  g.fillStyle = lg(g, 86, 230, 994, 1084, ['rgba(255,255,255,.08)', 'rgba(255,255,255,0)', 'rgba(255,255,255,.05)', 'rgba(255,255,255,0)']);
  g.fillRect(86, 230, 908, 854);

  /* Upper half: ITS Creatives spotlight + logo */
  g.fillStyle = rg2(g, 540, 445, 10, 290, ['rgba(255,31,61,.34)', 'rgba(255,31,61,0)']);
  g.fillRect(86, 230, 908, 430);
  const itsImg = typeof LOGOS !== 'undefined' && LOGOS.its;
  if (itsImg && itsImg.naturalWidth) {
    const s = 460;
    g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 24;
    g.drawImage(itsImg, 540 - s / 2, 445 - s / 2, s, s);
    g.restore();
  } else {
    tx(g, 'ITS CREATIVES', 540, 465, 52, 800, '#FFFFFF', 'center');
  }

  /* Crisp horizontal hairline + center × emblem */
  g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(156, 658); g.lineTo(476, 658); g.moveTo(604, 658); g.lineTo(924, 658); g.stroke();
  g.fillStyle = lg(g, 502, 620, 578, 696, ['#FF1F3D', '#FF6B00']);
  g.beginPath(); g.arc(540, 658, 36, 0, 7); g.fill();
  tx(g, '×', 540, 673, 46, 800, '#FFFFFF', 'center');

  /* Lower half: CETSO Media Team spotlight + logo */
  g.fillStyle = rg2(g, 540, 872, 10, 290, ['rgba(255,107,0,.34)', 'rgba(255,107,0,0)']);
  g.fillRect(86, 658, 908, 426);
  const cetImg = typeof LOGOS !== 'undefined' && LOGOS.cetso;
  if (cetImg && cetImg.naturalWidth) {
    const s = 440;
    g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 24;
    g.drawImage(cetImg, 540 - s / 2, 872 - s / 2, s, s);
    g.restore();
  } else {
    tx(g, 'CETSO MEDIA TEAM', 540, 888, 52, 800, '#FFFFFF', 'center');
  }

  /* Left/right micro-ticks inside panel */
  for (let y = 340; y < 980; y += 14) {
    g.fillStyle = `rgba(255,255,255,${y % 42 == 0 ? .35 : .12})`;
    g.fillRect(108, y, 16, 2);
    g.fillRect(956, y, 16, 2);
  }
  g.restore();

  /* Panel border with crisp red-to-white-to-orange metallic sheen */
  g.lineJoin = 'round';
  poly(g, box);
  g.strokeStyle = lg(g, 86, 230, 994, 1084, ['#FF1F3D', 'rgba(255,255,255,.55)', '#FF6B00']);
  g.lineWidth = 4;
  g.stroke();

  /* Mirrored bottom-left diagonal stripe accent block */
  g.save();
  poly(g, [[0, 1140], [230, 1140], [320, 1440], [0, 1440]]); g.clip();
  g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 9;
  for (let k = -240; k < 460; k += 24) {
    g.beginPath(); g.moveTo(k, 1130); g.lineTo(k + 320, 1450); g.stroke();
  }
  g.restore();

  /* Clean bottom collector footer + barcode */
  tx(g, 'YEAR END PARTY', 330, 1188, 44, 800, '#FFFFFF', 'left');
  tx(g, 'CREATIVES × MEDIA TEAM  •  2026', 330, 1230, 22, 700, 'rgba(255,255,255,.58)', 'left');

  /* Crisp horizontal barcode strip on bottom right */
  for (let x = 330; x < 986; x += 11) {
    g.fillStyle = `rgba(255,255,255,${x % 33 == 0 ? .72 : x % 22 == 0 ? .45 : .2})`;
    g.fillRect(x, 1266, x % 33 == 0 ? 5 : 2.5, 58);
  }
  tx(g, 'EDITION // 01', 986, 1188, 22, 800, 'rgba(255,255,255,.5)', 'right');

  /* Subtle glossy top-to-bottom sheen */
  g.fillStyle = lg(g, 0, 0, 1080, 1440, ['rgba(255,255,255,.07)', 'rgba(255,255,255,0)', 'rgba(0,0,0,.14)']);
  g.fillRect(0, 0, 1080, 1440);
  g.restore();

  /* Sleek monochrome-chrome outer frame for the back */
  g.save();
  cardPath(g, 1080, 1440, 0, 14, true);
  g.clip();
  g.strokeStyle = lg(g, 0, 0, 1080, 1440, ['#E8ECF2', '#4A4E58', '#FFFFFF', '#2A2D36', '#D8DEE8']);
  g.lineWidth = 22;
  cardPath(g, 1080, 1440, 1, 14, true);
  g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.26)';
  g.lineWidth = 2;
  cardPath(g, 1080, 1440, 22, 11, true);
  g.stroke();
  g.restore();
}

function foilBase(g) {
  /* Pure monochrome glossy obsidian-black & studio-silver polybag */
  const b = g.createLinearGradient(0, 0, 720, 1080);
  [[0, '#141519'], [.3, '#090A0D'], [.62, '#111216'], [.88, '#07080A'], [1, '#141519']].forEach(c => b.addColorStop(...c));
  g.fillStyle = b; g.fillRect(0, 0, 720, 1080);

  /* Soft monochrome studio reflection streaks along left & right edges */
  g.fillStyle = lg(g, 0, 0, 82, 0, ['rgba(255,255,255,.14)', 'rgba(255,255,255,.03)', 'rgba(255,255,255,0)']);
  g.fillRect(0, 96, 82, 950);
  g.fillStyle = lg(g, 638, 0, 720, 0, ['rgba(255,255,255,0)', 'rgba(255,255,255,.04)', 'rgba(255,255,255,.16)']);
  g.fillRect(638, 96, 82, 950);

  /* Top translucent frosted ziplock track flange (y = 0..96) */
  g.fillStyle = lg(g, 0, 0, 0, 96, ['rgba(245,247,252,.22)', 'rgba(210,215,225,.12)', 'rgba(255,255,255,.18)', 'rgba(20,22,28,.42)']);
  g.fillRect(0, 0, 720, 96);
  /* Twin interlocking ziplock rail lines */
  g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(0, 56, 720, 4);
  g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, 60, 720, 3);
  g.fillStyle = 'rgba(255,255,255,.42)'; g.fillRect(0, 70, 720, 4);
  g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, 74, 720, 3);
  /* Crisp monochrome silver hairline under zipper track */
  g.fillStyle = 'rgba(255,255,255,.24)';
  g.fillRect(0, 92, 720, 2);

  /* Smooth heat-sealed bottom edge */
  g.fillStyle = 'rgba(255,255,255,.07)';
  g.fillRect(0, 1044, 720, 36);
  g.fillStyle = 'rgba(255,255,255,.14)';
  g.fillRect(0, 1042, 720, 2);
}

function drawPack(g, n) {
  foilBase(g);
  const C = (typeof D !== 'undefined' && D && D.cfg) ? D.cfg : CFG;
  const R = seed((n || 'YEP').split('').reduce((a, c) => a + c.charCodeAt(0), 29));

  /* Monochrome top guide along zipper track */
  tx(g, 'SLIDE TO UNZIP  ▸▸', 686, 40, 18, 800, 'rgba(255,255,255,.8)', 'right');

  /* Subtle poly-mailer plastic crease lines */
  for (let i = 0; i < 8; i++) {
    const y0 = 130 + i * 115;
    g.strokeStyle = i % 2 ? 'rgba(255,255,255,.045)' : 'rgba(0,0,0,.22)';
    g.lineWidth = 10;
    g.beginPath();
    g.moveTo(0, y0);
    g.quadraticCurveTo(360, y0 + (R() - .5) * 65, 720, y0 + (R() - .5) * 50);
    g.stroke();
  }

  /* Authentic white thermal courier waybill sticker with live event details */
  g.save();
  g.translate(360, 566);
  g.rotate(-.016);

  /* Sticker paper drop shadow + crisp off-white thermal stock */
  g.shadowColor = 'rgba(0,0,0,.48)'; g.shadowBlur = 24; g.shadowOffsetY = 10;
  g.fillStyle = '#FAF9F5';
  rr(g, -264, -372, 528, 744, 14);
  g.fill();
  g.shadowColor = 'transparent';

  /* Outer thermal border frame */
  g.strokeStyle = '#14161A';
  g.lineWidth = 4;
  g.strokeRect(-240, -348, 480, 696);

  /* 1. Top Courier Sort Header */
  g.fillStyle = '#14161A';
  g.fillRect(-240, -348, 152, 66);
  tx(g, 'YEP-26', -164, -304, 30, 800, '#FFFFFF', 'center', 136);
  tx(g, 'ITS × CETSO', 76, -304, 30, 800, '#14161A', 'center', 290);
  g.beginPath(); g.moveTo(-240, -282); g.lineTo(240, -282); g.stroke();

  /* 2. Thick Tracking Barcode */
  let bx = -218;
  while (bx < 214) {
    const bw = 3 + Math.floor(R() * 7);
    if (R() > .32) { g.fillStyle = '#111216'; g.fillRect(bx, -266, bw, 80); }
    bx += bw + 3 + Math.floor(R() * 3);
  }
  tx(g, 'PH26-ITS-CETSO-SECRET-SANTA', 0, -164, 16, 700, '#2C2F36', 'center', 440);
  g.beginPath(); g.moveTo(-240, -148); g.lineTo(240, -148); g.stroke();

  /* 3. Event Title Banner */
  g.fillStyle = '#14161A';
  g.fillRect(-224, -132, 448, 92);
  const evTitle = (C.name || 'YEAR END PARTY').toUpperCase();
  tx(g, evTitle, 0, -86, fit(g, evTitle, 412, 38, 22, 800), 800, '#FFFFFF', 'center', 420);
  tx(g, 'CREATIVES × MEDIA TEAM  •  SECRET SANTA', 0, -54, 16, 700, 'rgba(255,255,255,.78)', 'center', 420);

  /* 4. Recipient & Event Details Rows */
  const forTxt = (n ? n : 'GUEST').toUpperCase();
  const rows = [
    ['RECIPIENT', forTxt],
    ['EVENT DATE', C.date || 'December 17, 2026'],
    ['VENUE', C.venue || 'CityMall, Cabantian'],
    ['GIFT BUDGET', C.budget || '₱100+']
  ];
  let ry = -20;
  rows.forEach(([k, v], idx) => {
    if (idx > 0) {
      g.strokeStyle = 'rgba(20,22,26,.22)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(-240, ry - 12); g.lineTo(240, ry - 12); g.stroke();
    }
    tx(g, k, -220, ry + 14, 14, 800, '#6B707B', 'left', 150);
    tx(g, String(v), -220, ry + 42, fit(g, String(v), 430, 26, 17, 800), 800, '#111216', 'left', 436);
    ry += 62;
  });

  g.strokeStyle = '#14161A'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(-240, 224); g.lineTo(240, 224); g.stroke();

  /* 5. Bottom QR Code + Handling Note + Mini Barcode */
  for (let qy = 0; qy < 8; qy++) {
    for (let qx = 0; qx < 8; qx++) {
      const corner = (qx < 2 && qy < 2) || (qx > 5 && qy < 2) || (qx < 2 && qy > 5);
      if (corner || R() > .45) {
        g.fillStyle = '#111216';
        g.fillRect(-220 + qx * 12, 238 + qy * 12, 10, 10);
      }
    }
  }
  tx(g, 'CONTENTS: 01 COLLECTOR ID', -104, 258, 17, 800, '#14161A', 'left', 330);
  tx(g, 'UNZIP TOP TRACK TO REVEAL', -104, 282, 15, 700, '#555A65', 'left', 330);
  let bx2 = -104;
  while (bx2 < 220) {
    const bw = 2 + Math.floor(R() * 4);
    if (R() > .36) { g.fillStyle = '#14161A'; g.fillRect(bx2, 294, bw, 38); }
    bx2 += bw + 2;
  }

  g.restore();
}

function drawPackBack(g) {
  foilBase(g);
  /* Sleek vertical glossy center courier seam */
  g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(326, 96, 68, 946);
  g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(326, 96, 2, 946); g.fillRect(392, 96, 2, 946);
  /* Minimal monochrome courier parcel back stamp */
  g.strokeStyle = 'rgba(255,255,255,.72)'; g.lineWidth = 4;
  rr(g, 170, 412, 380, 180, 16); g.stroke();
  tx(g, 'SECRET SANTA PARCEL', 360, 474, 26, 800, '#FFFFFF', 'center', 340);
  tx(g, 'HANDLE WITH CARE  •  01 ID', 360, 518, 18, 700, 'rgba(255,255,255,.68)', 'center', 340);
  tx(g, 'ITS × CETSO  //  2026', 360, 560, 18, 800, 'rgba(255,255,255,.55)', 'center', 340);
}
