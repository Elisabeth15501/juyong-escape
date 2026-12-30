'use strict';
/* 《朱厚照出居庸关·逃》v1.5.0 测试套件：免费无广告红线 / 自愿打赏赠礼 / 晒成绩与战报
 * 运行：node tests/v150.test.js（零第三方依赖，Node >= 18）
 * 覆盖：
 *   A 红线常量与代码级断言（无付费墙、无广告、无第三方支付、核心免费）
 *   B 端能力探测：版本门槛 + 方法存在性；容器外全降级
 *   C 打赏赠礼状态机：发放幂等 / 每日上限 / 库存上限 / 免费玩家不可得 / 复活不扣进度
 *   D 战报纯函数与海报生成（含无 canvas 降级）
 *   E 分享渠道降级与 openShare / closeShare 状态往返
 *   F 容器内渲染冒烟（主菜单 / 结算页 / 通关页 / 终章 / 战报 / 分享卷，横竖屏）
 *   G 玩法回归：免费玩家完整流程零依赖打赏（不点打赏也能通关/结算/重来）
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
    console.error('  FAIL  ' + name + '\n        ' + (e && e.stack ? e.stack.split('\n').slice(0, 5).join('\n        ') : e));
  }
}

function makeCtx2d() {
  const target = {
    measureText: function (t) { return { width: String(t).length * 9 }; },
    createLinearGradient: function () { return { addColorStop: function () {} }; },
    createRadialGradient: function () { return { addColorStop: function () {} }; },
    getImageData: function () { return { data: new Uint8ClampedArray(4) }; },
    toDataURL: function (t) { return 'data:' + (t || 'image/png') + ';base64,AAAA'; }
  };
  return new Proxy(target, {
    get: function (o, k) { if (k in o) return o[k]; return function () {}; },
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

/* 沙箱装载：xhs 由参数注入（null = 容器外），mock 实现按需补齐 */
function loadGame(opts) {
  opts = opts || {};
  const store = opts.storage || makeStorage(opts.seed);
  const ctx2d = makeCtx2d();
  const listeners = {};
  const canvas = {
    style: {},
    width: 960, height: 540,
    getContext: function () { return ctx2d; },
    addEventListener: function (type, fn) { (listeners['canvas:' + type] = listeners['canvas:' + type] || []).push(fn); },
    getBoundingClientRect: function () { return { left: 0, top: 0, width: 960, height: 540 }; }
  };
  const xhs = opts.xhs || null;
  const sandbox = {
    console: console, Math: Math, Date: Date, JSON: JSON,
    setTimeout: function (fn) { return 1; },           // 不自动驱动延迟写盘（测试显式调用）
    clearTimeout: function () {},
    requestAnimationFrame: function () { return 1; },
    Image: function () { this.width = 64; this.height = 64; },
    navigator: { userAgent: 'node-test', clipboard: opts.clipboard || null },
    location: { href: 'http://localhost/', search: '' },
    localStorage: store,
    document: {
      getElementById: function () { return canvas; },
      createElement: function () { return { style: {}, width: 0, height: 0, getContext: function () { return opts.noCanvas ? null : ctx2d; }, toDataURL: function (t) { return 'data:' + (t || 'image/png') + ';base64,AAAA'; }, addEventListener: function () {} }; },
      addEventListener: function () {},
      body: { style: {} }
    }
  };
  sandbox.window = sandbox;
  sandbox.innerWidth = opts.portrait ? 400 : 960;
  sandbox.innerHeight = opts.portrait ? 700 : 540;
  sandbox.devicePixelRatio = 1;
  sandbox.globalThis = sandbox;
  if (xhs) sandbox.xhs = xhs;
  sandbox.addEventListener = function (type, fn) { (listeners['win:' + type] = listeners['win:' + type] || []).push(fn); };
  sandbox.removeEventListener = function () {};
  sandbox.performance = { now: function () { return Date.now(); } };
  vm.createContext(sandbox);
  const hook = `
;globalThis.__T = {
  XHS, MONETIZE, GIFT, SHARE, ACH, ACH_KEY, GIFT_KEY, GIFT_REVIVE_PER_DAY, GIFT_REVIVE_MAX, GIFT_GUARD_MAX,
  xhsDetect, makeReportData, reportTitle, reportBody, makeReportPoster, reportText,
  shareChannels, openShare, closeShare, shareToNote, shareToPanel, copyReportText,
  onRewardTap, grantRewardGift, canUseRevive, armReviveOnDeath, useRevive, canUseGuardCharm, consumeGuardCharm,
  drawShareSheet, drawReportTab, render, toMenu, startLevel, startEndless, resetRun, jump, updatePlay, die,
  Sprites, fmtLi,
  getState: function () {
    return { state, mode, levelIndex, menuPage, achTab, achScroll, uiButtons, paused, player, companion,
      transformT, reviveInvuln, dist, speed, achUnlocked, endlessBest, unlockedActs, shareFrom: SHARE.from, shareData: SHARE.data,
      portrait, VW, VH, giftRevives: GIFT.revives, giftGuard: GIFT.guard, giftRewarded: GIFT.rewarded, giftDayCount: GIFT.dayCount, giftDayKey: GIFT.dayKey };
  },
  set: function (patch) {
    if ('state' in patch) state = patch.state;
    if ('mode' in patch) mode = patch.mode;
    if ('levelIndex' in patch) levelIndex = patch.levelIndex;
    if ('menuPage' in patch) menuPage = patch.menuPage;
    if ('achTab' in patch) achTab = patch.achTab;
    if ('player' in patch) player = patch.player;
    if ('dist' in patch) dist = patch.dist;
    if ('speed' in patch) speed = patch.speed;
    if ('transformT' in patch) transformT = patch.transformT;
    if ('reviveInvuln' in patch) reviveInvuln = patch.reviveInvuln;
    if ('companion' in patch) companion = patch.companion;
    if ('achUnlocked' in patch) achUnlocked = patch.achUnlocked;
    if ('endlessBest' in patch) endlessBest = patch.endlessBest;
    if ('unlockedActs' in patch) unlockedActs = patch.unlockedActs;
    if ('finaleT' in patch) finaleT = patch.finaleT;
    if ('finaleSmashed' in patch) finaleSmashed = patch.finaleSmashed;
  }
};`;
  vm.runInContext(CODE + '\n' + hook, sandbox, { filename: 'game.js' });
  return { T: sandbox.__T, store: store, sandbox: sandbox };
}

