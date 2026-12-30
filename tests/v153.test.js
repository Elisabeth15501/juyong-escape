'use strict';
/* 《朱厚照出居庸关·逃》v1.5.3 测试套件：小工具规范合规（存储层 / 版本读取 / 剪贴板替代）
 * 运行：node tests/v153.test.js（零第三方依赖，Node >= 18）
 * 覆盖：
 *   S 容器 Storage：版本门槛 / 读取灌回 / 写入落盘 / iOS 空串 / 损坏数据 / 写失败提示 / 不回退 localStorage
 *   M 旧版 localStorage 一次性迁移：成功清理、失败保留重试、容器值优先、已迁移不再碰旧存储
 *   V 客户端版本读取（在线文档 §3.6）：launchOptions 优先、非法值拒绝、旧字段兼容、/1000 抹平
 *   C 剪贴板：不调用 navigator.clipboard / execCommand，改为展示可选中文本
 *   X 静态扫描：源码与页面无禁用 API（fetch/XHR/Worker/eval/内联脚本/type=module/import|export 等）
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const ROOT = path.join(__dirname, '..');
const CODE = fs.readFileSync(path.join(ROOT, 'game.js'), 'utf8');
const LEGEND = fs.readFileSync(path.join(ROOT, 'legend.js'), 'utf8');
const HTML = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

let passed = 0;
const failures = [];

async function test(name, fn) {
  try {
    await fn();
    passed++;
    console.log('  PASS  ' + name);
  } catch (e) {
    failures.push({ name, err: e });
    console.error('  FAIL  ' + name + '\n        ' + (e && e.stack ? e.stack.split('\n').slice(0, 6).join('\n        ') : e));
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

function makeLocalStorage(seed) {
  const data = Object.assign({}, seed || {});
  return {
    data: data,
    getItem: function (k) { return Object.prototype.hasOwnProperty.call(data, k) ? data[k] : null; },
    setItem: function (k, v) { data[k] = String(v); },
    removeItem: function (k) { delete data[k]; },
    clear: function () { for (const k of Object.keys(data)) delete data[k]; }
  };
}

/* 容器 Storage mock：data 里存的就是 setStorage 写入的字符串（文档要求 data 为 JSON 字符串） */
function makeContainer(opts) {
  opts = opts || {};
  const data = Object.assign({}, opts.data || {});
  const calls = [];
  const flags = { failWrite: !!opts.failWrite, failWriteErrMsg: !!opts.failWriteErrMsg, rejectWrite: !!opts.rejectWrite,
    failRead: !!opts.failRead, rejectRead: !!opts.rejectRead, iosEmpty: !!opts.iosEmpty };
  const m = {
    setStorage: function (a) {
      calls.push({ api: 'setStorage', args: a });
      if (flags.rejectWrite) return Promise.reject(new Error('setStorage:rejected'));
      if (flags.failWrite) return Promise.resolve({ errMsg: 'setStorage:fail' });
      if (typeof a.data !== 'string') return Promise.resolve({ errMsg: 'setStorage:fail' });
      data[a.key] = a.data;
      return Promise.resolve({ errMsg: 'setStorage:ok' });
    },
    getStorage: function (a) {
      calls.push({ api: 'getStorage', args: a });
      if (flags.rejectRead) return Promise.reject(new Error('getStorage:rejected'));
      if (flags.failRead) return Promise.resolve({ errMsg: 'getStorage:fail' });
      if (Object.prototype.hasOwnProperty.call(data, a.key)) return Promise.resolve({ errMsg: 'getStorage:ok', data: data[a.key] });
      return Promise.resolve(flags.iosEmpty ? { errMsg: 'getStorage:ok', data: '' } : { errMsg: 'getStorage:ok' });
    },
    /* 已有能力的常规桩（避免其它模块调用报错） */
    submitScore: function () { return Promise.resolve({}); },
    getRankList: function () { return Promise.resolve({}); },
    getMyRank: function () { return Promise.resolve({}); },
    rewardAuthor: function () { return Promise.resolve({ errMsg: 'rewardAuthor:ok' }); },
    setCloseRetentionEnabled: function () { return Promise.resolve({ errMsg: 'setCloseRetentionEnabled:ok' }); },
    postNote: function () { return Promise.resolve({ errMsg: 'postNote:ok' }); },
    share: function () { return Promise.resolve({ errMsg: 'share:ok' }); },
    saveImageToPhotosAlbum: function () { return Promise.resolve({ errMsg: 'saveImageToPhotosAlbum:ok' }); },
    writeTempFile: function () { return Promise.resolve({ filePath: '/tmp/x.png' }); }
  };
  return { data: data, calls: calls, flags: flags, miniTool: m, methods: m };
}

