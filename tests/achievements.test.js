'use strict';
/* 《朱厚照出居庸关·逃》功名簿测试套件
 * 运行：node tests/achievements.test.js（零第三方依赖，Node >= 18）
 * 覆盖：v1.4.0 既有 5 项成就 + v1.4.1 新增 9 项成就（数据结构 / 纯函数 / 真实 updatePlay 集成 / 持久化 / strict 与渲染冒烟）
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const GAME_PATH = path.join(__dirname, '..', 'game.js');
const CODE = fs.readFileSync(GAME_PATH, 'utf8');

let passed = 0;
const failures = [];
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log('  PASS  ' + name);
  } catch (e) {
    failures.push({ name, err: e });
    console.error('  FAIL  ' + name + '\n        ' + (e && e.stack ? e.stack.split('\n').slice(0, 4).join('\n        ') : e));
  }
}

function makeCtx2d() {
  const target = {
    measureText: function (t) { return { width: String(t).length * 9 }; },
    createLinearGradient: function () { return { addColorStop: function () {} }; },
    createRadialGradient: function () { return { addColorStop: function () {} }; },
    getImageData: function () { return { data: new Uint8ClampedArray(4) }; }
  };
  return new Proxy(target, {
    get: function (o, k) {
      if (k in o) return o[k];
      return function () {};
    },
    set: function (o, k, v) { o[k] = v; return true; }
  });
}

function makeStorage(seed) {
  const data = Object.assign({}, seed || {});
  return {
    data: data,
    getItem: function (k) { return Object.prototype.hasOwnProperty.call(data, k) ? data[k] : null; },
    setItem: function (k, v) { data[k] = String(v); },
    removeItem: function (k) { delete data[k]; },
    clear: function () { for (const k of Object.keys(data)) delete data[k]; }
  };
}

function loadGame(storage) {
  const store = storage || makeStorage();
  const ctx2d = makeCtx2d();
  const listeners = {};
  const canvas = {
    style: {},
    width: 960,
    height: 540,
    getContext: function () { return ctx2d; },
    addEventListener: function (type, fn) { (listeners['canvas:' + type] = listeners['canvas:' + type] || []).push(fn); },
    getBoundingClientRect: function () { return { left: 0, top: 0, width: canvas.style.width ? parseFloat(canvas.style.width) : 960, height: canvas.style.height ? parseFloat(canvas.style.height) : 540 }; }
  };
  const imageSrcs = [];
  const sandbox = {
    console: console,
    Math: Math,
    Date: Date,
    JSON: JSON,
    setTimeout: setTimeout,
    clearTimeout: clearTimeout,
    requestAnimationFrame: function () { return 1; },  // 不自动驱动帧，由测试显式调用 updatePlay
    Image: function () {
      const self = this;
      this.width = 64; this.height = 64;
      Object.defineProperty(this, 'src', {
        set: function (v) { self._src = v; imageSrcs.push(String(v)); if (self.onload) setTimeout(function () { self.onload(); }, 0); },
        get: function () { return self._src; }
      });
    },
    navigator: { userAgent: 'node-test' },
    location: { href: 'http://localhost/', search: '' },
    localStorage: store,
    document: {
      getElementById: function () { return canvas; },
      createElement: function () { return { style: {}, getContext: function () { return ctx2d; }, addEventListener: function () {} }; },
      addEventListener: function () {},
      body: { style: {} }
    }
  };
  sandbox.__imageSrcs = imageSrcs;
  sandbox.window = sandbox;
  sandbox.innerWidth = 960;
  sandbox.innerHeight = 540;
  sandbox.devicePixelRatio = 1;
  sandbox.globalThis = sandbox;
  sandbox.addEventListener = function (type, fn) { (listeners['win:' + type] = listeners['win:' + type] || []).push(fn); };
  sandbox.removeEventListener = function () {};
  sandbox.performance = { now: function () { return Date.now(); } };
  vm.createContext(sandbox);
  const hook = `
;globalThis.__T = {
  ACH, ACH_KEY, LEVELS, OBST_DEF, PLAT, QJ, PX_PER_LI, FEEL, PLAYER_X, PLAYER_W, PLAYER_H, GRAVITY, JUMP_V,
  unlockAch, feirenCheck, xuanfuReached, yangheReached, yingzhouReached,
  shanshenWindowOk, achJumpCheck, zqCrashChainIds, wuzongchuQualified,
  startLevel, startEndless, resetRun, jump, updatePlay, render, toMenu, pickupSeal, spawnSeal,
  Sprites: Sprites, drawSealItem: drawSealItem, drawYang: drawYang, imageSrcs: __imageSrcs, ctx2d: ctx,
  getState: function () {
    return { state, mode, levelIndex, achUnlocked, achToast, achRun, player, obstacles, items, platforms,
      companion, transformT, speed, dist, outro, paused, menuPage, yang, projectiles, gate };
  },
  set: function (patch) {
    if ('state' in patch) state = patch.state;
    if ('mode' in patch) mode = patch.mode;
    if ('levelIndex' in patch) levelIndex = patch.levelIndex;
    if ('achUnlocked' in patch) achUnlocked = patch.achUnlocked;
    if ('achToast' in patch) achToast = patch.achToast;
    if ('player' in patch) player = patch.player;
    if ('obstacles' in patch) obstacles = patch.obstacles;
    if ('items' in patch) items = patch.items;
    if ('platforms' in patch) platforms = patch.platforms;
    if ('companion' in patch) companion = patch.companion;
    if ('transformT' in patch) transformT = patch.transformT;
    if ('speed' in patch) speed = patch.speed;
    if ('dist' in patch) dist = patch.dist;
    if ('outro' in patch) outro = patch.outro;
    if ('spawnT' in patch) spawnT = patch.spawnT;
    if ('sealT' in patch) sealT = patch.sealT;
    if ('menuPage' in patch) menuPage = patch.menuPage;
    if ('yang' in patch) yang = patch.yang;
    if ('projectiles' in patch) projectiles = patch.projectiles;
    if ('gate' in patch) gate = patch.gate;
  }
};`;
  vm.runInContext(CODE + '\n' + hook, sandbox, { filename: 'game.js' });
  return { T: sandbox.__T, store: store, sandbox: sandbox };
}

/* 干净开局助手：startLevel 后进 play 态，并冻结自然刷怪与剧情印（测试只摆自己构造的障碍） */
function beginLevel(g, idx) {
  const { T } = g;
  T.startLevel(idx);
  const lv = T.LEVELS[idx];
  T.set({ state: 'play', obstacles: [], items: [], platforms: [], transformT: 0, outro: false });
  freezeSpawns(T);
  return lv;
}
function freezeSpawns(T) {
  T.set({ spawnT: 999, sealT: 999 });
}
function mkObst(type, x, extra) {
  const o = { type: type, x: x, t: 0, dead: false, chasing: false, chaseT: 0, cool: 0 };
  if (type === 'qianjin') { o.phase = 3; o.pt = 0.5; }  // 贴地封死相位，碰撞盒覆盖地面
  return Object.assign(o, extra || {});
}
function mkComp() {
  return { following: true, x: 20, y: 160, vy: 0, onGround: true, animT: 0 };
}
function step(T, n, dt) {
  const d = dt || (1 / 60);
  for (let i = 0; i < n; i++) {
    freezeSpawns(T);
    T.updatePlay(d);
  }
}