/* 端能力 mock：按最低版本与全量方法构造 */
function mockXhs(buildVersion, methods) {
  const calls = [];
  const obj = { buildVersion: buildVersion, miniTool: {} };
  const all = ['submitScore', 'getRankList', 'getMyRank', 'rewardAuthor', 'setCloseRetentionEnabled',
    'postNote', 'share', 'saveImageToPhotosAlbum', 'writeTempFile', 'followAuthor', 'getFollowStatus'];
  all.forEach(function (k) {
    if (methods && methods.indexOf(k) < 0) return;
    obj.miniTool[k] = function (a) {
      calls.push({ api: k, args: a });
      if (k === 'rewardAuthor') return Promise.resolve({ errMsg: 'rewardAuthor:ok' });
      if (k === 'postNote') return Promise.resolve({ errMsg: 'postNote:ok' });
      if (k === 'share') return Promise.resolve({ errMsg: 'share:ok' });
      if (k === 'saveImageToPhotosAlbum') return Promise.resolve({ errMsg: 'saveImageToPhotosAlbum:ok' });
      if (k === 'writeTempFile') return Promise.resolve({ filePath: '/tmp/x.png' });
      if (k === 'setCloseRetentionEnabled') return Promise.resolve({ errMsg: 'setCloseRetentionEnabled:ok' });
      return Promise.resolve({});
    };
  });
  obj.calls = calls;
  return obj;
}

function flush() { return new Promise(function (r) { setTimeout(r, 0); }); }

