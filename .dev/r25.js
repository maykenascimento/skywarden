const { chromium } = require('/tmp/pw/node_modules/playwright');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ headless: true, args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 90)); });
  await p.goto('http://localhost:8099/index.html', { waitUntil: 'load' });
  await p.waitForFunction(() => window.__DR && window.__DR.ready, { timeout: 60000 });
  await p.evaluate(() => document.querySelector('#titleBtns .btn[data-act="enhanced"]').click()); await sleep(1300);
  await p.evaluate(() => document.querySelector('#visSeg button[data-v="mesh"]').click()); await sleep(900);
  await p.evaluate(() => { const D = window.__DR; for (let i = 0; i < 120; i++) D.step(1 / 60); D.G.state = 'paused'; D.Player.invuln = 0; }); await sleep(300);
  const out = await p.evaluate(() => {
    const D = window.__DR, T = D.THREE, r = D.renderer, m = D.Player.mesh;
    const lines = []; m.traverse(o => { if (o.isLine || o.isLineSegments) lines.push({ vis: o.visible, cnt: o.geometry.attributes.position ? o.geometry.attributes.position.count : -1, col: o.material.color.getHexString(), op: o.material.opacity, dt: o.material.depthTest, layers: o.layers.mask, ro: o.renderOrder, bs: o.geometry.boundingSphere ? +o.geometry.boundingSphere.radius.toFixed(1) : -1 }); });
    const keep = D.scene.children.slice();
    D.scene.children.forEach(c => { if (c !== m) c.visible = false; });
    m.traverse(o => { o.visible = true; });
    const rt = new T.WebGLRenderTarget(1280, 720), buf = new Uint8Array(1280 * 720 * 4);
    r.setRenderTarget(rt); r.setClearColor(0x000000, 1); r.clear(); r.render(D.scene, D.GCam);
    r.readRenderTargetPixels(rt, 0, 0, 1280, 720, buf); r.setRenderTarget(null);
    let teal = 0, any = 0, best = [0, 0, 0], bx = [1e9, 1e9, -1, -1];
    for (let y = 0; y < 720; y++) for (let x = 0; x < 1280; x++) {
      const i = ((719 - y) * 1280 + x) * 4, R = buf[i], G = buf[i + 1], B = buf[i + 2];
      const l = 0.2126 * R + 0.7152 * G + 0.0722 * B;
      if (l > 8) { any++; if (x < bx[0]) bx[0] = x; if (y < bx[1]) bx[1] = y; if (x > bx[2]) bx[2] = x; if (y > bx[3]) bx[3] = y; }
      if (G > 40 && G > R + 10) { teal++; if (G > best[1]) best = [R, G, B]; }
    }
    D.scene.children.forEach((c, i) => { c.visible = keep[i] ? keep[i].visible : true; });
    return { lines, teal, any, best, bbox: bx, calls: r.info.render.calls };
  });
  console.log(JSON.stringify(out)); console.log('errs', errs.length, errs[0] || '');
  await b.close();
})();