console.log('=== A. 数据结构、strict 与纯函数判定 ===');

test('A1 ACH 共 14 项（原 5 + 新 9），字段齐全且长度适配竖屏两行卡片', () => {
  const { T } = loadGame();
  const ids = Object.keys(T.ACH);
  assert.strictEqual(ids.length, 14);
  const expected = ['weiwu', 'feiren', 'xuanfu', 'yanghe', 'yingzhou',
    'shanshen', 'duobuqi', 'dali', 'niudun', 'meikai', 'maozi', 'dasi', 'qinzhan', 'wuzongchu'];
  for (const id of expected) assert.ok(T.ACH[id], '缺少成就 ' + id);
  for (const id of ids) {
    const a = T.ACH[id];
    assert.strictEqual(typeof a.name, 'string');
    assert.strictEqual(typeof a.short, 'string');
    assert.strictEqual(typeof a.desc, 'string');
    assert.ok(a.name.length <= 8, id + ' name 超长: ' + a.name.length);
    assert.ok(a.desc.length <= 40, id + ' desc 超长（竖屏两行/横屏五行的安全上限为40字）: ' + a.desc.length);
  }
  for (const id of ['shanshen', 'duobuqi', 'dali', 'niudun', 'meikai', 'maozi', 'dasi', 'qinzhan', 'wuzongchu']) {
    assert.ok(T.ACH[id].desc.length <= 30, id + ' 新增卡片 desc 建议 ≤30 字: ' + T.ACH[id].desc.length);
  }
});