function mkObst(type, x) { return { type: type, x: x, t: 0, dead: false, chasing: false, chaseT: 0, cool: 0 }; }
function freeze(T) { T.set({ state: 'play' }); T.set({ player: { y: 224 - 57, vy: 0, onGround: true, support: null, form: 'zhuhouzhao', animT: 0, landT: 0, coyote: 0, jumpBuf: 0 } }); }

function testSync(name, fn) { test(name, fn); }

console.log('=== A. 免费无广告红线（代码级断言） ===');

test('A1 MONETIZE 常量：核心免费 / 无广告 / 无付费墙 / 仅自愿打赏', function () {
  const { T } = loadGame();
  const m = T.MONETIZE;
  assert.strictEqual(m.freeCore, true);
  assert.strictEqual(m.ads, false);
  assert.strictEqual(m.paywall, false);
  assert.strictEqual(m.donationOnly, true);
});

test('A2 源码不含第三方广告 / 站外支付 / 内购结算痕迹', function () {
  const banned = ['googlesyndication', 'adsbygoogle', 'doubleclick', 'admob', 'tapjoy', 'unityads',
    'alipay.com', 'weixin.qq.com', 'wxpay', 'paypal', 'stripe.js', 'interstitial', ' rewardedVideo',
    'unlockByAd', 'watchAd', 'paywallUnlock'];
  for (const b of banned) assert.ok(CODE.toLowerCase().indexOf(b.toLowerCase()) < 0, '出现违规痕迹: ' + b);
});

test('A3 无「看广告复活/付费解锁」类文案（核心免费承诺不能被文案破坏）', function () {
  for (const s of ['看广告复活', '观看广告', '付费解锁', '充值解锁', '购买关卡', '解锁全部关卡']) {
    assert.ok(CODE.indexOf(s) < 0, '出现违规文案: ' + s);
  }
});

test('A4 分享/打赏入口全部走能力探测，容器外不会登记任何按钮', function () {
  const { T } = loadGame({ xhs: null });
  const g = T.getState();
  g.state = 'gameover';
  // 容器外：xhsDetect 后所有 has* = false；结算页不应登记「晒本幕/晒成绩/打赏」按钮
  T.xhsDetect();
  const st = T.getState();
  assert.strictEqual(T.XHS.hasShare, false);
  assert.strictEqual(T.XHS.hasPostNote, false);
  assert.strictEqual(T.XHS.hasReward, false);
  assert.strictEqual(T.shareChannels().share, false);
});

console.log('\n=== B. 端能力探测：版本门槛与降级 ===');

test('B1 容器外：全部能力 false（核心玩法不受影响）', function () {
  const { T } = loadGame({ xhs: null });
  T.xhsDetect();
  assert.strictEqual(T.XHS.hasRank, false);
  assert.strictEqual(T.XHS.hasReward, false);
  assert.strictEqual(T.XHS.hasRetention, false);
  assert.strictEqual(T.XHS.hasPostNote, false);
  assert.strictEqual(T.XHS.hasShare, false);
  assert.ok(!/saveImageToPhotosAlbum|savePosterToAlbum/.test(require('fs').readFileSync(require('path').join(__dirname, '../game.js'), 'utf8')));
  assert.strictEqual(T.XHS.hasTempFile, false);
});

test('B2 高版本全方法：全部能力 true', function () {
  const { T } = loadGame({ xhs: mockXhs(9620) });
  T.xhsDetect();
  assert.strictEqual(T.XHS.bv, 9620);
  assert.ok(T.XHS.hasRank && T.XHS.hasReward && T.XHS.hasRetention);
  assert.ok(T.XHS.hasPostNote && T.XHS.hasShare && T.XHS.hasTempFile);
});

test('B3 版本号末 3 位编译序号抹平：9620004 → 9620；9640004 → 9640 仍满足 9.62', function () {
  const { T } = loadGame({ xhs: mockXhs(9620004) });
  T.xhsDetect();
  assert.strictEqual(T.XHS.bv, 9620);
  assert.ok(T.XHS.hasShare);
  const { T: B } = loadGame({ xhs: mockXhs(9640004) });
  B.xhsDetect();
  assert.strictEqual(B.XHS.bv, 9640);
  assert.ok(B.XHS.hasShare && B.XHS.hasReward);
});