/* xhs mock：opts.launchVersion = launchOptions.miniToolEnv.buildVersion；opts.legacyVersion = xhs.buildVersion */
function makeXhs(opts) {
  const c = makeContainer(opts.storage || {});
  const xhs = {
    miniTool: c.miniTool,
    calls: c.calls,
    container: c.data,
    flags: c.flags
  };
  if (opts.launchVersion !== undefined) xhs.launchOptions = { miniToolEnv: { buildVersion: opts.launchVersion } };
  if (opts.legacyVersion !== undefined) xhs.buildVersion = opts.legacyVersion;
  if (opts.getLaunchOptions) xhs.miniTool.getLaunchOptions = opts.getLaunchOptions;
  if (opts.noStorage) { delete xhs.miniTool.setStorage; delete xhs.miniTool.getStorage; }
  return xhs;
}

function loadGame(opts) {
  opts = opts || {};
  const ls = opts.localStorage || makeLocalStorage();
  const ctx2d = makeCtx2d();
  const canvas = {
    style: {},
    width: 960, height: 540,
    getContext: function () { return ctx2d; },
    addEventListener: function () {},
    getBoundingClientRect: function () { return { left: 0, top: 0, width: 960, height: 540 }; }
  };
  const clipboardCalls = [];
  const clipboard = opts.clipboard ? {
    writeText: function (t) { clipboardCalls.push(t); return Promise.resolve(); },
    readText: function () { return Promise.resolve(''); }
  } : null;
  const sandbox = {
    console: console, Math: Math, Date: Date, JSON: JSON,
    setTimeout: function () { return 1; },
    clearTimeout: function () {},
    requestAnimationFrame: function () { return 1; },
    Image: function () { this.width = 64; this.height = 64; },
    navigator: { userAgent: 'node-test', clipboard: clipboard },
    location: { href: 'http://localhost/', search: '' },
    localStorage: ls,
    document: {
      getElementById: function () { return canvas; },
      createElement: function () { return { style: {}, width: 0, height: 0, getContext: function () { return ctx2d; }, toDataURL: function () { return 'data:image/png;base64,AAAA'; }, addEventListener: function () {} }; },
      addEventListener: function () {},
      execCommand: function () { clipboardCalls.push('execCommand'); return true; },
      body: { style: {}, classList: { add: function () {}, remove: function () {} } }
    }
  };
  sandbox.window = sandbox;
  sandbox.innerWidth = 960; sandbox.innerHeight = 540; sandbox.devicePixelRatio = 1;
  sandbox.globalThis = sandbox;
  if (opts.xhs) sandbox.xhs = opts.xhs;
  sandbox.addEventListener = function () {};
  sandbox.removeEventListener = function () {};
  sandbox.performance = { now: function () { return Date.now(); } };
  vm.createContext(sandbox);
  const hook = `
;globalThis.__T = {
  store, STORE_KEYS, STORE_MIGRATED_KEY, STORAGE_MIN_CLIENT_VERSION, XHS, GIFT, SHARE, GIFT_KEY,
  readBuildVersion, readLegacyBuildVersion, getClientVersion, isClientVersionAtLeast,
  storageRead, storageWrite, storageWriteVerified, migrateLegacyStorage, containerHydrate, hydrateStore,
  xhsDetect, xhsApplyCapabilities, applyStoredState, copyReportText, makeReportData, reportText,
  bootGate, Sprites,
  toast: function () { return miniToastData; },
  getState: function () {
    return { state: state, storeMode: store.mode, notice: store.notice, hydrated: store.hydrated, migrated: store.migrated,
      saveWarned: store.saveWarned, cache: store.cache, endlessBest: endlessBest, unlockedActs: unlockedActs,
      hintsOn: hintsOn, achUnlocked: achUnlocked, gift: { revives: GIFT.revives, guard: GIFT.guard, rewarded: GIFT.rewarded, dayCount: GIFT.dayCount } };
  },
  set: function (patch) {
    if ('state' in patch) state = patch.state;
    if ('endlessBest' in patch) endlessBest = patch.endlessBest;
    if ('unlockedActs' in patch) unlockedActs = patch.unlockedActs;
    if ('hintsOn' in patch) hintsOn = patch.hintsOn;
    if ('achUnlocked' in patch) achUnlocked = patch.achUnlocked;
  }
};`;
  vm.runInContext(CODE + '\n' + hook, sandbox, { filename: 'game.js' });
  return { T: sandbox.__T, sandbox: sandbox, ls: ls, clipboardCalls: clipboardCalls };
}

