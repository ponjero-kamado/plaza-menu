/*
 * 広場の立体（島・建物・人・かがり火）を組み立てる。
 * 画面の向き: +x は右下、+z は左下。建物の見える面は +x 面・+z 面・上面。
 */
(function () {
  'use strict';
  const T = window.THREE;
  if (!T) return;

  const C = {
    snow: '#f4f9fd', ice: '#a9def0', iceDeep: '#5bb9d6', stone: '#c9d6e2', stoneDark: '#8fa3b8',
    navy: '#22407c', navyDark: '#17263d', gold: '#f6b92c', red: '#dc2f35', redDark: '#a81f2c',
    orange: '#f47a20', orangeDark: '#c9540f', green: '#2f9e62', greenDark: '#1f7350', cyan: '#19b5cb',
    cyanDark: '#0d8199', yellow: '#ffd23c', pink: '#f4709b', wood: '#a8683a', woodDark: '#6e4024',
    iron: '#38404e', cream: '#fff4dc', skin: '#f3c39c', purple: '#7a55c7',
  };

  // ---------- 部品 ----------
  const mats = {};
  function mat(color, o) {
    const key = color + JSON.stringify(o || '');
    return mats[key] || (mats[key] = new T.MeshStandardMaterial(Object.assign({ color, roughness: 0.55, metalness: 0 }, o)));
  }
  const glow = (color, power) => mat(color, { emissive: color, emissiveIntensity: power || 0.8 });

  function add(g, geo, material, x, y, z) {
    const m = new T.Mesh(geo, typeof material === 'string' ? mat(material) : material);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    return m;
  }
  // y は底面の高さ
  function box(g, w, h, d, m, x, y, z, r) {
    const radius = Math.min(r === undefined ? 0.18 : r, w / 2.1, h / 2.1, d / 2.1);
    const geo = radius > 0 ? new T.RoundedBoxGeometry(w, h, d, 2, radius) : new T.BoxGeometry(w, h, d);
    return add(g, geo, m, x, y + h / 2, z);
  }
  function cyl(g, rt, rb, h, m, x, y, z, seg) {
    return add(g, new T.CylinderGeometry(rt, rb, h, seg || 28), m, x, y + h / 2, z);
  }
  const cone = (g, r, h, m, x, y, z, seg) => add(g, new T.ConeGeometry(r, h, seg || 24), m, x, y + h / 2, z);
  const ball = (g, r, m, x, y, z) => add(g, new T.SphereGeometry(r, 24, 16), m, x, y, z);
  const ring = (g, r, tube, m, x, y, z) => add(g, new T.TorusGeometry(r, tube, 10, 36), m, x, y, z);

  // 絵や文字を面に貼る。face: 'z' | 'x' | 'y'
  function decal(g, w, h, face, x, y, z, draw, o) {
    const cv = document.createElement('canvas');
    const k = Math.min(96, 1024 / Math.max(w, h));
    cv.width = Math.round(w * k);
    cv.height = Math.round(h * k);
    const c = cv.getContext('2d');
    c.scale(k, k);
    draw(c, w, h);
    const tex = new T.CanvasTexture(cv);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 8;
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial(Object.assign({ map: tex, roughness: 0.6, transparent: true }, o)));
    m.position.set(x, y, z);
    if (face === 'x') m.rotation.y = Math.PI / 2;
    if (face === 'y') m.rotation.x = -Math.PI / 2;
    m.receiveShadow = true;
    g.add(m);
    return m;
  }
  function text(c, s, x, y, size, color, align) {
    c.font = size + 'px "Dela Gothic One", "BIZ UDPGothic", sans-serif';
    c.textAlign = align || 'center';
    c.textBaseline = 'middle';
    c.fillStyle = color;
    c.fillText(s, x, y);
  }
  function rect(c, x, y, w, h, color, r) {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x, y, w, h, r || 0);
    c.fill();
  }

  // 動かない部品を材質ごとにまとめて、描画を軽くする
  function bake(g) {
    g.updateMatrixWorld(true);
    const inv = g.matrixWorld.clone().invert();
    const sets = new Map();
    (function walk(o) {
      if (o.userData.live) return;
      o.children.slice().forEach(walk);
      if (!o.isMesh || o.material.map) return;
      const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      geo.applyMatrix4(inv.clone().multiply(o.matrixWorld));
      const key = o.material.uuid + (o.castShadow ? 1 : 0);
      if (!sets.has(key)) sets.set(key, { m: o.material, cast: o.castShadow, list: [] });
      sets.get(key).list.push(geo);
      o.removeFromParent();
    })(g);
    sets.forEach((s) => {
      const m = new T.Mesh(T.mergeGeometries(s.list), s.m);
      m.castShadow = s.cast;
      m.receiveShadow = true;
      g.add(m);
    });
  }
  // 動く部品。影は焼き込みなので落とさない
  function live(o) {
    o.userData.live = true;
    o.traverse((m) => { m.castShadow = false; });
    return o;
  }

  // ---------- 小物 ----------
  function tree(g, x, z, s, y) {
    y = y || 0;
    cyl(g, 0.22 * s, 0.28 * s, 0.8 * s, C.woodDark, x, y, z, 10);
    for (let i = 0; i < 3; i++) {
      const r = (1.35 - i * 0.33) * s;
      cone(g, r, 1.5 * s, i % 2 ? C.green : C.greenDark, x, y + (0.6 + i * 0.85) * s, z, 9);
      cone(g, r * 0.62, 0.75 * s, C.snow, x, y + (1.38 + i * 0.85) * s, z, 9);
    }
  }
  const COATS = [C.red, C.cyan, C.yellow, C.purple, C.orange, C.green, C.pink, C.navy];
  function person(g, x, z, n, y, turn) {
    const p = new T.Group();
    const coat = COATS[n % COATS.length];
    box(p, 0.2, 0.5, 0.24, C.navyDark, -0.15, 0, 0, 0.06);
    box(p, 0.2, 0.5, 0.24, C.navyDark, 0.15, 0, 0, 0.06);
    cyl(p, 0.24, 0.38, 0.75, coat, 0, 0.42, 0, 14);
    box(p, 0.15, 0.6, 0.17, coat, -0.37, 0.52, 0, 0.07);
    box(p, 0.15, 0.6, 0.17, coat, 0.37, 0.52, 0, 0.07);
    cyl(p, 0.27, 0.27, 0.14, C.snow, 0, 1.12, 0, 14);
    ball(p, 0.31, C.skin, 0, 1.48, 0);
    const hat = COATS[(n * 3 + 2) % COATS.length];
    add(p, new T.SphereGeometry(0.35, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), hat, 0, 1.52, -0.03);
    ball(p, 0.11, C.snow, 0, 1.9, -0.03);
    p.position.set(x, y || 0, z);
    p.rotation.y = turn === undefined ? n * 1.7 : turn;
    g.add(p);
    return p;
  }
  function snowman(g, x, z, s) {
    ball(g, 0.95 * s, C.snow, x, 0.8 * s, z);
    ball(g, 0.68 * s, C.snow, x, 2.05 * s, z);
    cyl(g, 0.72 * s, 0.72 * s, 0.26 * s, C.red, x, 1.42 * s, z, 20);
    cyl(g, 0.75 * s, 0.75 * s, 0.1 * s, C.navyDark, x, 2.55 * s, z, 20);
    cyl(g, 0.46 * s, 0.5 * s, 0.7 * s, C.navyDark, x, 2.6 * s, z, 20);
    const nose = cone(g, 0.12 * s, 0.6 * s, C.orange, x + 0.6 * s, 1.75 * s, z + 0.6 * s, 10);
    nose.rotation.set(Math.PI / 2, 0, -Math.PI / 4, 'YXZ');
    [[0.35, 0.62], [0.62, 0.35]].forEach((e) => ball(g, 0.08 * s, C.navyDark, x + e[0] * s, 2.24 * s, z + e[1] * s));
  }
  function crate(g, x, z, s, y) {
    box(g, s, s, s, C.wood, x, y || 0, z, 0.05);
    box(g, s * 1.04, s * 0.16, s * 1.04, C.woodDark, x, (y || 0) + s * 0.42, z, 0.02);
  }
  function lamp(g, x, z) {
    cyl(g, 0.3, 0.38, 0.3, C.iron, x, 0, z, 12);
    cyl(g, 0.09, 0.09, 2.7, C.iron, x, 0.3, z, 8);
    ball(g, 0.38, glow('#ffe39a', 0.7), x, 3.2, z);
  }
  function barrier(g, x, z, alongX) {
    const b = new T.Group();
    box(b, 0.18, 1.5, 0.18, C.snow, -1.1, 0, 0, 0.03);
    box(b, 0.18, 1.5, 0.18, C.snow, 1.1, 0, 0, 0.03);
    for (let i = 0; i < 6; i++) box(b, 0.5, 0.5, 0.16, i % 2 ? C.navyDark : C.yellow, -1.25 + i * 0.5, 0.85, 0, 0.02);
    b.position.set(x, 0.3, z);
    if (!alongX) b.rotation.y = Math.PI / 2;
    g.add(b);
  }
  function flame(g, x, y, z, s) {
    const f = new T.Group();
    [['#f0501e', 0.5, 1.7, 0], ['#ff9d1c', 0.36, 1.25, 0.06], ['#fff0a0', 0.2, 0.75, 0.1]].forEach((a, i) => {
      const m = new T.Mesh(new T.SphereGeometry(a[1], 14, 12), new T.MeshBasicMaterial({ color: a[0], transparent: true, opacity: 0.88, depthWrite: false }));
      const p = m.geometry.attributes.position; // 球を引き伸ばして炎の形にする
      for (let k = 0; k < p.count; k++) {
        const t = p.getY(k) / a[1];
        if (t > 0) {
          p.setY(k, t * a[2]);
          p.setX(k, p.getX(k) * (1 - t * 0.25));
          p.setZ(k, p.getZ(k) * (1 - t * 0.25));
        }
      }
      m.position.set(a[3], a[3], a[3]);
      m.renderOrder = i + 2;
      f.add(m);
    });
    f.position.set(x, y, z);
    f.scale.setScalar(s);
    g.add(live(f));
    return f;
  }

  // ---------- 建物 ----------
  // それぞれ中心(0,0)・幅15ほどの区画に置く。戻り値は毎フレームの動き。
  const build = {};

  build.command = function (g) {
    box(g, 15, 0.35, 15, '#3b62ad', 0, 0, 0);
    box(g, 11.6, 5, 11.6, C.navy, -0.6, 0.3, -0.6, 0.25);
    box(g, 12, 0.5, 12, C.gold, -0.6, 4.6, -0.6, 0.12);
    for (let i = 0; i < 6; i++) {
      box(g, 1.1, 0.95, 0.6, C.navy, -5.7 + i * 2.04, 5.05, 5, 0.08);
      box(g, 0.6, 0.95, 1.1, C.navy, 5, 5.05, -5.7 + i * 2.04, 0.08);
    }
    box(g, 6.6, 6, 6.6, '#2f56a4', -1.6, 5, -1.6, 0.2);
    box(g, 7.2, 0.5, 7.2, C.gold, -1.6, 10.8, -1.6, 0.12);
    cone(g, 4.7, 4.2, C.red, -1.6, 11.2, -1.6, 4).rotation.y = Math.PI / 4;
    [[-5.8, 4.8], [4.8, -5.8], [4.8, 4.8]].forEach((p) => {
      cyl(g, 1.45, 1.6, 7.2, C.stone, p[0], 0.3, p[1]);
      cyl(g, 1.8, 1.8, 0.5, C.gold, p[0], 7.3, p[1]);
      cone(g, 1.95, 2.8, C.red, p[0], 7.7, p[1]);
      box(g, 0.5, 1, 0.1, C.navyDark, p[0], 4.4, p[1] + 1.52, 0.04);
      box(g, 0.1, 1, 0.5, C.navyDark, p[0] + 1.52, 4.4, p[1], 0.04);
    });
    // 門（+z 面）
    box(g, 4.2, 4, 0.7, C.gold, -0.5, 0.3, 5.3, 0.2);
    decal(g, 3.2, 3.4, 'z', -0.5, 2, 5.68, (c, w, h) => {
      c.fillStyle = C.navyDark;
      c.beginPath(); c.moveTo(0, h); c.lineTo(0, 1.6); c.arc(1.6, 1.6, 1.6, Math.PI, 0); c.lineTo(w, h); c.fill();
      c.strokeStyle = C.gold; c.lineWidth = 0.1;
      for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(i * 0.64, 0.4); c.lineTo(i * 0.64, h); c.stroke(); }
      for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(0.1, i * 0.7 + 0.2); c.lineTo(w - 0.1, i * 0.7 + 0.2); c.stroke(); }
    });
    // 作戦モニター（+x 面）
    box(g, 0.4, 3.4, 6.4, C.navyDark, 5.35, 0.9, -0.5, 0.12);
    decal(g, 5.9, 2.9, 'x', 5.57, 2.6, -0.5, (c, w, h) => {
      rect(c, 0, 0, w, h, '#0c2f4a');
      [1.0, 1.5, 0.8, 1.9, 1.4, 2.2].forEach((v, i) => rect(c, 0.35 + i * 0.5, h - 0.3 - v, 0.34, v, i === 5 ? C.gold : C.cyan, 0.05));
      c.strokeStyle = '#4be0b0'; c.lineWidth = 0.07;
      [0.35, 0.7, 1.05].forEach((r) => { c.beginPath(); c.arc(4.6, h / 2, r, 0, 7); c.stroke(); });
      c.beginPath(); c.moveTo(4.6, h / 2); c.lineTo(5.3, 0.65); c.stroke();
    }, { emissive: '#ffffff', emissiveIntensity: 0.12 });
    // 屋上の看板の文字（config.js の emblem）。空なら看板を出さない。長いときは幅に収まるよう小さくする
    if (EMBLEM) [['z', -1.6, 1.74], ['x', 1.74, -1.6]].forEach((s) => decal(g, 5.8, 2.6, s[0], s[1], 8.3, s[2], (c, w, h) => {
      c.font = '2.1px "Dela Gothic One", "BIZ UDPGothic", sans-serif';
      const size = Math.min(2.1, (2.1 * w * 0.9) / Math.max(c.measureText(EMBLEM).width, 0.01));
      text(c, EMBLEM, w / 2, h / 2, size, C.gold);
    }));
    const dish = new T.Group();
    const bowl = add(dish, new T.SphereGeometry(1.35, 24, 12, 0, 7, 0, 1.15), mat(C.snow, { side: T.DoubleSide }), 0, 0.1, 0);
    bowl.rotation.x = 2.1;
    cyl(dish, 0.09, 0.09, 1.2, C.red, 0, 0, 0.3, 8).rotation.x = 0.55;
    dish.position.set(3.4, 6.4, 1);
    cyl(g, 0.2, 0.3, 1.5, C.iron, 3.4, 5, 1, 10);
    g.add(live(dish));
    const flag = new T.Group();
    cyl(g, 0.08, 0.08, 3, C.iron, -1.6, 14.9, -1.6, 8);
    box(flag, 2, 1.1, 0.08, C.gold, 1.05, 0, 0, 0.03);
    flag.position.set(-1.6, 16.6, -1.6);
    g.add(live(flag));
    return (t) => { dish.rotation.y = t * 0.6; flag.rotation.y = -0.6 + Math.sin(t * 2) * 0.25; };
  };

  build.blog = function (g) {
    box(g, 15, 0.35, 15, '#ef8d7e', 0, 0, 0);
    box(g, 12, 5, 10.5, C.red, -0.6, 0.3, -1.2, 0.2);
    box(g, 12.5, 0.6, 11, C.cream, -0.6, 5.1, -1.2, 0.12);
    [-6.4, -2.5, 1.4, 5.2].forEach((x) => box(g, 0.45, 4.9, 0.35, C.cream, x, 0.3, 4.05, 0.05));
    [-6.2, 3.8].forEach((z) => box(g, 0.35, 4.9, 0.45, C.cream, 5.4, 0.3, z, 0.05));
    [-4.45, 3.3].forEach((x) => {
      box(g, 2.3, 2.3, 0.3, C.cream, x, 1.6, 4.1, 0.08);
      box(g, 1.8, 1.8, 0.34, glow('#ffd76a', 0.45), x, 1.85, 4.14, 0.05);
      box(g, 0.14, 1.8, 0.4, C.cream, x, 1.85, 4.16, 0.02);
      box(g, 1.8, 0.14, 0.4, C.cream, x, 2.7, 4.16, 0.02);
    });
    box(g, 2.4, 3.6, 0.35, C.woodDark, -0.55, 0.3, 4.12, 0.12);
    ball(g, 0.15, C.gold, 0.3, 2, 4.4);
    box(g, 3.4, 0.35, 1.8, C.stone, -0.55, 0.3, 5, 0.1);
    decal(g, 8.2, 2.5, 'x', 5.44, 2.9, -1.2, (c, w, h) => {
      rect(c, 0, 0, w, h, C.cream, 0.25);
      text(c, 'GUILD BLOG', w / 2, h / 2 + 0.05, 1.05, C.redDark);
    });
    // 屋上の大きな本
    const b = new T.Group();
    box(b, 13, 0.4, 9.8, C.navy, 0, 0, 0, 0.15);
    [-1, 1].forEach((s) => {
      const p = new T.Group();
      box(p, 6, 0.9, 9, C.cream, 0, 0, 0, 0.2);
      decal(p, 5.4, 8.4, 'y', 0, 0.915, 0, (c, w) => {
        if (s < 0) {
          text(c, '広場日報', w / 2, 0.75, 0.95, C.redDark);
          rect(c, 0.3, 1.6, w - 0.6, 3.4, C.ice, 0.15);
          c.fillStyle = C.snow; c.beginPath(); c.moveTo(0.3, 5); c.lineTo(2.1, 2.4); c.lineTo(3.2, 3.9); c.lineTo(4, 3); c.lineTo(5.1, 5); c.fill();
          c.fillStyle = C.orange; c.beginPath(); c.arc(4.1, 2.4, 0.4, 0, 7); c.fill();
          for (let i = 0; i < 4; i++) rect(c, 0.3, 5.6 + i * 0.7, i === 3 ? 2.8 : w - 0.6, 0.25, '#b9a88a', 0.1);
        } else {
          for (let i = 0; i < 7; i++) rect(c, 0.3, 0.5 + i * 0.7, i === 6 ? 2.6 : w - 0.6, 0.25, '#b9a88a', 0.1);
          rect(c, 0.3, 5.6, 2.2, 2.3, C.yellow, 0.15);
          rect(c, 2.8, 5.6, 2.3, 2.3, C.pink, 0.15);
        }
      });
      p.position.set(s * 3.05, 0.55, 0);
      p.rotation.z = s * 0.13;
      b.add(p);
    });
    box(b, 0.9, 0.12, 10.6, C.red, 0.1, 1, 0.5, 0.04);
    b.position.set(-0.6, 6.1, -1.2);
    b.rotation.x = 0.1;
    g.add(b);
    // 羽根ペン
    const pen = new T.Group();
    cone(pen, 0.16, 1.1, C.navyDark, 0, -1.1, 0, 10).rotation.x = Math.PI;
    cyl(pen, 0.1, 0.12, 6, C.cream, 0, -0.1, 0, 8);
    const s = new T.Shape();
    s.moveTo(0, 0); s.quadraticCurveTo(1.6, 1.4, 1, 4.2); s.quadraticCurveTo(0.7, 5.6, 0, 6.2);
    s.quadraticCurveTo(-1.1, 4.8, -1, 2.8); s.quadraticCurveTo(-0.9, 1, 0, 0);
    add(pen, new T.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: false }), C.cyan, 0, 1.2, -0.07);
    pen.position.set(3, 8.6, 0.6);
    pen.rotation.set(0.1, 0.7, -0.42);
    g.add(live(pen));
    snowman(g, 5.8, 5.6, 0.75);
    crate(g, -5.8, 5.7, 1.2, 0.3);
    return (t) => { pen.rotation.z = -0.42 + Math.sin(t * 1.6) * 0.06; pen.position.x = 3 + Math.sin(t * 0.8) * 0.5; };
  };

  build.factory = function (g) {
    box(g, 15, 0.35, 15, '#ffb25c', 0, 0, 0);
    box(g, 12, 4.6, 10, C.orange, -0.8, 0.3, -1.6, 0.15);
    box(g, 12.3, 0.5, 10.3, C.iron, -0.8, 0.3, -1.6, 0.1);
    for (let i = 0; i < 3; i++) { // のこぎり屋根
      const s = new T.Shape();
      s.moveTo(0, 0); s.lineTo(3.9, 0); s.lineTo(3.9, 0.3); s.lineTo(0, 2.5); s.lineTo(0, 0);
      add(g, new T.ExtrudeGeometry(s, { depth: 9.8, bevelEnabled: false }), C.iceDeep, -6.7 + i * 3.95, 4.9, -6.5);
      box(g, 0.3, 2.7, 10, C.snow, -6.7 + i * 3.95, 4.9, -1.6, 0.05);
    }
    [[-5, -5], [-1.4, -5]].forEach((p) => {
      for (let i = 0; i < 6; i++) cyl(g, 1.05 - i * 0.05, 1.1 - i * 0.05, 1.45, i % 2 ? C.snow : C.red, p[0], 4.9 + i * 1.45, p[1]);
      cyl(g, 0.95, 0.95, 0.4, C.iron, p[0], 13.6, p[1]);
    });
    // シャッター（+x 面）
    decal(g, 4, 3.6, 'x', 5.23, 2.4, 0.6, (c, w, h) => {
      rect(c, 0, 0, w, h, C.iron, 0.15);
      for (let i = 0; i < 6; i++) rect(c, 0.25, 0.3 + i * 0.42, w - 0.5, 0.3, '#66748a', 0.05);
      for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? C.navyDark : C.yellow; c.fillRect(i * 0.8, h - 0.6, 0.8, 0.6); }
    });
    decal(g, 3.6, 2.4, 'x', 5.23, 2.8, -4.3, (c, w, h) => {
      rect(c, 0, 0, w, h, C.cream, 0.2);
      text(c, '兵器', w / 2, h / 2, 1.4, C.orangeDark);
    });
    // 歯車（+z 面）
    function gear(r, n, color) {
      const s = new T.Shape();
      for (let i = 0; i < n * 4; i++) {
        const a = (i / (n * 4)) * Math.PI * 2;
        const rr = i % 4 < 2 ? r : r * 0.8;
        s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr);
      }
      const o = new T.Group();
      add(o, new T.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false }), color, 0, 0, 0);
      const hub = cyl(o, r * 0.34, r * 0.34, 0.3, C.iron, 0, 0, 0);
      hub.rotation.x = Math.PI / 2;
      hub.position.set(0, 0, 0.6);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const d = cyl(o, r * 0.12, r * 0.12, 0.1, C.iron, 0, 0, 0, 14);
        d.rotation.x = Math.PI / 2;
        d.position.set(Math.cos(a) * r * 0.57, Math.sin(a) * r * 0.57, 0.5);
      }
      return live(o);
    }
    const g1 = gear(2.2, 12, C.gold);
    const g2 = gear(1.45, 8, C.stone);
    g1.position.set(-3.9, 2.9, 3.5);
    g2.position.set(-0.55, 3.45, 3.5);
    g.add(g1, g2);
    // 大砲
    cyl(g, 1.9, 2.2, 0.8, C.iron, 3.6, 0.3, 4.6);
    ball(g, 1.35, C.red, 3.6, 1.7, 4.6);
    const gun = new T.Group();
    cyl(gun, 0.62, 0.8, 4.2, C.red, 0, 0, 0);
    cyl(gun, 0.85, 0.85, 0.6, C.gold, 0, 3.8, 0);
    cyl(gun, 0.45, 0.45, 0.1, C.navyDark, 0, 4.35, 0);
    gun.position.set(3.6, 1.8, 4.6);
    gun.rotation.set(0.55, 0, -0.75);
    g.add(gun);
    // 荷物の流れるベルト
    box(g, 7, 0.9, 1.7, C.iron, -3.4, 0.3, 6.1, 0.2);
    box(g, 6.6, 0.12, 1.4, '#66748a', -3.4, 1.18, 6.1, 0.03);
    const loads = [0, 1, 2].map(() => { const o = new T.Group(); crate(o, 0, 0, 1.1); o.position.set(0, 1.3, 6.1); g.add(live(o)); return o; });
    const smoke = [];
    for (let i = 0; i < 10; i++) {
      const m = new T.Mesh(new T.SphereGeometry(0.8, 14, 10), new T.MeshStandardMaterial({ color: '#ffffff', transparent: true, roughness: 1 }));
      m.position.set(i % 2 ? -5 : -1.4, 14, -5);
      m.userData.live = true;
      g.add(m); smoke.push(m);
    }
    return (t) => {
      g1.rotation.z = t * 0.5; g2.rotation.z = -t * 0.75 + 0.2;
      loads.forEach((o, i) => { const k = (t * 0.09 + i / 3) % 1; o.position.x = -6.3 + k * 5.8; o.scale.setScalar(Math.min(1, k * 12, (1 - k) * 12) || 0.001); });
      smoke.forEach((m, i) => {
        const k = (t * 0.13 + i / 10) % 1;
        m.position.y = 14 + k * 5; m.position.x = (i % 2 ? -5 : -1.4) + k * 1.8;
        m.scale.setScalar(0.5 + k * 1.5); m.material.opacity = 0.9 * (1 - k);
      });
    };
  };

  build.map = function (g) {
    box(g, 15, 0.35, 15, '#8fd1a3', 0, 0, 0);
    box(g, 14, 0.7, 11.6, C.wood, 0, 0.3, -0.5, 0.2);
    // 折り目のついた大きな地図
    const W = 3.2, H = 10.4;
    for (let i = 0; i < 4; i++) {
      const p = new T.Group();
      box(p, W, 0.14, H, C.cream, 0, 0, 0, 0.03);
      decal(p, W, H, 'y', 0, 0.15, 0, (c) => {
        c.translate(-W * i, 0);
        rect(c, 0, 0, W * 4, H, '#7fd0e4');
        const land = (color, pts) => { c.fillStyle = color; c.beginPath(); pts.forEach((q, k) => c[k ? 'lineTo' : 'moveTo'](q[0], q[1])); c.closePath(); c.fill(); };
        land('#eef6e2', [[0.8, 1], [4, 0.5], [7.2, 1.4], [10.4, 0.7], [12, 3], [11.4, 6.4], [12.1, 9], [8.6, 9.8], [5.6, 9.1], [2.4, 9.9], [0.6, 7.4], [1.3, 4.4]]);
        land('#b5dfa0', [[1.6, 1.8], [4.2, 1.2], [5.4, 3.4], [3.8, 5.2], [1.9, 4.4]]);
        land('#ffd98a', [[7.4, 2.2], [10.6, 1.6], [11, 4.4], [8.8, 5.4], [7, 4.2]]);
        land('#f3a9b5', [[2, 6.2], [4.8, 6], [5.6, 8.2], [2.8, 9]]);
        land('#b9b3ea', [[7.4, 6.6], [10.6, 6], [11.2, 8.2], [8.6, 9.2]]);
        c.strokeStyle = '#ffffff'; c.lineWidth = 0.35;
        c.beginPath(); c.moveTo(1, 7.4); c.bezierCurveTo(4.4, 4, 7.6, 7.6, 12, 2.6); c.moveTo(5.2, 0.8); c.bezierCurveTo(7.2, 4, 5.4, 6, 7.6, 9.6); c.stroke();
        c.strokeStyle = 'rgba(23,38,61,.18)'; c.lineWidth = 0.04;
        for (let k = 1; k < 13; k++) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k, H); c.stroke(); }
        for (let k = 1; k < 11; k++) { c.beginPath(); c.moveTo(0, k); c.lineTo(W * 4, k); c.stroke(); }
      });
      p.position.set((i - 1.5) * W * 0.985, 1.3, -0.5);
      p.rotation.z = (i % 2 ? -1 : 1) * 0.15;
      g.add(p);
    }
    const pins = [[-3.6, -3, C.red], [3.6, -2.4, C.purple], [-2.6, 2.6, C.orange], [3.8, 2.6, C.navy], [0.3, 0, C.red]].map((p) => {
      const o = new T.Group();
      const s = p[0] === 0.3 ? 1.35 : 0.95;
      cone(o, 0.62, 2, p[2], 0, 0, 0).rotation.x = Math.PI;
      ball(o, 0.92, p[2], 0, 2.35, 0);
      const d = cyl(o, 0.42, 0.42, 0.1, C.snow, 0, 0, 0);
      d.rotation.set(Math.PI / 2, 0, 0); d.position.set(0.5, 2.75, 0.5); d.lookAt(4, 5.5, 4); d.rotateX(Math.PI / 2);
      o.scale.setScalar(s);
      o.position.set(p[0], 1.5, p[1]);
      g.add(live(o));
      return o;
    });
    // 虫めがね
    const lens = new T.Group();
    ring(lens, 1.5, 0.22, C.gold, 0, 0, 0);
    const glass = new T.Mesh(new T.CircleGeometry(1.45, 32), new T.MeshStandardMaterial({ color: '#dff6ff', transparent: true, opacity: 0.45, roughness: 0.1 }));
    lens.add(glass);
    cyl(lens, 0.26, 0.32, 2.8, C.woodDark, 0, -4.4, 0);
    lens.rotation.set(-Math.PI / 2 + 0.12, 0, -0.95);
    lens.position.set(-2.6, 0.75, 6.4);
    live(lens); g.add(lens);
    return (t) => pins.forEach((p, i) => { p.position.y = 1.55 + Math.abs(Math.sin(t * 1.8 + i * 1.3)) * 0.55; });
  };

  build.chat = function (g) {
    box(g, 15, 0.35, 15, '#8fe0ea', 0, 0, 0);
    box(g, 10.5, 1.2, 8, C.cyanDark, -1, 0.3, -1.5, 0.3);
    // 大きな無線機
    box(g, 7.6, 10.5, 4, C.cyan, -1.6, 1.4, -2, 0.6);
    box(g, 6.7, 3.9, 0.4, C.navyDark, -1.6, 7.2, 0, 0.2);
    decal(g, 6.1, 3.3, 'z', -1.6, 9.15, 0.22, (c, w, h) => {
      rect(c, 0, 0, w, h, '#d9f7e8', 0.1);
      rect(c, 0.3, 0.35, 3.4, 0.75, '#ffffff', 0.35);
      rect(c, 2.4, 1.3, 3.4, 0.75, '#5bd18a', 0.35);
      rect(c, 0.3, 2.25, 2.5, 0.75, '#ffffff', 0.35);
      for (let i = 0; i < 3; i++) { c.fillStyle = C.stoneDark; c.beginPath(); c.arc(0.95 + i * 0.55, 2.62, 0.14, 0, 7); c.fill(); }
      rect(c, 0.65, 0.62, 2.5, 0.2, C.stoneDark, 0.1); rect(c, 2.8, 1.57, 2.5, 0.2, '#ffffff', 0.1);
    }, { emissive: '#ffffff', emissiveIntensity: 0.12 });
    for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) ball(g, 0.27, C.cyanDark, -4 + k * 0.96, 2.6 + r * 0.9, 0);
    [[C.red, 0.8], [C.yellow, 2]].forEach((b, i) => { const k = cyl(g, 0.45, 0.45, 0.35, b[0], 0, 0, 0); k.rotation.z = Math.PI / 2; k.position.set(2.3, 8.6 - i * 1.5, -2); });
    box(g, 0.4, 3.2, 1.5, C.navyDark, 2.25, 2.6, -2, 0.15);
    cyl(g, 0.35, 0.5, 1, C.navyDark, -4, 11.7, -2.6);
    cyl(g, 0.12, 0.16, 5.4, C.navyDark, -4, 12.6, -2.6, 10);
    ball(g, 0.42, C.red, -4, 18, -2.6);
    cyl(g, 0.75, 0.75, 0.9, C.yellow, 0.4, 11.7, -2);
    // 吹き出し
    function bubble(w, h, color, flip) {
      const s = new T.Shape(), r = 0.7;
      s.moveTo(r, 0); s.lineTo(flip ? w - 2 : 1, 0); s.lineTo(flip ? w - 0.8 : 0.8, -1.1); s.lineTo(flip ? w - 0.9 : 2, 0);
      s.lineTo(w - r, 0); s.quadraticCurveTo(w, 0, w, r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h);
      s.lineTo(r, h); s.quadraticCurveTo(0, h, 0, h - r); s.lineTo(0, r); s.quadraticCurveTo(0, 0, r, 0);
      const o = new T.Group();
      add(o, new T.ExtrudeGeometry(s, { depth: 0.7, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 3 }), color, 0, 0, 0);
      return o;
    }
    const b1 = bubble(5, 3, C.snow);
    [0, 1, 2].forEach((i) => ball(b1, 0.36, C.cyan, 1.4 + i * 1.1, 1.5, 0.8));
    b1.position.set(-1.2, 3, 4.6);
    const b2 = bubble(4.4, 2.8, C.pink, true);
    decal(b2, 3.4, 2.2, 'z', 2.2, 1.4, 0.83, (c, w, h) => text(c, '了解!', w / 2, h / 2, 1.15, '#ffffff'));
    b2.position.set(-6.6, 2.2, 3.4);
    g.add(live(b1), live(b2));
    person(g, 4.6, 5.2, 3, 0.3, 3.4);
    person(g, 5.6, 0.5, 0, 0.3, -1);
    person(g, 5.4, 2, 6, 0.3, 2.4);
    return (t) => { b1.position.y = 3 + Math.sin(t * 1.5) * 0.3; b2.position.y = 2.2 + Math.sin(t * 1.5 + 2) * 0.3; };
  };

  build.memo = function (g) {
    box(g, 15, 0.35, 15, '#f7b9cd', 0, 0, 0);
    // 横に置いたメモ帳
    box(g, 9, 0.35, 11, C.navy, -1.6, 0.3, -0.6, 0.12);
    box(g, 8.7, 2.4, 10.6, C.snow, -1.6, 0.6, -0.6, 0.06);
    for (let i = 1; i < 6; i++) box(g, 8.76, 0.05, 10.66, C.stone, -1.6, 0.6 + i * 0.4, -0.6, 0);
    box(g, 8.8, 0.25, 10.7, C.yellow, -1.6, 2.95, -0.6, 0.08);
    decal(g, 8.2, 10, 'y', -1.6, 3.215, -0.6, (c, w, h) => {
      c.strokeStyle = '#e09a1a'; c.lineWidth = 0.07;
      for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(0.3, 2.6 + i * 0.85); c.lineTo(w - 0.3, 2.6 + i * 0.85); c.stroke(); }
      text(c, 'ひとことメモ', w / 2, 1.5, 1.05, C.navyDark);
      c.strokeStyle = C.red; c.lineWidth = 0.22; c.lineCap = 'round';
      c.beginPath(); c.moveTo(0.8, 3.9); c.bezierCurveTo(2, 2.8, 2.6, 5, 3.6, 3.9); c.bezierCurveTo(4.4, 3, 4.8, 4.8, 6, 3.8); c.stroke();
      c.strokeStyle = C.navy; c.beginPath(); c.moveTo(0.9, 5.7); c.bezierCurveTo(2.4, 4.7, 3, 6.4, 4.6, 5.5); c.stroke();
    });
    for (let i = 0; i < 8; i++) { const r = ring(g, 0.5, 0.1, C.iron, -5.15 + i * 1.02, 3, -5.9); r.rotation.y = Math.PI / 2; }
    // えんぴつ
    const pen = new T.Group();
    cone(pen, 0.66, 1.5, C.cream, 0, -1.5, 0, 6).rotation.x = Math.PI;
    cone(pen, 0.25, 0.56, C.navyDark, 0, -1.52, 0, 6).rotation.x = Math.PI;
    cyl(pen, 0.66, 0.66, 6.5, C.red, 0, 0, 0, 6);
    cyl(pen, 0.7, 0.7, 0.7, C.stone, 0, 6.5, 0, 16);
    cyl(pen, 0.64, 0.64, 0.9, C.pink, 0, 7.2, 0, 16);
    pen.position.set(0.4, 4.9, 1.4);
    pen.rotation.set(0.12, 0, -0.5);
    g.add(live(pen));
    // 付せんと湯のみ
    [[C.cyan, 0], [C.pink, 0.5], [C.green, 1]].forEach((s, i) => { box(g, 2.4, 0.5, 2.4, s[0], 5, 0.3 + s[1], 3.4, 0.05).rotation.y = i * 0.16; });
    cyl(g, 1.25, 1, 2.3, C.navy, 5, 0.3, -2.8);
    cyl(g, 1.05, 1.05, 0.08, '#7fae4e', 5, 2.55, -2.8);
    person(g, 2.4, 6.4, 1, 0.3, 0.6);
    person(g, -4.4, 6.3, 4, 0.3, 0.2);
    return (t) => { const k = t * 1.4; pen.position.x = 0.2 + Math.sin(k) * 0.8; pen.position.z = 1.4 + Math.sin(k * 2) * 0.15; };
  };

  // ---------- 建物以外 ----------
  function rink(g) {
    box(g, 15, 0.5, 15, C.snow, 0, 0, 0, 0.25);
    add(g, new T.CylinderGeometry(5, 5, 0.12, 48), mat('#8fd6ef', { roughness: 0.12 }), 1.6, 0.5, 1.6);
    const rail = ring(g, 5.1, 0.2, C.red, 1.6, 0.75, 1.6); rail.rotation.x = Math.PI / 2;
    // スノードーム
    cyl(g, 3.1, 3.5, 1.4, C.woodDark, -3.4, 0.5, -3.4);
    cyl(g, 3.15, 3.15, 0.3, C.gold, -3.4, 1.9, -3.4);
    cyl(g, 2.8, 2.8, 0.2, C.snow, -3.4, 2.2, -3.4);
    tree(g, -3.4, -3.4, 1.05, 2.3);
    box(g, 1, 0.8, 1, C.red, -2.1, 2.3, -2.1, 0.05);
    cone(g, 0.95, 0.7, C.snow, -2.1, 3.1, -2.1, 4).rotation.y = Math.PI / 4;
    const dome = new T.Mesh(new T.SphereGeometry(3.3, 40, 28), new T.MeshStandardMaterial({ color: '#d8f4ff', transparent: true, opacity: 0.28, roughness: 0.05, depthWrite: false }));
    dome.position.set(-3.4, 4.6, -3.4); dome.userData.live = true; dome.raycast = () => {}; g.add(dome);
    const sk = [0, 1, 2, 3].map((i) => { const p = person(g, 0, 0, i + 2); live(p); return p; });
    return (t) => sk.forEach((p, i) => {
      const a = t * (0.35 + i * 0.05) + i * 1.6, r = 2.2 + (i % 3) * 0.9;
      p.position.set(1.6 + Math.cos(a) * r, 0.62, 1.6 + Math.sin(a) * r);
      p.rotation.set(0.18, -a, 0);
    });
  }

  // ニュース局 = スケート場に放送ブース・アンテナ・看板を足したもの
  build.news = function (g) {
    const tick = rink(g);
    // 放送ブース（リンクの右奥）
    box(g, 4.2, 3.2, 3, C.purple, 4.6, 0.5, -4.4, 0.3);
    box(g, 4.6, 0.4, 3.4, C.navyDark, 4.6, 3.7, -4.4, 0.12);
    box(g, 3.2, 1.1, 0.2, glow('#ff4a5a', 0.6), 4.6, 1.7, -2.95, 0.05);
    decal(g, 3, 1, 'z', 4.6, 2.25, -2.83, (c, w, h) => text(c, 'ON AIR', w / 2, h / 2, 0.62, '#ffffff'));
    cyl(g, 0.12, 0.16, 4.2, C.iron, 4.6, 4.1, -4.4, 10);
    const dish = new T.Group();
    add(dish, new T.SphereGeometry(1.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2.6), mat(C.snow, { side: T.DoubleSide }), 0, 0, 0).rotation.x = Math.PI;
    ball(dish, 0.2, C.red, 0, -0.9, 0);
    dish.position.set(4.6, 8.6, -4.4);
    dish.rotation.set(-0.6, 0, 0.5);
    g.add(live(dish));
    // NEWS の看板（リンクの左）
    box(g, 0.3, 2.2, 0.3, C.iron, -6.2, 0.5, 2.2, 0.05);
    box(g, 0.3, 2.2, 0.3, C.iron, -6.2, 0.5, 5.8, 0.05);
    box(g, 0.4, 2, 4.4, C.navy, -6.2, 2.6, 4, 0.15);
    decal(g, 4, 1.7, 'x', -5.98, 3.6, 4, (c, w, h) => text(c, 'NEWS', w / 2, h / 2, 1.05, C.gold));
    return (t) => { tick(t); dish.rotation.y = Math.sin(t * 0.6) * 0.8; };
  };

  function gate(g) {
    box(g, 15, 0.5, 15, C.snow, 0, 0, 0, 0.25);
    box(g, 6, 0.1, 15, C.stone, 0, 0.48, 0, 0.03);
    // ようこそ門
    [-3.8, 3.8].forEach((x) => {
      box(g, 1.3, 6, 1.3, C.red, x, 0.5, 1.5, 0.12);
      box(g, 1.7, 0.6, 1.7, C.gold, x, 0.5, 1.5, 0.1);
      flame(g, x, 8.4, 1.5, 0.75);
      cyl(g, 0.65, 0.4, 0.7, C.iron, x, 7.9, 1.5);
    });
    box(g, 10.4, 1.9, 1, C.navy, 0, 6, 1.5, 0.2);
    decal(g, 9.6, 1.7, 'z', 0, 6.95, 2.02, (c, w, h) => text(c, 'ようこそ広場へ', w / 2, h / 2, 1.15, C.gold));
    tree(g, 6, -5.4, 0.9, 0.5); tree(g, 5.6, -2.6, 0.65, 0.5); tree(g, -6, 5.6, 0.85, 0.5); tree(g, -6, -5.8, 0.7, 0.5);
    // そり
    box(g, 3.2, 0.7, 1.7, C.red, 5.2, 1, 4.6, 0.25);
    [-0.75, 0.75].forEach((z) => box(g, 3.9, 0.16, 0.16, C.gold, 5.3, 0.62, 4.6 + z, 0.05));
    crate(g, 4.6, 4.6, 0.95, 1.65); ball(g, 0.55, C.green, 5.8, 2.1, 4.6);
    [[-1.4, 4.5, 0], [0.2, 5.3, 3], [1.5, 4.6, 5], [-2, -2.8, 7], [1.6, -3.6, 1]].forEach((p) => person(g, p[0], p[1], p[2], 0.55, 3.1));
  }

  function furnace(g) {
    [[6.6, 0.45, C.stone], [5.4, 0.45, C.stoneDark], [4.3, 0.6, C.stone]].reduce((y, s) => { cyl(g, s[0], s[0] + 0.15, s[1], s[2], 0, y, 0, 8).rotation.y = Math.PI / 8; return y + s[1]; }, 0);
    cyl(g, 2.7, 3.3, 5.6, C.iron, 0, 1.4, 0, 8).rotation.y = Math.PI / 8;
    [[3.42, 1.4], [3.1, 4], [2.95, 6.6]].forEach((r) => { cyl(g, r[0], r[0], 0.5, C.gold, 0, r[1], 0, 8).rotation.y = Math.PI / 8; });
    [['z', 0], ['x', Math.PI / 2]].forEach((f) => {
      const d = new T.Group();
      box(d, 1.7, 2, 0.4, C.gold, 0, 1.95, 2.85, 0.12);
      box(d, 1.2, 1.5, 0.5, glow('#ff7a1a', 1), 0, 2.2, 2.88, 0.1);
      [-0.3, 0.05, 0.4].forEach((x) => box(d, 0.1, 1.5, 0.6, C.iron, x - 0.05, 2.2, 2.9, 0));
      box(d, 1.1, 0.7, 0.4, glow('#ffb12e', 1), 0, 5.2, 2.4, 0.1);
      d.rotation.y = f[1];
      g.add(d);
    });
    cyl(g, 3.3, 2.2, 1.2, C.iron, 0, 7.1, 0, 8).rotation.y = Math.PI / 8;
    cyl(g, 2.9, 2.9, 0.1, glow('#ff8a1f', 1), 0, 8.25, 0, 8).rotation.y = Math.PI / 8;
    return [[0, 0, 2.9], [-1.3, 0.8, 1.7], [1.2, -0.9, 1.9], [0.9, 1.2, 1.5]].map((p) => flame(g, p[0], 8.4, p[1], p[2]));
  }

  // 島のまわりの氷と船
  function around(g) {
    const floes = [[-39, -8, 6], [-35, 16, 5], [-26, 34, 6.5], [-6, 37, 4.5], [12, 38, 6], [37, 14, 6], [38, -12, 6.5], [36, -30, 5], [14, -38, 6], [-10, -38, 7], [-34, -28, 7.5], [32, 33, 5]];
    floes.forEach((f, i) => {
      cyl(g, f[2], f[2] * 0.93, 1.4, C.snow, f[0], -4.6, f[1], 7 + (i % 3)).rotation.y = i;
      cyl(g, f[2] * 0.99, f[2] * 0.9, 1, C.iceDeep, f[0], -5.4, f[1], 7 + (i % 3)).rotation.y = i;
      if (i % 4 === 1) {
        add(g, new T.SphereGeometry(2.2, 24, 12, 0, 7, 0, Math.PI / 2), C.ice, f[0], -3.2, f[1]);
        box(g, 1.3, 1.5, 1.6, C.iceDeep, f[0] + 1.9, -3.2, f[1], 0.3);
      } else for (let k = 0; k < 4; k++) tree(g, f[0] + Math.cos(k * 1.7 + i) * f[2] * 0.52, f[1] + Math.sin(k * 1.7 + i) * f[2] * 0.52, 0.75 + (k % 3) * 0.25, -3.2);
    });
    // 船
    const s = new T.Group();
    const h = new T.Shape();
    h.moveTo(-5, -2); h.lineTo(3, -2); h.quadraticCurveTo(5.4, -1.4, 6.6, 0); h.quadraticCurveTo(5.4, 1.4, 3, 2); h.lineTo(-5, 2); h.lineTo(-5, -2);
    add(s, new T.ExtrudeGeometry(h, { depth: 2.2, bevelEnabled: false }), C.red, 0, 0, 0).rotation.x = -Math.PI / 2;
    add(s, new T.ExtrudeGeometry(h, { depth: 0.35, bevelEnabled: false }), C.snow, 0, 2.2, 0).rotation.x = -Math.PI / 2;
    box(s, 4, 1.8, 2.8, C.snow, -2, 2.5, 0); box(s, 2.6, 1.4, 2.4, C.snow, -2.2, 4.2, 0);
    box(s, 0.1, 0.6, 1.9, C.navyDark, -0.86, 4.6, 0, 0.03);
    cyl(s, 0.6, 0.65, 2, C.orange, -2.8, 5.4, 0); cyl(s, 0.63, 0.63, 0.5, C.navyDark, -2.8, 7, 0);
    crate(s, 1.8, 0.5, 1.3, 2.5); crate(s, 3, -0.6, 1, 2.5);
    s.position.set(24, -5, 41); s.rotation.y = 0.35;
    g.add(live(s));
    return s;
  }

  // ---------- 全体 ----------
  // 屋上の看板に出す文字。createPlaza の options.emblem で決まる
  let EMBLEM = '';

  // 区画の中心（建物の種類ごと）
  const PLACE = { command: [-16.5, -16.5], blog: [-16.5, 0], factory: [0, -16.5], map: [0, 16.5], chat: [-16.5, 16.5], memo: [16.5, 0], news: [16.5, -16.5] };
  const TOP = { command: 10.4, blog: 10.4, factory: 9.6, map: 11.4, chat: 14, memo: 11.4, news: 10.5 };
  const COLOR = { command: C.navy, blog: C.red, factory: C.orange, map: C.green, chat: C.cyan, memo: C.pink, news: C.purple };

  window.createPlaza = function (canvas, pages, low, options) {
    EMBLEM = (options && typeof options.emblem === 'string') ? options.emblem.trim() : '';
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    const scene = new T.Scene();
    scene.background = new T.Color('#17a3b5');
    const pm = new T.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(new T.RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.3;
    pm.dispose();
    scene.add(new T.HemisphereLight('#ffffff', '#8fb8e0', 0.95));
    const sun = new T.DirectionalLight('#fff0d8', 1.75);
    sun.position.set(-14, 52, 34);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(low ? 2048 : 4096);
    Object.assign(sun.shadow.camera, { left: -52, right: 52, top: 52, bottom: -52, near: 1, far: 130 });
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; sun.shadow.radius = 3;
    scene.add(sun);

    const camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 400);
    const ticks = [];
    const stat = new T.Group();
    scene.add(stat);

    // 海と島
    const sea = add(stat, new T.PlaneGeometry(400, 400), mat('#17a3b5', { roughness: 0.9 }), 0, -4.6, 0);
    sea.rotation.x = -Math.PI / 2; sea.castShadow = false;
    box(stat, 52, 1.6, 52, C.snow, 0, -1.6, 0, 0.7);
    box(stat, 51, 3.2, 51, C.ice, 0, -4.4, 0, 0.5);
    box(stat, 52.6, 0.6, 52.6, C.iceDeep, 0, -5, 0, 0.3);
    [-8.25, 8.25].forEach((p) => { // 道
      box(stat, 1.1, 0.12, 50, '#dbe6ef', p, -0.04, 0, 0); box(stat, 50, 0.12, 1.1, '#dbe6ef', 0, -0.04, p, 0);
    });
    cyl(stat, 7.6, 7.6, 0.14, '#ffcf8f', 0, 0, 0, 48);
    const ship = around(stat);

    // 建物
    const buildings = [];
    pages.forEach((page) => {
      if (!build[page.building] || buildings.some((b) => b.type === page.building)) return;
      const g = new T.Group();
      const at = PLACE[page.building];
      const tick = build[page.building](g);
      if (!page.items.length) { barrier(g, 3.4, 7.2, true); barrier(g, 7.2, 3.4, false); }
      bake(g);
      g.position.set(at[0], 0, at[1]);
      g.userData.page = page;
      scene.add(g);
      ticks.push(tick);
      buildings.push({ type: page.building, page, group: g, x: at[0], z: at[1], color: COLOR[page.building], anchor: new T.Vector3(at[0] - 0.6, TOP[page.building], at[1] - 0.6), hover: 0 });
    });
    // 使っていない区画は林にする
    Object.keys(PLACE).forEach((k) => {
      if (k === 'news' || buildings.some((b) => b.type === k)) return; // news の区画は空いていてもスケート場にする
      const p = PLACE[k];
      for (let i = 0; i < 9; i++) tree(stat, p[0] - 5 + (i % 3) * 5, p[1] - 5 + Math.floor(i / 3) * 5, 0.8 + (i * 7 % 5) * 0.15);
    });

    // ニュース局を使わないときは、飾りのスケート場だけを置く
    if (!buildings.some((b) => b.type === 'news')) { const r = new T.Group(); r.position.set(16.5, 0, -16.5); ticks.push(rink(r)); bake(r); scene.add(r); }
    const e = new T.Group(); e.position.set(16.5, 0, 16.5); gate(e); bake(e); scene.add(e);
    const fires = [];
    e.children.forEach((o) => { if (o.userData.live && o.children.length === 3) fires.push(o); });
    const f = new T.Group(); fires.push(...furnace(f)); bake(f); scene.add(f);

    // かがり火（押すと点く）
    const torches = [[24.6, 24.6], [8.25, -8.25], [-8.25, 8.25], [8.25, 8.25], [-8.25, 24.6], [24.6, -8.25], [24.6, 8.25], [8.25, 24.6]].map((p, i) => {
      const g = new T.Group();
      cyl(g, 0.75, 1.05, 1.5, C.navy, 0, 0, 0, 20);
      cyl(g, 0.95, 0.75, 0.6, C.cyanDark, 0, 1.5, 0, 20);
      cyl(g, 0.8, 0.8, 0.1, C.navyDark, 0, 2.05, 0, 20);
      bake(g);
      const fl = flame(g, 0, 2.3, 0, 1.25);
      g.position.set(p[0], 0, p[1]);
      g.userData.torch = i;
      scene.add(g);
      const o = { group: g, flame: fl, lit: i % 3 === 0, x: p[0], z: p[1] };
      fl.visible = o.lit;
      return o;
    });

    // 木・灯り・歩く人
    [[-24.6, -8.2], [-8.2, -24.6], [-24.4, 8.2], [8.2, -24.4]].forEach((p) => tree(stat, p[0], p[1], 0.8));
    [[-8.25, 0], [0, -8.25], [8.25, 0], [0, 8.25], [-8.25, -16], [-16, -8.25], [16, -8.25], [16, 8.25], [-16, 8.25], [8.25, 16]].forEach((p) => lamp(stat, p[0], p[1]));
    [[6.4, 5.4, 2], [5.4, 6.4, 5], [-6.4, 4.8, 0], [6.8, -4, 6], [-4.4, 6.4, 3]].forEach((p) => person(stat, p[0], p[1], p[2], 0.1));
    bake(stat);
    const walkers = [];
    for (let i = 0; i < 10; i++) {
      const g = person(scene, 0, 0, i); bake(g); live(g);
      walkers.push({ g, line: [-8.25, 8.25][i % 2] + (i % 4 < 2 ? 0.9 : -0.9), alongX: i % 4 === 0 || i % 4 === 3, phase: i * 0.37, speed: 0.012 + (i % 3) * 0.004 });
    }

    // 雪
    const N = low ? 260 : 520;
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { pos[i * 3] = Math.random() * 90 - 45; pos[i * 3 + 1] = Math.random() * 40; pos[i * 3 + 2] = Math.random() * 90 - 45; }
    const sg = new T.BufferGeometry();
    sg.setAttribute('position', new T.BufferAttribute(pos, 3));
    const dot = document.createElement('canvas'); dot.width = dot.height = 32;
    const dc = dot.getContext('2d'); dc.fillStyle = '#fff'; dc.beginPath(); dc.arc(16, 16, 14, 0, 7); dc.fill();
    const dotTex = new T.CanvasTexture(dot);
    const snow = new T.Points(sg, new T.PointsMaterial({ map: dotTex, color: '#ffffff', size: 5, sizeAttenuation: false, transparent: true, opacity: 0.9, depthWrite: false }));
    snow.frustumCulled = false;
    scene.add(snow);

    // 花火（かがり火が全部点いたとき）
    const bursts = [];
    let party = 0;
    function burst() {
      const n = 70, p = new Float32Array(n * 3), v = [];
      const o = [Math.random() * 36 - 18, 14 + Math.random() * 8, Math.random() * 36 - 18];
      for (let i = 0; i < n; i++) {
        p.set(o, i * 3);
        const a = Math.random() * 6.283, b = Math.acos(Math.random() * 2 - 1), s = 7 + Math.random() * 3;
        v.push([Math.sin(b) * Math.cos(a) * s, Math.cos(b) * s, Math.sin(b) * Math.sin(a) * s]);
      }
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(p, 3));
      const m = new T.Points(geo, new T.PointsMaterial({ map: dotTex, color: [C.yellow, C.pink, C.red, '#ffffff', C.purple][bursts.length % 5], size: 9, sizeAttenuation: false, transparent: true, depthTest: false }));
      m.frustumCulled = false;
      scene.add(m); bursts.push({ m, v, age: 0 });
    }

    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;

    let last = 0;
    return {
      renderer, scene, camera, buildings, torches,
      update(t) {
        const dt = Math.min(0.1, t - last); last = t;
        ticks.forEach((k) => k(t));
        ship.position.y = -5 + Math.sin(t) * 0.2; ship.rotation.z = Math.sin(t * 0.8) * 0.025;
        fires.concat(torches.filter((o) => o.lit).map((o) => o.flame)).forEach((o, i) => {
          if (!o.userData.s) o.userData.s = o.scale.x;
          const s = o.userData.s;
          o.scale.set(s * (1 + Math.sin(t * 9 + i) * 0.05), s * (1 + Math.sin(t * 12 + i * 2) * 0.14), s);
          o.rotation.y = Math.sin(t * 5 + i) * 0.3;
        });
        walkers.forEach((w) => {
          const k = (t * w.speed + w.phase) % 2, fw = k < 1, a = -23 + (fw ? k : 2 - k) * 46;
          w.g.position.set(w.alongX ? a : w.line, Math.abs(Math.sin(t * 6 + w.phase * 9)) * 0.1, w.alongX ? w.line : a);
          w.g.rotation.y = (w.alongX ? Math.PI / 2 : 0) + (fw ? 0 : Math.PI);
        });
        for (let i = 0; i < N; i++) {
          pos[i * 3 + 1] -= dt * (1.6 + (i % 5) * 0.35); pos[i * 3] += dt * Math.sin(t + i) * 0.5;
          if (pos[i * 3 + 1] < -4) pos[i * 3 + 1] = 38;
        }
        sg.attributes.position.needsUpdate = true;
        buildings.forEach((b) => {
          const goal = b.hot ? 1 : 0; b.hover += (goal - b.hover) * Math.min(1, dt * 14);
          b.group.scale.set(1, 1 + b.hover * 0.05, 1);
        });
        if (party > 0) { const before = Math.floor(party * 2.5); party -= dt; if (Math.floor(party * 2.5) !== before) burst(); }
        for (let i = bursts.length - 1; i >= 0; i--) {
          const b = bursts[i], p = b.m.geometry.attributes.position; b.age += dt;
          b.v.forEach((v, k) => { p.setXYZ(k, p.getX(k) + v[0] * dt, p.getY(k) + v[1] * dt, p.getZ(k) + v[2] * dt); v[1] -= 6 * dt; });
          p.needsUpdate = true; b.m.material.opacity = Math.max(0, 1 - b.age / 1.8);
          if (b.age > 1.8) { scene.remove(b.m); b.m.geometry.dispose(); b.m.material.dispose(); bursts.splice(i, 1); }
        }
      },
      toggleTorch(i) {
        const o = torches[i]; o.lit = !o.lit; o.flame.visible = o.lit;
        const n = torches.filter((x) => x.lit).length;
        if (n === torches.length) party = 7;
        return n;
      },
    };
  };
})();
