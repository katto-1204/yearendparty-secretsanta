/* Three.js scenes: Landing showcase, Foil pack tear & reveal, and Connected 3D Lanyard + ID Card physics */
const V = (() => {
  let R, cbOpen = null;
  try {
    if (window.gsap) R = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch (e) {}
  if (!R) {
    return {
      gl: 0, prep() {}, mode() {},
      pack(n, r, p, o) { cbOpen = o; },
      open() { cbOpen && cbOpen(); },
      hang() {}, flip() {}
    };
  }

  const TH = THREE;
  const S = new TH.Scene();
  const cam = new TH.PerspectiveCamera(35, 1, .1, 60);
  const W = new TH.Group();
  const N = 12, ch = [], F = { v: 0 }, prog = { v: 0 }, pq = [];

  let insp = 0, ir = 0, iv = 0, csh, pi = 0, built = 0, md = 'off', hw = 4, hh = 3, wide = 1;
  let pk, cd, LA, LB, seal, body, sn, clip, clipSwivel, zipSlider, zipTrack, packRibbon, cardCase, cardSlot;
  let clawGrp, clawBlocks = [], clawPrevPhase = -1;
  let truckGrp, truckDoor, truckRamp, truckWheels = [], unloadParcels = [], riderGrp, riderWheels = [], riderBoxLid, riderParcel, riderParcelMat, hubStart = 0;
  let riderTorso, riderSleeves = [], riderJerseySets = null, riderTeamCur = -1;
  let glowLight, mouthGlow, cardAura, rayMesh, openStyle = -1, baseZ = 9;
  let pn = null, canTear = 0, opening = 0, onProg = null;
  let px = 0, py = 0, down = false, lx = 0, ly = 0, rot = 0, dv = 0, grab = null, gt = { x: 0, y: 0, z: 0 };
  let ry = 0, rv = 0, fs = 0, vfs = 0, fx = 0, vfx = 0;
  let prevVx = 0, prevVy = 0, prevVz = 0, pVx = 0, pVy = 0;
  let acc = 0, last = performance.now(), seg = .24;

  /* Reusable scratch vectors for exact clasp-to-slot locking */
  const hookWorld = new TH.Vector3();
  const cardOffset = new TH.Vector3();

  R.setPixelRatio(Math.min(devicePixelRatio, 2));
  R.outputEncoding = TH.sRGBEncoding;
  R.domElement.id = 'c3';
  document.body.prepend(R.domElement);
  S.add(W);

  S.add(new TH.AmbientLight(0xffffff, .62));
  const kl = new TH.DirectionalLight(0xfff6ea, .55);
  kl.position.set(-2, 3, 5);
  S.add(kl);
  const rl = new TH.DirectionalLight(0xd5aa65, .26);
  rl.position.set(3, -1, 3);
  S.add(rl);

  const q = f => (...a) => built ? f(...a) : pq.push(() => f(...a));
  const cvx = (w, h, f) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    f(c.getContext('2d'));
    const t = new TH.CanvasTexture(c);
    t.encoding = TH.sRGBEncoding;
    t.anisotropy = R.capabilities.getMaxAnisotropy();
    return t;
  };

  let grain;
  const paper = () => grain || (grain = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    for (let y = 0; y < 256; y += 2) {
      for (let x = 0; x < 256; x += 2) {
        const v = 110 + Math.random() * 36 | 0;
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.fillRect(x, y, 2, 2);
      }
    }
    const t = new TH.CanvasTexture(c);
    t.wrapS = t.wrapT = TH.RepeatWrapping;
    t.repeat.set(3, 4);
    return t;
  })());

  const mat = t => new TH.MeshPhysicalMaterial({
    map: t, roughness: .58, metalness: 0,
    clearcoat: .32, clearcoatRoughness: .34,
    envMap: env, envMapIntensity: .26,
    bumpMap: paper(), bumpScale: .0025
  });

  /* Cached card texture so hang() reuses the texture already prepped by prep() with zero stutter */
  const texCache = new Map();
  const cardTex = d => {
    const k = `${d.nick}|${d.org}|${d.fun}|${d.likes || ''}|${d.color || ''}`;
    if (texCache.has(k)) return texCache.get(k);
    const t = cvx(1080, 1440, g => drawCard(g, d));
    texCache.set(k, t);
    return t;
  };
  const backTex = () => cvx(1080, 1440, drawBack);

  function rrs(w, h, r) {
    const s = new TH.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }

  function dieCutShape(w, h, rad = .02, mirror = false) {
    const pts = CARD_POLY.map(([u, v]) => [
      ((mirror ? 1 - u : u) - .5) * w,
      (.5 - v) * h
    ]);
    const s = new TH.Shape(), n = pts.length;
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n];
      const d1 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1;
      const d2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) || 1;
      const r = Math.min(rad, d1 * .35, d2 * .35);
      const ax = p1[0] - (p1[0] - p0[0]) / d1 * r;
      const ay = p1[1] - (p1[1] - p0[1]) / d1 * r;
      const bx = p1[0] + (p2[0] - p1[0]) / d2 * r;
      const by = p1[1] + (p2[1] - p1[1]) / d2 * r;
      if (i === 0) s.moveTo(ax, ay);
      else s.lineTo(ax, ay);
      s.quadraticCurveTo(p1[0], p1[1], bx, by);
    }
    s.closePath();
    return s;
  }

  function face(w, h, t, z, fl) {
    const g = new TH.ShapeGeometry(dieCutShape(w, h, .02, !!fl), 6), p = g.attributes.position, u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5);
    const m = new TH.Mesh(g, mat(t));
    m.position.z = z;
    if (fl) m.rotation.y = Math.PI;
    return m;
  }

  function slab(w, h, r, d, t1, t2) {
    const G = new TH.Group();
    const e = new TH.Mesh(
      new TH.ExtrudeGeometry(dieCutShape(w, h, .02, false), { depth: d, bevelEnabled: true, bevelThickness: .003, bevelSize: .006, bevelSegments: 2, curveSegments: 6 }),
      new TH.MeshStandardMaterial({ color: 0xd5aa65, metalness: .82, roughness: .28, envMap: env })
    );
    e.position.z = -d / 2;
    G.add(e);
    G.f = face(w, h, t1, d / 2 + .004, 0);
    G.b = face(w, h, t2, -d / 2 - .004, 1);
    G.add(G.f, G.b);
    return G;
  }

  const dot = () => cvx(32, 32, g => {
    const r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    r.addColorStop(0, '#fff'); r.addColorStop(.6, '#fff'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 32, 32);
  });

  const haloTex = () => cvx(256, 256, g => {
    const r = g.createRadialGradient(128, 128, 4, 128, 128, 128);
    r.addColorStop(0, 'rgba(255,252,235,1)');
    r.addColorStop(.28, 'rgba(255,226,150,.78)');
    r.addColorStop(.6, 'rgba(218,162,72,.26)');
    r.addColorStop(1, 'rgba(218,162,72,0)');
    g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  });

  const raysTex = () => cvx(512, 512, g => {
    g.translate(256, 256);
    for (let i = 0; i < 16; i++) {
      g.rotate(Math.PI / 8);
      const gr = g.createLinearGradient(0, 0, 250, 0);
      gr.addColorStop(0, 'rgba(255,246,214,.62)');
      gr.addColorStop(.45, 'rgba(243,205,122,.22)');
      gr.addColorStop(1, 'rgba(243,205,122,0)');
      g.fillStyle = gr;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(250, i % 2 ? -14 : -24);
      g.lineTo(250, i % 2 ? 14 : 24);
      g.closePath();
      g.fill();
    }
  });

  const NP = 260, pp = new Float32Array(NP * 3).fill(-99), pvv = new Float32Array(NP * 3), pl = new Float32Array(NP);
  const pg = new TH.BufferGeometry();
  pg.setAttribute('position', new TH.BufferAttribute(pp, 3));
  const pm = new TH.Points(pg, new TH.PointsMaterial({ size: .042, color: 0xd8b26e, map: dot(), alphaTest: .4, transparent: true, depthWrite: false }));
  pm.frustumCulled = false;
  W.add(pm);

  function spark(x, y, z, vx, vy, vz, l) {
    const i = pi++ % NP;
    pp[i * 3] = x; pp[i * 3 + 1] = y; pp[i * 3 + 2] = z;
    pvv[i * 3] = vx; pvv[i * 3 + 1] = vy; pvv[i * 3 + 2] = vz;
    pl[i] = l;
  }

  function burstFx(x, y, n, s0) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28, s = (.4 + Math.random()) * s0;
      spark(x, y, .3, Math.cos(a) * s, Math.sin(a) * s + .3, (Math.random() - .5) * s * .5, 1 + Math.random() * 1.2);
    }
  }

  function stepP(d) {
    for (let i = 0; i < NP; i++) {
      if (pl[i] > 0) {
        pl[i] -= d; pvv[i * 3 + 1] -= 2.2 * d;
        pp[i * 3] += pvv[i * 3] * d; pp[i * 3 + 1] += pvv[i * 3 + 1] * d; pp[i * 3 + 2] += pvv[i * 3 + 2] * d;
      } else pp[i * 3 + 1] = -99;
    }
    pg.attributes.position.needsUpdate = true;
  }

  const PW = 1.8, PH = 2.7, CR = .2, TY = PH / 2 - CR - .03, SY = (TY + PH / 2) / 2, NX = 72;
  const mouth = { v: 0 }, parts = [], straps = [], M = 40, sc = {};
  let env, shd, AY = 4, AX = 0, CO = 1.25;
  const jag = Array.from({ length: NX + 1 }, () => (Math.random() - .5) * .022);
  const sm = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  const rows = (a, b) => {
    const o = [a];
    for (let y = a; y < b;) { y = Math.min(b, y + (PH / 2 - Math.abs(y) < CR + .02 ? .0075 : .026)); o.push(y); }
    return o;
  };

  function part(ys, side, top) {
    const g = new TH.BufferGeometry(), uv = [], ix = [];
    ys.forEach((y, j) => {
      for (let i = 0; i <= NX; i++) {
        uv.push(side > 0 ? i / NX : 1 - i / NX, (y + PH / 2) / PH);
        if (i < NX && j < ys.length - 1) {
          const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1;
          side > 0 ? ix.push(a, b, c, b, d, c) : ix.push(a, c, b, b, c, d);
        }
      }
    });
    g.setAttribute('position', new TH.BufferAttribute(new Float32Array(ys.length * (NX + 1) * 3), 3));
    g.setAttribute('uv', new TH.Float32BufferAttribute(uv, 2));
    g.setIndex(ix);
    parts.push({ g, ys, side, top });
    return g;
  }

  function shapeBag() {
    const tv = prog.v;
    parts.forEach(({ g, ys, side, top }) => {
      const a = g.attributes.position;
      ys.forEach((y, j) => {
        for (let i = 0; i <= NX; i++) {
          const u = i / NX;
          const xNorm = 2 * u - 1;
          const absX = Math.abs(xNorm);
          const dTop = TY - y;
          const dBot = y + PH / 2 - .08;
          const dVert = Math.min(dTop, dBot);

          /* Sleek, slim inflated polybag contour (reduced fatness, crisp glossy side folds) */
          const bu = Math.pow(Math.max(0, 1 - Math.pow(absX, 2.8)), .65);
          const bv = dVert > 0 ? Math.pow(Math.sin(sm(dVert / .7) * Math.PI / 2), .75) : 0;

          /* Subtle glossy side crinkle folds concentrated near left & right margins */
          const edgeMask = sm((absX - .58) / .34) * sm((1 - absX) / .12) * bv;
          const sideCrinkle = edgeMask * (
            .022 * Math.sin(y * 7.5 + xNorm * 4.2 + side * .8) +
            .012 * Math.cos(y * 13 - xNorm * 6)
          );
          const cornerPinch = sm((absX - .66) / .34) * sm((Math.abs(y) - .8) / .55);

          let z = .006;
          if (dVert > 0) {
            z += .135 * bu * bv + sideCrinkle - cornerPinch * .014;
            z += sm(dVert / .12) * bu * .007 * Math.sin(u * 24 + Math.sin(u * 9) * 1.4) * Math.exp(-(((dVert - .12) / .12) ** 2));
          } else {
            /* Smooth flat heat-sealed flange & twin ziplock rail ridge */
            z += Math.exp(-(((y - (TY + .055)) / .018) ** 2)) * .012;
            z += Math.exp(-(((y - (TY + .015)) / .016) ** 2)) * .01;
          }

          const flare = 1 + .012 * Math.pow(Math.abs(y) / (PH / 2), 2.2) - .018 * bu * bv;
          const xx = (u - .5) * PW * flare;
          let yy = y;
          let zz = side * z;

          /* Ziplock progressive parting: unzipped left side (u < tv) opens smoothly, right stays zipped */
          const unzipped = tv > 0 ? sm((tv - u) / .14) : 0;
          if (top) {
            yy -= SY;
            const lip = sm((y - TY + .04) / (PH / 2 - TY + .04));
            const openAmt = Math.max(mouth.v * .22, unzipped * .11);
            zz += side * openAmt * bu * (.35 + .65 * lip);
          } else {
            const nearTop = sm((y - TY + .58) / .58);
            const openAmt = Math.max(mouth.v * .21, unzipped * .095);
            zz += side * openAmt * bu * nearTop;
          }

          a.setXYZ(j * (NX + 1) + i, xx, yy, zz);
        }
      });
      a.needsUpdate = true;
      g.computeVertexNormals();
    });
  }

  function makeEnv() {
    const t = cvx(1024, 512, g => {
      const b = g.createLinearGradient(0, 0, 0, 512);
      b.addColorStop(0, '#dcd8d2'); b.addColorStop(.45, '#52565e'); b.addColorStop(1, '#111318');
      g.fillStyle = b; g.fillRect(0, 0, 1024, 512);
      /* Crisp studio softbox strips for high-gloss liquid polybag reflections */
      [[180, 170, 55, 220, .95], [840, 180, 52, 215, .92], [512, 95, 220, 48, .82], [650, 260, 85, 160, .65], [340, 240, 75, 150, .58]].forEach(([x, y, rx, ry_, a]) => {
        g.save(); g.translate(x, y); g.scale(rx, ry_);
        const r = g.createRadialGradient(0, 0, 0, 0, 0, 1);
        r.addColorStop(0, `rgba(255,255,255,${a})`); r.addColorStop(.55, `rgba(255,250,242,${a * .45})`); r.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = r; g.fillRect(-1, -1, 2, 2); g.restore();
      });
    });
    const p = new TH.PMREMGenerator(R), e = p.fromEquirectangular(t).texture;
    p.dispose();
    return e;
  }

  function crinkle() {
    const w = 256, h = 384, c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d'), im = g.createImageData(w, h), n = Array.from({ length: 4096 }, Math.random);
    const r = (a, b) => n[(a * 57 + b * 131) & 4095];
    const vn = (x, y) => {
      const i = Math.floor(x), j = Math.floor(y), a = sm(x - i), b = sm(y - j);
      return (r(i, j) * (1 - a) + r(i + 1, j) * a) * (1 - b) + (r(i, j + 1) * (1 - a) + r(i + 1, j + 1) * a) * b;
    };
    /* Smooth, liquid-gloss broad polybag ripples instead of noisy foil crinkles */
    const H = (x, y) => vn(x / 52, y / 28) * .85 + vn(x / 22, y / 15) * .22;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const nx = -(H(x + 1, y) - H(x - 1, y)) * 3.8, ny = (H(x, y + 1) - H(x, y - 1)) * 3.8, l = Math.hypot(nx, ny, 1), k = (y * w + x) * 4;
        im.data.set([(nx / l + 1) * 127.5, (ny / l + 1) * 127.5, (1 / l + 1) * 127.5, 255], k);
      }
    }
    g.putImageData(im, 0, 0);
    return new TH.CanvasTexture(c);
  }

  function strapTex(o) {
    if (sc[o]) return sc[o];
    const isIts = o === 'its';
    const c1 = isIts ? '#FF1F3D' : '#FF6B00';
    const c2 = isIts ? '#B8001D' : '#C93A00';
    const blk = '#090A0D';
    const label = isIts ? 'ITS CREATIVES' : 'CETSO MEDIA';

    const t = cvx(1536, 192, g => {
      /* Base jet-black satin */
      g.fillStyle = blk;
      g.fillRect(0, 0, 1536, 192);

      /* Zone A (0..420): Festival radial sunburst medallion fading color -> black */
      g.save();
      g.beginPath(); g.rect(0, 0, 420, 192); g.clip();
      const cx = 210, cy = 96;
      for (let i = 0; i < 32; i++) {
        const a = i * Math.PI / 16;
        const gr = g.createLinearGradient(cx, cy, cx + Math.cos(a) * 230, cy + Math.sin(a) * 230);
        gr.addColorStop(0, blk);
        gr.addColorStop(.28, c2);
        gr.addColorStop(.78, c1);
        gr.addColorStop(1, blk);
        g.fillStyle = gr;
        g.beginPath();
        g.moveTo(cx, cy);
        g.lineTo(cx + Math.cos(a - .052) * 240, cy + Math.sin(a - .052) * 240);
        g.lineTo(cx + Math.cos(a + .052) * 240, cy + Math.sin(a + .052) * 240);
        g.closePath();
        g.fill();
      }
      g.fillStyle = 'rgba(9,10,13,.45)';
      g.beginPath(); g.arc(cx, cy, 56, 0, 7); g.fill();
      tx(g, label, cx, 110, 40, 800, '#FFFFFF', 'center', 380);
      g.restore();

      /* Zone B (420..1020): Stepped kinetic horizontal gradient blocks (Red/Black or Black/Orange) */
      const bands = [
        { y: 0, h: 48, split: 740, rev: !isIts },
        { y: 48, h: 48, split: 860, rev: isIts },
        { y: 96, h: 48, split: 660, rev: !isIts },
        { y: 144, h: 48, split: 800, rev: isIts }
      ];
      bands.forEach(b => {
        const g1 = g.createLinearGradient(420, 0, b.split, 0);
        g1.addColorStop(0, b.rev ? blk : c1);
        g1.addColorStop(.72, b.rev ? c2 : c2);
        g1.addColorStop(1, b.rev ? c1 : blk);
        g.fillStyle = g1;
        g.fillRect(420, b.y, b.split - 420, b.h);

        const g2 = g.createLinearGradient(b.split, 0, 1020, 0);
        g2.addColorStop(0, b.rev ? c1 : blk);
        g2.addColorStop(.7, b.rev ? c2 : c2);
        g2.addColorStop(1, b.rev ? blk : c1);
        g.fillStyle = g2;
        g.fillRect(b.split, b.y, 1020 - b.split, b.h);
      });

      /* Bold stacked kinetic festival typography */
      g.save();
      g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 8; g.shadowOffsetY = 3;
      tx(g, 'YEAR END', 456, 66, 44, 800, '#FFFFFF', 'left', 420);
      tx(g, 'SECRET SANTA', 456, 114, 44, 800, '#FFFFFF', 'left', 480);
      tx(g, 'PARTY 2026', 456, 162, 42, 800, '#FFFFFF', 'left', 420);
      g.restore();

      /* Zone C (1020..1536): Offset pixel-step blocks + clean 2026 date/edition stamp */
      const cBands = [
        { y: 0, h: 48, x0: 1020, x1: 1210 },
        { y: 48, h: 48, x0: 1090, x1: 1360 },
        { y: 96, h: 48, x0: 1020, x1: 1290 },
        { y: 144, h: 48, x0: 1140, x1: 1420 }
      ];
      cBands.forEach((b, idx) => {
        const gr = g.createLinearGradient(b.x0, 0, b.x1, 0);
        gr.addColorStop(0, idx % 2 ? c1 : blk);
        gr.addColorStop(1, idx % 2 ? blk : c1);
        g.fillStyle = gr;
        g.fillRect(b.x0, b.y, b.x1 - b.x0, b.h);
      });
      const fadeEnd = g.createLinearGradient(1320, 0, 1536, 0);
      fadeEnd.addColorStop(0, c2);
      fadeEnd.addColorStop(1, blk);
      g.fillStyle = fadeEnd;
      g.fillRect(1320, 0, 216, 192);

      tx(g, '2026 — ITS × CETSO', 1278, 108, 32, 700, '#FFFFFF', 'center', 440);

      /* Fine woven satin diagonal twill texture & edge stitching */
      g.strokeStyle = 'rgba(255,255,255,.045)';
      g.lineWidth = 2;
      for (let x = -192; x < 1536; x += 8) {
        g.beginPath(); g.moveTo(x, 192); g.lineTo(x + 192, 0); g.stroke();
      }
      g.fillStyle = 'rgba(255,255,255,.18)';
      g.fillRect(0, 0, 1536, 4);
      g.fillRect(0, 188, 1536, 4);
    });
    t.wrapS = TH.RepeatWrapping;
    return sc[o] = t;
  }

  /* 3D Catmull-Rom lit fabric straps, tucked cleanly into the top of the gold crimp at ch[N] */
  function drawStraps() {
    const pts = [];
    for (let k = 0; k <= M; k++) {
      const t = k / M * N, i = Math.min(N - 1, Math.floor(t)), f = t - i;
      const a = ch[Math.max(0, i - 1)], b = ch[i], c = ch[i + 1], d = ch[Math.min(N, i + 2)];
      const cr = e => .5 * (2 * b[e] + (c[e] - a[e]) * f + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * f * f + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * f * f * f);
      pts.push([cr('x'), cr('y'), cr('z')]);
    }
    const spread = wide ? .92 : .62;
    straps.forEach((m, n) => {
      const sign = n ? 1 : -1;
      const P = pts.map(([x, y, z], k) => {
        const u = k / M, s = Math.pow(1 - u, 1.15);
        return [
          x + sign * spread * s,
          y + u * .13,
          z + .02 * u + (n ? .010 : -.010) * (1 - u * .85)
        ];
      });
      const p = m.geometry.attributes.position, uv = m.geometry.attributes.uv;
      let len = 0;
      for (let k = 0; k <= M; k++) {
        const a = P[k], b = P[Math.max(0, k - 1)], c = P[Math.min(M, k + 1)];
        const tx_ = c[0] - b[0], ty_ = c[1] - b[1], tz_ = c[2] - b[2];
        const tl = Math.hypot(tx_, ty_, tz_) || 1;
        const ux = tx_ / tl, uy = ty_ / tl, uz = tz_ / tl;
        let sx = -uy, sy = ux, sz = 0;
        const sl = Math.hypot(sx, sy) || 1; sx /= sl; sy /= sl;
        const bx = uy * sz - uz * sy, by = uz * sx - ux * sz, bz = ux * sy - uy * sx;
        const tw = (ry * .22 + sign * .14) * Math.pow(k / M, 1.8);
        const ct = Math.cos(tw), st_ = Math.sin(tw);
        const w = .105 * (1 - .22 * Math.pow(k / M, 5));
        const ox = (sx * ct + bx * st_) * w, oy = (sy * ct + by * st_) * w, oz = (sz * ct + bz * st_) * w;
        len += Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
        p.setXYZ(k * 2, a[0] + ox, a[1] + oy, a[2] + oz);
        p.setXYZ(k * 2 + 1, a[0] - ox, a[1] - oy, a[2] - oz);
        uv.setXY(k * 2, len / 1.6, 1);
        uv.setXY(k * 2 + 1, len / 1.6, 0);
      }
      p.needsUpdate = uv.needsUpdate = true;
      m.geometry.computeVertexNormals();
    });
  }

  function build() {
    env = makeEnv();
    const nm = crinkle();
    const foil = map => new TH.MeshPhysicalMaterial({
      map, metalness: .32, roughness: .15, clearcoat: 1, clearcoatRoughness: .08,
      envMap: env, envMapIntensity: 1.45, normalMap: nm, normalScale: new TH.Vector2(.24, .24)
    });
    const FM = foil(cvx(720, 1080, g => drawPack(g, ''))), BM = foil(cvx(720, 1080, drawPackBack));
    const low = rows(-PH / 2, TY), high = rows(TY, PH / 2), gf = part(low, 1), gb = part(low, -1);

    body = new TH.Group();
    body.f = new TH.Mesh(gf, FM);
    body.b = new TH.Mesh(gb, BM);
    body.add(body.f, body.b, new TH.Mesh(gb, new TH.MeshStandardMaterial({ color: 0xc9ced1, metalness: .9, roughness: .32, envMap: env, side: TH.BackSide })));

    seal = new TH.Group();
    seal.add(new TH.Mesh(part(high, 1, 1), FM), new TH.Mesh(part(high, -1, 1), BM));
    seal.position.y = SY;

    /* 3D Ziplock Rail Track + Tactile Slider Tab (inspired by Rygg pouch) */
    const railMat = new TH.MeshPhysicalMaterial({ color: 0xeef2f7, roughness: .22, metalness: .15, clearcoat: .8, transparent: true, opacity: .88, envMap: env });
    zipTrack = new TH.Mesh(new TH.BoxGeometry(PW * 1.01, .042, .052), railMat);
    zipTrack.position.set(0, TY + .08, 0);

    zipSlider = new TH.Group();
    const sMat = new TH.MeshPhysicalMaterial({ color: 0xfafaf8, roughness: .18, metalness: .08, clearcoat: .9, envMap: env, envMapIntensity: 1.1 });
    const sBody = new TH.Mesh(
      new TH.ExtrudeGeometry(rrs(.25, .135, .026), { depth: .095, bevelEnabled: true, bevelThickness: .012, bevelSize: .01, bevelSegments: 3 }),
      sMat
    );
    sBody.position.z = -.0475;
    zipSlider.add(sBody);
    /* Tactile grip ribs on the zipper slider */
    const ribMat = new TH.MeshStandardMaterial({ color: 0xd9dce2, roughness: .4, metalness: .15 });
    for (const gx of [-.045, 0, .045]) {
      for (const gz of [.058, -.058]) {
        const rb = new TH.Mesh(new TH.BoxGeometry(.014, .072, .012), ribMat);
        rb.position.set(gx, 0, gz);
        zipSlider.add(rb);
      }
    }
    zipSlider.position.set(-PW / 2 + .15, TY + .09, 0);

    shd = new TH.Mesh(
      new TH.PlaneGeometry(2.7, 3.6),
      new TH.MeshBasicMaterial({
        map: cvx(270, 360, g => { g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 32; g.shadowOffsetX = 1000; g.fillRect(-955, 45, 180, 270); }),
        transparent: true, depthWrite: false
      })
    );
    shd.position.set(.1, -.12, -.4);
    shd.raycast = () => {};

    csh = new TH.Mesh(
      new TH.PlaneGeometry(2.7, 3.6),
      new TH.MeshBasicMaterial({
        map: cvx(270, 360, g => {
          g.save();
          g.translate(45, 45);
          g.shadowColor = 'rgba(0,0,0,.45)';
          g.shadowBlur = 32;
          g.shadowOffsetX = 1000;
          g.translate(-1000, 0);
          cardPath(g, 180, 270, 0, 4);
          g.fill();
          g.restore();
        }),
        transparent: true, depthWrite: false
      })
    );
    csh.renderOrder = -1;
    S.add(csh);

    /* 3D Satin Gift Ribbon Hugging the Parcel + Sculpted Satin Bow */
    packRibbon = new TH.Group();
    const satinMat = new TH.MeshPhysicalMaterial({
      color: 0xd90b1c, roughness: .28, metalness: .16,
      clearcoat: .65, clearcoatRoughness: .22,
      envMap: env, envMapIntensity: 1.35, side: TH.DoubleSide
    });
    const bagZAt = (x, y) => {
      const absX = Math.min(1, Math.abs(x / (PW / 2)));
      const dVert = Math.min(TY - y, y + PH / 2 - .08);
      const bu = Math.pow(Math.max(0, 1 - Math.pow(absX, 2.8)), .65);
      const bv = dVert > 0 ? Math.pow(Math.sin(sm(dVert / .7) * Math.PI / 2), .75) : 0;
      return .006 + (dVert > 0 ? .135 * bu * bv : 0) + .018;
    };
    /* Helper: build a closed flat satin ribbon band hugging the 3D puffed parcel */
    const makeBand = (pts, width, axis) => {
      const n = pts.length, pos = new Float32Array((n + 1) * 6), ix = [];
      for (let i = 0; i <= n; i++) {
        const p = pts[i % n];
        if (axis === 'h') {
          pos[i * 6] = p[0]; pos[i * 6 + 1] = p[1] - width / 2; pos[i * 6 + 2] = p[2];
          pos[i * 6 + 3] = p[0]; pos[i * 6 + 4] = p[1] + width / 2; pos[i * 6 + 5] = p[2];
        } else {
          pos[i * 6] = p[0] - width / 2; pos[i * 6 + 1] = p[1]; pos[i * 6 + 2] = p[2];
          pos[i * 6 + 3] = p[0] + width / 2; pos[i * 6 + 4] = p[1]; pos[i * 6 + 5] = p[2];
        }
        if (i < n) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      }
      const g = new TH.BufferGeometry();
      g.setAttribute('position', new TH.BufferAttribute(pos, 3));
      g.setIndex(ix);
      g.computeVertexNormals();
      return new TH.Mesh(g, satinMat);
    };

    /* Horizontal satin band hugging around y = +0.76 (just above the waybill header) */
    const hPts = [], ryH = .76, segs = 36;
    for (let i = 0; i <= segs; i++) { const x = -PW / 2 - .015 + (PW + .03) * (i / segs); hPts.push([x, ryH, bagZAt(x, ryH)]); }
    for (let i = segs; i >= 0; i--) { const x = -PW / 2 - .015 + (PW + .03) * (i / segs); hPts.push([x, ryH, -bagZAt(x, ryH)]); }
    packRibbon.add(makeBand(hPts, .115, 'h'));

    /* Vertical satin band hugging around x = +0.62 (framing the right side of the waybill cleanly) */
    const vPts = [], rxV = .62;
    for (let i = 0; i <= segs; i++) { const y = -PH / 2 - .01 + (TY + .06 + PH / 2) * (i / segs); vPts.push([rxV, y, bagZAt(rxV, y)]); }
    for (let i = segs; i >= 0; i--) { const y = -PH / 2 - .01 + (TY + .06 + PH / 2) * (i / segs); vPts.push([rxV, y, -bagZAt(rxV, y)]); }
    packRibbon.add(makeBand(vPts, .115, 'v'));

    /* Sculpted 3D Satin Bow + Center Knot + Trailing Tails at the intersection (0.62, 0.76) */
    const bowGrp = new TH.Group();
    bowGrp.position.set(rxV, ryH, bagZAt(rxV, ryH) + .022);
    const knot = new TH.Mesh(new TH.ExtrudeGeometry(rrs(.11, .095, .035), { depth: .06, bevelEnabled: true, bevelThickness: .018, bevelSize: .015, bevelSegments: 3 }), satinMat);
    knot.position.z = -.025;
    bowGrp.add(knot);

    for (const dir of [-1, 1]) {
      /* Plump pinched satin bow loop */
      const lpPts = [
        new TH.Vector3(0, 0, .01),
        new TH.Vector3(dir * .16, .13, .085),
        new TH.Vector3(dir * .29, .05, .055),
        new TH.Vector3(dir * .24, -.10, .035),
        new TH.Vector3(0, -.015, .005)
      ];
      const lpCurve = new TH.CatmullRomCurve3(lpPts, true);
      const lpMesh = new TH.Mesh(new TH.TubeGeometry(lpCurve, 28, .034, 8, true), satinMat);
      lpMesh.scale.set(1, 1.05, .55);
      bowGrp.add(lpMesh);

      /* Graceful trailing satin tail */
      const tailCurve = new TH.CatmullRomCurve3([
        new TH.Vector3(dir * .03, -.02, .015),
        new TH.Vector3(dir * .11, -.18, .032),
        new TH.Vector3(dir * .18, -.34, .018)
      ]);
      const tailMesh = new TH.Mesh(new TH.TubeGeometry(tailCurve, 16, .028, 6, false), satinMat);
      tailMesh.scale.set(1.25, 1, .32);
      bowGrp.add(tailMesh);
    }
    packRibbon.add(bowGrp);

    pk = new TH.Group();
    pk.add(shd, body, seal, zipTrack, zipSlider, packRibbon);
    shapeBag();

    /* 3D Golden Glow Rig: dynamic light + inner pack mouth beam + reveal starburst aura */
    glowLight = new TH.PointLight(0xffe19c, 0, 10, 1.4);
    glowLight.position.set(0, TY + .2, .9);
    W.add(glowLight);

    const hTex = haloTex();
    mouthGlow = new TH.Mesh(
      new TH.PlaneGeometry(2.1, 1.35),
      new TH.MeshBasicMaterial({ map: hTex, color: 0xffe8a8, transparent: true, opacity: 0, blending: TH.AdditiveBlending, depthWrite: false })
    );
    mouthGlow.position.set(0, TY + .12, .18);
    mouthGlow.raycast = () => {};
    pk.add(mouthGlow);

    cardAura = new TH.Mesh(
      new TH.PlaneGeometry(4.4, 4.4),
      new TH.MeshBasicMaterial({ map: hTex, color: 0xffdf94, transparent: true, opacity: 0, blending: TH.AdditiveBlending, depthWrite: false })
    );
    cardAura.position.set(0, 0, -.35);
    cardAura.raycast = () => {};
    W.add(cardAura);

    rayMesh = new TH.Mesh(
      new TH.PlaneGeometry(5.6, 5.6),
      new TH.MeshBasicMaterial({ map: raysTex(), color: 0xffe5a0, transparent: true, opacity: 0, blending: TH.AdditiveBlending, depthWrite: false })
    );
    rayMesh.position.set(0, 0, -.38);
    rayMesh.raycast = () => {};
    W.add(rayMesh);

    cd = slab(1.5, 2, .1, .006, cardTex({ nick: 'Codename', org: 'none', fun: 'Fun fact' }), backTex());
    cd.rotation.order = 'ZXY';
    W.add(pk, cd);

    /* Bare card punch slot (hidden when sealed inside the clear acrylic case) */
    cardSlot = new TH.Group();
    [1, -1].forEach(f => [[.32, .105, 0x262932, .0087], [.24, .052, 0x050608, .0094]].forEach(([w, h, color, z]) => {
      const m = new TH.Mesh(new TH.ShapeGeometry(rrs(w, h, h / 2), 8), new TH.MeshBasicMaterial({ color }));
      m.position.set(0, .905, z * f);
      if (f < 0) m.rotation.y = Math.PI;
      cardSlot.add(m);
    }));
    cd.add(cardSlot);

    /* Custom-Molded Clear Polycarbonate ID Case (conformal to CARD_POLY die-cut silhouette) */
    cardCase = new TH.Group();
    const CD = .056;
    const dieCutPts = (w, h, rad = .024) => {
      const pts = CARD_POLY.map(([u, v]) => [(u - .5) * w, (.5 - v) * h]);
      const sh = new TH.Shape(), n = pts.length;
      for (let i = 0; i < n; i++) {
        const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n];
        const d1 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1;
        const d2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) || 1;
        const r = Math.min(rad, d1 * .35, d2 * .35);
        const ax = p1[0] - (p1[0] - p0[0]) / d1 * r, ay = p1[1] - (p1[1] - p0[1]) / d1 * r;
        const bx = p1[0] + (p2[0] - p1[0]) / d2 * r, by = p1[1] + (p2[1] - p1[1]) / d2 * r;
        if (i === 0) sh.moveTo(ax, ay); else sh.lineTo(ax, ay);
        sh.quadraticCurveTo(p1[0], p1[1], bx, by);
      }
      sh.closePath();
      return sh;
    };

    /* Realistic optical acrylic materials: clear glossy face + cool-refractive thick edge walls */
    const acrylicFaceMat = new TH.MeshPhysicalMaterial({
      color: 0xdbe9ef, metalness: .08, roughness: .12,
      clearcoat: 1, clearcoatRoughness: .04,
      transparent: true, opacity: .24,
      envMap: env, envMapIntensity: 2.2, depthWrite: false
    });
    const acrylicSideMat = new TH.MeshPhysicalMaterial({
      color: 0x5c7380, metalness: .16, roughness: .06,
      clearcoat: 1, clearcoatRoughness: .03,
      transparent: true, opacity: .54,
      envMap: env, envMapIntensity: 2.6, depthWrite: false
    });

    /* Subtle studio glass sheen & edge-refraction map for the front/back clear windows */
    const glassSheenTex = cvx(512, 680, g => {
      g.clearRect(0, 0, 512, 680);
      /* Diagonal crisp specular glass reflection bands */
      const s1 = g.createLinearGradient(0, 0, 512, 680);
      s1.addColorStop(0, 'rgba(255,255,255,0)');
      s1.addColorStop(.18, 'rgba(255,255,255,.22)');
      s1.addColorStop(.24, 'rgba(255,255,255,.04)');
      s1.addColorStop(.28, 'rgba(255,255,255,.16)');
      s1.addColorStop(.34, 'rgba(255,255,255,0)');
      s1.addColorStop(.72, 'rgba(255,255,255,0)');
      s1.addColorStop(.78, 'rgba(255,255,255,.14)');
      s1.addColorStop(.84, 'rgba(255,255,255,0)');
      g.fillStyle = s1;
      g.fillRect(0, 0, 512, 680);
      /* Subtle cool-glass edge absorption glow */
      g.strokeStyle = 'rgba(130,165,180,.28)';
      g.lineWidth = 18;
      g.strokeRect(9, 9, 494, 662);
    });
    const acrylicGlassMat = new TH.MeshPhysicalMaterial({
      map: glassSheenTex, color: 0xffffff, metalness: .06, roughness: .04,
      clearcoat: 1, clearcoatRoughness: .02,
      transparent: true, opacity: .48,
      envMap: env, envMapIntensity: 2.5, depthWrite: false
    });

    /* Conformal outer die-cut shell with matching inner card recess hole */
    const caseOuter = dieCutPts(1.66, 2.20, .034);
    const innerPts = dieCutPts(1.518, 2.018, .022).getPoints(4);
    const innerHole = new TH.Path(innerPts);
    caseOuter.holes.push(innerHole);
    /* Integrated circular eyelet hole punched directly into the top polycarbonate rim at (0, 1.048) */
    const eyeletHole = new TH.Path();
    eyeletHole.absarc(0, 1.048, .035, 0, Math.PI * 2, true);
    caseOuter.holes.push(eyeletHole);

    const rimMesh = new TH.Mesh(
      new TH.ExtrudeGeometry(caseOuter, { depth: CD, bevelEnabled: true, bevelThickness: .011, bevelSize: .009, bevelSegments: 4, curveSegments: 8 }),
      [acrylicFaceMat, acrylicSideMat]
    );
    rimMesh.position.z = -CD / 2;
    rimMesh.renderOrder = 2;
    cardCase.add(rimMesh);

    /* Conformal crisp optical edge-refraction outlines (dark cool glass edge + bright specular highlight) */
    const addContour = (pts2, z, color, opacity) => {
      const geo = new TH.BufferGeometry().setFromPoints(pts2.map(p => new TH.Vector3(p.x, p.y, z)));
      const ln = new TH.LineLoop(geo, new TH.LineBasicMaterial({ color, transparent: true, opacity }));
      ln.renderOrder = 4;
      cardCase.add(ln);
    };
    const outerLoop = caseOuter.getPoints(4);
    for (const sgn of [1, -1]) {
      addContour(outerLoop, sgn * (CD / 2 + .012), 0x455a66, .34);
      addContour(outerLoop, sgn * (CD / 2 + .009), 0xffffff, .72);
      addContour(innerPts, sgn * (CD / 2 + .009), 0x3b4d57, .26);
    }

    /* Conformal crystal-clear front & back polycarbonate cover windows */
    const coverGeo = new TH.ShapeGeometry(dieCutPts(1.635, 2.175, .032), 6);
    const covPos = coverGeo.attributes.position, covUv = [];
    for (let i = 0; i < covPos.count; i++) {
      covUv.push(covPos.getX(i) / 1.635 + .5, covPos.getY(i) / 2.175 + .5);
    }
    coverGeo.setAttribute('uv', new TH.Float32BufferAttribute(covUv, 2));
    for (const sgn of [1, -1]) {
      const pl = new TH.Mesh(coverGeo, acrylicGlassMat);
      pl.position.z = sgn * (CD / 2 + .0115);
      if (sgn < 0) pl.rotation.y = Math.PI;
      pl.renderOrder = 3;
      cardCase.add(pl);
    }

    /* Integrated hollow machined-steel metal eyelet grommet at (0, 1.048) — carabiner ring hooks directly here! */
    const magRingMat = new TH.MeshStandardMaterial({ color: 0xdce4ec, metalness: 1, roughness: .14, envMap: env, envMapIntensity: 2.2 });
    const grommetBarrel = new TH.Mesh(new TH.CylinderGeometry(.036, .036, CD + .018, 24, 1, true), magRingMat);
    grommetBarrel.rotation.x = Math.PI / 2;
    grommetBarrel.position.set(0, 1.048, 0);
    cardCase.add(grommetBarrel);
    for (const sgn of [1, -1]) {
      const collar = new TH.Mesh(new TH.TorusGeometry(.038, .010, 12, 28), magRingMat);
      collar.position.set(0, 1.048, sgn * (CD / 2 + .008));
      cardCase.add(collar);
    }

    cardCase.visible = false;
    cd.add(cardCase);

    LA = slab(1.5, 2, .1, .006, cardTex({ nick: 'Santa', org: 'its', fun: 'I wrap gifts in thirty seconds.' }), backTex());
    LB = slab(1.5, 2, .1, .006, cardTex({ nick: 'Rudy', org: 'cetso', fun: 'I collect stickers.' }), backTex());
    LA.position.set(-1.5, .4, -.2); LA.rotation.set(0, .3, .18);
    LB.position.set(1.5, .1, -.2); LB.rotation.set(0, -.3, -.18);
    W.add(LA, LB);

    const sp = new Float32Array(420);
    for (let i = 0; i < 420; i += 3) { sp[i] = (Math.random() - .5) * 16; sp[i + 1] = (Math.random() - .5) * 10; sp[i + 2] = -2 + Math.random() * 4; }
    const gg = new TH.BufferGeometry();
    gg.setAttribute('position', new TH.BufferAttribute(sp, 3));
    sn = new TH.Points(gg, new TH.PointsMaterial({ size: .07, map: dot(), color: 0xffffff, transparent: true, opacity: .6, depthWrite: false }));
    S.add(sn);

    [0, 1].forEach(n => {
      const g = new TH.BufferGeometry(), ix = [];
      for (let i = 0; i < M; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      g.setAttribute('position', new TH.BufferAttribute(new Float32Array((M + 1) * 6), 3));
      g.setAttribute('uv', new TH.BufferAttribute(new Float32Array((M + 1) * 4), 2));
      g.setIndex(ix);
      const m = new TH.Mesh(g, new TH.MeshStandardMaterial({
        map: strapTex('its'), color: n ? 0xffffff : 0xd2d2d2,
        roughness: .78, metalness: .06, envMap: env, envMapIntensity: .35, side: TH.DoubleSide
      }));
      m.frustumCulled = false;
      S.add(m);
      straps.push(m);
    });

    /* Tactical Glossy Black-Chrome Carabiner Hardware (Alfa-Forum sculpted silhouette) */
    clip = new TH.Group();
    clip.rotation.order = 'ZXY';
    clipSwivel = new TH.Group();
    clip.add(clipSwivel);

    const blackChrome = new TH.MeshPhysicalMaterial({
      color: 0x090a0d, metalness: .97, roughness: .07,
      clearcoat: 1, clearcoatRoughness: .05, envMap: env, envMapIntensity: 2.5
    });
    const plateMat = new TH.MeshPhysicalMaterial({
      color: 0x111318, metalness: .9, roughness: .14,
      clearcoat: 1, clearcoatRoughness: .07, envMap: env, envMapIntensity: 2.0
    });
    const pinMat = new TH.MeshStandardMaterial({ color: 0xeaf0f6, metalness: 1, roughness: .14, envMap: env, envMapIntensity: 2.1 });
    const addC = (parent, g, x, y, z = 0, mat_ = blackChrome) => {
      const m = new TH.Mesh(g, mat_); m.position.set(x, y, z); parent.add(m); return m;
    };

    /* 0. Stitched Matte-Black Leather Strap Crimp Collar + Interlocking Shackle Loop around Carabiner Crown */
    const collarMat = new TH.MeshPhysicalMaterial({
      color: 0x15171d, roughness: .42, metalness: .18, clearcoat: .35, envMap: env, envMapIntensity: 1.2
    });
    addC(clip, new TH.ExtrudeGeometry(rrs(.235, .115, .026), { depth: .048, bevelEnabled: true, bevelThickness: .012, bevelSize: .010, bevelSegments: 3 }), 0, .148, -.024, collarMat);
    for (const rx_ of [-.068, .068]) {
      addC(clip, new TH.CylinderGeometry(.012, .012, .076, 12), rx_, .148, 0, pinMat).rotation.x = Math.PI / 2;
    }
    const topShackle = addC(clip, new TH.TorusGeometry(.054, .015, 14, 28), -.01, .064, 0, blackChrome);
    topShackle.rotation.y = Math.PI / 2;

    /* 1. Main Forged Asymmetric D-Carabiner Body + Integrated Captive Bottom Eye-Ring */
    const cbOuter = new TH.Shape();
    cbOuter.moveTo(-.045, .072);
    cbOuter.bezierCurveTo(.045, .082, .148, .032, .195, -.072);
    cbOuter.bezierCurveTo(.215, -.112, .198, -.148, .158, -.155);
    cbOuter.bezierCurveTo(.132, -.162, .112, -.265, .095, -.348);
    cbOuter.bezierCurveTo(.082, -.402, .085, -.448, .102, -.495);
    cbOuter.bezierCurveTo(.122, -.558, .078, -.645, 0, -.645);
    cbOuter.bezierCurveTo(-.078, -.645, -.122, -.558, -.102, -.495);
    cbOuter.bezierCurveTo(-.088, -.452, -.105, -.408, -.138, -.362);
    cbOuter.bezierCurveTo(-.162, -.328, -.165, -.205, -.156, -.108);
    cbOuter.bezierCurveTo(-.148, -.018, -.115, .062, -.045, .072);

    /* Large asymmetric upper teardrop window */
    const cbTopHole = new TH.Path();
    cbTopHole.moveTo(-.038, .012);
    cbTopHole.bezierCurveTo(.032, .018, .112, -.016, .135, -.088);
    cbTopHole.bezierCurveTo(.146, -.122, .118, -.188, .086, -.248);
    cbTopHole.bezierCurveTo(.062, -.292, .012, -.308, -.042, -.292);
    cbTopHole.bezierCurveTo(-.082, -.28, -.105, -.208, -.102, -.112);
    cbTopHole.bezierCurveTo(-.098, -.035, -.078, .008, -.038, .012);
    cbOuter.holes.push(cbTopHole);

    /* Skeletonized curved slot along lower-left spine */
    const cbSideSlot = new TH.Path();
    cbSideSlot.moveTo(-.108, -.325);
    cbSideSlot.bezierCurveTo(-.082, -.322, -.068, -.365, -.076, -.412);
    cbSideSlot.bezierCurveTo(-.082, -.442, -.105, -.438, -.112, -.402);
    cbSideSlot.bezierCurveTo(-.118, -.365, -.12, -.328, -.108, -.325);
    cbOuter.holes.push(cbSideSlot);

    /* Integrated bottom circular eye-ring hole (centered at y = -0.54) */
    const cbEyeHole = new TH.Path();
    cbEyeHole.absarc(0, -.54, .058, 0, Math.PI * 2, true);
    cbOuter.holes.push(cbEyeHole);

    const cbGeo = new TH.ExtrudeGeometry(cbOuter, {
      depth: .036, bevelEnabled: true, bevelThickness: .02, bevelSize: .016, bevelSegments: 6, curveSegments: 24
    });
    addC(clipSwivel, cbGeo, 0, 0, -.018);

    /* 2. Raised Vertical Tactical Spine Plate (left edge, with crisp white vertical typography) */
    const spineTex = cvx(128, 512, g => {
      g.fillStyle = '#0c0d10'; g.fillRect(0, 0, 128, 512);
      g.save();
      g.translate(64, 275);
      g.rotate(-Math.PI / 2);
      tx(g, 'ITS × CETSO', 0, 16, 44, 800, '#FFFFFF', 'center', 400);
      g.restore();
    });
    const spinePlate = addC(
      clipSwivel,
      new TH.ExtrudeGeometry(rrs(.062, .275, .012), { depth: .046, bevelEnabled: true, bevelThickness: .008, bevelSize: .007, bevelSegments: 3 }),
      -.164, -.255, -.023, plateMat
    );
    for (const s of [1, -1]) {
      const lbl = new TH.Mesh(new TH.PlaneGeometry(.054, .245), new TH.MeshBasicMaterial({ map: spineTex }));
      lbl.position.set(0, 0, s > 0 ? .055 : -.009);
      if (s < 0) lbl.rotation.y = Math.PI;
      spinePlate.add(lbl);
    }
    /* Top spine rivet pin */
    addC(clipSwivel, new TH.CylinderGeometry(.011, .011, .072, 12), -.164, -.136, 0, pinMat).rotation.x = Math.PI / 2;

    /* 3. Angled Spring-Loaded Right Gate Bar with micro-line print + bottom pivot rivet */
    const gateTex = cvx(128, 512, g => {
      g.fillStyle = '#0e1014'; g.fillRect(0, 0, 128, 512);
      g.save();
      g.translate(64, 256);
      g.rotate(-Math.PI / 2);
      g.fillStyle = 'rgba(255,255,255,.85)';
      g.fillRect(-95, -2, 180, 4);
      tx(g, '2026', 142, 12, 34, 800, '#FFFFFF', 'center', 120);
      tx(g, 'YEP', -145, 12, 30, 800, 'rgba(255,255,255,.85)', 'center', 100);
      g.restore();
    });
    const gate = addC(
      clipSwivel,
      new TH.ExtrudeGeometry(rrs(.054, .248, .014), { depth: .042, bevelEnabled: true, bevelThickness: .009, bevelSize: .007, bevelSegments: 3 }),
      .128, -.236, -.021, plateMat
    );
    gate.rotation.z = -.37;
    for (const s of [1, -1]) {
      const gl = new TH.Mesh(new TH.PlaneGeometry(.044, .215), new TH.MeshBasicMaterial({ map: gateTex }));
      gl.position.set(0, 0, s > 0 ? .052 : -.01);
      if (s < 0) gl.rotation.y = Math.PI;
      gate.add(gl);
    }
    /* Lower gate hinge rivet */
    addC(clipSwivel, new TH.CylinderGeometry(.013, .013, .072, 14), .084, -.336, 0, pinMat).rotation.x = Math.PI / 2;

    /* 4. Signature Center Diagonal Lock-Lever Arm + Left Hinge Pin */
    const leverShape = new TH.Shape();
    leverShape.moveTo(-.095, -.288);
    leverShape.lineTo(.086, -.316);
    leverShape.lineTo(.082, -.354);
    leverShape.lineTo(-.098, -.314);
    leverShape.closePath();
    addC(clipSwivel, new TH.ExtrudeGeometry(leverShape, { depth: .046, bevelEnabled: true, bevelThickness: .009, bevelSize: .007, bevelSegments: 3 }), 0, 0, -.023, blackChrome);
    addC(clipSwivel, new TH.CylinderGeometry(.014, .014, .076, 14), -.086, -.301, 0, pinMat).rotation.x = Math.PI / 2;

    /* 5. Crisp white micro-mark above the bottom eye-ring */
    const markTex = cvx(128, 128, g => {
      tx(g, '×', 64, 72, 74, 800, '#FFFFFF', 'center', 100);
      g.fillStyle = '#FFFFFF';
      g.fillRect(36, 94, 56, 10);
    });
    for (const s of [1, -1]) {
      const mk = new TH.Mesh(new TH.PlaneGeometry(.058, .058), new TH.MeshBasicMaterial({ map: markTex, transparent: true }));
      mk.position.set(.005, -.425, s * .039);
      if (s < 0) mk.rotation.y = Math.PI;
      clipSwivel.add(mk);
    }

    /* 6. Interlocking perpendicular chrome split-ring linking carabiner eye-ring through the case lug hole */
    const linkRing = addC(clipSwivel, new TH.TorusGeometry(.068, .014, 14, 32), 0, -.645, 0, pinMat);
    linkRing.rotation.y = Math.PI / 2;

    S.add(clip);

    /* 3D Chrome Arcade Claw Machine ("Gathering & Picking Registrants" waiting animation) */
    clawGrp = new TH.Group();
    clawGrp.visible = false;
    W.add(clawGrp);

    const chromeMat = new TH.MeshPhysicalMaterial({
      color: 0xe6ebf2, metalness: .96, roughness: .14,
      clearcoat: 1, clearcoatRoughness: .06, envMap: env, envMapIntensity: 1.9
    });
    const darkRubberMat = new TH.MeshStandardMaterial({ color: 0x15171c, roughness: .55, metalness: .2 });

    /* Sculpted 3D pinched-edge soft plastic pouch geometry (true courier pouch, no boxy sides) */
    const makeParcelGeo = (w, h, depth) => {
      const geo = new TH.BoxGeometry(w, h, depth, 18, 22, 2);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        const nx = x / (w / 2), ny = y / (h / 2);
        const ax = Math.abs(nx), ay = Math.abs(ny);
        /* Pinches flat to a thin heat-sealed plastic seam at the perimeter, plumps softly inside */
        const inX = Math.max(0, 1 - Math.pow(Math.min(1, ax / .92), 2.5));
        const inY = Math.max(0, 1 - Math.pow(Math.min(1, ay / .90), 2.5));
        const puff = Math.pow(inX, .72) * Math.pow(inY, .72);
        const crinkle = (.014 * Math.sin(x * 15 + y * 10) + .009 * Math.cos(x * 22 - y * 17)) * (.25 + .75 * Math.max(ax, ay));
        const cornerFlare = 1 + .055 * Math.pow(ax * ay, 1.5);
        const sideSign = z >= 0 ? 1 : -1;
        const nz = sideSign * (.005 + (depth * .56) * puff) + crinkle * puff;
        pos.setXYZ(i, x * cornerFlare, y * cornerFlare, nz);
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
      return geo;
    };

    /* Authentic red & orange courier pouch texture with crisp white thermal waybill sticker */
    const drawParcelTex = (code, badge, isRed = false) => cvx(512, 640, g => {
      const R = seed(code.split('').reduce((a, c) => a + c.charCodeAt(0), 17));
      /* Rich scarlet red (ITS) or vibrant courier orange (CETSO/Shopee) plastic base */
      const bg = g.createLinearGradient(0, 0, 512, 640);
      if (isRed) {
        bg.addColorStop(0, '#F01624');
        bg.addColorStop(.5, '#D40014');
        bg.addColorStop(1, '#9E000D');
      } else {
        bg.addColorStop(0, '#FF6A1A');
        bg.addColorStop(.5, '#F04E18');
        bg.addColorStop(1, '#C93408');
      }
      g.fillStyle = bg;
      g.fillRect(0, 0, 512, 640);

      /* Subtle plastic crinkle highlights & diagonal pouch folds */
      for (let i = 0; i < 16; i++) {
        const y0 = R() * 640;
        g.strokeStyle = i % 2 ? 'rgba(255,255,255,.15)' : 'rgba(60,0,0,.18)';
        g.lineWidth = 6 + R() * 14;
        g.beginPath();
        g.moveTo(0, y0);
        g.quadraticCurveTo(256, y0 + (R() - .5) * 90, 512, y0 + (R() - .5) * 70);
        g.stroke();
      }
      /* Flat heat-sealed pouch crimp borders */
      g.fillStyle = 'rgba(0,0,0,.16)';
      g.fillRect(0, 0, 22, 640); g.fillRect(490, 0, 22, 640);
      g.fillRect(0, 0, 512, 24); g.fillRect(0, 616, 512, 24);
      g.fillStyle = 'rgba(255,255,255,.14)';
      g.fillRect(22, 24, 468, 3); g.fillRect(22, 613, 468, 3);

      /* White thermal shipping waybill sticker */
      g.save();
      g.translate(256, 316);
      g.rotate((R() - .5) * .06);
      g.shadowColor = 'rgba(0,0,0,.28)'; g.shadowBlur = 14; g.shadowOffsetY = 5;
      g.fillStyle = '#FBFBF9';
      rr(g, -172, -220, 344, 440, 8);
      g.fill();
      g.restore();

      g.save();
      g.translate(256, 316);
      g.rotate((R() - .5) * .06);
      g.strokeStyle = '#181A1F'; g.lineWidth = 3;
      g.strokeRect(-154, -202, 308, 404);

      /* Top sort-code bar */
      g.fillStyle = '#14161A';
      g.fillRect(-154, -202, 92, 46);
      tx(g, 'SPX', -108, -170, 26, 800, '#FFFFFF', 'center', 80);
      tx(g, code, 42, -169, 28, 800, '#14161A', 'center', 200);
      g.beginPath(); g.moveTo(-154, -156); g.lineTo(154, -156); g.stroke();

      /* Main thick horizontal tracking barcode */
      let bx = -138;
      while (bx < 134) {
        const bw = 2 + Math.floor(R() * 6);
        if (R() > .34) { g.fillStyle = '#111'; g.fillRect(bx, -144, bw, 64); }
        bx += bw + 2 + Math.floor(R() * 3);
      }
      tx(g, 'PH26-YEP-082026', 0, -64, 14, 700, '#222', 'center', 280);
      g.beginPath(); g.moveTo(-154, -52); g.lineTo(154, -52); g.stroke();

      /* Status / Recipient box */
      g.fillStyle = isRed ? '#D40014' : '#EE4D18';
      rr(g, -140, -38, 280, 50, 6); g.fill();
      tx(g, badge, 0, -4, fit(g, badge, 250, 26, 16, 800), 800, '#FFFFFF', 'center', 260);

      /* Simulated thermal address text lines */
      g.fillStyle = '#3A3D45';
      g.fillRect(-138, 28, 180, 9);
      g.fillRect(-138, 46, 250, 7);
      g.fillRect(-138, 60, 215, 7);
      g.fillRect(-138, 74, 160, 7);
      g.beginPath(); g.moveTo(-154, 96); g.lineTo(154, 96); g.stroke();

      /* Bottom-left mini QR code */
      for (let qy = 0; qy < 7; qy++) {
        for (let qx = 0; qx < 7; qx++) {
          const corner = (qx < 2 && qy < 2) || (qx > 4 && qy < 2) || (qx < 2 && qy > 4);
          if (corner || R() > .44) {
            g.fillStyle = '#111';
            g.fillRect(-140 + qx * 11, 110 + qy * 11, 9, 9);
          }
        }
      }
      /* Bottom-right secondary barcode & route tag */
      let bx2 = -42;
      while (bx2 < 138) {
        const bw = 2 + Math.floor(R() * 4);
        if (R() > .36) { g.fillStyle = '#111'; g.fillRect(bx2, 112, bw, 46); }
        bx2 += bw + 2;
      }
      tx(g, 'ITS × CETSO 2026', 48, 182, 16, 800, '#14161A', 'center', 180);
      g.restore();
    });

    const parcelRedSide = new TH.MeshPhysicalMaterial({
      color: 0xd40014, roughness: .22, metalness: .04,
      clearcoat: 1, clearcoatRoughness: .1, normalMap: nm, normalScale: new TH.Vector2(.18, .18),
      envMap: env, envMapIntensity: 1.25
    });
    const parcelOrangeSide = new TH.MeshPhysicalMaterial({
      color: 0xf04e18, roughness: .22, metalness: .04,
      clearcoat: 1, clearcoatRoughness: .1, normalMap: nm, normalScale: new TH.Vector2(.18, .18),
      envMap: env, envMapIntensity: 1.25
    });
    const makeParcelMat = (code, badge, isRed) => {
      const side = isRed ? parcelRedSide : parcelOrangeSide;
      const faceMat = new TH.MeshPhysicalMaterial({
        map: drawParcelTex(code, badge, isRed),
        roughness: .18, metalness: .04,
        clearcoat: 1, clearcoatRoughness: .1, normalMap: nm, normalScale: new TH.Vector2(.15, .15),
        envMap: env, envMapIntensity: 1.3
      });
      return [side, side, side, side, faceMat, side];
    };

    /* 3D Isometric Miniature Delivery Hub Diorama */
    clawGrp.rotation.set(.24, -.34, 0);

    /* Pile of tumbled glossy red & orange courier pouches at the center drop zone */
    const parcelGeo = makeParcelGeo(.58, .72, .22);
    const pileSpecs = [
      ['SPX-ITS', 'ITS CREATIVES', true], ['SPX-CET', 'CETSO MEDIA', false], ['YEP-001', 'SECRET SANTA', true],
      ['SPX-MNL', 'CREATIVES', false], ['SPX-QC2', 'MEDIA TEAM', true], ['YEP-026', 'GIFT POUCH', false],
      ['SPX-014', 'ITS × CETSO', true], ['SPX-088', 'TO: ???', false]
    ];
    const pilePos = [
      [-.05, -.84, .18, -1.08, .22, -.32],
      [.26, -.82, .28, -.95, -.24, .24],
      [.56, -.84, .14, -1.04, .16, -.18],
      [.08, -.88, -.16, -1.16, .35, .26],
      [.42, -.88, -.18, -1.14, -.32, -.22],
      [.22, -.68, .06, -.86, .14, .14],
      [.48, -.70, -.02, -.88, -.18, -.16]
    ];
    pilePos.forEach(([x, y, z, rx, ry_, rz], idx) => {
      const [code, badge, isRed] = pileSpecs[idx % pileSpecs.length];
      const m = new TH.Mesh(parcelGeo, makeParcelMat(code, badge, isRed));
      m.position.set(x, y, z);
      m.rotation.set(rx, ry_, rz);
      clawGrp.add(m);
      clawBlocks.push(m);
    });

    /* Balanced Studio Rim & Fill Lighting (prevents overexposure so blacks stay jet-black and oranges stay rich!) */
    const hubKey = new TH.DirectionalLight(0xfff6ea, .42);
    hubKey.position.set(2.5, 4.2, 3.6);
    const hubRim = new TH.DirectionalLight(0xff8c5a, .35);
    hubRim.position.set(-3.2, 2.4, -2.6);
    clawGrp.add(hubKey, hubRim);

    /* Soft Feathered Ambient-Occlusion Contact Shadow Helper (replaces flat gray road!) */
    const aoShadowTex = cvx(256, 256, g => {
      const gr = g.createRadialGradient(128, 128, 8, 128, 128, 122);
      gr.addColorStop(0, 'rgba(0,0,0,.58)');
      gr.addColorStop(.52, 'rgba(0,0,0,.28)');
      gr.addColorStop(.82, 'rgba(0,0,0,.07)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, 256, 256);
    });
    const makeShadow = (w, d, opacity = .85) => {
      const m = new TH.Mesh(
        new TH.PlaneGeometry(w, d),
        new TH.MeshBasicMaterial({ map: aoShadowTex, transparent: true, opacity, depthWrite: false })
      );
      m.rotation.x = -Math.PI / 2;
      return m;
    };
    const pileShadow = makeShadow(1.55, 1.05, .82);
    pileShadow.position.set(.26, -.96, .06);
    clawGrp.add(pileShadow);

    /* === STEALTH ALL-BLACK COMMERCIAL BOX TRUCK (no Z-fighting, sleek gunmetal trim) === */
    truckGrp = new TH.Group();
    truckGrp.position.set(-.82, -.95, -.02);
    clawGrp.add(truckGrp);
    truckWheels = [];
    const truckShadow = makeShadow(2.65, 1.28, .86);
    truckShadow.position.set(-.18, -.005, 0);
    truckGrp.add(truckShadow);

    const truckBlack = new TH.MeshPhysicalMaterial({ color: 0x12151c, roughness: .24, metalness: .35, clearcoat: 1, clearcoatRoughness: .09, envMap: env, envMapIntensity: 1.8 });
    const truckWhite = new TH.MeshPhysicalMaterial({ color: 0xf7f9fc, roughness: .22, metalness: .06, clearcoat: .85, clearcoatRoughness: .12, envMap: env, envMapIntensity: 1.4 });
    const alumMat = new TH.MeshStandardMaterial({ color: 0x6b7382, roughness: .26, metalness: .88, envMap: env, envMapIntensity: 1.6 });
    const capGrayMat = new TH.MeshStandardMaterial({ color: 0x2a2f3a, roughness: .38, metalness: .45, envMap: env });
    const chassisMat = new TH.MeshStandardMaterial({ color: 0x0c0e13, roughness: .75, metalness: .2 });
    const glassMat = new TH.MeshPhysicalMaterial({ color: 0x090d16, roughness: .04, metalness: .55, clearcoat: 1, clearcoatRoughness: .03, envMap: env, envMapIntensity: 2.5 });
    const tireMat = new TH.MeshStandardMaterial({ color: 0x101217, roughness: .72, metalness: .1 });
    const steelRimMat = new TH.MeshStandardMaterial({ color: 0xcbd3de, roughness: .18, metalness: .95, envMap: env, envMapIntensity: 1.9 });
    const headLightMat = new TH.MeshPhysicalMaterial({ color: 0xf5f8ff, emissive: 0xfff2cc, emissiveIntensity: .65, roughness: .1, metalness: .2, clearcoat: 1 });
    const tailLightMat = new TH.MeshBasicMaterial({ color: 0xff2228 });
    const amberMat = new TH.MeshBasicMaterial({ color: 0xff9a1a });
    const cargoDarkIn = new TH.MeshStandardMaterial({ color: 0x0a0c10, roughness: .88 });

    const addBox = (p, w, h, d, x, y, z, mat_) => { const m = new TH.Mesh(new TH.BoxGeometry(w, h, d), mat_); m.position.set(x, y, z); p.add(m); return m; };
    const addBevel = (p, w, h, d, r, x, y, z, mat_) => {
      const g = new TH.ExtrudeGeometry(rrs(w, h, r), { depth: d, bevelEnabled: true, bevelThickness: .02, bevelSize: .016, bevelSegments: 4 });
      g.center();
      const m = new TH.Mesh(g, mat_); m.position.set(x, y, z); p.add(m); return m;
    };

    /* Sleek Stealth-Black Corrugated Aluminum Cargo Box */
    const cargoSideTex = cvx(512, 320, g => {
      g.fillStyle = '#12151C'; g.fillRect(0, 0, 512, 320);
      g.fillStyle = lg(g, 0, 0, 0, 320, ['rgba(255,255,255,.07)', 'rgba(0,0,0,0)', 'rgba(0,0,0,.28)']);
      g.fillRect(0, 0, 512, 320);
      /* Subtle vertical corrugated cargo panel ribs */
      for (let x = 28; x < 488; x += 28) {
        g.fillStyle = 'rgba(255,255,255,.045)'; g.fillRect(x, 18, 4, 284);
        g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + 4, 18, 3, 284);
      }
      /* Crisp red-to-orange minimalist bottom pinstripe */
      g.fillStyle = lg(g, 18, 0, 494, 0, ['#E60012', '#FF6B00']);
      g.fillRect(18, 280, 476, 8);
      /* Subtle riveted perimeter */
      g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 4;
      g.strokeRect(10, 10, 492, 300);
    });
    const cargoSideMat = new TH.MeshPhysicalMaterial({ map: cargoSideTex, roughness: .22, metalness: .32, clearcoat: .9, clearcoatRoughness: .1, envMap: env, envMapIntensity: 1.6 });

    const cLen = 1.44, cH = 1.02, cD = .86, cY = .78;
    addBox(truckGrp, cLen, cH, .045, 0, cY, cD / 2, cargoSideMat);
    addBox(truckGrp, cLen, cH, .045, 0, cY, -cD / 2, cargoSideMat);
    addBevel(truckGrp, cLen, .04, cD, .035, 0, cY + cH / 2, 0, truckBlack);
    addBox(truckGrp, cLen, .06, cD, 0, cY - cH / 2, 0, chassisMat);
    addBox(truckGrp, .05, cH, cD, -cLen / 2, cY, 0, truckBlack);
    addBox(truckGrp, .04, cH - .08, cD - .08, .08, cY, 0, cargoDarkIn);

    /* Gunmetal Aluminum Vertical Corner Posts, Side Rails & Dark Molded Corner Caps */
    for (const sx of [-cLen / 2, cLen / 2]) {
      for (const sz of [-cD / 2, cD / 2]) {
        const post = new TH.Mesh(new TH.CylinderGeometry(.038, .038, cH + .01, 12), alumMat);
        post.position.set(sx, cY, sz); truckGrp.add(post);
        const cap = new TH.Mesh(new TH.SphereGeometry(.048, 12, 10), capGrayMat);
        cap.position.set(sx, cY + cH / 2, sz); truckGrp.add(cap);
      }
    }
    for (const sz of [cD / 2 + .018, -cD / 2 - .018]) {
      addBox(truckGrp, cLen + .02, .036, .026, 0, cY + cH / 2 + .005, sz, alumMat);
      addBox(truckGrp, cLen + .02, .04, .03, 0, cY - cH / 2 + .02, sz, alumMat);
    }
    /* Under-chassis frame & black cylindrical fuel tank */
    addBox(truckGrp, 1.85, .09, .54, -.26, .22, 0, chassisMat);
    const fuelTank = new TH.Mesh(new TH.CylinderGeometry(.085, .085, .28, 14), capGrayMat);
    fuelTank.rotation.z = Math.PI / 2; fuelTank.position.set(-.54, .21, .34); truckGrp.add(fuelTank);

    /* Animated Rear Roll-Up Shutter Door */
    truckDoor = new TH.Group();
    truckDoor.position.set(cLen / 2 - .015, cY + cH / 2 - .04, 0);
    truckGrp.add(truckDoor);
    addBox(truckDoor, .045, cH - .08, cD - .06, 0, -(cH - .08) / 2, 0, alumMat);
    for (let sy = -.14; sy >= -(cH - .16); sy -= .13) addBox(truckDoor, .056, .014, cD - .08, 0, sy, 0, chassisMat);

    /* Retracting Tilted Metal Unloading Ramp */
    truckRamp = new TH.Group();
    truckRamp.position.set(cLen / 2, cY - cH / 2 + .02, 0);
    truckGrp.add(truckRamp);
    const rampPlate = addBox(truckRamp, .64, .038, .62, .28, -.10, 0, alumMat);
    rampPlate.rotation.z = -.38;

    /* Sleek Stealth-Black Cab (no Z-fighting on windows!) */
    const cabShape = new TH.Shape();
    cabShape.moveTo(-.75, .22);
    cabShape.lineTo(-1.34, .22);
    cabShape.quadraticCurveTo(-1.38, .22, -1.38, .32);
    cabShape.lineTo(-1.36, .60);
    cabShape.lineTo(-1.26, .95);
    cabShape.quadraticCurveTo(-1.22, 1.00, -1.14, 1.00);
    cabShape.lineTo(-.78, 1.00);
    cabShape.quadraticCurveTo(-.74, 1.00, -.74, .94);
    cabShape.closePath();
    const cabGeo = new TH.ExtrudeGeometry(cabShape, { depth: .72, bevelEnabled: true, bevelThickness: .035, bevelSize: .028, bevelSegments: 4 });
    cabGeo.translate(0, 0, -.36);
    truckGrp.add(new TH.Mesh(cabGeo, truckBlack));

    /* Ribbed Cab Roof */
    for (let rz = -.24; rz <= .24; rz += .12) addBox(truckGrp, .42, .016, .03, -1.00, 1.03, rz, capGrayMat);
    /* Smoked Glass Windshield & Side Windows cleanly offset outside the cab bevel (zero Z-fighting!) */
    const ws = addBox(truckGrp, .04, .34, .66, -1.345, .78, 0, glassMat);
    ws.rotation.z = -.24;
    addBox(truckGrp, .35, .31, .815, -1.04, .76, 0, chassisMat);
    addBox(truckGrp, .32, .27, .826, -1.04, .76, 0, glassMat);
    /* Twin Horizontal Gunmetal Grille Slats + Stacked Headlights + Stealth Black Front Bumper */
    for (const gy of [.39, .46]) addBox(truckGrp, .035, .026, .34, -1.40, gy, 0, alumMat);
    for (const sz of [.26, -.26]) {
      addBox(truckGrp, .045, .15, .11, -1.39, .42, sz, headLightMat);
      addBox(truckGrp, .05, .042, .11, -1.39, .36, sz, amberMat);
      addBox(truckGrp, .045, .09, .12, cLen / 2 + .02, .26, sz * 1.15, tailLightMat);
      /* Chrome Door Handle & Twin-Bracket Wing Mirrors */
      addBox(truckGrp, .03, .085, .025, -.84, .54, sz * 1.56, alumMat);
      addBox(truckGrp, .02, .02, .12, -1.24, .82, sz * 1.65, alumMat);
      addBox(truckGrp, .02, .02, .12, -1.24, .64, sz * 1.65, alumMat);
      addBevel(truckGrp, .035, .19, .055, .012, -1.26, .73, sz * 1.88, truckBlack);
    }
    addBevel(truckGrp, .14, .12, .82, .03, -1.42, .24, 0, truckBlack);
    addBevel(truckGrp, .08, .055, .86, .02, cLen / 2 + .04, .21, 0, chassisMat);

    /* Bright Chrome Steel Commercial Truck Wheels */
    const makeTruckWheel = (r, w) => {
      const wg = new TH.Group();
      const tube = r * .31;
      const tire = new TH.Mesh(new TH.TorusGeometry(r - tube, tube, 14, 28), tireMat);
      tire.scale.set(1, 1, w / (tube * 2));
      const rim = new TH.Mesh(new TH.CylinderGeometry(r * .58, r * .58, w * .82, 20), steelRimMat);
      rim.rotation.x = Math.PI / 2;
      const hub = new TH.Mesh(new TH.CylinderGeometry(r * .26, r * .26, w * .96, 16), steelRimMat);
      hub.rotation.x = Math.PI / 2;
      for (let a = 0; a < 6; a++) {
        const lug = new TH.Mesh(new TH.CylinderGeometry(.012, .012, w * .92, 6), chassisMat);
        lug.rotation.x = Math.PI / 2;
        lug.position.set(Math.cos(a * Math.PI / 3) * r * .38, Math.sin(a * Math.PI / 3) * r * .38, 0);
        wg.add(lug);
      }
      wg.add(tire, rim, hub);
      return wg;
    };
    [[-1.06, .19, .38], [-1.06, .19, -.38], [.34, .19, .38], [.34, .19, -.38]].forEach(([wx, wy, wz]) => {
      const wh = makeTruckWheel(.19, .14);
      wh.position.set(wx, wy, wz);
      truckGrp.add(wh);
      truckWheels.push(wh);
    });

    /* Animated Unloading Pouches sliding down the ramp while truck is unloading */
    unloadParcels = [];
    for (let i = 0; i < 2; i++) {
      const up = new TH.Mesh(parcelGeo, makeParcelMat(i ? 'SPX-CET' : 'SPX-ITS', i ? 'UNLOADING' : 'NEW PARCEL', i === 0));
      up.scale.setScalar(.86);
      clawGrp.add(up);
      unloadParcels.push(up);
    }

    /* === FRIENDLY 3D CLAY/PIXAR-STYLE ORANGE VESPA DELIVERY RIDER (matching reference!) === */
    riderGrp = new TH.Group();
    riderGrp.position.set(2.25, -.95, .66);
    clawGrp.add(riderGrp);
    riderWheels = [];
    const riderShadow = makeShadow(1.55, .74, .85);
    riderShadow.position.set(.08, -.005, 0);
    riderGrp.add(riderShadow);

    /* Rich Matte/Satin Materials: deep Vespa orange + ALL-BLACK rider gear so the team jersey pops! */
    const vespaOrange = new TH.MeshPhysicalMaterial({ color: 0x0d0f14, roughness: .22, metalness: .28, clearcoat: 1, clearcoatRoughness: .1, envMap: env, envMapIntensity: 1.3 });
    const boxOrange = new TH.MeshPhysicalMaterial({ color: 0x101319, roughness: .26, metalness: .25, clearcoat: .9, clearcoatRoughness: .12, envMap: env, envMapIntensity: 1.2 });
    const seatBrown = new TH.MeshStandardMaterial({ color: 0x3b2214, roughness: .72, metalness: .04 });
    const allBlackGear = new TH.MeshPhysicalMaterial({ color: 0x0b0c10, roughness: .52, metalness: .12, clearcoat: .25, envMap: env, envMapIntensity: .7 });
    const helmetBlack = new TH.MeshPhysicalMaterial({ color: 0x090a0e, roughness: .18, metalness: .32, clearcoat: 1, clearcoatRoughness: .08, envMap: env, envMapIntensity: 1.5 });
    const skinClay = new TH.MeshStandardMaterial({ color: 0xedb090, roughness: .56 });
    const lampWhite = new TH.MeshBasicMaterial({ color: 0xffffff });
    const forkRed = new TH.MeshStandardMaterial({ color: 0xd40014, roughness: .42 });

    /* Retro Vespa Wheels with Cream-White Rims & Perforated Silver Brake Disc */
    const makeVespaWheel = (r, w) => {
      const wg = new TH.Group();
      const tube = r * .32;
      const tire = new TH.Mesh(new TH.TorusGeometry(r - tube, tube, 16, 28), tireMat);
      tire.scale.set(1, 1, w / (tube * 2));
      const rim = new TH.Mesh(new TH.CylinderGeometry(r * .58, r * .58, w * .72, 20), truckWhite);
      rim.rotation.x = Math.PI / 2;
      const disc = new TH.Mesh(new TH.CylinderGeometry(r * .42, r * .42, w * .84, 18), alumMat);
      disc.rotation.x = Math.PI / 2;
      wg.add(tire, rim, disc);
      return wg;
    };
    [-.42, .40].forEach(wx => {
      const wh = makeVespaWheel(.19, .11);
      wh.position.set(wx, .19, 0);
      riderGrp.add(wh);
      riderWheels.push(wh);
    });

    /* Red Front Fork Boot + Bulbous Rounded Orange Vespa Front Mudguard */
    const forkBoot = new TH.Mesh(new TH.CylinderGeometry(.032, .036, .24, 10), forkRed);
    forkBoot.position.set(-.38, .32, 0); forkBoot.rotation.z = -.24; riderGrp.add(forkBoot);
    const mudguard = new TH.Mesh(new TH.SphereGeometry(.20, 20, 14, 0, Math.PI * 2, 0, Math.PI * .52), vespaOrange);
    mudguard.scale.set(1.22, .68, .76); mudguard.position.set(-.45, .28, 0); mudguard.rotation.z = .22;
    riderGrp.add(mudguard);

    /* Rounded Orange Vespa Leg-Shield, Floorboard, & Plump Side Cheeks */
    const shield = addBevel(riderGrp, .11, .46, .34, .06, -.32, .49, 0, vespaOrange);
    shield.rotation.z = -.32;
    /* Signature Vespa horn-grille slats + two white teardrop turn signals on the front shield */
    for (let gy = .42; gy <= .52; gy += .026) {
      const sl = addBox(riderGrp, .025, .012, .11, -.39, gy, 0, chassisMat); sl.rotation.z = -.32;
    }
    for (const sz of [-.12, .12]) {
      const sig = addBevel(riderGrp, .03, .08, .055, .02, -.38, .54, sz, lampWhite); sig.rotation.z = -.32;
    }
    /* Orange step-through floorboard with black rubber tread strips */
    addBevel(riderGrp, .64, .065, .34, .04, -.02, .20, 0, vespaOrange);
    for (const sz of [-.10, 0, .10]) addBox(riderGrp, .42, .014, .022, -.02, .24, sz, chassisMat);

    /* Chunky Rounded Orange Vespa Rear Body + Plump Side Cheeks */
    const rearBody = new TH.Mesh(new TH.SphereGeometry(.26, 22, 16), vespaOrange);
    rearBody.scale.set(1.38, .78, .88); rearBody.position.set(.34, .36, 0);
    riderGrp.add(rearBody);
    for (const sz of [-.18, .18]) {
      const cheek = new TH.Mesh(new TH.SphereGeometry(.17, 18, 14), vespaOrange);
      cheek.scale.set(1.45, .74, .58); cheek.position.set(.36, .34, sz);
      riderGrp.add(cheek);
    }

    /* Warm Brown Leather Vespa Seat + Orange Handlebar Cowl + Round Retro Headlamp + Round Chrome Mirrors */
    const seat = addBevel(riderGrp, .46, .11, .28, .055, .18, .53, 0, seatBrown);
    const barCowl = new TH.Mesh(new TH.CylinderGeometry(.055, .065, .36, 14), vespaOrange);
    barCowl.rotation.x = Math.PI / 2; barCowl.position.set(-.29, .78, 0); riderGrp.add(barCowl);
    /* Big Rounded Square-Circle Retro White Headlamp */
    const headlamp = addBevel(riderGrp, .06, .13, .13, .04, -.36, .79, 0, vespaOrange);
    const lampLens = addBevel(riderGrp, .03, .105, .105, .032, -.39, .79, 0, lampWhite);
    /* Handlebars, Gray Grips, Brake Levers & Round Silver Mirrors on Curved Chrome Stalks */
    for (const sz of [-.21, .21]) {
      const grip = new TH.Mesh(new TH.CylinderGeometry(.024, .024, .11, 10), capGrayMat);
      grip.rotation.x = Math.PI / 2; grip.position.set(-.29, .78, sz); riderGrp.add(grip);
      const stalk = new TH.Mesh(new TH.CylinderGeometry(.009, .009, .18, 8), alumMat);
      stalk.position.set(-.28, .88, sz * .88); stalk.rotation.x = sz > 0 ? .28 : -.28; riderGrp.add(stalk);
      const mirror = new TH.Mesh(new TH.CylinderGeometry(.065, .065, .028, 16), alumMat);
      mirror.rotation.z = Math.PI / 2; mirror.position.set(-.27, .97, sz * 1.15); riderGrp.add(mirror);
    }

    /* Clean Blank Orange Delivery Topbox with Flip-Open Lid */
    const topBox = new TH.Group();
    topBox.position.set(.56, .78, 0);
    riderGrp.add(topBox);
    addBevel(topBox, .44, .40, .42, .04, 0, 0, 0, boxOrange);
    riderBoxLid = new TH.Group();
    riderBoxLid.position.set(.23, .21, 0);
    topBox.add(riderBoxLid);
    addBevel(riderBoxLid, .46, .055, .44, .025, -.23, .028, 0, boxOrange);
    addBox(riderBoxLid, .47, .016, .45, -.23, .005, 0, chassisMat);

    /* Seamless 360° Wrap-Around Wearable Jersey Textures (ITS Creatives Red & CETSO Media Orange) */
    const makeJerseyWrapTex = isIts => cvx(1024, 512, g => {
      const c1 = isIts ? '#D40014' : '#FF6A10';
      const c2 = isIts ? '#8A000C' : '#D94400';
      const dark = '#0B0C10';
      /* Full-wrap rich team gradient base */
      const bg = g.createLinearGradient(0, 0, 0, 512);
      bg.addColorStop(0, c1); bg.addColorStop(.72, c2); bg.addColorStop(1, dark);
      g.fillStyle = bg; g.fillRect(0, 0, 1024, 512);

      /* Subtle organic tribal flame texture across jersey body */
      const R = seed(isIts ? 31 : 73);
      for (let i = 0; i < 24; i++) {
        const fx = R() * 1024, fy = 120 + R() * 340, fw = 28 + R() * 44;
        g.fillStyle = isIts ? 'rgba(255,40,40,.18)' : 'rgba(255,155,40,.20)';
        g.beginPath(); g.ellipse(fx, fy, fw, fw * 1.8, (R() - .5) * .4, 0, 7); g.fill();
      }

      /* Cylindrical UV layout (CylinderGeometry with rotation.y = -PI/2):
         u = 0.25 (x=256) = Left Side (+Z, facing camera!)
         u = 0.50 (x=512) = Back (+X)
         u = 0.75 (x=768) = Right Side (-Z)
         u = 0.00 / 1.00 (x=0 / 1024) = Front Chest (-X) */

      /* Sweeping Black & White (ITS) or Black (CETSO) Side Panels at x=256 and x=768 */
      for (const sx of [256, 768]) {
        g.fillStyle = dark;
        g.beginPath();
        g.moveTo(sx - 105, 0); g.lineTo(sx + 105, 0);
        g.quadraticCurveTo(sx + 66, 260, sx + 82, 512);
        g.lineTo(sx - 82, 512);
        g.quadraticCurveTo(sx - 66, 260, sx - 105, 0);
        g.closePath(); g.fill();
        if (isIts) {
          /* Iconic curved white racing stripe on ITS Creatives jersey sides */
          g.strokeStyle = '#FFFFFF'; g.lineWidth = 18;
          g.beginPath(); g.moveTo(sx - 76, 40); g.quadraticCurveTo(sx - 48, 260, sx - 58, 496); g.stroke();
          g.beginPath(); g.moveTo(sx + 76, 40); g.quadraticCurveTo(sx + 48, 260, sx + 58, 496); g.stroke();
        } else {
          /* Iconic curved black/orange tribal arch on CETSO Media jersey */
          g.strokeStyle = '#FF7A1A'; g.lineWidth = 8;
          g.beginPath(); g.moveTo(sx - 120, 145); g.quadraticCurveTo(sx, 110, sx + 120, 145); g.stroke();
        }
      }

      /* Black V-Neck Collar & Shoulder Yoke along top */
      g.fillStyle = dark; g.fillRect(0, 0, 1024, 34);
      /* White V-neck insert at Front (x=0 and x=1024) */
      for (const fx of [0, 1024]) {
        g.fillStyle = '#FFFFFF';
        poly(g, [[fx - 46, 0], [fx + 46, 0], [fx, 86]]); g.fill();
        g.strokeStyle = dark; g.lineWidth = 12;
        poly(g, [[fx - 46, 0], [fx + 46, 0], [fx, 86]]); g.stroke();
      }

      /* Official Front Chest Logo (drawn cleanly across wrap seam x=0 / 1024) */
      const img = typeof LOGOS !== 'undefined' && LOGOS[isIts ? 'its' : 'cetso'];
      for (const fx of [0, 1024]) {
        if (img && img.naturalWidth) {
          g.drawImage(img, fx - 125, 118, 250, 250);
        } else {
          tx(g, isIts ? 'ITS CREATIVES' : 'CETSO MEDIA', fx, 240, 32, 800, '#FFFFFF', 'center', 220);
        }
      }

      /* Back Graphics at x = 512 ("CREATIVES HEAD / 26" or "MEDIA HEAD / 26") */
      tx(g, isIts ? 'CREATIVES HEAD' : 'MEDIA HEAD', 512, 152, 34, 800, '#FFFFFF', 'center', 240);
      tx(g, '26', 512, 304, 148, 800, '#FFFFFF', 'center', 220);
      tx(g, 'ITS × CETSO', 512, 396, 26, 800, 'rgba(255,255,255,.88)', 'center', 220);
    });

    const makeSleeveTex = isIts => cvx(256, 256, g => {
      g.fillStyle = isIts ? '#C40012' : '#EE550C'; g.fillRect(0, 0, 256, 256);
      g.fillStyle = '#0B0C10'; g.fillRect(0, 0, 256, 95);
      if (isIts) { g.fillStyle = '#FFFFFF'; g.fillRect(0, 95, 256, 24); }
      else { g.fillStyle = '#FF8A2B'; g.fillRect(0, 95, 256, 14); }
    });

    const itsMats = {
      torso: new TH.MeshPhysicalMaterial({ map: makeJerseyWrapTex(true), roughness: .48, metalness: .04, clearcoat: .12, envMap: env, envMapIntensity: .65 }),
      sleeve: new TH.MeshPhysicalMaterial({ map: makeSleeveTex(true), roughness: .48, metalness: .04, envMap: env, envMapIntensity: .65 })
    };
    const cetMats = {
      torso: new TH.MeshPhysicalMaterial({ map: makeJerseyWrapTex(false), roughness: .48, metalness: .04, clearcoat: .12, envMap: env, envMapIntensity: .65 }),
      sleeve: new TH.MeshPhysicalMaterial({ map: makeSleeveTex(false), roughness: .48, metalness: .04, envMap: env, envMapIntensity: .65 })
    };
    riderJerseySets = [itsMats, cetMats];
    riderTeamCur = 0;

    /* Smooth Rounded 3D Wearable Torso (oval tapered athletic jersey cylinder + rounded shoulders, NO flat box!) */
    const torsoGeo = new TH.CylinderGeometry(.138, .122, .41, 28, 1, false);
    torsoGeo.rotateY(-Math.PI / 2);
    torsoGeo.scale(.86, 1, 1.18);
    riderTorso = new TH.Mesh(torsoGeo, itsMats.torso);
    riderTorso.position.set(.12, .81, 0);
    riderTorso.rotation.z = .16;
    riderGrp.add(riderTorso);
    /* Rounded black collar cap */
    const neckCap = new TH.Mesh(new TH.CylinderGeometry(.082, .105, .045, 16), allBlackGear);
    neckCap.position.set(.08, 1.01, 0);
    riderGrp.add(neckCap);
    /* Smiling 3D Face Texture mapped onto the front of the head */
    const faceTex = cvx(256, 256, g => {
      g.fillStyle = '#EDB090'; g.fillRect(0, 0, 256, 256);
      g.fillStyle = 'rgba(235,105,85,.28)';
      g.beginPath(); g.arc(82, 142, 18, 0, 7); g.arc(174, 142, 18, 0, 7); g.fill();
      g.strokeStyle = '#3A2318'; g.lineWidth = 8; g.lineCap = 'round';
      g.beginPath(); g.moveTo(84, 96); g.lineTo(112, 92); g.moveTo(144, 92); g.lineTo(172, 96); g.stroke();
      g.fillStyle = '#241610';
      g.beginPath(); g.arc(100, 118, 9, 0, 7); g.arc(156, 118, 9, 0, 7); g.fill();
      g.fillStyle = '#FFFFFF';
      g.beginPath(); g.arc(128, 148, 26, 0, Math.PI); g.closePath(); g.fill();
      g.strokeStyle = '#8C4030'; g.lineWidth = 4; g.stroke();
    });
    const head = new TH.Mesh(new TH.SphereGeometry(.14, 22, 18), new TH.MeshStandardMaterial({ map: faceTex, roughness: .52 }));
    head.position.set(.06, 1.13, 0);
    head.rotation.y = -Math.PI / 2; /* faces forward (-X) */
    /* Glossy Jet-Black Open-Face Helmet (all-black rider outfit) */
    const helmet = new TH.Mesh(new TH.SphereGeometry(.158, 22, 16, 0, Math.PI * 2, 0, Math.PI * .64), helmetBlack);
    helmet.position.set(.07, 1.15, 0); helmet.rotation.z = -.26;
    const hRim = new TH.Mesh(new TH.TorusGeometry(.154, .012, 8, 24), allBlackGear);
    hRim.position.set(.07, 1.13, 0); hRim.rotation.x = Math.PI / 2; hRim.rotation.y = -.26;
    riderGrp.add(head, helmet, hRim);

    /* Exact Jersey Sleeves + All-Black Compression Under-Sleeves, Gloves, Pants & Shoes */
    riderSleeves = [];
    const addLimb = (r, len, x, y, z, rz, mat_) => {
      const m = new TH.Mesh(new TH.CylinderGeometry(r, r * .9, len, 12), mat_);
      m.position.set(x, y, z); m.rotation.z = rz; riderGrp.add(m); return m;
    };
    for (const sz of [-.16, .16]) {
      const sh = new TH.Mesh(new TH.SphereGeometry(.060, 12, 10), itsMats.sleeve);
      sh.position.set(.08, .93, sz); riderGrp.add(sh);
      const slv = addLimb(.054, .16, .01, .89, sz, 1.08, itsMats.sleeve);
      riderSleeves.push(sh, slv);
      /* All-black arm sleeve & black riding glove */
      addLimb(.040, .26, -.14, .82, sz * 1.12, 1.38, allBlackGear);
      const hand = new TH.Mesh(new TH.SphereGeometry(.044, 12, 10), allBlackGear);
      hand.position.set(-.27, .78, sz * 1.32); riderGrp.add(hand);

      /* All-black pants & all-black sneakers */
      addLimb(.058, .26, .03, .56, sz * .72, 1.38, allBlackGear);
      const knee = new TH.Mesh(new TH.SphereGeometry(.054, 10, 10), allBlackGear);
      knee.position.set(-.09, .53, sz * .72); riderGrp.add(knee);
      addLimb(.048, .24, -.11, .41, sz * .72, .14, allBlackGear);
      addBevel(riderGrp, .18, .064, .086, .028, -.13, .28, sz * .72, allBlackGear);
      addBox(riderGrp, .19, .018, .092, -.13, .242, sz * .72, chassisMat);
    }

    /* Animated Parcel picked up by the rider into the topbox */
    riderParcelMat = new TH.MeshPhysicalMaterial({
      map: drawParcelTex('SPX-ITS', 'PICKED UP!', true),
      roughness: .16, metalness: .04,
      clearcoat: 1, clearcoatRoughness: .08, normalMap: nm, normalScale: new TH.Vector2(.15, .15),
      envMap: env, envMapIntensity: 1.45
    });
    riderParcel = new TH.Mesh(parcelGeo, [parcelRedSide, parcelRedSide, parcelRedSide, parcelRedSide, riderParcelMat, parcelRedSide]);
    riderParcel.visible = false;
    clawGrp.add(riderParcel);

    built = 1;
    pq.forEach(f => f());
    pq.length = 0;
    rs();
  }
  FR.then(build);

  function rs() {
    const w = innerWidth, h = innerHeight, a = w / Math.max(1, h);
    R.setSize(w, h);
    cam.aspect = a;
    baseZ = Math.max(9, 1.95 / (Math.tan(.3054) * Math.min(a, 1.6)));
    if (!opening) cam.position.z = baseZ;
    cam.updateProjectionMatrix();
    hh = baseZ * Math.tan(.3054);
    hw = hh * a;
    wide = a > 1.1 && (w > 820 || h <= 520);
    if (built) {
      layout();
      if (md == 'hang') {
        place();
        if (ch.length) {
          const an = anc();
          for (let i = 0; i <= N; i++) {
            ch[i].x = an.x; ch[i].y = an.y - seg * i; ch[i].z = 0;
            ch[i].px = ch[i].x; ch[i].py = ch[i].y; ch[i].pz = 0;
          }
        }
      }
    }
  }
  addEventListener('resize', rs);
  addEventListener('orientationchange', () => setTimeout(rs, 120));
  if (window.visualViewport) visualViewport.addEventListener('resize', rs);
  const anc = () => ({ x: AX, y: AY, z: 0 });

  function place() {
    const W_ = innerWidth, H = innerHeight, a = W_ / Math.max(1, H);
    const sideRev = wide || (H <= 520 && a >= 1.1);
    const top = Math.min(68, H * .1);
    const box = $('#rev .txt').getBoundingClientRect();
    const av = sideRev
      ? Math.max(200, H - top - 34)
      : Math.max(140, (box.top || H * .56) - top - 14);
    const k = sideRev
      ? Math.max(.62, Math.min(1.38, av * .76 / (H / hh)))
      : Math.max(.46, Math.min(1.06, av * .82 / (H / hh)));
    const cs = Math.max(.74, Math.min(1.12, k));
    const y = hh * (1 - 2 * (top + av * (sideRev ? .54 : .5)) / H);
    cd.scale.setScalar(k);
    clip.scale.setScalar(cs);
    AX = sideRev ? -Math.min(hw * .35, 2.35) : 0;
    CO = .695 * cs + 1.048 * k;
    AY = Math.max(hh * 1.08, y + CO + (sideRev ? .95 : 1.0));
    seg = Math.max(.08, (AY - y - CO) / N);
  }

  function layout() {
    if (md == 'land') {
      const offX = Math.min(hw * .38, 3.1);
      const fanX = wide ? 1.5 : 1.24;
      LA.position.x = -fanX;
      LB.position.x = fanX;
      W.position.set(wide ? offX : 0, wide ? 0 : hh * .2, 0);
      W.scale.setScalar(wide ? Math.min(1.2, hw / 3.5) : Math.max(.96, Math.min(1.24, (hw * 1.9) / 3.85)));
    } else if (md == 'pack' && !opening) {
      const offX = Math.min(hw * .38, 3.0);
      const mobScale = Math.min((hw * 1.52) / PW, (hh * 1.04) / PH, 1.5);
      W.position.set(wide ? -offX : 0, wide ? 0 : hh * .17, 0);
      W.scale.setScalar(wide ? Math.min(1.2, hw / 3.4) : Math.max(1.12, mobScale));
    } else if (md == 'claw') {
      const offX = Math.min(hw * .31, 2.35);
      W.position.set(wide ? -offX : 0, wide ? .22 : hh * .22, 0);
      W.scale.setScalar(wide ? Math.min(1.42, hw / 2.75) : Math.max(1.02, Math.min(1.36, (hw * 2.15) / 2.85)));
    }
  }

  function resetPack() {
    gsap.killTweensOf([
      pk.position, pk.rotation, pk.scale, seal.position, seal.rotation,
      cd.position, cd.rotation, cd.scale, prog, mouth,
      W.position, W.scale, W.rotation, cam.position, cam.rotation,
      glowLight, glowLight.position, mouthGlow.material, mouthGlow.scale,
      cardAura.material, cardAura.scale, rayMesh.material, rayMesh.scale,
      packRibbon && packRibbon.position, packRibbon && packRibbon.scale, packRibbon && packRibbon.rotation
    ].filter(Boolean));
    pk.position.set(0, 0, 0); pk.rotation.set(0, 0, 0); pk.scale.setScalar(1);
    seal.position.set(0, SY, 0); seal.rotation.set(0, 0, 0);
    if (packRibbon) { packRibbon.visible = true; packRibbon.position.set(0, 0, 0); packRibbon.rotation.set(0, 0, 0); packRibbon.scale.setScalar(1); }
    if (zipSlider) { zipSlider.position.set(-PW / 2 + .15, TY + .09, 0); zipSlider.rotation.set(0, 0, 0); }
    prog.v = 0; mouth.v = 0; shapeBag();
    cd.position.set(0, 0, 0); cd.rotation.set(0, Math.PI, 0); cd.visible = false; cd.scale.setScalar(1);
    cam.rotation.set(0, 0, 0);
    glowLight.intensity = 0; glowLight.position.set(0, TY + .2, .9);
    mouthGlow.material.opacity = 0; mouthGlow.scale.setScalar(.5); mouthGlow.position.set(0, TY + .12, .18);
    cardAura.material.opacity = 0; cardAura.scale.setScalar(.5);
    rayMesh.material.opacity = 0; rayMesh.scale.setScalar(.5);
    opening = 0; insp = 0; ir = iv = 0;
    rs();
    onProg && onProg(0);
  }

  const mode = m => {
    md = m;
    R.domElement.style.display = m == 'off' ? 'none' : 'block';
    W.rotation.set(0, 0, 0); rot = dv = 0;
    LA.visible = LB.visible = sn.visible = m == 'land';
    pk.visible = m == 'land' || m == 'pack';
    cd.visible = m == 'hang';
    if (clawGrp) {
      clawGrp.visible = m == 'claw';
      if (m == 'claw') { hubStart = performance.now() / 1000; clawPrevPhase = -1; }
    }
    if (cardCase) cardCase.visible = m == 'hang';
    if (cardSlot) cardSlot.visible = false;
    straps.forEach(r => r.visible = m == 'hang');
    clip.visible = m == 'hang';
    csh.visible = m == 'hang';
    shd.visible = m == 'pack';
    if (m != 'pack' && glowLight) {
      glowLight.intensity = 0;
      mouthGlow.material.opacity = 0;
      cardAura.material.opacity = 0;
      rayMesh.material.opacity = 0;
      cam.rotation.set(0, 0, 0);
      cam.position.z = baseZ;
    }
    if (m == 'land' || m == 'pack') {
      resetPack();
      pk.scale.setScalar(m == 'land' ? .88 : 1);
      if (m == 'land') pk.position.set(0, -.3, .4);
    }
    if (m != 'hang') { W.scale.setScalar(1); W.position.set(0, 0, 0); }
    layout();
  };

  const pack = (n, r, pg_, o) => {
    canTear = r; onProg = pg_; cbOpen = o;
    if (n !== pn) {
      pn = n;
      const t = cvx(720, 1080, g => drawPack(g, n));
      body.f.material.map = t;
      body.f.material.needsUpdate = true;
    }
  };

  const hang = (d, fi) => {
    straps.forEach(r => { r.material.map = strapTex(d.org); r.material.needsUpdate = true; });
    const tex = cardTex(d);
    if (cd.f.material.map !== tex) { cd.f.material.map = tex; cd.f.material.needsUpdate = true; }
    W.position.set(0, 0, 0); W.scale.setScalar(1); W.rotation.set(0, 0, 0);
    cd.rotation.set(0, 0, 0); cd.visible = true; F.v = 0;
    ry = fi ? .18 : 0; rv = fi ? -.042 : 0;
    fs = 0; vfs = fi ? .016 : 0;
    fx = fi ? -.09 : 0; vfx = 0;
    prevVx = prevVy = prevVz = 0;
    place();
    const a = anc();
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      ch[i] = {
        x: a.x, y: a.y - seg * i, z: fi ? Math.sin(u * Math.PI) * .1 : 0,
        px: a.x - (fi ? .02 * u : 0), py: a.y - seg * i + (fi ? .01 * u : 0), pz: 0
      };
    }
    last = performance.now();
    acc = 0;
  };

  function tear() {
    shapeBag();
    /* Slide the physical 3D zipper clip cleanly along the top track */
    if (zipSlider) {
      zipSlider.position.x = -PW / 2 + .15 + prog.v * (PW - .3);
      zipSlider.rotation.z = Math.sin(prog.v * 22) * .04 * (1 - prog.v);
    }
    /* Subtle pack recoil & progressive golden light leaking through the unzipped seam */
    pk.rotation.z = -prog.v * .03 + Math.sin(prog.v * 20) * .008 * (1 - prog.v);
    if (mouthGlow && !opening) {
      mouthGlow.material.opacity = prog.v * .52;
      mouthGlow.scale.set(.35 + prog.v * .85, .3 + prog.v * .55, 1);
      mouthGlow.position.x = (prog.v * .5 - .5) * PW * .65;
      glowLight.intensity = prog.v * 1.75;
    }
    onProg && onProg(prog.v);
  }

  /* 3 distinct cinematic pack-opening animations with close-up zoom, golden glow, and zero post-reveal lag */
  function doOpen() {
    if (opening) return;
    opening = 1; canTear = 0;
    openStyle = (openStyle + 1) % 3;
    onProg && onProg('start');

    const z0 = baseZ;
    const zNear = Math.max(5.5, z0 - 2.35);
    const tl = gsap.timeline({
      onComplete: () => {
        insp = 1;
        glowLight.intensity = 0;
        cardAura.material.opacity = 0;
        rayMesh.material.opacity = 0;
        mouthGlow.material.opacity = 0;
        cam.rotation.set(0, 0, 0);
        cam.position.z = z0;
        cbOpen && cbOpen();
      }
    });
    tl.timeScale(RM ? 3 : 1);
    cd.visible = true;
    cd.position.set(0, 0, 0);
    cd.rotation.set(0, Math.PI, 0);
    cardAura.position.set(0, .3, -.35);
    rayMesh.position.set(0, .3, -.38);

    /* Ensure close-up zoom even when triggered by manual drag tear */
    tl.to(W.position, { x: 0, y: 0, duration: .55, ease: 'power2.inOut' }, 0)
      .to(W.scale, { x: 1, y: 1, z: 1, duration: .55, ease: 'power2.out' }, 0)
      .to(cam.position, { z: zNear, duration: .55, ease: 'power2.out' }, 0)
      .to(pk.rotation, { x: -.06, y: 0, z: 0, duration: .35, ease: 'power2.out' }, 0);
    if (packRibbon) {
      tl.to(packRibbon.scale, { x: 1.18, y: 1.18, z: 1.18, duration: .28, ease: 'power2.out' }, 0)
        .to(packRibbon.position, { y: -1.8, z: .5, duration: .42, ease: 'power2.in' }, .12)
        .add(() => { packRibbon.visible = false; }, .54);
    }

    if (openStyle === 0) {
      /* Style 0: Golden Ascension — unzipped pouch parts wide, seam beam erupts, heroic spin */
      tl.add(() => { burstFx(0, TY + .12, 34, 2.2); onProg && onProg('glow'); }, .02)
        .to(mouth, { v: 1, duration: .42, onUpdate: shapeBag }, 0)
        /* Inner seam glow erupts */
        .to(mouthGlow.material, { opacity: .98, duration: .32, ease: 'power2.out' }, .02)
        .to(mouthGlow.scale, { x: 1.4, y: 1.55, duration: .45, ease: 'power2.out' }, .02)
        .to(glowLight, { intensity: 3.5, duration: .38, ease: 'power2.out' }, .02)
        /* Card ascends out of the unzipped glowing pouch */
        .to(cd.position, { y: 2.25, duration: .78, ease: 'power2.out' }, .34)
        .to(glowLight.position, { y: 1.2, z: 1.4, duration: .75 }, .34)
        .to(cardAura.material, { opacity: .82, duration: .55, ease: 'power2.out' }, .44)
        .to(cardAura.scale, { x: 1.15, y: 1.15, duration: .65, ease: 'power2.out' }, .44)
        .to(rayMesh.material, { opacity: .58, duration: .55, ease: 'power2.out' }, .48)
        .to(rayMesh.scale, { x: 1.1, y: 1.1, duration: .65, ease: 'power2.out' }, .48)
        /* Intact ziplock pouch drops away smoothly */
        .to(mouthGlow.material, { opacity: 0, duration: .35 }, .92)
        .to(pk.position, { y: -7.4, duration: .72, ease: 'power2.in' }, 1.02)
        .to(pk.rotation, { z: .28, duration: .72 }, 1.02)
        /* Card centers & spins dramatically in golden halo */
        .to(cd.position, { x: 0, y: 0, z: .85, duration: .92, ease: 'power2.inOut' }, 1.24)
        .to(cardAura.position, { y: 0, duration: .9, ease: 'power2.inOut' }, 1.24)
        .to(rayMesh.position, { y: 0, duration: .9, ease: 'power2.inOut' }, 1.24)
        .to(cd.rotation, { y: Math.PI * 5, duration: 1.28, ease: 'power3.out' }, 1.24)
        .to(cam.position, { z: z0 - 1.15, duration: 1.25, ease: 'sine.inOut' }, 1.24)
        /* Final dramatic half-turn + glow peak reveal */
        .to(cd.rotation, { y: Math.PI * 6, duration: .78, ease: 'power2.inOut' }, 2.66)
        .to(cardAura.scale, { x: 1.55, y: 1.55, duration: .42, ease: 'power2.out' }, 3.2)
        .to(cardAura.material, { opacity: 1, duration: .25 }, 3.2)
        .to(glowLight, { intensity: 4.5, duration: .25 }, 3.2)
        .add(() => { burstFx(0, 0, 32, 2.4); onProg && onProg('reveal'); }, 3.3)
        /* Fast clean handoff */
        .to(cam.position, { z: z0, duration: .5, ease: 'power2.out' }, 3.34)
        .to([cardAura.material, rayMesh.material], { opacity: 0, duration: .45, ease: 'power2.in' }, 3.38)
        .to(glowLight, { intensity: 0, duration: .45 }, 3.38);
    } else if (openStyle === 1) {
      /* Style 1: Spiral Burst — Dutch tilt, wide unzip pop, corkscrew card launch */
      tl.to(cam.rotation, { z: -.065, duration: .4, ease: 'power2.out' }, 0)
        .add(() => { burstFx(-.15, TY + .15, 38, 2.5); onProg && onProg('glow'); }, .02)
        .to(mouth, { v: 1, duration: .38, onUpdate: shapeBag }, 0)
        .to(mouthGlow.material, { opacity: 1, duration: .28 }, .02)
        .to(mouthGlow.scale, { x: 1.5, y: 1.65, duration: .4, ease: 'back.out(1.6)' }, .02)
        .to(glowLight, { intensity: 3.8, duration: .35 }, .02)
        /* Card launches in a slight arc with tilted corkscrew spin */
        .to(cd.position, { y: 2.35, x: .18, duration: .72, ease: 'back.out(1.2)' }, .3)
        .to(cd.rotation, { z: -.22, x: .15, y: Math.PI * 3, duration: .85, ease: 'power2.out' }, .3)
        .to(cardAura.material, { opacity: .88, duration: .48 }, .4)
        .to(cardAura.scale, { x: 1.25, y: 1.25, duration: .55 }, .4)
        .to(rayMesh.material, { opacity: .66, duration: .48 }, .44)
        .to(rayMesh.scale, { x: 1.2, y: 1.2, duration: .55 }, .44)
        /* Pouch tumbles away spinning */
        .to(mouthGlow.material, { opacity: 0, duration: .3 }, .86)
        .to(pk.position, { y: -7.5, x: -.6, duration: .7, ease: 'power2.in' }, .94)
        .to(pk.rotation, { z: -.85, x: .5, duration: .7 }, .94)
        /* Card snaps upright to center with radiant bloom */
        .to(cam.rotation, { z: 0, duration: .8, ease: 'power2.inOut' }, 1.2)
        .to(cd.position, { x: 0, y: 0, z: .9, duration: .88, ease: 'power3.inOut' }, 1.2)
        .to(cardAura.position, { y: 0, duration: .85 }, 1.2)
        .to(rayMesh.position, { y: 0, duration: .85 }, 1.2)
        .to(cd.rotation, { z: 0, x: 0, y: Math.PI * 5, duration: 1.15, ease: 'power3.out' }, 1.25)
        .to(cam.position, { z: z0 - 1.2, duration: 1.1, ease: 'sine.inOut' }, 1.25)
        .to(cd.rotation, { y: Math.PI * 6, duration: .75, ease: 'back.out(1.15)' }, 2.55)
        .to(cardAura.scale, { x: 1.65, y: 1.65, duration: .38 }, 3.08)
        .to(cardAura.material, { opacity: 1, duration: .22 }, 3.08)
        .to(glowLight, { intensity: 4.8, duration: .22 }, 3.08)
        .add(() => { burstFx(0, 0, 36, 2.6); onProg && onProg('reveal'); }, 3.18)
        .to(cam.position, { z: z0, duration: .48, ease: 'power2.out' }, 3.22)
        .to([cardAura.material, rayMesh.material], { opacity: 0, duration: .42, ease: 'power2.in' }, 3.26)
        .to(glowLight, { intensity: 0, duration: .42 }, 3.26);
    } else {
      /* Style 2: Prism Flip — glowing charge pulse, unzipped mouth flare, back-pause, fast double-flip */
      tl.to(pk.scale, { x: 1.045, y: 1.03, duration: .2, ease: 'power2.out' }, 0)
        .to(pk.scale, { x: 1, y: 1, duration: .2, ease: 'power2.in' }, .2)
        .to(glowLight, { intensity: 2.6, duration: .22 }, 0)
        .add(() => { burstFx(0, TY + .15, 40, 2.3); onProg && onProg('glow'); }, .2)
        .to(mouth, { v: 1, duration: .38, onUpdate: shapeBag }, .2)
        .to(mouthGlow.material, { opacity: 1, duration: .28 }, .2)
        .to(mouthGlow.scale, { x: 1.45, y: 1.7, duration: .4 }, .2)
        .to(glowLight, { intensity: 4.0, duration: .32 }, .2)
        /* Card rises forward-tilted showing ornate back silhouette against golden rays */
        .to(cd.position, { y: 2.1, z: .35, duration: .72, ease: 'power2.out' }, .46)
        .to(cd.rotation, { x: -.18, duration: .65, ease: 'power2.out' }, .46)
        .to(cardAura.material, { opacity: .9, duration: .45 }, .54)
        .to(cardAura.scale, { x: 1.3, y: 1.3, duration: .55 }, .54)
        .to(rayMesh.material, { opacity: .74, duration: .45 }, .58)
        .to(rayMesh.scale, { x: 1.28, y: 1.28, duration: .55 }, .58)
        .to(mouthGlow.material, { opacity: 0, duration: .3 }, 1.0)
        .to(pk.position, { y: -7.5, duration: .68, ease: 'power2.in' }, 1.08)
        /* Dramatic hover-in on card back, then snap double-flip to front */
        .to(cd.position, { x: 0, y: 0, z: .95, duration: .78, ease: 'power2.inOut' }, 1.26)
        .to(cd.rotation, { x: 0, y: Math.PI * 1.08, duration: .72, ease: 'sine.inOut' }, 1.26)
        .to(cardAura.position, { y: 0, duration: .75 }, 1.26)
        .to(rayMesh.position, { y: 0, duration: .75 }, 1.26)
        .to(cam.position, { z: z0 - 1.35, duration: .85, ease: 'sine.inOut' }, 1.3)
        .to(cd.rotation, { y: Math.PI * 4, duration: 1.05, ease: 'power3.inOut' }, 2.14)
        .to(cardAura.scale, { x: 1.7, y: 1.7, duration: .36 }, 3.0)
        .to(cardAura.material, { opacity: 1, duration: .22 }, 3.0)
        .to(glowLight, { intensity: 5.0, duration: .22 }, 3.0)
        .add(() => { burstFx(0, 0, 38, 2.7); onProg && onProg('reveal'); }, 3.1)
        .to(cam.position, { z: z0, duration: .48, ease: 'power2.out' }, 3.14)
        .to([cardAura.material, rayMesh.material], { opacity: 0, duration: .42, ease: 'power2.in' }, 3.18)
        .to(glowLight, { intensity: 0, duration: .42 }, 3.18);
    }
  }

  /* Clicking "Open my pack": immediately clear screen texts as pack glides to center, zoom in near, rip seal with sparks, then doOpen() */
  const open = () => {
    if (!canTear || opening) return;
    canTear = 0;
    onProg && onProg('start');
    const zNear = Math.max(5.5, baseZ - 2.35);
    const tl = gsap.timeline({ onComplete: doOpen });
    tl.timeScale(RM ? 3 : 1);
    const emitTearSparks = () => {
      tear();
      const sx = (prog.v - .5) * PW * .92;
      for (let k = 0; k < 2; k++) {
        spark(sx, TY + .04, .28, -.6 + Math.random() * 1.4, .5 + Math.random() * 1.3, .2 + Math.random() * .6, .55 + Math.random() * .35);
      }
    };
    tl.to(W.position, { x: 0, y: 0, duration: .62, ease: 'power2.inOut' }, 0)
      .to(W.scale, { x: 1.04, y: 1.04, z: 1.04, duration: .62, ease: 'power2.out' }, 0)
      .to(cam.position, { z: zNear, duration: .68, ease: 'power2.inOut' }, 0)
      .to(pk.rotation, { y: .06, x: -.06, z: .03, duration: .38, ease: 'power2.out' }, 0)
      /* Realistic 3-stage rip: initial notch catch -> smooth peeling zip -> final snap */
      .to(prog, { v: Math.max(prog.v, .16), duration: .18, ease: 'power2.out', onUpdate: emitTearSparks }, .42)
      .to(pk.rotation, { y: -.08, x: -.04, duration: .52, ease: 'sine.inOut' }, .6)
      .to(prog, { v: Math.max(prog.v, .84), duration: .48, ease: 'power1.inOut', onUpdate: emitTearSparks }, .62)
      .to(prog, { v: 1, duration: .14, ease: 'power3.in', onUpdate: emitTearSparks }, 1.1);
  };

  const flip = () => gsap.to(F, { v: F.v > Math.PI / 2 ? 0 : Math.PI, duration: .72, ease: 'power2.inOut', overwrite: 'auto' });

  /* Pointer interaction */
  const ray = new TH.Raycaster(), nd = new TH.Vector2();
  const flat = new TH.Plane(new TH.Vector3(0, 0, 1), 0), pt = new TH.Vector3();
  const c = R.domElement, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const aim = e => { px = e.clientX / innerWidth * 2 - 1; py = -e.clientY / innerHeight * 2 + 1; nd.set(px, py); ray.setFromCamera(nd, cam); };

  c.addEventListener('pointerdown', e => {
    c.setPointerCapture(e.pointerId);
    down = true; lx = e.clientX; ly = e.clientY; pVx = pVy = 0; aim(e);
    if (md == 'hang' && ch.length) {
      const hit = ray.intersectObject(cd, true)[0];
      if (hit) {
        ray.ray.intersectPlane(flat, pt);
        const loc = cd.worldToLocal(hit.point.clone());
        grab = { ox: pt.x - ch[N].x, oy: pt.y - ch[N].y, lx: cl(loc.x, -.75, .75), ly: cl(loc.y, -1, 1), dx0: e.clientX, dy0: e.clientY, t0: performance.now() };
        gt = { x: ch[N].x, y: ch[N].y, z: .34 };
        c.style.cursor = 'grabbing';
      }
    }
  });

  c.addEventListener('pointermove', e => {
    aim(e);
    const dx = e.clientX - lx, dy = e.clientY - ly;
    lx = e.clientX; ly = e.clientY;
    pVx = pVx * .6 + dx * .4;
    pVy = pVy * .6 + dy * .4;

    if (!down) {
      if (md == 'hang' && ch.length) {
        c.style.cursor = ray.intersectObject(cd, true)[0] ? 'grab' : 'default';
      } else if (md == 'pack' && canTear && !opening) {
        const h = ray.intersectObject(pk, true)[0];
        c.style.cursor = (h && pk.worldToLocal(h.point.clone()).y > .9) ? 'ew-resize' : 'default';
      } else c.style.cursor = 'default';
      return;
    }

    if (md == 'land') dv += dx * .003;
    else if (md == 'hang' && grab) {
      ray.ray.intersectPlane(flat, pt);
      gt = { x: cl(pt.x - grab.ox, -hw * .92, hw * .92), y: cl(pt.y - grab.oy, -hh * .85, hh * .95), z: .34 };
      const lever = 1 + Math.abs(grab.lx) * .85;
      rv += dx * .0036 * lever;
      vfx -= dy * .0011;
    } else if (md == 'pack' && canTear && !opening) {
      const h = ray.intersectObject(pk, true)[0];
      if (h && pk.worldToLocal(h.point.clone()).y > .85) {
        const prevP = prog.v;
        prog.v = Math.min(1, prog.v + Math.abs(dx) / 290);
        tear();
        const sx = (prog.v - .5) * PW * .92;
        spark(sx, TY + .04, .28, (Math.random() - .5) * 1.2, .5 + Math.random() * 1.2, .2 + Math.random() * .5, .6);
        if (Math.floor(prog.v * 8) > Math.floor(prevP * 8) && navigator.vibrate) navigator.vibrate(10);
        if (prog.v >= 1) doOpen();
      }
    } else if (md == 'pack' && insp) { ir += dx * .012; iv = dx * .004; }
  });

  const up = e => {
    if (grab) {
      const moved = e && e.type === 'pointerup' ? Math.hypot(e.clientX - grab.dx0, e.clientY - grab.dy0) : 99;
      if (moved < 8 && performance.now() - grab.t0 < 380) {
        flip();
      } else {
        rv = cl(rv + pVx * .0048, -.36, .36);
        vfs = cl(vfs - pVx * .002, -.16, .16);
        vfx = cl(vfx + pVy * .0014, -.13, .13);
      }
    }
    down = false; grab = null; c.style.cursor = 'default';
  };
  c.addEventListener('pointerup', up);
  c.addEventListener('pointercancel', up);

  /* 3D Verlet Rope + Coupled Swivel-Clip Rigid Body Simulation */
  function sim(t) {
    const a = anc();
    ch[0].x = a.x; ch[0].y = a.y; ch[0].z = a.z;
    for (let i = 1; i <= N; i++) {
      const p = ch[i];
      const vx = p.x - p.px, vy = p.y - p.py, vz = p.z - p.pz;
      const spd = Math.hypot(vx, vy, vz);
      const drag = Math.max(.84, (i == N ? .986 : .982) - spd * .14);
      const grav = i == N ? .0092 : .0032;
      const bx = Math.sin(t * 1.15 + i * .42) * .000035;
      const bz = Math.cos(t * .88 + i * .51) * .000028;
      p.px = p.x; p.py = p.y; p.pz = p.z;
      p.x += vx * drag + bx;
      p.y += vy * drag - grav;
      p.z += vz * drag + bz - (p.z * .0025);
    }

    if (grab) {
      const b = ch[N];
      b.x += (gt.x - b.x) * .38;
      b.y += (gt.y - b.y) * .38;
      b.z += (gt.z - b.z) * .24;
    }

    for (let k = 0; k < 18; k++) {
      for (let i = 1; i <= N; i++) {
        const A = ch[i - 1], B = ch[i];
        const dx = B.x - A.x, dy = B.y - A.y, dz = B.z - A.z;
        const d = Math.hypot(dx, dy, dz) || 1e-4, f = (d - seg) / d;
        if (i == 1) { B.x -= dx * f; B.y -= dy * f; B.z -= dz * f; }
        else if (i == N) {
          const wA = .72, wB = .28;
          A.x += dx * f * wA; A.y += dy * f * wA; A.z += dz * f * wA;
          B.x -= dx * f * wB; B.y -= dy * f * wB; B.z -= dz * f * wB;
        } else {
          A.x += dx * f * .5; A.y += dy * f * .5; A.z += dz * f * .5;
          B.x -= dx * f * .5; B.y -= dy * f * .5; B.z -= dz * f * .5;
        }
      }
      if (k % 3 == 0) {
        const minBend = seg * 1.92;
        for (let i = 1; i < N; i++) {
          const A = ch[i - 1], C = ch[i + 1];
          const dx = C.x - A.x, dy = C.y - A.y, dz = C.z - A.z;
          const d = Math.hypot(dx, dy, dz) || 1e-4;
          if (d < minBend) {
            const f = (minBend - d) / d * .05;
            if (i > 1) { A.x -= dx * f; A.y -= dy * f; A.z -= dz * f; }
            C.x += dx * f; C.y += dy * f; C.z += dz * f;
          }
        }
      }
      ch[0].x = a.x; ch[0].y = a.y; ch[0].z = a.z;
    }

    const A = ch[N - 1], B = ch[N];
    const vxN = B.x - B.px, vyN = B.y - B.py, vzN = B.z - B.pz;
    const ax = cl(vxN - prevVx, -.08, .08), ay = cl(vyN - prevVy, -.08, .08), az = cl(vzN - prevVz, -.08, .08);
    prevVx = vxN; prevVy = vyN; prevVz = vzN;

    const ropeZ = Math.atan2(B.x - A.x, -(B.y - A.y));
    const ropeX = Math.atan2(B.z - A.z, -(B.y - A.y));

    /* Pendulum swing (Z) hinged at clasp hook */
    const tz = -Math.sin(fs) * .048 + (ropeZ - fs) * .14 - ax * 2.1 * Math.cos(fs);
    vfs = (vfs + tz) * .905;
    fs = cl(fs + vfs, -1.25, 1.25);

    /* Pitch tilt (X) hinged at clasp hook */
    const tx_ = -Math.sin(fx) * .052 + (ropeX - fx) * .15 + az * 1.9 + ay * .5;
    vfx = (vfx + tx_) * .895;
    fx = cl(fx + vfx, -.85, .85);

    /* Swivel yaw (Y) with torsional unwind */
    rv += -ry * .011 - rv * .04 + vxN * .3;
    ry = cl(ry + rv, -Math.PI * 3, Math.PI * 3);
  }

  function hangStep(t) {
    if (!ch.length) return;
    const now = performance.now();
    acc += Math.min(.05, (now - last) / 1000);
    last = now;
    while (acc > 1 / 60) { sim(t); acc -= 1 / 60; }

    const A = ch[N - 1], B = ch[N];
    const ropeZ = Math.atan2(B.x - A.x, -(B.y - A.y));
    const ropeX = Math.atan2(B.z - A.z, -(B.y - A.y));

    /* 1. Position and orient the metal clip at the end of the lanyard */
    clip.position.set(B.x, B.y, B.z + .02);
    clip.rotation.set(ropeX * .85, 0, ropeZ);
    clipSwivel.rotation.y = ry + F.v;
    clip.updateMatrixWorld(true);

    /* 2. Compute exact world-space position of the interlocking split-ring bottom inside edge */
    hookWorld.set(0, -.695, 0).applyMatrix4(clip.matrixWorld);

    /* 3. Lock the acrylic case's integrated metal eyelet (local y = +1.048 * scale) directly onto hookWorld */
    cd.rotation.set(fx, ry + F.v, fs);
    const slotDist = 1.048 * cd.scale.x;
    cardOffset.set(0, -slotDist, 0).applyEuler(cd.rotation);
    cd.position.copy(hookWorld).add(cardOffset);

    /* 4. Dynamic 3D shadow */
    const lift = Math.max(0, cd.position.z);
    const k = cd.scale.x * (1 + lift * .12);
    csh.position.set(cd.position.x + .16 + lift * .18, cd.position.y - .2 - lift * .14, -.48);
    csh.rotation.z = fs;
    csh.scale.set(k * .88 * Math.max(.1, Math.abs(Math.cos(cd.rotation.y))), k * .78 * Math.max(.3, Math.abs(Math.cos(fx))), 1);
    csh.material.opacity = Math.max(.18, .48 - lift * .22);

    /* 5. Update 3D lit fabric straps */
    drawStraps();
  }

  /* Animated 3D Isometric Delivery Hub Loop:
     0.0s–2.2s: Truck unloads red/orange pouches down ramp onto center pile
     2.2s–3.1s: Ramp retracts & rear shutter door rolls closed
     3.1s–4.3s: Truck drives off to the left
     4.3s–5.4s: Scooter rider arrives from the right and brakes beside the pile
     5.4s–7.1s: Topbox lid opens, parcel arcs into topbox, lid snaps shut
     7.1s–8.3s: Rider zooms off to deliver
     8.3s–9.6s: Truck backs back in & opens door/ramp for next cycle */
  function stepClaw(t) {
    if (!truckGrp || !riderGrp) return;
    const elapsed = Math.max(0, t - hubStart);
    const cycDur = 12.2;
    const cyc = Math.floor(elapsed / cycDur);
    const localT = elapsed % cycDur;

    /* Alternate rider jersey each cycle: 1st rider = ITS Creatives (Red), 2nd rider = CETSO Media Team (Orange) */
    const teamIdx = cyc % 2;
    if (riderJerseySets && teamIdx !== riderTeamCur) {
      riderTeamCur = teamIdx;
      const jSet = riderJerseySets[teamIdx];
      if (riderTorso) riderTorso.material = jSet.torso;
      riderSleeves.forEach(s => { s.material = jSet.sleeve; });
    }

    let tx = -.82, tPitch = 0, tWheel = 0, doorScale = .12, rampScale = 1, unloading = false, tVis = true, tScale = 1;
    let rx = 1.38, rz = .66, rYaw = 0, rPitch = 0, rBank = 0, rWheel = 0, lidAng = 0, pVis = false, rVis = false, rScale = 1;

    if (localT < 2.2) {
      /* 0.0s – 2.2s: Truck parked, rear door open, ramp down, unloading pouches */
      tx = -.82; doorScale = .12; rampScale = 1; unloading = true;
    } else if (localT < 3.1) {
      /* 2.2s – 3.1s: Ramp retracts & shutter door rolls closed */
      const u = sm((localT - 2.2) / .9);
      tx = -.82;
      rampScale = Math.max(.01, 1 - sm(u * 1.6));
      doorScale = .12 + sm(Math.max(0, (u - .2) / .8)) * .88;
    } else if (localT < 4.3) {
      /* 3.1s – 4.3s: Truck drives completely off-screen to the left and hides */
      const u = sm((localT - 3.1) / 1.2);
      tx = -.82 - u * u * 7.6;
      doorScale = 1; rampScale = .01;
      tWheel = .42 * Math.min(1, u * 2.5);
      tPitch = -.04 * Math.sin(u * Math.PI);
      tScale = 1 - sm(Math.max(0, (u - .72) / .28));
      tVis = u < .94;
    } else if (localT < 5.6) {
      /* 4.3s – 5.6s: Scooter travels cleanly from far off-screen right (+9.5) and brakes clear of the pile */
      tVis = false;
      rVis = true;
      const u = sm((localT - 4.3) / 1.3);
      rx = 9.5 - u * 8.12; /* stops cleanly at x = +1.38, z = +0.66 (never touching parcels) */
      rz = .66; rYaw = 0; rScale = 1;
      rWheel = (1 - u) * .48;
      rPitch = u > .76 ? Math.sin(((u - .76) / .24) * Math.PI) * .08 : -.04;
    } else if (localT < 7.2) {
      /* 5.6s – 7.2s: Topbox lid opens, parcel arcs into topbox, lid snaps shut */
      tVis = false;
      rVis = true;
      rx = 1.38; rz = .66; rYaw = 0; rScale = 1;
      const u = (localT - 5.6) / 1.6;
      if (u < .22) {
        lidAng = -sm(u / .22) * 1.45;
      } else if (u < .76) {
        lidAng = -1.45;
        const pu = sm((u - .22) / .54);
        pVis = true;
        const px0 = .34, py0 = -.70, px1 = 1.94, py1 = -.14;
        riderParcel.position.set(
          px0 + (px1 - px0) * pu,
          py0 + (py1 - py0) * pu + Math.sin(pu * Math.PI) * .76,
          .14 + pu * .52
        );
        riderParcel.rotation.set(-.6 + pu * .8, pu * 2.2, pu * 1.4);
        riderParcel.scale.setScalar(.86 - pu * .26);
      } else {
        lidAng = -(1 - sm((u - .76) / .24)) * 1.45;
        rPitch = -Math.sin(((u - .76) / .24) * Math.PI) * .04;
      }
    } else if (localT < 9.35) {
      /* 7.2s – 9.35s: Rider U-turns and drives a wide banked circle around the parcels (never stepping on them!) */
      tVis = false;
      rVis = true;
      const u = sm((localT - 7.2) / 2.15);
      const cx = .26, cz = .06, R_ = 1.28;
      const a0 = Math.atan2(.66 - cz, 1.38 - cx); /* ~0.49 rad */
      /* Full 360° + U-turn sweep around the pile ending at the back-right heading straight right (+X) */
      const a1 = a0 + Math.PI * 2 + (Math.PI * 1.5 - a0);
      const ang = a0 + u * (a1 - a0);
      rx = cx + Math.cos(ang) * R_;
      rz = cz + Math.sin(ang) * R_;
      const vx = -Math.sin(ang), vz = Math.cos(ang);
      const targetYaw = Math.atan2(vz, -vx);
      /* Blend smoothly from initial parked yaw (0) into tangent yaw */
      rYaw = u < .12 ? targetYaw * sm(u / .12) : targetYaw;
      rBank = -.20 * Math.sin(Math.min(1, u * 3) * Math.PI * .5);
      rWheel = .46;
    } else if (localT < 10.35) {
      /* 9.35s – 10.35s: Accelerates straight off the circle completely outside the right frame */
      tVis = false;
      const u = sm((localT - 9.35) / 1.0);
      rVis = u < .96;
      rx = .26 + u * u * 10.2;
      rz = .06 - 1.28; /* exits along the back-right tangent (+X), cleanly clear of parcels */
      rYaw = Math.PI;
      rBank = -.20 * (1 - u);
      rWheel = .54;
      rPitch = .06 * Math.sin(u * Math.PI);
    } else {
      /* 10.35s – 12.2s: Truck smoothly reverses back in from off-screen, stops, opens shutter door & extends ramp */
      const u = (localT - 10.35) / 1.85;
      const moveU = sm(Math.min(1, u / .62));
      tx = -8.42 + moveU * 7.6;
      tScale = sm(Math.min(1, moveU / .22));
      tVis = moveU > .03;
      tWheel = moveU < .98 ? -.36 * (1 - moveU * .5) : 0;
      tPitch = moveU > .78 && moveU < 1 ? .035 * Math.sin(((moveU - .78) / .22) * Math.PI) : 0;
      const openU = sm(Math.max(0, (u - .64) / .36));
      doorScale = 1 - openU * .88;
      rampScale = Math.max(.01, openU);
    }

    truckGrp.visible = tVis;
    truckGrp.scale.setScalar(Math.max(.001, tScale));
    truckGrp.position.x = tx;
    truckGrp.position.y = -.95 + (tVis ? Math.sin(t * 15) * .005 : 0);
    truckGrp.rotation.z = tPitch;
    if (truckDoor) truckDoor.scale.y = doorScale;
    if (truckRamp) { truckRamp.scale.x = rampScale; truckRamp.visible = rampScale > .03; }
    truckWheels.forEach(w => { w.rotation.z += tWheel; });

    /* Animate unloading pouches down the ramp ONLY during the unloading window */
    unloadParcels.forEach((up, idx) => {
      if (!unloading) { up.visible = false; return; }
      const u = ((localT + idx * 1.1) % 1.45) / 1.45;
      up.visible = u < .92;
      if (u < .65) {
        const k = u / .65;
        up.position.set(-.34 + k * .66, -.44 - k * .34 + Math.sin(k * Math.PI) * .10, (idx ? .10 : -.10));
        up.rotation.set(-1.05 + k * .25, idx ? .3 : -.25, -k * 1.5);
      } else {
        const k = (u - .65) / .27;
        up.position.set(.32 + k * .12, -.78 + Math.sin(k * Math.PI) * .11 * (1 - k), (idx ? .10 : -.10));
        up.rotation.set(-.95, idx ? .3 : -.25, -1.5 - k * .35);
      }
    });

    riderGrp.visible = rVis;
    riderGrp.scale.setScalar(Math.max(.001, rScale));
    riderGrp.position.set(rx, -.95 + (rVis ? Math.sin(t * 22) * .005 : 0), rz);
    riderGrp.rotation.order = 'YXZ';
    riderGrp.rotation.set(rBank, rYaw, rPitch);
    if (riderBoxLid) riderBoxLid.rotation.z = lidAng;
    riderWheels.forEach(w => { w.rotation.z += rWheel; });
    if (riderParcel) riderParcel.visible = pVis;

    /* Subtle parallax camera sway */
    W.rotation.y += (px * .14 - W.rotation.y) * .06;
    W.rotation.x += (-py * .07 - W.rotation.x) * .06;
  }

  function loop() {
    requestAnimationFrame(loop);
    last = md == 'hang' ? last : performance.now();
    if (!built || md == 'off' || document.hidden) return;
    const t = performance.now() / 1000;
    if (md == 'land') {
      rot += dv; dv *= .93; rot *= .99;
      W.rotation.y += (px * .3 + rot - W.rotation.y) * .08;
      W.rotation.x += (-py * .12 - W.rotation.x) * .08;
      LA.position.y = .4 + Math.sin(t * 1.1) * .08;
      LB.position.y = .1 + Math.sin(t * 1.3 + 2) * .08;
      pk.position.y = -.3 + Math.sin(t * .9 + 1) * .07;
      pk.rotation.y = Math.sin(t * .7) * .35 - .1;
      const a = sn.geometry.attributes.position;
      for (let i = 1; i < a.array.length; i += 3) { a.array[i] -= .008; if (a.array[i] < -5) a.array[i] = 5; }
      a.needsUpdate = true;
    } else if (md == 'pack' && !opening) {
      const k = prog.v > 0 ? 0 : 1;
      pk.rotation.y += (k * (px * .35 + Math.sin(t * .7) * .3 - .08) - pk.rotation.y) * .08;
      pk.rotation.x += (-py * .2 * k - pk.rotation.x) * .08;
      pk.position.y = Math.sin(t * 1.2) * .06;
    } else if (md == 'pack' && insp) {
      ir += iv; iv *= .94;
      cd.rotation.y = Math.PI * 6 + ir;
      cd.rotation.x += (-py * .25 - cd.rotation.x) * .08;
      cd.position.y = Math.sin(t * 1.4) * .04;
    } else if (md == 'claw') {
      stepClaw(t);
    } else if (md == 'hang') {
      hangStep(t);
    }
    if (md == 'pack') {
      stepP(1 / 60);
      if (rayMesh && rayMesh.material.opacity > .01) rayMesh.rotation.z += .008;
    }
    R.render(S, cam);
  }
  rs();
  loop();

  const prep = d => {
    const tex = cardTex(d);
    cd.f.material.map = tex;
    cd.f.material.needsUpdate = true;
  };

  return { gl: 1, mode: q(mode), pack: q(pack), hang: q(hang), prep: q(prep), open, flip };
})();