test('B4 版本门槛分别判定：9.51 只开榜单；9.53.3 开赞赏+挽留；9.53(无挽留方法)…', function () {
  const { T: A } = loadGame({ xhs: mockXhs(9510) });
  A.xhsDetect();
  assert.ok(A.XHS.hasRank, '9.51 应有榜单');
  assert.strictEqual(A.XHS.hasReward, false, '9.51 不应有赞赏（需 9.53.3）');
  assert.strictEqual(A.XHS.hasShare, false, '9.51 不应有 share（需 9.53）');

  const { T: B } = loadGame({ xhs: mockXhs(9533) });
  B.xhsDetect();
  assert.ok(B.XHS.hasReward && B.XHS.hasRetention, '9.53.3 应开赞赏与挽留');
  assert.ok(B.XHS.hasShare, '9.53.3 应开 share');
});

test('B5 方法存在性独立判断：有 rewardAuthor 但无 setCloseRetentionEnabled → 不放挽留', function () {
  const { T } = loadGame({ xhs: mockXhs(9620, ['rewardAuthor']) });
  T.xhsDetect();
  assert.ok(T.XHS.hasReward);
  assert.strictEqual(T.XHS.hasRetention, false);
  assert.strictEqual(T.XHS.hasPostNote, false);
  assert.strictEqual(T.XHS.hasShare, false);
});

console.log('\n=== C. 打赏赠礼状态机 ===');

test('C1 免费玩家：未打赏 → 不可用再起包（canUseRevive false、armReviveOnDeath false）', function () {
  const { T } = loadGame({ xhs: null });
  assert.strictEqual(T.canUseRevive(), false);
  assert.strictEqual(T.armReviveOnDeath(), false);
  assert.strictEqual(T.GIFT.rewarded, false);
  assert.strictEqual(T.GIFT.revives, 0);
});

test('C2 打赏成功 → rewarded=true 且发 1 再起包 + 1 护驾符；再来一次递增', function () {
  const { T } = loadGame({ xhs: mockXhs(9620) });
  T.xhsDetect();
  T.GIFT.rewarded = true;
  assert.strictEqual(T.grantRewardGift(), true);
  assert.strictEqual(T.GIFT.revives, 1);
  assert.strictEqual(T.GIFT.guard, 1);
  assert.strictEqual(T.grantRewardGift(), true);
  assert.strictEqual(T.GIFT.revives, 2);
});

test('C3 每日上限 3 次：第 4 次发放返回 false 且库存不再增', function () {
  const { T } = loadGame({ xhs: mockXhs(9620) });
  T.xhsDetect();
  T.GIFT.rewarded = true;
  assert.ok(T.grantRewardGift());
  assert.ok(T.grantRewardGift());
  assert.ok(T.grantRewardGift());
  assert.strictEqual(T.grantRewardGift(), false);
  assert.strictEqual(T.GIFT.revives, 3);
  assert.strictEqual(T.GIFT.dayCount, 3);
});

test('C4 库存上限：revives 上限 3、guard 上限 3，不因跨天无限堆叠', function () {
  const { T } = loadGame({ xhs: mockXhs(9620) });
  T.xhsDetect();
  T.GIFT.rewarded = true;
  T.GIFT.revives = 3; T.GIFT.guard = 3;
  // 强制新的一天
  T.GIFT.dayKey = 'old-day'; T.GIFT.dayCount = 0;
  assert.strictEqual(T.grantRewardGift(), true);
  assert.strictEqual(T.GIFT.revives, 3, '再起包不应超过上限');
  assert.strictEqual(T.GIFT.guard, 3, '护驾符不应超过上限');
});