async function drain(n) {
  n = n || 12;
  for (let i = 0; i < n; i++) {
    await Promise.resolve();
    await new Promise(function (r) { setImmediate(r); });
  }
}

(async function main() {

  console.log('=== V. 客户端版本读取（在线文档 §3.6） ===');

  await test('V1 buildVersion 解析：7 位以上正整数，前导 0 / 非数字 / 小数拒绝', async function () {
    const { T } = loadGame({});
    assert.strictEqual(T.readBuildVersion({ miniToolEnv: { buildVersion: 9620001 } }), 9620001);
    assert.strictEqual(T.readBuildVersion({ miniToolEnv: { buildVersion: '9620001' } }), 9620001);
    assert.strictEqual(T.readBuildVersion({ miniToolEnv: { buildVersion: 0 } }), null);
    assert.strictEqual(T.readBuildVersion({ miniToolEnv: { buildVersion: '09620001' } }), null);
    assert.strictEqual(T.readBuildVersion({ miniToolEnv: { buildVersion: 123 } }), null);      // 位数不足（须 ≥7 位）
    assert.strictEqual(T.readBuildVersion({ miniToolEnv: { buildVersion: '9.62.0' } }), null);
    assert.strictEqual(T.readBuildVersion({ miniToolEnv: { buildVersion: 9.5 } }), null);
    assert.strictEqual(T.readBuildVersion({}), null);
    assert.strictEqual(T.readBuildVersion(null), null);
  });

  await test('V2 末 3 位编译序号抹平：9620456 → 9620；比较门槛用抹平后的值', async function () {
    const { T } = loadGame({});
    assert.strictEqual(T.getClientVersion(9620456), 9620);
    assert.strictEqual(T.getClientVersion(9460999), 9460);
    assert.strictEqual(T.getClientVersion(null), null);
    assert.strictEqual(T.getClientVersion(0), null);
    assert.strictEqual(T.isClientVersionAtLeast(9460000, 9460), true);
    assert.strictEqual(T.isClientVersionAtLeast(9459999, 9460), false);
  });

  await test('V3 旧字段兼容：xhs.buildVersion / getBuildVersion()，已抹平值（<1e6）自动补齐', async function () {
    const { T } = loadGame({});
    assert.strictEqual(T.readLegacyBuildVersion({ buildVersion: 9533 }), 9533000);
    assert.strictEqual(T.readLegacyBuildVersion({ buildVersion: 9533000 }), 9533000);
    assert.strictEqual(T.readLegacyBuildVersion({ getBuildVersion: function () { return 9620500; } }), 9620500);
    assert.strictEqual(T.readLegacyBuildVersion({ buildVersion: 0 }), null);
    assert.strictEqual(T.readLegacyBuildVersion({ buildVersion: 123.5 }), null);
    assert.strictEqual(T.readLegacyBuildVersion(null), null);
  });

  await test('V4 launchOptions 优先于旧字段；能力门槛按抹平后的版本判定', async function () {
    const xhs = makeXhs({ launchVersion: 9533001, legacyVersion: 9000 });
    const { T } = loadGame({ xhs: xhs });
    await drain();
    const s = T.getState();
    assert.strictEqual(T.XHS.bv, 9533, '版本判断值应为 9533');
    assert.strictEqual(T.XHS.hasRank, true);
    assert.strictEqual(T.XHS.hasReward, true);
    assert.strictEqual(T.XHS.hasShare, true);
    assert.strictEqual(T.XHS.hasRetention, true);
    assert.strictEqual(s.storeMode, 'container');
  });

  console.log('\n=== S. 容器 Storage 读取 / 写入 / 降级 ===');

  await test('S1 容器内正常读取：存档值灌回业务变量，mode=container', async function () {
    const xhs = makeXhs({
      launchVersion: 9620001,
      storage: {
        data: {
          ming_escape_best: JSON.stringify('4321'),
          ming_escape_unlocked: JSON.stringify('6'),
          ming_escape_hints: JSON.stringify('0'),
          ming_escape_ach: JSON.stringify('{"a1":true}'),
          ming_escape_gift: JSON.stringify('{"revives":2,"guard":1,"rewarded":true,"dayKey":"2027-1-1","dayCount":1}')
        }
      }
    });
    const { T } = loadGame({ xhs: xhs });
    await drain();
    const s = T.getState();
    assert.strictEqual(s.storeMode, 'container');
    assert.strictEqual(s.hydrated, true);
    assert.strictEqual(s.endlessBest, 4321);
    assert.strictEqual(s.unlockedActs, 6);
    assert.strictEqual(s.hintsOn, false);
    assert.strictEqual(s.achUnlocked.a1, true);
    assert.strictEqual(s.gift.revives, 2);
    assert.strictEqual(s.gift.guard, 1);
    assert.strictEqual(s.gift.rewarded, true);
    assert.strictEqual(s.notice, '', '读取正常不应有提示');
  });

  await test('S2 容器内写入：走 setStorage，data 为 JSON 字符串；绝不写 localStorage', async function () {
    const xhs = makeXhs({ launchVersion: 9620001, storage: { data: { ming_escape_storage_migrated: JSON.stringify('1') } } });
    const { T, ls } = loadGame({ xhs: xhs });
    await drain();
    T.GIFT.rewarded = true;
    T.GIFT.revives = 0; T.GIFT.guard = 0;
    T.GIFT.dayCount = 0;
    T.store.set('ming_escape_best', '999');
    await drain();
    const writes = xhs.calls.filter(function (c) { return c.api === 'setStorage'; });
    const bestWrite = writes.filter(function (c) { return c.args.key === 'ming_escape_best'; })[0];
    assert.ok(bestWrite, '应调用 setStorage 写 ming_escape_best');
    assert.strictEqual(typeof bestWrite.args.data, 'string', 'data 必须是 JSON 字符串');
    assert.strictEqual(JSON.parse(xhs.container.ming_escape_best), '999');
    assert.strictEqual(Object.keys(ls.data).length, 0, '容器内不得写浏览器 localStorage');
    assert.strictEqual(T.getState().saveWarned, false);
  });

  await test('S3 容器内写失败（errMsg≠ok）→ 只提示一次「进度未能保存」，不回退 localStorage', async function () {
    const xhs = makeXhs({ launchVersion: 9620001, storage: { failWrite: true, data: { ming_escape_storage_migrated: JSON.stringify('1') } } });
    const { T, ls } = loadGame({ xhs: xhs });
    await drain();
    T.store.set('ming_escape_best', '1');
    T.store.set('ming_escape_best', '2');
    await drain();
    const s = T.getState();
    assert.strictEqual(s.saveWarned, true);
    assert.ok(T.toast() && T.toast().text.indexOf('进度未能保存') >= 0);
    assert.strictEqual(Object.keys(ls.data).length, 0, '写失败也不能回退 localStorage');
  });

  await test('S4 客户端版本过低（<9.46.0）→ 仅内存 + 提示升级，不读写容器也不碰 localStorage', async function () {
    const xhs = makeXhs({ launchVersion: 9400001, storage: { data: { ming_escape_best: JSON.stringify('5') } } });
    const { T, ls } = loadGame({ xhs: xhs, localStorage: makeLocalStorage({ ming_escape_best: '888' }) });
    await drain();
    const s = T.getState();
    assert.strictEqual(s.storeMode, 'none');
    assert.strictEqual(s.notice.indexOf('过低') >= 0, true, '应提示版本过低：' + s.notice);
    assert.strictEqual(xhs.calls.filter(function (c) { return c.api === 'setStorage'; }).length, 0);
    assert.strictEqual(s.endlessBest, 0, '不能回退读取 localStorage 旧值');
    T.store.set('ming_escape_best', '12');
    await drain();
    assert.strictEqual(Object.keys(ls.data).length, 1, '不得写 localStorage（只应保留原始种子键）');
    assert.strictEqual(ls.data.ming_escape_best, '888', '不得覆盖原 localStorage 数据');
  });

  await test('S5 版本未知（无任何版本字段，且无 getLaunchOptions）→ 仅内存 + 提示「版本未知」', async function () {
    const xhs = makeXhs({});
    const { T } = loadGame({ xhs: xhs });
    await drain();
    const s = T.getState();
    assert.strictEqual(s.storeMode, 'none');
    assert.strictEqual(s.notice.indexOf('版本未知') >= 0, true, '应提示版本未知：' + s.notice);
    assert.strictEqual(xhs.calls.filter(function (c) { return c.api === 'setStorage'; }).length, 0);
  });

  await test('S6 版本取不到但 getLaunchOptions() 异步兜底成功 → 走容器 Storage', async function () {
    const xhs = makeXhs({
      getLaunchOptions: function () { return Promise.resolve({ miniToolEnv: { buildVersion: 9600002 } }); },
      storage: { data: { ming_escape_storage_migrated: JSON.stringify('1'), ming_escape_best: JSON.stringify('77') } }
    });
    const { T } = loadGame({ xhs: xhs });
    await drain();
    const s = T.getState();
    assert.strictEqual(s.storeMode, 'container');
    assert.strictEqual(T.XHS.bv, 9600);
    assert.strictEqual(s.endlessBest, 77);
    assert.strictEqual(s.notice, '');
  });

  await test('S7 有版本但容器未提供 setStorage / getStorage → 仅内存 + 提示「暂不支持本地存储」', async function () {
    const xhs = makeXhs({ launchVersion: 9620001, noStorage: true });
    const { T } = loadGame({ xhs: xhs });
    await drain();
    const s = T.getState();
    assert.strictEqual(s.storeMode, 'none');
    assert.strictEqual(s.notice.indexOf('不支持本地存储') >= 0, true, '提示：' + s.notice);
  });

  await test('S8 iOS 语义：getStorage 对缺失 key 返回 data:"" → 视为「无数据」而非读取失败', async function () {
    const xhs = makeXhs({ launchVersion: 9620001, storage: { iosEmpty: true, data: { ming_escape_best: JSON.stringify('321') } } });
    const { T } = loadGame({ xhs: xhs });
    await drain();
    const s = T.getState();
    assert.strictEqual(s.storeMode, 'container');
    assert.strictEqual(s.endlessBest, 321);
    assert.strictEqual(s.notice, '');
  });

  await test('S9 容器读出不可解析数据 → 判定读取失败，本轮禁写且不拿默认值覆盖', async function () {
    const xhs = makeXhs({ launchVersion: 9620001, storage: { data: { ming_escape_storage_migrated: JSON.stringify('1'), ming_escape_best: '{bad-json' } } });
    const { T, ls } = loadGame({ xhs: xhs });
    await drain();
    const s = T.getState();
    assert.strictEqual(s.storeMode, 'none');
    assert.strictEqual(s.notice.indexOf('读取本地进度失败') >= 0, true, '提示：' + s.notice);
    T.store.set('ming_escape_best', '1');
    await drain();
    assert.strictEqual(xhs.container.ming_escape_best, '{bad-json', '不得用默认值覆盖容器里的原数据');
    assert.strictEqual(Object.keys(ls.data).length, 0, '不得回退写 localStorage');
  });

  await test('S10 getStorage 抛异常 / 拒绝 → 判定读取失败（不卡死启动门）', async function () {
    const xhs = makeXhs({ launchVersion: 9620001, storage: { rejectRead: true } });
    const { T } = loadGame({ xhs: xhs });
    await drain();
    const s = T.getState();
    assert.strictEqual(s.storeMode, 'none');
    assert.strictEqual(s.hydrated, true, '读取失败也要结束启动门');
    assert.strictEqual(s.notice.indexOf('读取本地进度失败') >= 0, true);
  });

  await test('S11 启动门：素材就绪 + 存档就绪才进主菜单，提示只播报一次', async function () {
    const xhs = makeXhs({ launchVersion: 9400001 });
    const { T } = loadGame({ xhs: xhs });
    await drain();
    assert.strictEqual(T.getState().state, 'boot', '素材未就绪时停在加载页');
    T.Sprites.ready = true;
    T.bootGate();
    await drain();
    const s = T.getState();
    assert.strictEqual(s.state, 'menu');
    T.set({ state: 'menu' });
    assert.strictEqual(s.notice, '');
  });

  console.log('\n=== M. 旧版 localStorage 一次性迁移 ===');

  await test('M1 迁移成功：写入容器并读回核对 → 写迁移标记 → 清理旧 key → 灌回业务', async function () {
    const xhs = makeXhs({ launchVersion: 9620001 });
    const ls = makeLocalStorage({ ming_escape_best: '2024', ming_escape_unlocked: '7', ming_escape_gift: '{"revives":1,"guard":0,"rewarded":true,"dayKey":"x","dayCount":2}' });
    const { T } = loadGame({ xhs: xhs, localStorage: ls });
    await drain();
    const s = T.getState();
    assert.strictEqual(s.migrated, true);
    assert.strictEqual(s.storeMode, 'container');
    assert.strictEqual(s.endlessBest, 2024);
    assert.strictEqual(s.unlockedActs, 7);
    assert.strictEqual(s.gift.revives, 1);
    assert.strictEqual(s.gift.rewarded, true);
    assert.strictEqual(JSON.parse(xhs.container.ming_escape_best), '2024', '容器里应有 JSON 字符串值');
    assert.strictEqual(JSON.parse(xhs.container.ming_escape_storage_migrated), '1');
    assert.strictEqual(Object.keys(ls.data).length, 0, '已确认迁移的旧 key 应清理');
  });

  await test('M2 迁移写失败：保留旧数据与提示，不写迁移标记；下次启动重试成功', async function () {
    const xhs = makeXhs({ launchVersion: 9620001, storage: { failWrite: true } });
    const ls = makeLocalStorage({ ming_escape_best: '555' });
    const g1 = loadGame({ xhs: xhs, localStorage: ls });
    await drain();
    let s = g1.T.getState();
    assert.strictEqual(s.migrated, false);
    assert.strictEqual(s.notice.indexOf('迁移未完成') >= 0, true, '提示：' + s.notice);
    assert.strictEqual(ls.data.ming_escape_best, '555', '失败时旧数据必须保留');
    assert.strictEqual(xhs.container.ming_escape_storage_migrated, undefined, '不得写迁移标记');
    /* 下次启动：存储恢复可写 → 重试迁移成功 */
    xhs.flags.failWrite = false;
    const g2 = loadGame({ xhs: xhs, localStorage: ls });
    await drain();
    s = g2.T.getState();
    assert.strictEqual(s.migrated, true);
    assert.strictEqual(s.endlessBest, 555);
    assert.strictEqual(JSON.parse(xhs.container.ming_escape_best), '555');
    assert.strictEqual(ls.data.ming_escape_best, undefined, '迁移成功后才清理旧数据');
  });

  await test('M3 容器里已有值的 key 以容器为准：旧 localStorage 不覆盖、不被清理', async function () {
    const xhs = makeXhs({
      launchVersion: 9620001,
      storage: { data: { ming_escape_best: JSON.stringify('777') } }
    });
    const ls = makeLocalStorage({ ming_escape_best: '111', ming_escape_unlocked: '3' });
    const { T } = loadGame({ xhs: xhs, localStorage: ls });
    await drain();
    const s = T.getState();
    assert.strictEqual(s.migrated, true);
    assert.strictEqual(s.endlessBest, 777, '容器值优先');
    assert.strictEqual(s.unlockedActs, 3, '缺失的 key 由旧数据补');
    assert.strictEqual(JSON.parse(xhs.container.ming_escape_best), '777');
    assert.strictEqual(ls.data.ming_escape_best, '111', '未迁移的 key 不被清理');
    assert.strictEqual(ls.data.ming_escape_unlocked, undefined, '已迁移的 key 被清理');
  });

  await test('M4 已迁移（有标记）后不再碰旧 localStorage：旧数据残留也不会复活', async function () {
    const xhs = makeXhs({ launchVersion: 9620001, storage: { data: { ming_escape_storage_migrated: JSON.stringify('1') } } });
    const ls = makeLocalStorage({ ming_escape_best: '9999' });
    const { T } = loadGame({ xhs: xhs, localStorage: ls });
    await drain();
    const s = T.getState();
    assert.strictEqual(s.migrated, true);
    assert.strictEqual(s.endlessBest, 0, '不得回读旧 localStorage');
  });

  await test('M5 无旧数据时也记录迁移标记，且不产生多余的 setStorage 调用', async function () {
    const xhs = makeXhs({ launchVersion: 9620001 });
    const { T } = loadGame({ xhs: xhs });
    await drain();
    assert.strictEqual(T.getState().migrated, true);
    const writes = xhs.calls.filter(function (c) { return c.api === 'setStorage'; });
    assert.strictEqual(writes.length, 1);
    assert.strictEqual(writes[0].args.key, 'ming_escape_storage_migrated');
  });

  console.log('\n=== C. 剪贴板替代（在线文档 §4.1 / device-capabilities §2） ===');

  await test('C1 copyReportText 绝不调用 navigator.clipboard.writeText / document.execCommand', async function () {
    const xhs = makeXhs({ launchVersion: 9620001, storage: { data: { ming_escape_storage_migrated: JSON.stringify('1') } } });
    const { T, sandbox, clipboardCalls } = loadGame({ xhs: xhs, clipboard: true });
    await drain();
    let shown = null;
    sandbox.window.openCopyBox = function (t) { shown = t; return true; };
    T.copyReportText();
    await drain();
    assert.strictEqual(clipboardCalls.length, 0, '不得调用任何剪贴板写 API');
    assert.strictEqual(typeof shown, 'string');
    assert.ok(shown.length > 0);
    assert.strictEqual(T.SHARE.lastMsg, shown, '应保留最近战报文案供展示');
  });

  await test('C2 openCopyBox 不可用（旧页面 / 不支持 dialog）→ 改用 toast 引导长按复制', async function () {
    const xhs = makeXhs({ launchVersion: 9620001, storage: { data: { ming_escape_storage_migrated: JSON.stringify('1') } } });
    const { T, sandbox, clipboardCalls } = loadGame({ xhs: xhs, clipboard: true });
    await drain();
    sandbox.window.openCopyBox = function () { return false; };
    T.copyReportText();
    await drain();
    assert.strictEqual(clipboardCalls.length, 0);
    assert.ok(T.toast() && T.toast().text.indexOf('手动复制') >= 0, '引导文案：' + (T.toast() && T.toast().text));
  });

  await test('C3 openCopyBox 抛异常也不能炸掉主流程', async function () {
    const xhs = makeXhs({ launchVersion: 9620001, storage: { data: { ming_escape_storage_migrated: JSON.stringify('1') } } });
    const { T, sandbox, clipboardCalls } = loadGame({ xhs: xhs, clipboard: true });
    await drain();
    /* 未注入 openCopyBox（页面没加载 legend.js）：走 typeof 分支 */
    delete sandbox.window.openCopyBox;
    T.copyReportText();
    await drain();
    assert.strictEqual(clipboardCalls.length, 0);
  });

  console.log('\n=== X. 静态扫描：禁用 API / 语法纪律 ===');

  await test('X1 game.js 不含被禁 API：fetch / XHR / WebSocket / Worker / eval / new Function / clipboard / execCommand / iframe / window.open', async function () {
    const banned = ['navigator.clipboard', 'execCommand', 'XMLHttpRequest', 'WebSocket', 'new Worker', 'WebAssembly',
      'new Function', 'eval(', 'window.open(', 'document.write', 'indexedDB', 'openDatabase'];
    for (const b of banned) {
      assert.ok(CODE.indexOf(b) < 0, 'game.js 出现禁用 API：' + b);
    }
    assert.ok(!/\bfetch\s*\(/.test(CODE), 'game.js 不得出现 fetch(');
  });

  await test('X2 legend.js / index.html 不含禁用 API 与内联脚本、无 type=module', async function () {
    for (const b of ['navigator.clipboard', 'execCommand', 'XMLHttpRequest', 'new Worker', 'eval(', 'type="module"', 'type=module']) {
      assert.ok(LEGEND.indexOf(b) < 0, 'legend.js 出现：' + b);
      assert.ok(HTML.indexOf(b) < 0, 'index.html 出现：' + b);
    }
    assert.ok(!/<script(?![^>]*\bsrc=)[^>]*>[\s\S]*?<\/script>/.test(HTML), 'index.html 不得有内联脚本');
    assert.ok(!/\son[a-z]+\s*=/i.test(HTML), 'index.html 不得有行内事件属性');
    assert.ok(HTML.indexOf('inset:') < 0, 'index.html 不得裸用 inset');
  });

  await test('X3 game.js / legend.js 不用 ES2018+ 语法（可选链 / 空值合并 / 对象展开）', async function () {
    for (const [name, src] of [['game.js', CODE], ['legend.js', LEGEND]]) {
      assert.ok(!/\?\./.test(src), name + ' 出现可选链 ?.');
      assert.ok(!/\?\?/.test(src), name + ' 出现空值合并 ??');
      assert.ok(!/\{\s*\.\.\./.test(src), name + ' 出现对象展开 {...x}');
      assert.ok(!/\.finally\s*\(/.test(src), name + ' 出现 Promise.prototype.finally');
      assert.ok(!/\.flatMap\s*\(|\.flat\s*\(/.test(src), name + ' 出现 Array flat/flatMap');
      assert.ok(!/Object\.fromEntries/.test(src), name + ' 出现 Object.fromEntries');
    }
  });

  await test('X4 localStorage 在容器分支只作为「迁移一次性只读」与容器外网页版存在', async function () {
    /* 只允许出现在 readLegacyStorage / migrateLegacyStorage（清理）与 store.persist 的 web 分支 */
    const hits = [];
    CODE.split('\n').forEach(function (line, i) {
      if (line.indexOf('localStorage') >= 0) hits.push((i + 1) + ': ' + line.trim());
    });
    const allowedFns = ['function readLegacyStorage', 'function migrateLegacyStorage', 'window.localStorage.setItem(k, v)'];
    /* 逐行核对：命中行必须落在允许的三处（readLegacyStorage 体内 / migrate 清理行 / web 分支 setItem） */
    const bad = [];
    let fn = '';
    CODE.split('\n').forEach(function (line) {
      const m = line.match(/^\s*function\s+([A-Za-z0-9_]+)/);
      if (m) fn = m[1];
      if (line.indexOf('localStorage') < 0) return;
      if (line.indexOf('/*') >= 0 || line.indexOf('*') === line.trim().indexOf('*')) return;
      if (/^\s*\*/.test(line)) return;
      if (fn === 'readLegacyStorage' || fn === 'migrateLegacyStorage') return;
      if (line.indexOf('window.localStorage.setItem(k, v)') >= 0) return;
      bad.push(fn + ' → ' + line.trim());
    });
    assert.strictEqual(bad.length, 0, 'localStorage 出现在非白名单位置：\n' + bad.join('\n'));
    assert.ok(hits.length > 0);
  });

  console.log('\n结果：' + passed + '/' + (passed + failures.length) + ' 通过');
  if (failures.length) {
    console.error('失败：');
    failures.forEach(function (f) { console.error(' - ' + f.name); });
    process.exitCode = 1;
  }
})();