test('A2 新增代码无裸变量赋值（for 循环必须显式 let/const），符合 use strict 铁律', () => {
  const diffLines = CODE.split('\n').filter(l => l.includes('v1.4.1') || /achRun|achJumpCheck|shanshenWindowOk|zqCrashChainIds|wuzongchuQualified|bestShan|zqIds/.test(l));
  for (const line of diffLines) {
    const codePart = line.replace(/\/\/.*$/, '').replace(/\/\*[\s\S]*?\*\//g, '');
    const badFor = codePart.match(/for\s*\(\s*(?!let\b|const\b|var\b)[A-Za-z_$][\w$]*\s*=/);
    assert.ok(!badFor, 'for 循环裸变量: ' + line);
    // 新代码不允许给未声明的全局临时变量赋值
    assert.ok(!/\b(ajr|tag|ct|wasCoyote)\s*=[^=]/.test(codePart) || /\b(const|let|var)\s+(ajr|tag|ct|wasCoyote)\b/.test(codePart), '疑似未声明赋值: ' + line);
  }
});

test('A3 shanshenWindowOk 时间窗边界精确（0.06–0.16s 接触余程）', () => {
  const { T } = loadGame();
  const spd = 300;
  assert.strictEqual(T.shanshenWindowOk(0.05 * spd - 6 - 0.5, spd), false);
  assert.strictEqual(T.shanshenWindowOk(0.06 * spd - 6, spd), true);
  assert.strictEqual(T.shanshenWindowOk(0.16 * spd - 6, spd), true);
  assert.strictEqual(T.shanshenWindowOk(0.16 * spd - 6 + 0.5, spd), false);
  assert.strictEqual(T.shanshenWindowOk(-1, spd), false);
  assert.strictEqual(T.shanshenWindowOk(10, 0), false);
});

test('A4 物理数值复核：窗口内起跳跨 dt 与速度均可净空侍卫，过早起跳则不被打标', () => {
  const { T } = loadGame();
  // 纯物理积分：模拟从起跳（o.x = 100 + gap）到侍卫右缘越过玩家碰撞盒左缘（o.x+23 <= 75），
  // 每次重叠要求脚底净升 H >= 36（满跳长按 hold=999ms；碰撞盒顶 G-41，玩家脚底盒 G-H-5 => H >= 36）
  for (const dt of [1 / 60, 0.033]) {
    for (const spd of [212.5, 250, 300, 410, 520]) {
      for (const holdMs of [50, 100, 999]) {
        // 0.06..0.16s 全区间按 5ms 步长扫描（整数毫秒防浮点累加漂移）
        for (let k = 60; k <= 160; k += 5) {
          const ct = k / 1000;
          const gap = ct * spd - 6;
          assert.ok(T.shanshenWindowOk(gap, spd), '窗口内 gap 判定须为 true');
          let H = 0, vy = -820, cut = false, rel = false, ox = 100 + gap, t = 0, overl = false;
          while (t < 2) {
            if (!rel && t * 1000 >= holdMs - 1e-9) { if (vy < -300) cut = true; rel = true; }
            if (cut && vy < -300) { vy += (-300 - vy) * Math.min(1, dt * 14); if (vy >= -300) vy = -300; }
            vy += 2400 * dt; H -= vy * dt; if (H < 0) H = 0;
            ox -= spd * dt;
            if (ox + 3 < 97 && ox + 23 > 75) { overl = true; assert.ok(H >= 36 - 1e-6, '重叠时净空不足 dt=' + dt + ' spd=' + spd + ' hold=' + holdMs + ' ct=' + ct.toFixed(3) + ' H=' + H.toFixed(1)); }
            if (overl && ox + 23 <= 75) break;
            t += dt;
          }
        }
      }
    }
  }
  // 真实 jump() 标记行为：窗口内打标，过早（ct=0.4s）不打标，变身中不打标
  let g = loadGame(); g.T.startLevel(0); g.T.set({ state: 'play', obstacles: [], transformT: 0 });
  const spd = 250; g.T.set({ speed: spd });
  const mkAt = (ct) => mkObst('shiwei', 100 + spd * ct - 6);
  let a = mkAt(0.10);
  g.T.set({ obstacles: [a] }); g.T.jump();
  assert.strictEqual(a.achShan, true, '窗口内起跳应打 achShan 标');

  g = loadGame(); g.T.startLevel(0); g.T.set({ state: 'play', obstacles: [], transformT: 0, speed: spd });
  let b = mkAt(0.40);
  g.T.set({ obstacles: [b] }); g.T.jump();
  assert.ok(!b.achShan, '过早起跳不应打 achShan 标');

  g = loadGame(); g.T.startLevel(0); g.T.set({ state: 'play', obstacles: [], transformT: 2, speed: spd });
  let c = mkAt(0.10);
  g.T.set({ obstacles: [c] }); g.T.jump();
  assert.ok(!c.achShan, '变身中起跳不应打 achShan 标');
});

function g0() { return loadGame(); }

test('A5 zqCrashChainIds 与 wuzongchuQualified 纯函数正确', () => {
  const { T } = loadGame();
  assert.deepStrictEqual(Array.from(T.zqCrashChainIds(0)), []);
  assert.deepStrictEqual(Array.from(T.zqCrashChainIds(1)), []);
  assert.deepStrictEqual(Array.from(T.zqCrashChainIds(2)), ['meikai']);
  assert.deepStrictEqual(Array.from(T.zqCrashChainIds(3)), ['meikai', 'maozi']);
  assert.deepStrictEqual(Array.from(T.zqCrashChainIds(4)), ['meikai', 'maozi', 'dasi']);
  assert.deepStrictEqual(Array.from(T.zqCrashChainIds(7)), ['meikai', 'maozi', 'dasi']);
  assert.strictEqual(T.wuzongchuQualified(6, { following: true }), true);
  assert.strictEqual(T.wuzongchuQualified(5, { following: true }), false);
  assert.strictEqual(T.wuzongchuQualified(7, { following: true }), false);
  assert.strictEqual(T.wuzongchuQualified(6, null), false);
  assert.strictEqual(T.wuzongchuQualified(6, { following: false }), false);
});

test('A6 achJumpCheck 纯状态机：过身才发奖，落地/站台/变身/护驾撞死/追击/甩尾全部拦截', () => {
  const { T } = loadGame();
  const air = { onGround: false, support: null };
  const ground = { onGround: true, support: null };
  const plat = { onGround: true, support: { x: 50, w: 200 } };
  // 干净越过
  let o = { type: 'shiwei', x: 70, achShan: true, achAir: false, achClean: true };
  assert.strictEqual(T.achJumpCheck(o, air, 0), null);           // 重叠中
  o.x = 20;                                                       // o.x + 26 = 46 < 72 已过身
  assert.strictEqual(T.achJumpCheck(o, ground, 0), 'shanshen');
  assert.strictEqual(o.achShan, false, '发奖后标记须复位');
  // 重叠期落地跑过 -> 不算
  o = { type: 'shiwei', x: 70, achShan: true, achAir: false, achClean: true };
  T.achJumpCheck(o, ground, 0); o.x = 20;
  assert.strictEqual(T.achJumpCheck(o, ground, 0), null);
  // 踩高台从头顶经过 -> 不算
  o = { type: 'shiwei', x: 70, achShan: true, achAir: false, achClean: true };
  T.achJumpCheck(o, plat, 0); o.x = 20;
  assert.strictEqual(T.achJumpCheck(o, air, 0), null);
  // 中途变身 -> 作废
  o = { type: 'shiwei', x: 70, achShan: true, achAir: true, achClean: true };
  assert.strictEqual(T.achJumpCheck(o, air, 2.0), null);
  o.x = 20;
  assert.strictEqual(T.achJumpCheck(o, air, 0), null);
  // 护驾挡刀撞死（o.dead=true）-> 作废
  o = { type: 'shiwei', x: 40, dead: true, achShan: true, achAir: true, achClean: true };
  assert.strictEqual(T.achJumpCheck(o, air, 0), null);

  // 惹不起躲不起
  o = { type: 'zhangqin', x: 70, achSkip: true, achAir: false, achClean: true };
  T.achJumpCheck(o, air, 0); o.x = 20;
  assert.strictEqual(T.achJumpCheck(o, air, 0), 'duobuqi');
  o = { type: 'zhangqin', x: 70, achSkip: true, achAir: true, achClean: true, chasing: true };
  assert.strictEqual(T.achJumpCheck(o, air, 0), null);
  o = { type: 'zhangqin', x: 70, achSkip: true, achAir: true, achClean: true, shaken: true };
  assert.strictEqual(T.achJumpCheck(o, air, 0), null);
  o = { type: 'zhangqin', x: 40, dead: true, achSkip: true, achAir: true, achClean: true };
  assert.strictEqual(T.achJumpCheck(o, air, 0), null);
});

console.log('=== B. 真实 updatePlay 集成：9 项新成就触发与反例 ===');

test('B1 闪身步：幕1窗口内起跳干净越过侍卫解锁；同距跳起后护驾代挡则不解锁', () => {
  const g = loadGame(), { T } = g;
  beginLevel(g, 0);
  T.set({ speed: 250 });
  const spd = T.getState().speed;
  const o = mkObst('shiwei', 100 + spd * 0.11 - 6);
  T.set({ obstacles: [o] });
  T.jump();
  for (let i = 0; i < 90 && T.getState().state === 'play'; i++) { freezeSpawns(T); T.updatePlay(1 / 60); }
  const st = T.getState();
  assert.strictEqual(st.state, 'play', '干净跳过不应死亡');
  assert.strictEqual(st.achUnlocked.shanshen, 1, '闪身步应解锁');

  // 反例：正常窗口内跳但中途被谷大用挡刀消耗护驾撞掉该侍卫 -> o.dead 作废
  const g2 = loadGame(), T2 = g2.T;
  beginLevel(g2, 0);
  T2.set({ companion: mkComp(), obstacles: [mkObst('shiwei', 100 + T2.getState().speed * 0.11 - 6)] });
  T2.jump();
  // 玩家卡在落地时撞侍卫（不截跳，先撑一会儿等落地撞上）：直接把侍卫挪到地面并将玩家压回地面模拟护驾挡刀
  T2.set({ player: Object.assign({}, T2.getState().player, { y: 224 - T.PLAYER_H, onGround: true, vy: 0 }) });
  step(T2, 30);
  const st2 = T2.getState();
  assert.strictEqual(st2.companion, null, '护驾应当已挡刀消耗');
  assert.ok(!st2.achUnlocked.shanshen, '靠护驾挡刀清掉侍卫不得闪身步');
});

test('B2 惹不起躲不起：跳过巡逻张钦不触发追击解锁；碰出追击或护驾拦下不解锁', () => {
  const g = loadGame(), { T } = g;
  beginLevel(g, 3);   // 幕4
  step(T, 1);         // 先跑 1 帧让 updatePlay 算出真实关卡速度（resetRun 里 speed 初值为 0）
  const spd = T.getState().speed;
  const o = mkObst('zhangqin', 100 + spd * 0.12 - 6);
  T.set({ obstacles: [o] });
  T.jump();
  let sawChase = false;
  for (let i = 0; i < 90 && T.getState().state === 'play'; i++) {
    freezeSpawns(T); T.updatePlay(1 / 60);
    const cur = T.getState().obstacles.find(x => x.type === 'zhangqin');
    if (cur && cur.chasing) sawChase = true;
  }
  assert.strictEqual(T.getState().state, 'play');
  assert.strictEqual(sawChase, false, '全程未触发追击');
  assert.strictEqual(T.getState().achUnlocked.duobuqi, 1, '惹不起躲不起应解锁');

  // 反例1：直接撞上进入追击（0.9s 宽限内没死）-> 不解锁
  const g2 = loadGame(), T2 = g2.T;
  beginLevel(g2, 3);
  T2.set({ obstacles: [mkObst('zhangqin', T2.PLAYER_X)] });
  step(T2, 2);
  assert.strictEqual(T2.getState().obstacles[0].chasing, true, '撞巡逻张钦应进入追击而非死亡');
  step(T2, 90);
  assert.ok(!T2.getState().achUnlocked.duobuqi, '触发过追击不解锁');

  // 反例2：起跳已打 achSkip 标，但随后落回地面由谷大用拦杀张钦（o.dead=true）-> 不解锁
  const g3 = loadGame(), T3 = g3.T;
  beginLevel(g3, 3);
  step(T3, 1);
  T3.set({ obstacles: [mkObst('zhangqin', 94)], companion: mkComp() });
  T3.jump();
  assert.strictEqual(T3.getState().obstacles[0].achSkip, true, '前置：已成功打上 achSkip 标');
  T3.set({ player: Object.assign({}, T3.getState().player, { y: 224 - T3.PLAYER_H, vy: 0 }) });
  step(T3, 40);
  assert.strictEqual(T3.getState().companion, null, '护驾应当拦下张钦并消耗');
  assert.ok(!T3.getState().achUnlocked.duobuqi, '护驾拦杀张钦不解锁');
});

test('B3 大力出奇迹：变身撞碎千斤闸解锁；从升起的闸洞跑过不解锁；非变身不触发', () => {
  const g = loadGame(), { T } = g;
  beginLevel(g, 3);
  T.set({ transformT: 3, obstacles: [mkObst('qianjin', T.PLAYER_X, { phase: 3, pt: 0.5 })] });
  step(T, 2);
  assert.strictEqual(T.getState().state, 'play');
  assert.strictEqual(T.getState().achUnlocked.dali, 1, '变身撞闸应解锁大力出奇迹');

  // 反例1：闸升起（净空150px）未变身跑过 -> 不解锁
  const g2 = loadGame(), T2 = g2.T;
  beginLevel(g2, 3);
  T2.set({ transformT: 0, obstacles: [mkObst('qianjin', T2.PLAYER_X, { phase: 1, pt: 0.1 })] });
  step(T2, 30);
  assert.strictEqual(T2.getState().state, 'play');
  assert.ok(!T2.getState().achUnlocked.dali, '跑过升起闸洞不得大力出奇迹');
});

test('B4 牛顿棺材板：走下高台土狼窗口内起跳落地解锁；地面跳/超时不解锁', () => {
  const g = loadGame(), { T } = g;
  T.startEndless();
  T.set({ state: 'play', dist: 4000, obstacles: [], items: [] });
  // 把游戏原生高台放到玩家脚下
  const p = { x: T.PLAYER_X - 60, w: 180, rel: -70, seal: false };
  const pl = T.getState().player;
  T.set({
    platforms: [p],
    player: Object.assign({}, pl, { y: 224 + p.rel - T.PLAYER_H, vy: 0, onGround: true, support: p, coyote: T.FEEL.coyote })
  });
  step(T, 2);
  // 台缘越过玩家（平台左缘 + 宽度不足以覆盖玩家右缘）→ 失去支撑踩空
  p.x = T.PLAYER_X - p.w - 25;
  step(T, 1);
  let st = T.getState();
  assert.strictEqual(st.player.onGround, false, '走下高台后应离地');
  assert.ok(st.player.coyote > 0, '踩空后土狼窗口仍在');
  T.jump();   // 土狼跳！
  assert.strictEqual(T.getState().achRun.coyoteJump, true, '土狼起跳须置 coyoteJump');
  T.set({ platforms: [] });   // 清掉高台避免再落回台上（落回台上也算落地，这里直接落地面更明确）
  for (let i = 0; i < 120 && !T.getState().player.onGround; i++) step(T, 1);
  assert.strictEqual(T.getState().achUnlocked.niudun, 1, '土狼跳安全落地后应解锁牛顿棺材板');

  // 反例1：平地普通跳 -> 不解锁
  const g2 = loadGame(), T2 = g2.T;
  T2.startEndless();
  T2.set({ state: 'play', obstacles: [], items: [], platforms: [] });
  T2.jump();
  for (let i = 0; i < 120 && !T2.getState().player.onGround; i++) step(T2, 1);
  assert.ok(!T2.getState().achUnlocked.niudun, '平地普通跳不解锁');

  // 反例2：走下高台超过 90ms 土狼耗尽，空中点按只进跳跃缓冲，落地自动跳不算土狼跳 -> 不解锁
  const g3 = loadGame(), T3 = g3.T;
  T3.startEndless();
  T3.set({ state: 'play', dist: 4000, obstacles: [], items: [], platforms: [] });
  const p3 = { x: T3.PLAYER_X - 60, w: 180, rel: -70 };
  const pl3 = T3.getState().player;
  T3.set({ platforms: [p3], player: Object.assign({}, pl3, { y: 224 + p3.rel - T3.PLAYER_H, vy: 0, onGround: true, support: p3, coyote: T3.FEEL.coyote }) });
  step(T3, 2);
  p3.x = T3.PLAYER_X - p3.w - 25;
  step(T3, 7);   // 7帧 ≈116ms > 90ms，coyote 耗尽
  assert.strictEqual(T3.getState().player.coyote <= 0, true, '超时后土狼窗口应耗尽');
  T3.jump();     // 写入 jumpBuf，不立即起跳
  assert.strictEqual(T3.getState().achRun.coyoteJump, false, '土狼耗尽后点按不得标记土狼跳');
  for (let i = 0; i < 120 && !T3.getState().player.onGround; i++) step(T3, 1);
  assert.ok(!T3.getState().achUnlocked.niudun, '超时缓冲落地跳不解锁牛顿棺材板');
});

test('B5 梅开二度/帽子戏法/大四喜：同局 2→3→4 递进、横幅逐次不互盖、跨局清零', () => {
  const g = loadGame(), { T } = g;
  beginLevel(g, 7);   // 第八幕：无千斤闸环境
  const spawnCrashPair = () => {
    const px = T.PLAYER_X + 170;   // 离玩家 170px 外，绝不波及玩家
    T.set({ obstacles: [mkObst('zhangqin', px, { chasing: true, cool: 0, chaseT: 1 }), mkObst('shiwei', px)] });
    step(T, 1);
    assert.ok(!T.getState().obstacles.some(o => o.type === 'zhangqin'), '追击张钦应撞晕退场');
  };
  spawnCrashPair();
  let u = T.getState().achUnlocked;
  assert.ok(!u.meikai && !u.maozi && !u.dasi, '第1次撞晕不解锁连撞成就');

  spawnCrashPair();
  u = T.getState().achUnlocked;
  assert.strictEqual(u.meikai, 1);
  assert.ok(!u.maozi && !u.dasi, '第2次只解锁梅开二度');
  assert.strictEqual(T.getState().achToast.id, 'meikai');

  spawnCrashPair();
  u = T.getState().achUnlocked;
  assert.strictEqual(u.maozi, 1);
  assert.ok(!u.dasi, '第3次不解锁大四喜');
  assert.strictEqual(T.getState().achToast.id, 'maozi');

  spawnCrashPair();
  u = T.getState().achUnlocked;
  assert.strictEqual(u.dasi, 1);
  assert.strictEqual(T.getState().achToast.id, 'dasi');

  // 跨局重开清零
  beginLevel(g, 7);
  assert.strictEqual(T.getState().achRun.zqCrash, 0, '重开后单局计数必须清零');
  spawnCrashPair();
  assert.strictEqual(T.getState().achRun.zqCrash, 1, '重开新局撞1次只计1');
});

test('B6 引怪撞晕链隔离：变身撞张钦、护驾挡追击张钦均不计入 2/3/4 连撞', () => {
  // 变身撞巡逻张钦 -> 不计
  let g = loadGame(), T = g.T;
  beginLevel(g, 7);
  T.set({ transformT: 3, obstacles: [mkObst('zhangqin', T.PLAYER_X, { chasing: true })] });
  // 追击中的张钦在变身更新段会先 shaken，但即便同帧接触，也不走 1661 追击互撞分支
  step(T, 3);
  assert.strictEqual(T.getState().achRun.zqCrash, 0, '变身接触张钦不计引怪撞晕');

  // 追击张钦追上玩家，由谷大用护驾替挡（o.dead = true 在护驾分支）-> 不计 zqCrash
  g = loadGame(); T = g.T;
  beginLevel(g, 7);
  T.set({ companion: mkComp(), obstacles: [mkObst('zhangqin', T.PLAYER_X, { chasing: true, cool: 0 })] });
  step(T, 3);
  assert.strictEqual(T.getState().companion, null, '护驾应当挡下追击张钦');
  assert.strictEqual(T.getState().achRun.zqCrash, 0, '护驾挡刀死张钦不计引怪撞晕');
  assert.ok(!T.getState().achUnlocked.meikai);
});

test('B7 亲斩一人：只认变身撞非张钦障碍；先撞张钦不算；首撞闸同框双解且横幅留给大力出奇迹', () => {
  const g = loadGame(), { T } = g;
  beginLevel(g, 3);
  T.set({ transformT: 4, obstacles: [mkObst('zhangqin', T.PLAYER_X)] });
  step(T, 2);
  assert.ok(!T.getState().achUnlocked.qinzhan, '变身撞张钦不算亲斩');
  assert.strictEqual(T.getState().achRun.transformSmash, 0);
  T.set({ obstacles: [mkObst('shiwei', T.PLAYER_X)] });
  step(T, 2);
  assert.strictEqual(T.getState().achUnlocked.qinzhan, 1, '随后撞碎侍卫应解锁亲斩一人');
  assert.strictEqual(T.getState().achUnlocked.dali || 0, 0);

  // 首撞即千斤闸：两条都入库，横幅为 dali
  const g2 = loadGame(), T2 = g2.T;
  beginLevel(g2, 3);
  T2.set({ transformT: 4, obstacles: [mkObst('qianjin', T2.PLAYER_X, { phase: 3, pt: 0.5 })] });
  step(T2, 2);
  assert.strictEqual(T2.getState().achUnlocked.qinzhan, 1);
  assert.strictEqual(T2.getState().achUnlocked.dali, 1);
  assert.strictEqual(T2.getState().achToast.id, 'dali');
});

test('B8 无纵出者：第七幕护驾未消耗通关解锁；非七幕/无护驾/护驾中途挡刀消耗均不解锁', () => {
  // 正例：第七幕（index 6）带护驾通关
  let g = loadGame(), T = g.T;
  const lv = beginLevel(g, 6);
  T.set({ dist: lv.length - 5, companion: mkComp(), obstacles: [], items: [] });
  step(T, 10);
  assert.strictEqual(T.getState().outro, true, '应已进入第七幕过关演出');
  assert.strictEqual(T.getState().achUnlocked.wuzongchu, 1, '第七幕护驾未消耗通关应解锁无纵出者');

  // 反例1：第六幕（index 5）带护驾通关不解锁
  g = loadGame(); T = g.T;
  const lv6 = beginLevel(g, 5);
  T.set({ dist: lv6.length - 5, companion: mkComp(), obstacles: [], items: [] });
  step(T, 10);
  assert.strictEqual(T.getState().outro, true);
  assert.ok(!T.getState().achUnlocked.wuzongchu);

  // 反例2：第七幕无护驾通关不解锁
  g = loadGame(); T = g.T;
  const lv7 = beginLevel(g, 6);
  T.set({ dist: lv7.length - 5, companion: null, obstacles: [], items: [] });
  step(T, 10);
  assert.strictEqual(T.getState().outro, true);
  assert.ok(!T.getState().achUnlocked.wuzongchu);

  // 反例3：第七幕护驾中途替玩家挡刀消耗（玩家活着但 companion 变 null），最终到终点不解锁
  g = loadGame(); T = g.T;
  const lv7b = beginLevel(g, 6);
  T.set({ dist: 1000, companion: mkComp(), obstacles: [mkObst('shiwei', T.PLAYER_X)] });
  step(T, 3);
  assert.strictEqual(T.getState().companion, null, '护驾应已挡刀消失');
  assert.strictEqual(T.getState().state, 'play', '护驾挡刀玩家不死');
  T.set({ dist: lv7b.length - 5, obstacles: [] });
  step(T, 10);
  assert.strictEqual(T.getState().outro, true);
  assert.ok(!T.getState().achUnlocked.wuzongchu, '护驾中途消耗不得无纵出者');
});

console.log('=== C. 既有成就回归、持久化与渲染冒烟 ===');

test('C1 既有「中国人能飞」与三级里数链不回归', () => {
  const { T } = loadGame();
  assert.strictEqual(T.xuanfuReached(230 * T.PX_PER_LI - 1), false);
  assert.strictEqual(T.xuanfuReached(230 * T.PX_PER_LI), true);
  assert.strictEqual(T.yangheReached(470 * T.PX_PER_LI), true);
  assert.strictEqual(T.yingzhouReached(590 * T.PX_PER_LI), true);
  // feiren 非掉落飞过头顶 -> pass；掉落型全程排除
  const o = { type: 'zouzhe', x: T.PLAYER_X, airCrossed: false };
  T.feirenCheck(o, 224 - 120 - T.PLAYER_H);
  o.x = 10;
  assert.strictEqual(T.feirenCheck(o, 224 - T.PLAYER_H), 'pass');
  const of = { type: 'zouzhe', x: T.PLAYER_X, fall: true, fy: 224 - 120 };
  T.feirenCheck(of, 224 - 120 - T.PLAYER_H);
  of.x = 10;
  assert.strictEqual(T.feirenCheck(of, 224 - T.PLAYER_H), null);
});

test('C2 unlockAch 幂等 + 异步落盘 localStorage + 新沙箱重载恢复 14 项中的新解锁', (done) => {
  // 同步部分测试幂等，异步落盘在下方独立 Promise 测试里跑
  const { T } = loadGame();
  assert.strictEqual(T.unlockAch('shanshen'), true);
  assert.strictEqual(T.unlockAch('shanshen'), false, '重复解锁返回 false 幂等');
  assert.strictEqual(T.unlockAch('not_exist'), false);
});

test('C3 功名簿页面 render() 在横屏/竖屏 14 卡全量解锁下零异常', () => {
  for (const [w, h] of [[1280, 720], [390, 844]]) {
    const g = loadGame();
    g.sandbox.innerWidth = w; g.sandbox.innerHeight = h;
    const all = {};
    for (const id of Object.keys(g.T.ACH)) all[id] = 1;
    g.T.set({ achUnlocked: all, state: 'menu', menuPage: 'ach' });
    g.T.render();
    g.T.set({ menuPage: 'main' });
    g.T.render();
    g.T.startLevel(3); g.T.set({ state: 'play' });
    g.T.updatePlay(1 / 60);
    g.T.render();
  }
});

async function asyncTests() {
  const storage = makeStorage();
  const g1 = loadGame(storage);
  g1.T.unlockAch('dali');
  g1.T.unlockAch('dasi');
  g1.T.unlockAch('feiren');
  await new Promise(r => setTimeout(r, 30));
  const saved = JSON.parse(storage.getItem('ming_escape_ach'));
  assert.strictEqual(saved.dali, 1);
  assert.strictEqual(saved.dasi, 1);
  assert.strictEqual(saved.feiren, 1);
  const g2 = loadGame(storage);
  const u2 = g2.T.getState().achUnlocked;
  assert.strictEqual(u2.dali, 1, '新会话重载后仍保留 dali');
  assert.strictEqual(u2.dasi, 1, '新会话重载后仍保留 dasi');
  assert.strictEqual(u2.feiren, 1);
  console.log('  PASS  C4 localStorage 延迟落盘与新会话恢复（旧 5 项与新 9 项同构共存）');
  passed++;

  // D. v1.4.2 素材加载清理回归（杨廷和两张立绘 + yin 纯代码占位）
  const gd = loadGame(), Td = gd.T;
  await new Promise(r => setTimeout(r, 30));   // 等测试桩 Image 异步 onload 写入 Sprites.map
  test('D1 加载清单：废弃 Yangtinghe.png 与 assets/yin.png 请求，仅加载两张杨廷和正式立绘', () => {
    assert.strictEqual(Td.imageSrcs.length, 13, '应只加载 13 张图片');
    assert.strictEqual(Td.Sprites.total, 13);
    assert.strictEqual(Td.Sprites.loaded, 13);
    assert.ok(!Td.imageSrcs.includes('Yangtinghe.png'), '不得再请求 Yangtinghe.png');
    assert.ok(!Td.imageSrcs.some(s => s.includes('yin.png')), '不得再请求 yin.png');
    assert.ok(Td.imageSrcs.includes('Yangtinghe_stand.png'));
    assert.ok(Td.imageSrcs.includes('Yangtinghe_leaving.png'));
    assert.ok(!('yang' in Td.Sprites.map), 'Sprites.map.yang 不应存在');
    assert.ok(!('yin' in Td.Sprites.map), 'Sprites.map.yin 不应存在');
  });

  test('D2 drawYang 四态固定画两张正式立绘，立绘缺失时仍走代码色块兜底不报错', () => {
    assert.ok(Td.Sprites.map.yang_stand && Td.Sprites.map.yang_leaving, '两张立绘应在 map 中');
    for (const st of [0, 1, 2, 3]) {
      const calls = [];
      const stubG = {
        drawImage: function (img) { calls.push(img); },
        fillRect: function () {},
        fillStyle: ''
      };
      Td.drawYang(100, 224, 1.2, st, stubG);
      assert.strictEqual(calls.length, 1, 'st' + st + ' 应调用一次 drawImage');
      const expectImg = (st === 0 || st === 1) ? Td.Sprites.map.yang_stand : Td.Sprites.map.yang_leaving;
      assert.strictEqual(calls[0], expectImg, 'st' + st + ' 立绘来源不符');
    }
    // 兜底：两张立绘均缺失时走代码色块小人，不抛错、不调 drawImage
    const keepStand = Td.Sprites.map.yang_stand, keepLeave = Td.Sprites.map.yang_leaving;
    Td.Sprites.map.yang_stand = null; Td.Sprites.map.yang_leaving = null;
    for (const st of [0, 1, 2, 3]) {
      let rects = 0, imgs = 0;
      const stubG = { drawImage: function () { imgs++; }, fillRect: function () { rects++; }, fillStyle: '' };
      Td.drawYang(100, 224, 1.2, st, stubG);
      assert.ok(rects > 5 && imgs === 0, 'st' + st + ' 立绘全缺时应走代码兜底小人');
    }
    Td.Sprites.map.yang_stand = keepStand; Td.Sprites.map.yang_leaving = keepLeave;
  });

  test('D3 大将军印 drawSealItem 固定代码绘制：不调用 drawImage，只画占位印章色块', () => {
    let imgs = 0, rects = 0;
    Td.ctx2d.drawImage = function () { imgs++; };
    Td.ctx2d.fillRect = function () { rects++; };
    Td.drawSealItem({ x: 50, y: 100 });
    assert.strictEqual(imgs, 0, 'drawSealItem 不应再 drawImage 外部图');
    assert.ok(rects >= 4, 'drawSealItem 应绘制印章色块');
  });

  const total = passed + failures.length;
  console.log('\n结果：' + passed + '/' + total + ' 通过');
  if (failures.length) process.exit(1);
}

asyncTests().catch(e => { console.error(e); process.exit(1); });
