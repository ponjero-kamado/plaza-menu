/* 広場の操作（移動・拡大・建物を開く） */
(async function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const cfg = window.PLAZA_CONFIG || { pages: [] };
  const pages = cfg.pages;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const siteName = cfg.siteName || '広場';

  // 開ける行き先の一覧。choices があればその中の name と url が両方入っているもの、なければ url
  const filled = (v) => typeof v === 'string' && v.trim() !== '';
  // name が空のときに看板・メニュー・一覧に出す名前（建物の種類ごと）
  const DEFAULT_NAME = { blog: 'ブログ', command: '司令部', factory: '兵器工場', map: 'マップ管理', chat: 'チャット', memo: 'メモ帳', news: 'ニュース局' };
  pages.forEach((page) => {
    const name = filled(page.name) ? page.name.trim() : filled(page.short) ? page.short.trim() : DEFAULT_NAME[page.building] || page.id;
    page.short = filled(page.short) ? page.short.trim() : name;
    page.name = name;
    page.items = Array.isArray(page.choices)
      ? page.choices.filter((c) => c && filled(c.name) && filled(c.url)).map((c) => ({ name: c.name.trim(), url: c.url.trim(), note: c.note }))
      : page.url ? [{ name: page.name, url: page.url }] : [];
  });
  // 前に選んだ行き先を覚えておく（使えない端末では覚えないだけ）
  const memory = {
    get(id) { try { return localStorage.getItem('plaza-choice-' + id); } catch (e) { return null; } },
    set(id, url) { try { localStorage.setItem('plaza-choice-' + id, url); } catch (e) { /* 保存できなくても動く */ } },
  };

  $('siteName').textContent = siteName;
  $('pageTitle').textContent = document.title = siteName + ' 広場';

  // ---------- メニューと一覧 ----------
  function link(page) {
    const a = document.createElement('a');
    a.href = '#' + page.id;
    return a;
  }
  pages.forEach((page) => {
    const m = link(page);
    m.textContent = page.short || page.name;
    $('menu').append(m);

    const li = document.createElement('li');
    const a = link(page);
    const b = document.createElement('b'); b.textContent = page.name;
    const s = document.createElement('span'); s.textContent = page.description || '';
    a.append(b, s);
    if (!page.items.length) { const e = document.createElement('em'); e.textContent = '準備中'; a.append(e); }
    li.append(a);
    $('listItems').append(li);
  });
  $('listButton').onclick = () => $('list').showModal();
  $('listClose').onclick = () => $('list').close();
  $('list').onclick = (e) => { if (e.target === $('list')) $('list').close(); };
  $('logo').onclick = (e) => { e.preventDefault(); if (plaza) fly(home.u, home.v, startZoom()); };

  // ---------- 建物の中（埋め込み） ----------
  // 一度開いたページは残しておき、書きかけの内容が消えないようにする
  const frames = {};
  const room = $('room');
  let current = null;
  let before = null; // 建物に近づく前の視点
  let openedHere = false; // 広場の中から開いたか（戻る操作の行き先が広場か）

  function fillPick(select, page, item, placeholder) {
    select.replaceChildren();
    if (placeholder) select.append(new Option(placeholder, '', true, true));
    page.items.forEach((x, i) => select.append(new Option(x.name, String(i), false, x === item)));
    if (placeholder) select.options[0].disabled = true;
  }
  function showRoom(page, item) {
    current = page;
    if ($('list').open) $('list').close();
    const items = page.items;
    if (!item) item = items.length === 1 ? items[0] : items.find((x) => x.url === memory.get(page.id));
    const many = items.length > 1;
    $('roomTitle').textContent = page.name;
    $('roomNote').textContent = item ? item.note || page.note || '' : '';
    $('roomTab').hidden = !item;
    $('roomSoon').hidden = items.length > 0;
    $('roomSoonText').textContent = page.description || '';
    $('roomChoose').hidden = !(many && !item);
    $('roomPick').hidden = !(many && item);
    $('roomLoading').hidden = !item;
    if (many) fillPick(item ? $('roomPick') : $('roomChooseSelect'), page, item, item ? '' : '選んでください');
    const key = item ? page.id + '|' + item.url : '';
    if (item) {
      $('roomTab').href = item.url;
      if (many) memory.set(page.id, item.url);
      if (!frames[key]) {
        const f = document.createElement('iframe');
        f.title = item.name;
        f.allow = 'clipboard-write; fullscreen; autoplay; encrypted-media; picture-in-picture';
        f.src = item.url;
        f.onload = () => { f.dataset.ready = '1'; if (frames[key] && !frames[key].hidden) $('roomLoading').hidden = true; };
        frames[key] = f;
        $('roomBody').append(f);
      }
      if (frames[key].dataset.ready) $('roomLoading').hidden = true;
    }
    Object.keys(frames).forEach((k) => { frames[k].hidden = k !== key; });
    document.title = (many && item ? item.name : page.name) + ' | ' + siteName;
    if (!room.open) room.showModal();
    if (many && !item) $('roomChooseSelect').focus();
  }
  // リストボックスで選んだページへ切り替える
  ['roomPick', 'roomChooseSelect'].forEach((id) => {
    $(id).onchange = () => {
      const item = current && current.items[Number($(id).value)];
      if (item) showRoom(current, item);
      if (id === 'roomPick') $('roomPick').focus();
    };
  });
  function hideRoom() {
    current = null;
    if (room.open) room.close();
    document.title = siteName + ' 広場';
  }
  function leave() {
    // 開いたページの中で移動していると「戻る」では閉じられないため、アドレスを書き換えて閉じる
    history.replaceState(null, '', location.pathname + location.search);
    openedHere = false;
    hideRoom();
    if (plaza && before) fly(before.u, before.v, before.zoom); // 入る前の場所へ戻る
    before = null;
  }
  $('roomClose').onclick = leave;
  room.addEventListener('cancel', (e) => { e.preventDefault(); leave(); });

  let timer = 0;
  function route() {
    clearTimeout(timer);
    let id = '';
    try { id = decodeURIComponent(location.hash.slice(1)); } catch (e) { /* 壊れたアドレスは無視 */ }
    const page = pages.find((p) => p.id === id);
    if (!page) { leave(); return; }
    const b = plaza && plaza.buildings.find((x) => x.page === page);
    if (b && !still && openedHere && !room.open) { // 建物に近づいてから入る
      if ($('list').open) $('list').close();
      const p = toUV(b.x, b.z);
      before = { u: cam.u, v: cam.v, zoom: cam.zoom };
      fly(p.u, p.v - 4, Math.min(cam.zoom, 20));
      timer = setTimeout(() => showRoom(page), 420);
    } else showRoom(page);
  }
  function go(page) {
    if (location.hash === '#' + page.id) route();
    else location.hash = page.id;
  }
  addEventListener('hashchange', () => { openedHere = true; route(); });

  // ---------- 広場 ----------
  let plaza = null;
  // u: 画面の右方向、v: 画面の手前方向。zoom は画面に入る縦の長さ
  const S = Math.SQRT1_2;
  const toUV = (x, z) => ({ u: (x - z) * S, v: (x + z) * S });
  const home = { u: 0, v: -6 };
  const cam = { u: home.u, v: home.v, zoom: 40, du: 0, dv: 0, goal: null };
  const LIFT = Math.sin(Math.atan(Math.SQRT1_2)); // 見下ろし角 35.26°
  const ZMIN = 14, ZMAX = 72;
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const startZoom = () => (innerWidth < innerHeight ? 58 : 42);

  function fly(u, v, zoom) {
    if (still) { Object.assign(cam, { u, v, zoom, du: 0, dv: 0 }); dirty = true; return; }
    cam.goal = { u, v, zoom };
    cam.du = cam.dv = 0;
  }
  function fallback() {
    $('listMessage').hidden = false;
    $('world').hidden = $('tools').hidden = $('hint').hidden = true;
    $('loading').classList.add('done');
    if (!location.hash) $('list').showModal();
  }

  let dirty = true;
  const view = $('view');
  try {
    // 看板の文字に使うフォントを待つ（つながらないときは2.5秒であきらめる）
    const chars = '広場日報兵器ようこそへひとことメモ了解!GUILD BLOG NEWS ON AIR' + (cfg.emblem || '') + pages.map((p) => p.name + p.short).join('');
    await Promise.race([document.fonts.load('20px "Dela Gothic One"', chars), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});
    plaza = window.createPlaza(view, pages, Math.min(screen.width, screen.height) < 700, { emblem: cfg.emblem || '' });
  } catch (e) {
    console.error(e);
    plaza = null;
    fallback();
    route();
    return;
  }

  const V = plaza.camera.position.constructor;
  plaza.buildings.forEach((b) => {
    const a = link(b.page);
    a.textContent = b.page.name;
    if (!b.page.items.length) { a.className = 'soon'; const s = document.createElement('small'); s.textContent = '準備中'; a.append(s); }
    a.draggable = false;
    a.onpointerenter = () => { b.hot = true; };
    a.onpointerleave = () => { b.hot = false; };
    // キーボードで選んだ建物が画面の外なら、そこまで移動する
    a.onfocus = () => {
      $('labels').scrollTop = $('labels').scrollLeft = $('world').scrollTop = $('world').scrollLeft = 0;
      if (a.matches(':focus-visible')) { const p = toUV(b.x, b.z); fly(p.u, p.v - 4, cam.zoom); }
    };
    $('labels').append(a);
    b.label = a;
  });

  let W = 1, H = 1;
  function resize() {
    W = innerWidth; H = innerHeight;
    plaza.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    plaza.renderer.setSize(W, H, false);
    dirty = true;
  }
  addEventListener('resize', resize);
  resize();
  cam.zoom = startZoom();

  const perPx = () => cam.zoom / H;
  function limit() {
    cam.zoom = clamp(cam.zoom, ZMIN, ZMAX);
    cam.u = clamp(cam.u, -30, 30);
    cam.v = clamp(cam.v, -34, 30);
  }
  function placeCamera() {
    const c = plaza.camera, h = cam.zoom / 2, w = (h * W) / H;
    c.left = -w; c.right = w; c.top = h; c.bottom = -h;
    const x = (cam.u + cam.v) * S, z = (cam.v - cam.u) * S;
    c.position.set(x + 100, 104, z + 100);
    c.lookAt(x, 4, z);
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
  }
  const tmp = new V();
  function placeLabels() {
    plaza.buildings.forEach((b) => {
      tmp.copy(b.anchor).project(plaza.camera);
      const x = (tmp.x * 0.5 + 0.5) * W, y = (0.5 - tmp.y * 0.5) * H;
      b.label.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
      b.label.classList.toggle('hover', !!b.hot);
    });
  }

  // ---------- ミニマップ ----------
  const mini = $('miniMap'), mc = mini.getContext('2d');
  const MS = 2.55; // 1マスあたりの点数
  const mini2 = (u, v) => [116 + u * MS, 92 + v * MS * LIFT];
  function drawMini() {
    mc.clearRect(0, 0, 232, 176);
    const quad = (x, z, r, color) => {
      mc.fillStyle = color; mc.beginPath();
      [[-r, -r], [r, -r], [r, r], [-r, r]].forEach((d, i) => { const p = toUV(x + d[0], z + d[1]); mc[i ? 'lineTo' : 'moveTo'](...mini2(p.u, p.v)); });
      mc.closePath(); mc.fill();
    };
    quad(0, 0, 26, '#dcebf5');
    plaza.buildings.forEach((b) => quad(b.x, b.z, 7.4, b.color));
    plaza.torches.concat({ x: 0, z: 0, lit: true, big: true }).forEach((o) => {
      const p = toUV(o.x, o.z), q = mini2(p.u, p.v);
      mc.fillStyle = o.lit ? '#f0501e' : '#17263d'; mc.beginPath(); mc.arc(q[0], q[1], o.big ? 10 : 4.5, 0, 7); mc.fill();
    });
    // 画面の中心は地面より少し上を見ている分だけずらす
    const c = mini2(cam.u, cam.v - 4 * Math.SQRT2), w = (cam.zoom * W) / H * MS, h = cam.zoom * MS;
    mc.strokeStyle = '#fff'; mc.lineWidth = 4;
    mc.strokeRect(clamp(c[0] - w / 2, 2, 230), clamp(c[1] - h / 2, 2, 174), Math.min(230, c[0] + w / 2) - clamp(c[0] - w / 2, 2, 230), Math.min(174, c[1] + h / 2) - clamp(c[1] - h / 2, 2, 174));
  }
  function miniMove(e) {
    const r = mini.getBoundingClientRect();
    fly(((e.clientX - r.left) * 2 - 116) / MS, ((e.clientY - r.top) * 2 - 92) / MS / LIFT + 4, cam.zoom);
  }
  mini.onpointerdown = (e) => { mini.setPointerCapture(e.pointerId); miniMove(e); };
  mini.onpointermove = (e) => { if (e.buttons) miniMove(e); };

  // ---------- ドラッグ・拡大縮小 ----------
  function zoomAt(ratio, px, py) {
    const before = cam.zoom;
    cam.goal = null;
    cam.zoom = clamp(cam.zoom * ratio, ZMIN, ZMAX);
    const d = (before - cam.zoom) / H;
    cam.u += (px - W / 2) * d;
    cam.v += ((py - H / 2) * d) / LIFT;
    limit(); dirty = true;
  }
  $('zoomIn').onclick = () => fly(cam.u, cam.v, clamp((cam.goal || cam).zoom * 0.75, ZMIN, ZMAX));
  $('zoomOut').onclick = () => fly(cam.u, cam.v, clamp((cam.goal || cam).zoom / 0.75, ZMIN, ZMAX));

  const world = $('world');
  world.addEventListener('wheel', (e) => {
    e.preventDefault();
    zoomAt(Math.exp(clamp(e.deltaY * (e.deltaMode ? 16 : 1), -120, 120) * 0.0016), e.clientX, e.clientY);
  }, { passive: false });

  const caster = new window.THREE.Raycaster();
  function pick(x, y) {
    caster.setFromCamera(new window.THREE.Vector2((x / W) * 2 - 1, 1 - (y / H) * 2), plaza.camera);
    // 手前にある建物・かがり火・飾りのうち、いちばん手前のものを調べる
    const hit = caster.intersectObjects(plaza.scene.children.filter((o) => !o.isPoints), true)[0];
    let o = hit && hit.object;
    while (o && !o.userData.page && o.userData.torch === undefined) o = o.parent;
    return o ? o.userData : null;
  }

  const fingers = new Map();
  let moved = 0, pinch = 0, lastMove = 0;
  view.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    view.setPointerCapture(e.pointerId);
    if (!fingers.size) moved = 0;
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    cam.goal = null; cam.du = cam.dv = 0; pinch = 0;
  });
  view.addEventListener('pointermove', (e) => {
    const old = fingers.get(e.pointerId);
    if (!old) {
      if (e.pointerType === 'mouse') hover(e.clientX, e.clientY);
      return;
    }
    const dx = e.clientX - old[0], dy = e.clientY - old[1];
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    moved += Math.abs(dx) + Math.abs(dy);
    if (fingers.size === 1) {
      if (moved < 8) return;
      view.classList.add('dragging');
      cam.du = -dx * perPx(); cam.dv = (-dy * perPx()) / LIFT;
      cam.u += cam.du; cam.v += cam.dv;
      lastMove = performance.now();
    } else {
      const [a, b] = [...fingers.values()];
      const dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
      cam.u -= (dx * perPx()) / 2; cam.v -= (dy * perPx()) / 2 / LIFT;
      if (pinch) zoomAt(pinch / dist, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      pinch = dist;
    }
    limit(); dirty = true;
  });
  function release(e) {
    if (!fingers.delete(e.pointerId)) return;
    pinch = 0;
    if (fingers.size) { cam.du = cam.dv = 0; moved = 99; return; }
    view.classList.remove('dragging');
    if (performance.now() - lastMove > 80 || still) cam.du = cam.dv = 0; // 止めてから離したら滑らせない
    if (e.type !== 'pointerup' || moved >= 8) return;
    const hit = pick(e.clientX, e.clientY);
    if (!hit) return;
    if (hit.page) go(hit.page);
    else {
      const n = plaza.toggleTorch(hit.torch), all = plaza.torches.length;
      toast(n === all ? 'かがり火がぜんぶ点いた！' : `かがり火 ${n} / ${all}`);
      dirty = true;
    }
  }
  view.addEventListener('pointerup', release);
  view.addEventListener('pointercancel', release);
  view.addEventListener('pointerleave', () => plaza.buildings.forEach((b) => { b.hot = false; }));

  let hoverAt = 0;
  function hover(x, y) {
    const now = performance.now();
    if (now - hoverAt < 50) return;
    hoverAt = now;
    const hit = pick(x, y);
    view.classList.toggle('pointing', !!hit);
    plaza.buildings.forEach((b) => { b.hot = !!hit && hit.page === b.page; });
    dirty = true;
  }

  let toastTimer = 0;
  function toast(s) {
    $('toast').textContent = s;
    $('toast').classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $('toast').classList.remove('show'), 2200);
  }

  // ---------- 描画 ----------
  let prev = 0, clock = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (room.open) { prev = now; return; } // ページを開いている間は止める
    const dt = Math.min(0.1, (now - prev) / 1000);
    if (dt < 0.015) return; // 高リフレッシュレートの端末で描きすぎない
    prev = now;
    if (cam.goal) {
      const k = 1 - Math.exp(-dt * 8), g = cam.goal;
      cam.u += (g.u - cam.u) * k; cam.v += (g.v - cam.v) * k; cam.zoom += (g.zoom - cam.zoom) * k;
      if (Math.abs(g.u - cam.u) + Math.abs(g.v - cam.v) + Math.abs(g.zoom - cam.zoom) < 0.02) cam.goal = null;
      limit(); dirty = true;
    } else if (!fingers.size && Math.abs(cam.du) + Math.abs(cam.dv) > 0.002) {
      const k = Math.exp(-dt * 5);
      cam.u += cam.du; cam.v += cam.dv; cam.du *= k; cam.dv *= k;
      limit(); dirty = true;
    }
    if (still && !dirty) return;
    if (!still) clock += dt;
    plaza.update(clock);
    if (dirty) { placeCamera(); placeLabels(); drawMini(); dirty = false; }
    else plaza.buildings.forEach((b) => b.label.classList.toggle('hover', !!b.hot));
    plaza.renderer.render(plaza.scene, plaza.camera);
  }
  // タブに戻ったとき・復元されたときに描き直す（Androidでcanvasが消える対策）
  function resume() {
    prev = performance.now();
    dirty = true;
    resize();
    plaza.renderer.shadowMap.needsUpdate = true;
  }
  addEventListener('pageshow', resume);
  addEventListener('focus', resume);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') resume();
  });
  let lostTimer = 0;
  view.addEventListener('webglcontextlost', (e) => {
    e.preventDefault(); // 復旧を許可する
    toast('描画を復旧中…');
    clearTimeout(lostTimer);
    lostTimer = setTimeout(() => {
      // 復旧しなければ1回だけ読み直す（無限ループ防止）
      const last = Number(sessionStorage.getItem('plaza-reloaded') || 0);
      if (Date.now() - last > 60000) {
        sessionStorage.setItem('plaza-reloaded', String(Date.now()));
        location.reload();
      } else fallback();
    }, 3000);
  });
  view.addEventListener('webglcontextrestored', () => {
    clearTimeout(lostTimer);
    plaza.scene.traverse((o) => {
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material])
        .forEach((m) => { m.needsUpdate = true; });
    });
    resume();
  });
  requestAnimationFrame((t) => { prev = t - 20; frame(t); $('loading').classList.add('done'); route(); });
})();