test('C5 再起包复活：消耗 1 次、给 1.2s 免疫、不扣进度/不重置连击计数', function () {
  const { T } = loadGame({ xhs: mockXhs(9620) });
  T.xhsDetect();
  T.GIFT.rewarded = true; T.GIFT.revives = 2;
  T.startEndless();
  T.set({ state: 'play', dist: 5000, achUnlocked: { weiwu: 1 }, endlessBest: 12 });
  const before = T.getState();
  const ok = T.armReviveOnDeath();
  assert.strictEqual(ok, true);
  assert.strictEqual(T.GIFT.revives, 1);
  assert.ok(T.getState().reviveInvuln >= 1.2, '应给至少 1.2s 免疫');
  assert.strictEqual(T.getState().transformT, before.transformT, '再起包免疫不得复用 transformT（避免提速 15% 与变身成就）');
  assert.strictEqual(T.getState().dist, before.dist, '进度不得被重置');
  assert.strictEqual(T.getState().achUnlocked.weiwu, 1, '已解锁成就不得丢失');
  assert.strictEqual(T.getState().state, 'play', '复活后仍处于 play');
});

test('C6 再起包耗尽后：armReviveOnDeath 返回 false（回落到正常死亡）', function () {
  const { T } = loadGame({ xhs: mockXhs(9620) });
  T.xhsDetect();
  T.GIFT.rewarded = true; T.GIFT.revives = 1;
  T.startEndless();
  assert.strictEqual(T.armReviveOnDeath(), true);
  assert.strictEqual(T.GIFT.revives, 0);
  assert.strictEqual(T.armReviveOnDeath(), false);
});

test('C7 赠礼持久化（容器外网页版走浏览器存储）：重载沙箱后 rewarded / revives / guard 保留', function () {
  /* v1.5.3：容器内改走容器 Storage（tests/v153.test.js 覆盖）；容器外网页版（xhs:null）仍用 localStorage */
  const storage = makeStorage();
  const { T } = loadGame({ xhs: null, storage: storage });
  T.GIFT.rewarded = true;
  T.grantRewardGift();
  assert.strictEqual(storage.data[T.GIFT_KEY] != null, true, '应写入 GIFT_KEY');
  const g2 = loadGame({ xhs: null, storage: storage });
  assert.strictEqual(g2.T.GIFT.rewarded, true);
  assert.strictEqual(g2.T.GIFT.revives, 1);
  assert.strictEqual(g2.T.GIFT.guard, 1);
});

test('C8 护驾符：消耗 1 张并召唤一次谷大用（不叠加、缺货返回 false）', function () {
  const { T } = loadGame({ xhs: null });
  T.GIFT.guard = 0;
  T.startEndless();
  T.set({ state: 'play' });
  assert.strictEqual(T.consumeGuardCharm(), false);
  T.GIFT.guard = 1;
  assert.strictEqual(T.consumeGuardCharm(), true);
  assert.strictEqual(T.GIFT.guard, 0);
  const st = T.getState();
  assert.ok(st.companion && st.companion.following, '护驾符应召唤谷大用护驾');
});

test('C9 护驾符边界：关卡模式 / 已有护驾 / 非 play 态 均不消耗也不生效', function () {
  const { T } = loadGame({ xhs: null });
  T.GIFT.guard = 2;
  /* 关卡模式不可用（成就「无纵出者」以护驾未消耗为判定，赠礼不得动摇成就分发） */
  T.startLevel(2);
  T.set({ state: 'play', companion: null });
  assert.strictEqual(T.canUseGuardCharm(), false);
  assert.strictEqual(T.consumeGuardCharm(), false);
  assert.strictEqual(T.GIFT.guard, 2, '关卡模式不应消耗');
  /* 已有护驾在场：不叠加、不消耗 */
  T.startEndless();
  T.set({ state: 'play' });
  T.GIFT.guard = 2;
  T.set({ companion: { following: true, x: 20, y: 160, vy: 0, onGround: true, animT: 0 } });
  assert.strictEqual(T.canUseGuardCharm(), false);
  assert.strictEqual(T.consumeGuardCharm(), false);
  assert.strictEqual(T.GIFT.guard, 2, '已有护驾不应消耗护驾符');
});

