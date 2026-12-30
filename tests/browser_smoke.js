'use strict';
/* 浏览器真机冒烟（Playwright）：node tests/browser_smoke.js
 * 需要本机可解析 playwright（或同级 @playwright/cli 内置 playwright）与已缓存 Chromium。
 * 环境变量 SHOT_DIR 指定截图输出目录（默认系统临时目录下 jy_smoke_shots）。
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');

function resolvePw() {
  const candidates = [
    'playwright',
    '@playwright/test',
    path.join(path.dirname(process.execPath), 'node_modules', '@playwright', 'cli', 'node_modules', 'playwright'),
    path.join(process.env.APPDATA || '', 'npm', 'node_modules', '@playwright', 'cli', 'node_modules', 'playwright')
  ];
  for (const c of candidates) {
    try { return require(c); } catch (e) {}
  }
  throw new Error('找不到 playwright 模块');
}

function findChromiumExe() {
  if (process.env.CHROMIUM_EXE && fs.existsSync(process.env.CHROMIUM_EXE)) return process.env.CHROMIUM_EXE;
  const base = path.join(process.env.LOCALAPPDATA || '', 'ms-playwright');
  if (!fs.existsSync(base)) return undefined;
  const dirs = fs.readdirSync(base).filter(d => /^chromium-\d+$/.test(d)).sort().reverse();
  for (const d of dirs) {
    for (const sub of ['chrome-win64/chrome.exe', 'chrome-win/chrome.exe']) {
      const p = path.join(base, d, sub);
      if (fs.existsSync(p)) return p;
    }
  }
  return undefined;
}

const ROOT = path.join(__dirname, '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.png': 'image/png', '.json': 'application/json', '.md': 'text/plain; charset=utf-8' };

(async () => {
  const pw = resolvePw();
  const shotDir = process.env.SHOT_DIR || path.join(process.env.TEMP || '/tmp', 'jy_smoke_shots');
  fs.mkdirSync(shotDir, { recursive: true });

  const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent(req.url.split('?')[0]);
    if (urlPath === '/favicon.ico') { res.writeHead(204); res.end(); return; }
    const fp = path.normalize(path.join(ROOT, urlPath === '/' ? 'index.html' : urlPath));
    if (!fp.startsWith(ROOT) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) {
      res.writeHead(404); res.end('not found'); return;
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(fp).pipe(res);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const exe = findChromiumExe();
  const browser = await pw.chromium.launch({ headless: true, ...(exe ? { executablePath: exe } : {}) });
  const results = [];

  const profiles = [
    { name: 'desktop_landscape', viewport: { width: 1280, height: 720 }, isMobile: false, hasTouch: false },
    { name: 'mobile_portrait', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }
  ];

  try {
    for (const prof of profiles) {
      const ctx = await browser.newContext({ viewport: prof.viewport, isMobile: prof.isMobile, hasTouch: prof.hasTouch, deviceScaleFactor: prof.deviceScaleFactor || 1 });
      const page = await ctx.newPage();
      const errors = [];
      const badUrls = [];
      page.on('pageerror', e => { errors.push('pageerror: ' + e.message); console.error('  [PAGEERROR]', prof.name, e.message, e.stack ? e.stack.split('\n').slice(0, 5).join(' | ') : ''); });
      page.on('response', r => { if (r.status() >= 400) badUrls.push(r.status() + ' ' + r.url()); });
      page.on('requestfailed', r => badUrls.push('REQFAIL ' + r.url()));
      page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text() + ' (' + (m.location() && m.location().url) + ')'); });

      await page.goto('http://127.0.0.1:' + port + '/index.html', { waitUntil: 'load' });
      await page.waitForFunction(() => typeof state !== 'undefined' && state === 'menu', null, { timeout: 12000 });
      await page.waitForFunction(() => typeof uiButtons !== 'undefined' && uiButtons.some(x => x.w === 180 && x.h === 24), null, { timeout: 8000 });   // 等菜单首帧 render() 把功名簿按钮画进 uiButtons

      const info = await page.evaluate(() => ({
        scripts: Array.from(document.scripts).map(s => s.src),
        achCount: Object.keys(ACH).length,
        achIds: Object.keys(ACH),
        portrait: portrait, VW, VH
      }));
      assert.strictEqual(info.achCount, 14, '浏览器内 ACH 应为 14 项');
      assert.ok(info.scripts.some(s => s.endsWith('/game.js?v=1.5.2')), '应加载 ?v=1.5.2 的 game.js');

      for (const origin of ['menu','pause']) {
        if(origin==='pause') await page.evaluate(()=>{startEndless();togglePause();render();});
        const pos=await page.evaluate(()=>{const b=uiButtons.find(v=>String(v.cb).includes('openGameLegend'));const r=canvas.getBoundingClientRect();return [r.left+(b.x+b.w/2)*r.width/VW,r.top+(b.y+b.h/2)*r.height/VH];});
        if(prof.hasTouch) await page.touchscreen.tap(...pos); else await page.mouse.click(...pos);
        await page.locator('#legend[open]').waitFor();
        await page.locator('#legend-items').click();await page.waitForFunction(()=>Array.from(document.querySelectorAll('#legend-list img')).every(i=>i.naturalWidth>0));
        assert.strictEqual(await page.locator('#legend-list article').count(),6);
        await page.keyboard.press('p');
        if(origin==='pause') await page.keyboard.press('Escape'); else await page.locator('#legend-close').click();
        assert.strictEqual(await page.locator('#legend[open]').count(),0);
        assert.ok(await page.evaluate(origin=>origin==='pause'?state==='play'&&paused:state==='menu'&&menuPage==='main',origin));
        if(origin==='pause') await page.evaluate(()=>{toMenu();render();});
      }
      // 真实点击主菜单「功名簿 · 成就」按钮
      const btn = await page.evaluate(() => {
        const b = uiButtons.find(x => x.w === 180 && x.h === 24) || uiButtons[0];
        const r = document.getElementById('game').getBoundingClientRect();
        return { sx: r.left + (b.x + b.w / 2) * r.width / VW, sy: r.top + (b.y + b.h / 2) * r.height / VH };
      });
      await page.mouse.click(btn.sx, btn.sy);
      await page.waitForFunction(() => menuPage === 'ach', null, { timeout: 3000 });
      await page.waitForTimeout(120);
      await page.screenshot({ path: path.join(shotDir, prof.name + '_ach_locked.png') });

      // 解锁全部 14 项 -> 金框显示 + 滚到底部截最后一屏
      await page.evaluate(() => {
        for (const id of Object.keys(ACH)) unlockAch(id);
        achToast = null;
      });
      await page.waitForTimeout(150);
      await page.screenshot({ path: path.join(shotDir, prof.name + '_ach_unlocked_top.png') });
      await page.evaluate(() => { achScroll = 999999; });
      await page.waitForTimeout(150);
      const scrollState = await page.evaluate(() => ({ scroll: achScroll, max: achScrollMax }));
      assert.ok(scrollState.max > 0 && Math.abs(scrollState.scroll - scrollState.max) < 1, '功名簿滚动量应被夹到最大值');
      await page.screenshot({ path: path.join(shotDir, prof.name + '_ach_unlocked_bottom.png') });

      // 键盘/触摸真实开局与跳跃冒烟：startLevel(0) -> 剧情两翻 -> 空格起跳跑 1.5s
      await page.evaluate(() => { startLevel(0); });
      await page.keyboard.press('Space');   // storyPage 0->1
      await page.waitForTimeout(100);
      await page.keyboard.press('Space');   // storyPage 1->play
      await page.waitForFunction(() => state === 'play', null, { timeout: 3000 });
      await page.keyboard.down('Space');
      await page.waitForTimeout(120);
      await page.keyboard.up('Space');
      await page.waitForTimeout(1200);
      const playState = await page.evaluate(() => ({ state, playerY: player.y, onGround: player.onGround }));
      assert.ok(playState.state === 'play' || playState.state === 'gameover', '开局流程正常进入 play/gameover');
      // v1.4.2 起素材清单全部为仓库实有文件（杨廷和只用两张立绘、yin 纯代码占位）：严格零 404
      assert.deepStrictEqual(badUrls, [], '不允许出现任何资源 404 或请求失败');
      assert.strictEqual(errors.length, 0, '运行期零 JS/控制台报错，实际报错: ' + errors.join(' | '));

      results.push(prof.name + ': OK (ACH=14, 功名簿点击/滚动正常, ?v=1.5.2 加载, 严格零404/零控制台错误)');
      await ctx.close();
    }

    // 参考页 yang_reference.html 同样引入 game.js：验证零 404、立绘正常绘制
    const rctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const rp = await rctx.newPage();
    const rbad = [], rerr = [];
    rp.on('response', r => { if (r.status() >= 400) rbad.push(r.status() + ' ' + r.url()); });
    rp.on('pageerror', e => rerr.push(e.message));
    rp.on('console', m => { if (m.type() === 'error') rerr.push(m.text()); });
    await rp.goto('http://127.0.0.1:' + port + '/yang_reference.html', { waitUntil: 'networkidle' });
    await rp.waitForTimeout(500);
    const rinfo = await rp.evaluate(() => ({ loaded: Sprites.loaded, total: Sprites.total, stand: !!Sprites.map.yang_stand, leaving: !!Sprites.map.yang_leaving, hasOldYang: 'yang' in Sprites.map }));
    assert.deepStrictEqual(rbad, [], '参考页不允许 404');
    assert.deepStrictEqual(rerr, [], '参考页不允许报错');
    assert.strictEqual(rinfo.total, 13, '参考页 Sprites.total 应为 13');
    assert.strictEqual(rinfo.loaded, 13);
    assert.ok(rinfo.stand && rinfo.leaving && !rinfo.hasOldYang);
    await rp.screenshot({ path: path.join(shotDir, 'yang_reference_v142.png'), fullPage: true });
    results.push('yang_reference.html: OK (零404/零报错, 13/13立绘加载, 无旧 yang 键)');
    await rctx.close();
  } finally {
    await browser.close();
    server.close();
  }
  for (const r of results) console.log('  PASS  ' + r);
  console.log('截图目录：' + shotDir);
})().catch(e => { console.error('SMOKE FAILED:', e); process.exit(1); });
