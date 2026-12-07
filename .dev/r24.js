const { chromium } = require('/tmp/pw/node_modules/playwright');
const { PNG } = require('/tmp/pw/node_modules/pngjs');
const fs = require('fs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ARGS = ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'];

async function run(url, tag, W, H) {
  const b = await chromium.launch({ headless: true, args: ARGS });
  const p = await b.newPage({ viewport: { width: W, height: H } });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 110)); });
  p.on('pageerror', e => errs.push('PE ' + String(e).slice(0, 110)));
  await p.goto(url, { waitUntil: 'load' });
  await p.waitForFunction(() => window.__DR && window.__DR.ready, { timeout: 60000 });
  await p.evaluate(() => document.querySelector('#titleBtns .btn[data-act="enhanced"]').click()); await sleep(1300);
  await p.evaluate(() => document.querySelector('#visSeg button[data-v="mesh"]').click()); await sleep(900);
  await p.evaluate(() => { const D = window.__DR; for (let i = 0; i < 150; i++) D.step(1 / 60); }); await sleep(400);
  await p.evaluate(() => { const D = window.__DR; D.G.state = 'paused'; D.Player.invuln = 0; }); await sleep(350);
  const res = await p.evaluate(async ({ W, H }) => {
    const D = window.__DR, T = D.THREE, r = D.renderer;
    const pairs = []; const orig = r.render.bind(r);
    r.render = (s, c) => { pairs.push([s, c]); orig(s, c); };
    await new Promise(res2 => requestAnimationFrame(() => requestAnimationFrame(() => res2())));
    r.render = orig;
    let bi = -1; for (let i = 1; i < pairs.length; i++) if (pairs[i][0] === D.scene && pairs[i - 1][0] !== D.scene) { bi = i - 1; break; }
    const bgS = pairs[bi][0], bgC = pairs[bi][1];
    const rt = new T.WebGLRenderTarget(W, H), buf = new Uint8Array(W * H * 4);
    const shoot = () => { r.setRenderTarget(rt); r.clear(); r.render(bgS, bgC); r.render(D.scene, D.GCam);
      r.readRenderTargetPixels(rt, 0, 0, W, H, buf); r.setRenderTarget(null); return Uint8Array.from(buf); };
    const m = D.Player.mesh;
    const wp0 = new T.Vector3(); m.getWorldPosition(wp0);
    const sp0 = wp0.clone().project(D.GCam);
    const onScreen = Math.abs((sp0.x * 0.5 + 0.5) * W - W / 2) < W * 0.45 && Math.abs((0.5 - sp0.y * 0.5) * H - H / 2) < H * 0.45;
    let moved = false;
    if (!onScreen) { m.position.set(D.GCam.position.x, D.GCam.position.y, 0); m.updateMatrixWorld(true); moved = true; }
    const meshes = []; m.traverse(o => { if (o.isMesh) { meshes.push(o); o.__m = o.material; o.material = new T.MeshBasicMaterial({ color: 0xff0000 }); } });
    const A = shoot();
    meshes.forEach(o => { o.material = o.__m; });
    const B = shoot();
    let n = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, sum = 0, mx = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = ((H - 1 - y) * W + x) * 4;
      const d = Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]);
      if (d > 25) { n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        const l = 0.2126 * A[i] + 0.7152 * A[i + 1] + 0.0722 * A[i + 2]; sum += l; if (l > mx) mx = l; }
    }
    let s = ''; const CH = 8192;
    const mask = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = ((H - 1 - y) * W + x) * 4;
      const d = Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]);
      if (d > 25) mask[y * W + x] = 1;
    }
    for (let i = 0; i < mask.length; i += CH) s += String.fromCharCode.apply(null, mask.subarray(i, i + CH));
    return { moved, onScreen, maskPx: n, bbox: [x0, y0, x1, y1], sceneLum: +(sum / Math.max(1, n)).toFixed(1),
      sceneMax: +mx.toFixed(1), maskB64: btoa(s), shipWorld: wp0.toArray().map(v => +v.toFixed(0)) };
  }, { W, H });
  await p.screenshot({ path: `/workspace/.dev/shots/r24_${tag}_${W}x${H}.png` });
  let extra = {};
  if (res.maskPx > 0) {
    const png = PNG.sync.read(fs.readFileSync(`/workspace/.dev/shots/r24_${tag}_${W}x${H}.png`));
    const mk = Buffer.from(res.maskB64, 'base64');
    const [bx0, by0, bx1, by1] = res.bbox, ex = Math.round(16 * W / 1280);
    let hs = 0, hn = 0, hmax = 0, blown = 0, ss = 0, sn = 0, dark = 0;
    for (let y = Math.max(0, by0 - ex); y < Math.min(H, by1 + ex + 1); y++)
      for (let x = Math.max(0, bx0 - ex); x < Math.min(W, bx1 + ex + 1); x++) {
        const i = (y * W + x) * 4, R = png.data[i], G2 = png.data[i + 1], B2 = png.data[i + 2];
        const l = 0.2126 * R + 0.7152 * G2 + 0.0722 * B2;
        if (mk[y * W + x]) { hs += l; hn++; if (l > hmax) hmax = l; if (l < 24) dark++; if (R > 248 && G2 > 248 && B2 > 248) blown++; }
        else { ss += l; sn++; }
      }
    extra = { shotHullLum: +(hs / Math.max(1, hn)).toFixed(1), shotHullMax: +hmax.toFixed(1),
      darkFrac: +(dark / Math.max(1, hn)).toFixed(2), blown, shotSkyLum: +(ss / Math.max(1, sn)).toFixed(1) };
  }
  let toggle = null;
  if (tag === 'after' && W === 1280) {
    const e0 = errs.length;
    await p.evaluate(() => { window.__DR.G.state = 'playing'; });
    await p.evaluate(() => document.querySelector('#visSeg button[data-v="sprites"]').click()); await sleep(900);
    await p.evaluate(() => document.querySelector('#visSeg button[data-v="mesh"]').click()); await sleep(900);
    toggle = { newErrs: errs.length - e0, mode: await p.evaluate(() => window.__DR.SET ? window.__DR.SET.visuals : 'n/a') };
  }
  await b.close();
  return { tag, size: `${W}x${H}`, ...res, maskB64: undefined, ...extra, toggle, errs: errs.length, e0: errs[0] || '' };
}
(async () => {
  const jobs = [['http://localhost:8098/index.html', 'before', 1280, 720], ['http://localhost:8099/index.html', 'after', 1280, 720],
    ['http://localhost:8098/index.html', 'before', 740, 360], ['http://localhost:8099/index.html', 'after', 740, 360]];
  for (const [u, t, w, h] of jobs) {
    try { console.log(JSON.stringify(await run(u, t, w, h))); } catch (e) { console.log(t, w, 'FAIL', String(e).split('\n')[0]); }
  }
})();