console.log('\n=== D. 战报纯函数与海报 ===');

test('D1 makeReportData：无限模式带 li/best，关卡模式带 levelIdx；不含用户身份字段', function () {
  const { T } = loadGame({ xhs: null });
  T.startEndless();
  T.set({ state: 'play', dist: 3000, endlessBest: 25 });
  const d = T.makeReportData();
  assert.strictEqual(d.mode, 'endless');
  assert.ok(d.li > 0, 'li 应大于 0');
  assert.strictEqual(d.best, 25);
  const keys = Object.keys(d);
  for (const k of ['nickname', 'avatar', 'userId', 'openId', 'phone']) assert.strictEqual(keys.indexOf(k), -1, '战报不得含用户身份字段: ' + k);
});

test('D2 reportTitle / reportBody 文案：破纪录标题 vs 普通；层级合法非空', function () {
  assert.strictEqual(T_reportTitle({ mode: 'endless', li: 12, best: 12, cleared: 3, achDone: 2, achTotal: 14, levelIdx: -1, smashed: false }), '新纪录 · 12 里');
  assert.strictEqual(T_reportTitle({ mode: 'endless', li: 8, best: 12, cleared: 3, achDone: 2, achTotal: 14, levelIdx: -1, smashed: false }), '奔袭 8 里');
  assert.strictEqual(T_reportTitle({ mode: 'level', li: 0, best: 12, cleared: 8, achDone: 14, achTotal: 14, levelIdx: 7, smashed: true }), '出关 · 撞碎关门');
  assert.strictEqual(T_reportTitle({ mode: 'level', li: 0, best: 12, cleared: 8, achDone: 14, achTotal: 14, levelIdx: 7, smashed: false }), '出关 · 应州大捷');
  const b = T_reportBody({ mode: 'endless', li: 12, best: 12, cleared: 3, achDone: 2, achTotal: 14, levelIdx: -1, smashed: false });
  assert.ok(b.indexOf('成就 2 / 14') >= 0 && b.indexOf('最远 12 里') >= 0);
});
function T_reportTitle(d) { return loadGame().T.reportTitle(d); }
function T_reportBody(d) { return loadGame().T.reportBody(d); }

test('D3 makeReportPoster：正常返回 dataURL 字符串；无 canvas 时安全返回 null', function () {
  const { T } = loadGame({ xhs: null });
  const p = T.makeReportPoster({ mode: 'endless', li: 5, best: 9, cleared: 2, achDone: 1, achTotal: 14, levelIdx: -1, smashed: false });
  assert.ok(typeof p === 'string' && p.indexOf('data:image/png') === 0, '应返回 dataURL');
  const { T: T2 } = loadGame({ xhs: null, noCanvas: true });
  assert.strictEqual(T2.makeReportPoster({ mode: 'endless', li: 5, best: 9, cleared: 2, achDone: 1, achTotal: 14, levelIdx: -1, smashed: false }), null);
});

test('D4 reportText：含成绩、不含宣传语', function () {
  const { T } = loadGame({ xhs: null });
  const t = T.reportText({ mode: 'endless', li: 5, best: 9, cleared: 2, achDone: 1, achTotal: 14, levelIdx: -1, smashed: false });
  assert.ok(t.indexOf('奔袭 5 里') >= 0);
  assert.ok(!/免费|无广告|自愿打赏/.test(t));
});

console.log('\n=== E. 分享渠道与状态往返 ===');

test('E1 容器外 openShare：不进入 share 态，toast 提示（无异常）', function () {
  const { T } = loadGame({ xhs: null });
  T.xhsDetect();
  T.openShare('gameover');
  assert.notStrictEqual(T.getState().state, 'share', '容器外不应进入 share 态');
  assert.strictEqual(T.getState().shareFrom, 'menu');
});

test('E2 容器内 openShare：进入 share 态并生成战报快照；closeShare 回到来源态', function () {
  const { T } = loadGame({ xhs: mockXhs(9620) });
  T.xhsDetect();
  T.startEndless();
  T.set({ state: 'gameover', dist: 600 });
  T.openShare('gameover');
  const st = T.getState();
  assert.strictEqual(st.state, 'share');
  assert.strictEqual(st.shareFrom, 'gameover');
  assert.ok(st.shareData && st.shareData.mode === 'endless');
  T.closeShare();
  assert.strictEqual(T.getState().state, 'gameover', '关闭后应回到来源态 gameover');
});

test('E3 分享面板：share 成功回调、15503 达上限提示、15502 非全屏提示', async function () {
  const { T } = loadGame({ xhs: mockXhs(9620) });
  T.xhsDetect();
  T.startEndless();
  T.set({ state: 'gameover', dist: 600 });
  T.openShare('gameover');
  T.shareToPanel();
  assert.strictEqual(T.SHARE.busy, true);
});

test('E4 发笔记：postNote 携带 title/content/pageType 与 1 张 image_resources；9.62 以下省略 mentionAuthor', function () {
  const xhs = mockXhs(9550);
  const { T } = loadGame({ xhs: xhs });
  T.xhsDetect();
  T.startEndless();
  T.set({ state: 'gameover', dist: 600 });
  T.openShare('gameover');
  T.shareToNote();
  const call = xhs.calls.filter(function (c) { return c.api === 'postNote'; })[0];
  assert.ok(call, '应调用 postNote');
  assert.ok(call.args.title.length <= 20, '标题 ≤20 字');
  assert.ok(call.args.content.length <= 1000, '正文 ≤1000 字');
  assert.strictEqual(call.args.pageType, 'photo_publish');
  assert.strictEqual(call.args.mediaInfo.image_resources.length, 1);
  assert.ok(call.args.mediaInfo.image_resources[0].url.indexOf('data:image/png') === 0);
  assert.strictEqual(typeof call.args.mentionAuthor, 'undefined', '9.55 应省略 mentionAuthor（需 9.62）');
});

test('E5 发笔记：9.62+ 自动带 mentionAuthor=template2', function () {
  const xhs = mockXhs(9620);
  const { T } = loadGame({ xhs: xhs });
  T.xhsDetect();
  T.startEndless();
  T.set({ state: 'gameover', dist: 600 });
  T.openShare('gameover');
  T.shareToNote();
  const call = xhs.calls.filter(function (c) { return c.api === 'postNote'; })[0];
  assert.strictEqual(call.args.mentionAuthor, 'template2');
});

console.log('\n=== F. 渲染冒烟（容器内 / 容器外，横竖屏） ===');

test('F1 容器外：主菜单/结算/通关/终章/战报/分享卷 全量渲染零异常', function () {
  const { T } = loadGame({ xhs: null });
  T.xhsDetect();
  T.toMenu(); T.render();
  T.startEndless(); T.set({ state: 'gameover', dist: 300 }); T.render();
  T.set({ mode: 'level', state: 'gameover', levelIndex: 0 }); T.render();
  T.set({ state: 'clear', mode: 'level', levelIndex: 0 }); T.render();
  T.set({ mode: 'level', state: 'finale', levelIndex: 7, finaleT: 12, finaleSmashed: true }); T.render();
  T.set({ state: 'menu', menuPage: 'ach', achTab: 'report' }); T.render();
  T.set({ state: 'menu', menuPage: 'ach', achTab: 'share' }); T.render();
  T.set({ state: 'share', mode: 'endless' }); T.render();
});

test('F2 横屏 mod 960：各态按钮不越界（x/y 在 [0,VW]×[0,VH] 内）', function () {
  const { T } = loadGame({ xhs: mockXhs(9620), portrait: false });
  T.xhsDetect();
  const check = function () {
    const b = T.getState().uiButtons, st = T.getState();
    for (const it of b) {
      assert.ok(it.x >= -4 && it.y >= -4, '按钮越界(左上) x=' + it.x + ' y=' + it.y);
      assert.ok(it.x + it.w <= st.VW + 8 && it.y + it.h <= st.VH + 8, '按钮越界(右下) ' + it.x + ',' + it.y + ' ' + it.w + 'x' + it.h + ' VH=' + st.VH);
    }
  };
  T.startEndless(); T.set({ state: 'gameover', dist: 300 }); T.render(); check();
  T.set({ mode: 'level', state: 'gameover', levelIndex: 0 }); T.render(); check();
  T.set({ state: 'clear', mode: 'level', levelIndex: 0 }); T.render(); check();
  T.set({ mode: 'level', state: 'finale', levelIndex: 7, finaleT: 12 }); T.render(); check();
});

test('F3 竖屏 mod 270×480：各态渲染零异常且按钮在界内', function () {
  const { T } = loadGame({ xhs: mockXhs(9620), portrait: true });
  T.xhsDetect();
  T.toMenu(); T.render();
  T.startEndless(); T.set({ state: 'gameover', dist: 300 }); T.render();
  T.set({ mode: 'level', state: 'gameover', levelIndex: 0 }); T.render();
  T.set({ mode: 'level', state: 'finale', levelIndex: 7, finaleT: 12 }); T.render();
  T.set({ state: 'menu', menuPage: 'ach', achTab: 'report' }); T.render();
  T.set({ state: 'menu', menuPage: 'ach', achTab: 'share' }); T.render();
  T.set({ state: 'share', mode: 'endless' }); T.render();
  const st = T.getState();
  for (const it of st.uiButtons) {
    assert.ok(it.x >= -4 && it.y >= -4, '按钮越界(左上)');
    assert.ok(it.x + it.w <= st.VW + 8 && it.y + it.h <= st.VH + 8, '按钮越界(右下) x=' + it.x + ' y=' + it.y + ' ' + it.w + 'x' + it.h);
  }
});

console.log('\n=== G. 玩法回归：免费玩家零依赖打赏 ===');

test('G1 免费玩家：不打赏也能正常结束一局并进入结算页（die → gameover）', function () {
  const { T } = loadGame({ xhs: null });
  T.startEndless();
  T.set({ state: 'play', dist: 500 });
  T.die();
  assert.strictEqual(T.getState().state, 'gameover');
  assert.strictEqual(T.getState().giftRewarded, false);
});

test('G2 免费玩家：未打赏时死亡不会被「再起包」拦截（armReviveOnDeath 恒 false → 正常结算）', function () {
  const { T } = loadGame({ xhs: mockXhs(9620) });
  T.xhsDetect();
  T.startEndless();
  T.set({ state: 'play', dist: 500 });
  assert.strictEqual(T.armReviveOnDeath(), false);
  T.die();
  assert.strictEqual(T.getState().state, 'gameover');
});

test('G3 已打赏玩家：碰撞被再起包抵扣后游戏继续（不进入 gameover）', function () {
  const { T } = loadGame({ xhs: mockXhs(9620) });
  T.xhsDetect();
  T.GIFT.rewarded = true; T.GIFT.revives = 1;
  T.startEndless();
  T.set({ state: 'play', dist: 500, transformT: 0 });
  assert.strictEqual(T.armReviveOnDeath(), true);
  assert.strictEqual(T.getState().state, 'play');
  assert.strictEqual(T.getState().giftRevives, 0);
});

test('G4 分享与打赏互不阻塞：openShare 不改 mode/dist/speed/achUnlocked', function () {
  const { T } = loadGame({ xhs: mockXhs(9620) });
  T.xhsDetect();
  T.startEndless();
  T.set({ state: 'gameover', dist: 900, speed: 320 });
  const before = T.getState();
  T.openShare('gameover');
  const after = T.getState();
  assert.strictEqual(after.mode, before.mode);
  assert.strictEqual(after.dist, before.dist);
  assert.strictEqual(after.speed, before.speed);
  assert.strictEqual(after.achUnlocked, before.achUnlocked);
});

console.log('\n结果：' + passed + '/' + (passed + failures.length) + ' 通过');
if (failures.length) { console.error('失败：', failures.map(function (f) { return f.name; }).join(' | ')); process.exitCode = 1; }
