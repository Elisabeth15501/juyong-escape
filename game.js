'use strict';
/* ============================================================
 * 《朱厚照出居庸关》 像素跑酷 · juyong_escape（v1.5.5）
 * ------------------------------------------------------------
 * v1.5.5：界面自审 P0 修复（零玩法数值改动；AI 味审查报告 I-1 / I-4 / I-5 / I-6 / I-7 / I-8 / I-14 / I-17 / I-20）——
 *   · 万里榜底部渐隐遮罩宽度 0→VW（原本 fillRect 宽 0 不产生像素，滚动行在 viewBottom 被硬切）；
 *   · 暂停时跳过教学播报条（drawHUD 的 hint 分支加 !paused），不再与暂停页按键提示叠印；
 *   · 横屏主菜单「赞赏作者」药丸移到右上角（x = VW - 152, y = 10），不再压住底部两行说明；
 *   · 万里榜昵称按「右侧分数宽 + 8px 净距」算可用宽度，超宽用 fitText 逐字截断补「…」；
 *   · wrapText 加行首禁则（避头）回退：断行后行首命中禁则标点时，把上一行末字一并下移一行；
 *   · 文案去实现语／去平台词：成就「90毫秒」→「一瞬」、图例「屏缘」→「屏幕右缘」、
 *     万里榜错误「功能未开通」→「万里榜暂未开榜」、分享按钮去掉「（站内面板）」；
 *     发笔记 15501（图片格式不被支持）时真的置 XHS.hasPostNote=false 隐藏入口（文案不再空承诺）；
 *   · 图例入口按钮与弹窗标题「游戏操作指示」→「角色与障碍图例」（内容本来就是角色/障碍图例）。
 * ------------------------------------------------------------
 * v1.5.4：移除被禁的相册写入能力（系统相册保存入口由 v1.5.4 删除）。
 * ------------------------------------------------------------
 * v1.5.3：小工具规范合规修复（minitool-zip-builder 1.11.1 / 小工具在线文档；零玩法数值改动）
 *   · 存储层改写：容器内业务读写统一走容器 Storage（xhs.miniTool.setStorage/getStorage，客户端 ≥9.46.0）；
 *     旧版遗留的 localStorage 数据一次性读取→校验→写入容器→读回核对→才记迁移完成；
 *     版本未知 / 过低 / SDK 缺失 / 调用失败只留内存并提示，绝不回退浏览器存储（在线文档 §2.4 / §3.7）。
 *     容器外（无 window.xhs：GitHub Pages / bilibili 网页版）沿用 localStorage，不受容器规则约束。
 *   · 移除被禁用的浏览器剪贴板写接口：战报文案改为弹窗展示可选中文本，
 *     由用户长按 / 选中后手动复制（device-capabilities §2 剪贴板：展示可选中文本）。
 *   · 客户端版本读取对齐在线文档 §3.6：launchOptions.miniToolEnv.buildVersion 同步优先，
 *     getLaunchOptions() 异步兜底（保留旧字段兼容），取得有效版本后重算端能力门槛。
 *   · index.html CSS 按 Chrome 61 基线重写：去掉 inset / min() / clamp() 裸用 / Flex gap / :has() /
 *     8 位 hex，安全区 env() 先给普通值再覆盖；grid gap→grid-gap；body.legend-open 由 legend.js 切换。
 * ------------------------------------------------------------
 * v1.5.0：变现与分享（不改任何物理/刷怪/碰撞/关卡参数，纯增量）——
 *   · 全渠道永久免费、无广告、无付费墙（红线写进 MONETIZE 常量并由测试守卫）：
 *     GitHub Pages / 小红书小工具 / bilibili toy 三端核心体验一致。
 *   · 自愿打赏（rewardAuthor，9.53.3+）：结算页/主菜单/终章/战报 4 处低调入口；
 *     随打赏赠「再起包」（死亡瞬间自动抵扣一次致死碰撞）与「护驾符」（召唤谷大用护驾一次）；
 *     均为纯增益、非消耗品、每日 3 次上限、库存各 3 上限、不依赖支付回执（平台不回传金额）、
 *     免费玩家零依赖（不点打赏照样通关全 8 幕 + 无限模式）。setCloseRetentionEnabled 开赞赏挽留。
 *   · 晒成绩（SHARE）：Canvas 战报海报 3:4 → postNote 带图发笔记（mentionAuthor 9.62+ 自动署名）/
 *     share 站内面板（每天 10 次频控）/ 存相册 / 复制文案兜底；报告不含任何用户身份字段（合规）。
 *   · 我的战报（功名簿三页：成就 / 我的战报 / 晒成绩）：成绩展示区，免费可见。
 *   · 移除已下线的关注作者逻辑（followAuthor / getFollowStatus，平台公告 2026-11-30 24:00 止）。
 *   · ES2017 / Chrome 61 兼容：全程不使用可选链、空值合并、箭头函数、模板字符串与内联脚本。
 * ------------------------------------------------------------
 * v1.4.2：素材加载清理（零玩法改动）——废弃未使用的 Yangtinghe.png 四帧横排预留加载键、
 *     SHEET_FRAMES.yang 与 drawYang 死分支（杨廷和固定走 yang_stand / yang_leaving 两张正式立绘）；
 *     大将军印 yin 不再请求外部 assets/yin.png，固定使用原本代码占位印章绘制（消除启动两处 404）。
 * v1.4.1：功名簿第二辑——新增 9 项成就（总数 5→14），不动任何物理/刷怪/碰撞/清关参数：
 *     闪身步、惹不起躲不起、大力出奇迹、牛顿棺材板、梅开二度、帽子戏法、大四喜、亲斩一人、无纵出者；
 *     单局计数器挂 achRun（resetRun 清零，localStorage 结构不变），判定抽为可单测纯函数，
 *     全部变量显式 let/const 声明（吸取 wip4.1 裸变量 ReferenceError 炸断 rAF 教训）
 * v1.4.0-wip3.7：万里榜+关注作者（XHS 容器端能力）——结算页万里榜入口+榜单页
 *     （总/月/周/日 tab 默认周、Top100、三态名次条、2002 退避/1005 联动降级、
 *     头像色块兜底）；关注作者（菜单页脚/结算药丸/终章落款，20s 节流、
 *     15404 频控/20002 静默/失败不缓存、已关注收敛灰字）；容器外全部静默降级
 * v1.4.0-wip3.6：加载门修复——Pages 上素材加载期间长时间呈现代码占位背景：
 *     新增 boot 状态（纯代码加载页+进度条），素材全部就绪（onerror 也计数防挂死）
 *     或 8s 超时兜底才放行进主菜单；img.decode() 预热防首绘卡帧；
 *     boot 期间点击/按键屏蔽；占位绘制路径保留为素材缺失兜底
 * v1.4.0-wip3.5：态1 抖动更正——平滑正弦浮动改为玩家/谷大用同款颠步抖动
 *     （Math.floor(t*10)%2，10Hz 0/1px 离散交替，杨廷和停留原处）
 * v1.4.0-wip3.4：杨廷和态2/3 换退场立绘——Yangtinghe_leaving.png（14×26 单帧→高58），
 *     态2 移疾拱背静帧 / 态3 拂袖快步走颤动 0→2px（sin t*9，频率高于呼吸）；四态全立绘化
 * v1.4.0-wip3.3：杨廷和态0/1 换正式立绘——Yangtinghe_stand.png（14×26 单帧→高58），
 *     态0 候讲静立 / 态1 开讲呼吸浮动 0→2px（sin t*5）；态2/3 素材未出仍代码绘制
 * v1.4.0-wip3.2：幕5 二次加长——length 6500→7000（用户要求，与幕6 并列最长）
 * v1.4.0-wip3.1：移动端性能补丁（手机幕5大跳越奏折顿帧）——①DPR上限 3→2
 *     （3x 手机渲染面积 9x→4x，文本光栅成本约降55%）②幕5谏言 memo 宽度惰性缓存
 *     （原每帧每奏折 font切换+measureText）③成就落盘 localStorage 同步写挪出关键帧
 *     （首次解锁「中国人能飞」恰在大跳瞬间，同步I/O+四振荡器音效同帧叠加）
 *     排查结论：与 wip3.0 关卡延长无关（每帧负载与 length 无关）
 * v1.4.0-wip3.0：幕5 整关延长——length 5000→6500（+30%，用户要求）；讲席/三问/生成节奏不动
 * v1.4.0-wip2.9：脱手飞行 0.85→0.90×世界速（用户实测 wip2.8 后回调，接近段仍比 wip2.7 前长）
 * v1.4.0-wip2.8：批注反应窗放宽（回滚 wip2.7 通用预警灯后专治幕5手感）——
 *     杨廷和站位 0.62→0.72VW（脱手→玩家飞行路径 +~50px）、朱渍影显影
 *     1.2s→1.5s（贴地 0.72→0.98s）、脱手飞行 1.0→0.85×世界速（接近段拉长）；
 *     玩家从看到红影到需要落地跳跃的总读拍窗约 +55%
 * v1.4.0-wip2.6：手感三件套——跳跃缓冲 120ms + 土狼时间 90ms + 碰撞盒宽容
 * v1.4.0-wip2：杨廷和弹幕实装（师生互动）——projectiles 弹幕底座（弹种注册表，
 *     moshu 预留 v1.5.0 梁储）+ 四态时间驱动状态机（入画→开讲→移疾→退场）+
 *     三问固定循环批注（贴地=跳/半空=别跳，朱渍影落点读位，掷笔双音）+
 *     讲席减速带 + 变身无效（以臣名君，点破不暗算）+ 护驾挡批注（讲席-3s）；
 *     成就三级奔袭链：夜趋宣府 230 里 / 阳和督师 470 里 / 驰赴应州 590 里
 * v1.4.0-wip1.3：功名簿纵向滚动——滚轮（桌面）/ 指针拖拽（触屏+鼠标共用）/
 *     方向键·PgUp·PgDn 三通道，卡片区裁剪平移 + 滚动条指示，为成就扩充铺路
 * v1.4.0-wip1.2：成就「出关」→「驰赴应州」——无限模式约 590 明里（居庸关→宣府
 *     230 + 宣府→阳和 240，直取《皇明九边考》卷四驿路原文；阳和→应州战场约 120 里，
 *     现代公制 ÷ 明里 576m 交叉验证），对应朱厚照正德十二年真实行军路线
 * v1.4.0-wip1.1：功名簿响应式重排——桌面横屏三列并排 / 移动竖屏单列分行，
 *     卡内「名/简/述/状态」四行固定轨道，修复横屏描述·状态·返回按钮三重叠印
 * v1.4.0-wip1：成就系统（功名簿）+ 杨廷和占位小人——
 *   - 平台无关成就引擎（ACH 条件表 + unlockAch + 本地存档）：为 TapTap/Steam 上架铺路，
 *     游戏逻辑只发埋点，换平台只换存储适配层（saveAdapter 语义），引擎与展示复用
 *   - 首批三成就：威武大将军（初通关卡模式全八关）/ 中国人能飞（腾空越过飞行奏折，
 *     幕 5 掉落型不计）/ 驰赴应州（无限模式约 590 明里，居庸关→宣府→阳和→应州
 *     之战战场，里数直取《皇明九边考》驿路 + 明里 576m 换算交叉验证）
 *   - 主菜单新增「功名簿 · 成就」展示页 + 游戏内解锁横幅 toast
 *   - 幕 5 讲席段（35% 起）杨廷和占位小人：候讲/开讲/移疾/退场四态参考动作，
 *     不参与碰撞（弹种 wip2 接入）；v1.4.2 起固定使用两张正式单帧立绘（废弃 Yangtinghe.png 四帧横排预留）
 * v1.3.3：台尾坠落带速度自适应——带宽 = 0.76×speed + 150（满跳离台滞空 0.76s，
 *   落点随速度线性外移；顶速 600 → 606px）。旧固定 300px 在高速下盖不住满跳落点
 * v1.3.2：高台共存规则 v2——平台在场期间不生成千斤闸/飞行奏折（规则级互斥，
 *   替代 v1.3.1 的碎片补距：跳离抛物线落区 23~555px 补不完）；台尾强制坠落带
 *   60/150→300px（走落 145px、轻点跳离 210px 均为不可操作坠落，防落地贴脸）
 * v1.3.1：修复「台尾必死」——千斤闸按台尾右缘区间判定（旧检查只量生成点，
 *   宽台时闸可贴台尾 70px 生成）；飞行奏折落台缓冲 70→150px（下台前飞 ≈145px）
 * v1.3.0：高台（单向平台）——
 *   - 无限模式 40 里后登场（同屏 ≤1，与千斤闸互斥）
 *   - 单向碰撞：位置比较法（上一帧脚底在台面之上才站立）
 *   - 台上 65% 概率放大将军印引路（Temple Run 2「金币位置=操作提示」）
 *   - 速度自适应台宽（130→300px，落台时机窗恒定 ~0.54s）+ 24px 落台吸附带
 *   - 张钦台上甩尾：追击中玩家上台 → 断锁放弃（他上不了台）
 * v1.2.0：千斤闸——四拍相位机 + 屏缘双感叹号预警 + 无限 60 里/幕 4/幕 7
 * v1.1.0：教学体系（幕1-4 + 无限头5障碍）+ 手感重做 + 辅助模式
 * v1.0.0：八幕扩关 + 关卡选择——
 *   - LEVELS 3 幕 → 8 幕（数据驱动，NES 难度锯齿：教学→施压→爆发→喘息→极速→最密→终局）
 *   - 幕 2 夜色 / 幕 6 破晓：tint 色罩（AI 背景 PNG 之上叠半透明色层）
 *   - 每幕 title screen 新增「史册」页：明史 + 实录双源文献节录（story 屏翻页）
 *   - 幕 5 奏折挂谏言彩蛋（随机文案）
 *   - 幕 8 终局字幕更新为应州大捷终章 + 「史辨」三行对照
 *   - 主菜单「出关记」选关页：通关一幕解锁下一幕（localStorage 持久化）
 * 双模式引擎：
 *   1) 关卡模式「出关记」：八幕叙事（LEVELS 数据驱动）
 *   2) 无限跑酷「居庸关」：速度递增，比拼奔袭里数（背景=居庸关夜色）
 * 核心机制：拾取「大将军印」→ 变身威武大将军朱寿（无敌 + 提速）
 *           幕 8 终局：居庸关门 → 张钦痛哭失声演出（变身可撞碎大门，隐藏成就）
 * 自适应布局（v0.4）：
 *   - 横屏（桌面/手机横持）：逻辑 480×270，与原版一致
 *   - 竖屏（手机竖持）：逻辑 270×480，世界层下移、天空拉高、UI 重排
 *   - 竖屏速度 ×0.8 补偿横向视野变短的反应距离
 * 小红书小工具合规：脚本外置 / addEventListener / 零网络 / 零 eval
 * ------------------------------------------------------------
 * 自定义美术（可选，丢进 ./assets/ 自动生效，缺失则代码占位绘制）：
 *   zhuhouzhao.png（朱厚照，4 帧横排）   zhushou.png（朱寿，4 帧）
 *   Shiwei.png（侍卫，1 帧）
 *   Zhangqin_standing.png（张钦，站立单帧；未被玩家碰撞前用）
 *   Zhangqin.png（张钦，追击奔跑动画，N 帧横排；追玩家时用，帧数见 SHEET_FRAMES.zhangqin）
 *   （大将军印 yin 自 v1.4.2 起固定代码占位绘制，不加载外部 yin.png）
 *   zhangqin_crying.png（张钦痛哭，8 帧横排，终局演出用）
 *   Gudayong_standing.png（谷大用站立态，1 帧；未被玩家碰触前）
 *   Gudayong_moving.png（谷大用跟随态，4 帧横排奔跑循环）
 * ============================================================ */

/* ---------- 渲染与物理常量 ---------- */
let PIXEL_SCALE = 3;           // 逻辑坐标 → 物理像素比例（layout() 按窗口尺寸与 DPR 动态计算）
const GRAVITY = 2400;
const JUMP_V = -820;
const JUMP_CUT = -300;         // 提前松手截断跳跃
/* v1.4.0-wip2.6 手感三件套：跳跃缓冲 + 土狼时间（不改变物理与关卡，只放宽输入/判定） */
const FEEL = {
  buffer: 0.12,                // 跳跃缓冲：空中提前点按 ≤120ms，落地瞬间自动起跳（治「起跳太迟」）
  coyote: 0.09                 // 土狼时间：走出台缘后仍有 90ms 可起跳（治高台边缘误跌）
};
const PLAYER_X = 72;
const PLAYER_W = 28;
const PLAYER_H = 57;   // 比侍卫障碍物(44)高，玩家更醒目（约原生13×27的2.1×）
const TRANSFORM_TIME = 6;      // 变身朱寿持续秒数
const PX_PER_LI = 150;         // 像素 → 里（显示用）
const FLY_OBST_OFFSET = 100;   // 飞行障碍物(奏折)离地高度偏移：越大越高（原 74）
const PORTRAIT_SPEED = 0.8;    // 竖屏速度补偿（横向视野短 → 放慢）
const COMP_W = 30;             // 谷大用（同伴）碰撞/绘制宽
const COMP_H = 52;             // 谷大用比玩家（57）略矮：年长微驼的老太监
const COMP_FOLLOW_DX = 36;     // 跟随时与玩家的水平间距

/* ---------- 运行时布局（横/竖屏切换） ---------- */
let VW = 480;                  // 逻辑宽
let VH = 270;                  // 逻辑高
let G = 224;                   // 地面线（竖屏时下移）
let portrait = false;          // 竖屏标记

/* ---------- 存储层（v1.5.3，小工具在线文档 §2.4 / §3.6 / §3.7） ----------
 * 容器内（window.xhs 注入）：业务本地键值统一走容器 Storage——setStorage / getStorage，客户端 ≥ 9.46.0：
 *   - 业务只读写内存缓存 store.cache（启动时 hydrateStore 一次灌满）；store.set 写缓存并异步落盘容器；
 *   - 版本未知 / 版本过低 / SDK 或方法缺失 / 调用失败：只留内存并提示，不回退 localStorage 等浏览器存储；
 *   - 旧版遗留的 localStorage 数据：容器 Storage 可用时一次性只读 → 写入容器 → 读回核对 →
 *     全部成功才记迁移完成，随后只清理已确认迁移的本工具 key；任一步失败保留旧数据、下次启动重试，
 *     容器里已有值的 key 一律以容器为准（旧值不覆盖新数据）。
 * 容器外（无 window.xhs：GitHub Pages / bilibili 网页版，不是小工具容器）：沿用浏览器 localStorage。 */
const STORAGE_MIN_CLIENT_VERSION = 9460;                  // 客户端 9.46.0
const STORE_MIGRATED_KEY = 'ming_escape_storage_migrated'; // 容器 Storage 里的迁移完成标记
const STORE_KEYS = ['ming_escape_best', 'ming_escape_unlocked', 'ming_escape_hints', 'ming_escape_ach', 'ming_escape_gift', 'ming_escape_a1dies'];
const store = {
  cache: {},               // key -> 原始字符串（与旧版 localStorage 值同构，业务逻辑不感知存储形态）
  hydrated: false,         // 启动读取 / 迁移已结束（成功与否都要结束，不能卡死 boot 加载门）
  mode: 'none',            // 'container'=容器 Storage｜'web'=容器外网页版 localStorage｜'none'=仅内存
  migrated: false,         // 旧版 localStorage 数据已迁入容器 Storage
  notice: '',              // 启动后播报一次（版本过低 / 存储不可用 / 读取或迁移失败）
  saveWarned: false,
  get: function (k) {
    return Object.prototype.hasOwnProperty.call(this.cache, k) ? this.cache[k] : null;
  },
  set: function (k, v) {
    if (typeof v !== 'string') v = String(v);
    this.cache[k] = v;
    this.persist(k, v);
  },
  persist: function (k, v) {
    if (this.mode === 'container') {
      const m = XHS.mt();
      if (!m || typeof m.setStorage !== 'function') { this.warnSaveFailed(); return; }
      let p;
      try { p = m.setStorage({ key: k, data: JSON.stringify(v) }); } catch (e) { this.warnSaveFailed(); return; }
      Promise.resolve(p).then(function (res) {
        if (!res || res.errMsg !== 'setStorage:ok') store.warnSaveFailed();
      }, function () { store.warnSaveFailed(); });
    } else if (this.mode === 'web') {
      try { window.localStorage.setItem(k, v); } catch (e) {}
    }
    /* mode === 'none'：容器内但 Storage 不可用 → 只留内存，绝不写浏览器存储（文档 §2.4 / §3.7） */
  },
  warnSaveFailed: function () {
    if (this.saveWarned) return;
    this.saveWarned = true;
    miniToast('进度未能保存，本次记录可能不会保留');
  }
};

/* 客户端版本判断（在线文档 §3.6）：buildVersion 末 3 位为编译序号，比较前 /1000 抹平 */
function readBuildVersion(launchOptions) {
  const env = launchOptions && launchOptions.miniToolEnv;
  const value = env && env.buildVersion;
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  if (!/^[1-9]\d{6,}$/.test(String(value))) return null;
  const version = Number(value);
  return Number.isSafeInteger(version) ? version : null;
}
function readLegacyBuildVersion(xhs) {
  /* 旧字段兼容（v1.4.0 起一直读这两处）；文档首选 launchOptions，读不到时才用 */
  let bv = 0;
  if (xhs && typeof xhs.buildVersion === 'number') bv = xhs.buildVersion;
  else if (xhs && typeof xhs.getBuildVersion === 'function') { try { bv = xhs.getBuildVersion(); } catch (e) { bv = 0; } }
  if (typeof bv !== 'number' || !isFinite(bv) || bv <= 0 || Math.floor(bv) !== bv) return null;
  if (bv < 1000000) bv = bv * 1000;      // 旧字段可能已是抹平后的判断值（如 9533）→ 补齐为 buildVersion 形态再统一 /1000
  return bv;
}
function getClientVersion(buildVersion) {
  return (Number.isSafeInteger(buildVersion) && buildVersion > 0) ? Math.floor(buildVersion / 1000) : null;
}
function isClientVersionAtLeast(buildVersion, minimumClientVersion) {
  const cv = getClientVersion(buildVersion);
  return cv !== null && cv >= minimumClientVersion;
}
function applyStoredState() {
  /* 启动存储就绪后把存档值灌回业务变量（替代此前在声明处同步读存储的做法） */
  endlessBest = parseInt(store.get('ming_escape_best') || '0', 10) || 0;
  unlockedActs = parseInt(store.get('ming_escape_unlocked') || '0', 10) || 0;
  hintsOn = store.get('ming_escape_hints') !== '0';
  try { achUnlocked = JSON.parse(store.get('ming_escape_ach') || '{}') || {}; } catch (e) { achUnlocked = {}; }
  applyGiftState();
}
function readLegacyStorage(key) {
  /* 旧版浏览器存储：仅（a）容器外网页版直接使用（b）容器 Storage 可用时迁移一次性只读；其余情况不碰 */
  try { return window.localStorage.getItem(key); } catch (e) { return null; }
}
function storageRead(m, key) {
  let p;
  try { p = m.getStorage({ key: key }); } catch (e) { return Promise.resolve({ ok: false }); }
  return Promise.resolve(p).then(function (res) {
    const data = res && res.data;
    if (data === null || data === undefined || data === '') return { ok: true, found: false, raw: null };   // iOS：key 不存在时仍成功、data 为 ""
    let parsed;
    try { parsed = JSON.parse(data); } catch (e) { return { ok: false }; }                                      // 解析失败不代表无数据：保留现状
    return { ok: true, found: true, raw: (typeof parsed === 'string') ? parsed : JSON.stringify(parsed) };
  }, function () { return { ok: false }; });
}
function storageWrite(m, key, raw) {
  /* data 只支持 JSON 字符串（文档 §3.7）：统一 JSON.stringify 原始字符串，读回再解析 */
  let p;
  try { p = m.setStorage({ key: key, data: JSON.stringify(raw) }); } catch (e) { return Promise.resolve(false); }
  return Promise.resolve(p).then(function (res) {
    return !!res && res.errMsg === 'setStorage:ok';
  }, function () { return false; });
}
function storageWriteVerified(m, key, raw) {
  return storageWrite(m, key, raw).then(function (saved) {
    if (!saved) return false;
    return storageRead(m, key).then(function (r) { return r.ok && r.found && r.raw === raw; });
  });
}
function migrateLegacyStorage(m, missingKeys) {
  /* 容器 Storage 可用且尚未迁移：只在 missingKeys（容器里尚无值的 key）里一次性只读旧 localStorage；
     逐项写入并读回核对，全部成功才写迁移标记并清理已迁移的本工具旧 key；任一步失败 → false，保留旧数据重试 */
  const legacy = {}, keys = [];
  for (let i = 0; i < missingKeys.length; i++) {
    const v = readLegacyStorage(missingKeys[i]);
    if (v !== null) { legacy[missingKeys[i]] = v; keys.push(missingKeys[i]); }
  }
  let chain = Promise.resolve(true);
  keys.forEach(function (k) {
    chain = chain.then(function (prevOk) {
      if (!prevOk) return false;
      return storageWriteVerified(m, k, legacy[k]).then(function (ok) {
        if (ok) store.cache[k] = legacy[k];
        return ok;
      });
    });
  });
  return chain.then(function (allOk) {
    if (!allOk) return false;
    return storageWriteVerified(m, STORE_MIGRATED_KEY, '1').then(function (flagOk) {
      if (!flagOk) return false;
      store.migrated = true;
      for (let i = 0; i < keys.length; i++) { try { window.localStorage.removeItem(keys[i]); } catch (e) {} }
      return true;
    });
  }, function () { return false; });
}
function containerHydrate(m) {
  /* 返回 Promise<boolean>：true = 读取正常（迁移失败单独提示，不影响本次读写容器）；
     false = 读出失败 → 调用方禁用持久化（不拿默认值覆盖、不改读浏览器存储） */
  return storageRead(m, STORE_MIGRATED_KEY).then(function (flag) {
    return Promise.all(STORE_KEYS.map(function (k) { return storageRead(m, k); })).then(function (list) {
      const missing = [];
      let readError = false;
      for (let i = 0; i < STORE_KEYS.length; i++) {
        const r = list[i];
        if (r.ok && r.found) store.cache[STORE_KEYS[i]] = r.raw;
        else if (r.ok) missing.push(STORE_KEYS[i]);
        else readError = true;
      }
      if (readError || !flag.ok) return false;                       // 读失败：不迁移、不标记完成
      if (flag.found && flag.raw === '1') { store.migrated = true; return true; }   // 已迁移：不再碰旧存储
      return migrateLegacyStorage(m, missing).then(function (ok) {
        if (!ok) store.notice = '旧版本进度迁移未完成，下次启动会自动重试';
        return true;
      }, function () { store.notice = '旧版本进度迁移未完成，下次启动会自动重试'; return true; });
    });
  }, function () { return false; });
}
function hydrateStore() {
  /* 启动存储入口：容器外网页版同步完成；容器内按文档 §3.6 读版本 → 判定 Storage 可用性 → 读取/迁移 */
  const xhs = window.xhs;
  function finish() {
    store.hydrated = true;
    applyStoredState();
    bootGate();
    return store.mode;
  }
  if (!xhs) {
    /* 容器外网页版：不是小工具容器，沿用它自己的浏览器 localStorage */
    store.mode = 'web';
    for (let i = 0; i < STORE_KEYS.length; i++) {
      const v = readLegacyStorage(STORE_KEYS[i]);
      if (v !== null) store.cache[STORE_KEYS[i]] = v;
    }
    return Promise.resolve(finish());
  }
  store.mode = 'none';
  function applyVersion(bv) {
    if (bv !== null) { XHS.bv = getClientVersion(bv) || 0; xhsApplyCapabilities(); }   // 取到有效版本 → 重算端能力门槛
    const cv = getClientVersion(bv);
    if (cv === null) { store.notice = '当前客户端版本未知，进度暂时无法保存'; return finish(); }
    if (cv < STORAGE_MIN_CLIENT_VERSION) { store.notice = '当前客户端版本过低，进度无法保存，请升级小红书'; return finish(); }
    const m = XHS.mt();
    if (!m || typeof m.setStorage !== 'function' || typeof m.getStorage !== 'function') {
      store.notice = '当前环境暂不支持本地存储，进度无法保存'; return finish();
    }
    store.mode = 'container';
    function failRead() { store.mode = 'none'; store.notice = '读取本地进度失败，本次不保存进度'; return finish(); }
    return containerHydrate(m).then(function (ok) { return ok ? finish() : failRead(); }, failRead);
  }
  const syncBv = readBuildVersion(xhs.launchOptions) || readLegacyBuildVersion(xhs);
  if (syncBv !== null) return Promise.resolve(applyVersion(syncBv));
  const mt = XHS.mt();
  if (mt && typeof mt.getLaunchOptions === 'function') {
    let p = null;
    try { p = mt.getLaunchOptions(); } catch (e) { p = null; }
    if (p && typeof p.then === 'function') {
      return Promise.resolve(p).then(function (opts) { return applyVersion(readBuildVersion(opts)); },
        function () { return applyVersion(null); });
    }
  }
  return Promise.resolve(applyVersion(null));
}
function bootGate() {
  /* 启动门：素材就绪且存档读取/迁移结束才放行进主菜单；存储不可用等提示只播一次 */
  if (state !== 'boot' || !Sprites.ready || !store.hydrated) return;
  state = 'menu';
  if (store.notice) { const msg = store.notice; store.notice = ''; miniToast(msg); }
}

/* ---------- Web Audio 运行时合成音效（零音频文件、零体积） ---------- */
const AudioSys = {
  ctx: null,
  ensure: function () {
    if (!this.ctx) {
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },
  tone: function (freq, dur, type, vol, delay, slideTo) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + (delay || 0);
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    g.gain.setValueAtTime(vol || 0.08, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(this.ctx.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  },
  jump: function () { this.tone(420, 0.12, 'square', 0.05, 0, 680); },
  seal: function () { this.tone(660, 0.09, 'square', 0.07); this.tone(880, 0.1, 'square', 0.07, 0.09); },
  transform: function () {
    this.tone(523, 0.1, 'square', 0.08);
    this.tone(659, 0.1, 'square', 0.08, 0.1);
    this.tone(784, 0.14, 'square', 0.08, 0.2);
    this.tone(1047, 0.22, 'square', 0.08, 0.3);
  },
  hit: function () { this.tone(220, 0.28, 'sawtooth', 0.09, 0, 60); },
  alert: function () { this.tone(330, 0.09, 'square', 0.09, 0, 240); this.tone(330, 0.09, 'square', 0.09, 0.14, 240); },
  smash: function () { this.tone(90, 0.3, 'sawtooth', 0.12, 0, 40); this.tone(320, 0.12, 'square', 0.06, 0.02, 80); },
  /* 千斤闸（v1.2.0）：前摇 = 铁链绞盘咔哒（读时机的听觉通道）；落闸 = 闷雷砸地 */
  gateTele: function () { this.tone(150, 0.07, 'square', 0.06); this.tone(150, 0.07, 'square', 0.06, 0.1); this.tone(150, 0.07, 'square', 0.06, 0.2); },
  gateSlam: function () { this.tone(65, 0.22, 'sawtooth', 0.11, 0, 38); this.tone(200, 0.08, 'square', 0.05, 0.01, 90); },
  /* 掷笔双音（v1.4.0-wip2）：低「笃」= 贴地批注（跳），高「唰」= 半空批注（别跳）——前摇即节拍器 */
  zhubiLow: function () { this.tone(120, 0.16, 'sine', 0.14, 0, 55); },
  zhubiHigh: function () { this.tone(900, 0.18, 'square', 0.05, 0, 1700); },
  clear: function () { this.tone(523, 0.12, 'square', 0.07); this.tone(659, 0.12, 'square', 0.07, 0.12); this.tone(784, 0.2, 'square', 0.07, 0.24); },
  cry: function () { this.tone(392, 0.5, 'triangle', 0.06, 0, 330); this.tone(311, 0.8, 'triangle', 0.06, 0.6, 250); },
  /* 出关号角：上行大调琶音（出关是通关，不是碰撞） */
  victory: function () { this.tone(523, 0.14, 'square', 0.08); this.tone(659, 0.14, 'square', 0.08, 0.13); this.tone(784, 0.14, 'square', 0.08, 0.26); this.tone(1047, 0.42, 'square', 0.09, 0.39); }
};

/* ---------- 精灵表加载（缺失自动回退代码占位绘制） ---------- */
const SHEET_FRAMES = { zhuhouzhao: 4, zhushou: 4, shiwei: 1, zhangqin: 4, zhangqin_standing: 1, yin: 1, cry: 8, gudayong_standing: 1, gudayong_moving: 4, yang_stand: 1, yang_leaving: 1 };
const Sprites = {
  map: {},
  total: 0, loaded: 0, ready: false,                 // wip3.6 加载进度：boot 门放行依据
  load: function () {
    const files = {
      zhuhouzhao: 'Zhuhouzhao.png',
      zhushou: 'Zhushou.png',
      shiwei: 'Shiwei.png',
      zhangqin: 'Zhangqin.png',
      zhangqin_standing: 'Zhangqin_standing.png',
      cry: 'Zhangqin_crying.png',
      gudayong_standing: 'Gudayong_standing.png',   // 站立态（未被玩家碰触前）
      gudayong_moving: 'Gudayong_moving.png',       // 跟随态（4 帧奔跑循环）
      yang_stand: 'Yangtinghe_stand.png',            // 杨廷和正式立绘（单帧，wip3.3：态0/1 用）
      yang_leaving: 'Yangtinghe_leaving.png',        // 杨廷和退场立绘（单帧，wip3.4：态2/3 用，拂袖拱背）
      bg_palace: 'scene_palace.png',
      bg_road: 'scene_road.png',
      bg_pass: 'scene_pass.png'
    };
    const keys = Object.keys(files);
    this.total = keys.length;
    for (let i = 0; i < keys.length; i++) {
      (function (k) {
        const img = new Image();
        img.onload = function () {
          Sprites.map[k] = img;
          if (img.decode) img.decode();              // wip3.6：预热解码，避免首绘 drawImage 卡帧
          Sprites.done();
        };
        img.onerror = function () { Sprites.done(); };   // 缺失同样计数放行（占位绘制兜底），不挂死加载门
        img.src = files[k];
      })(keys[i]);
    }
  },
  /* wip3.6：每张图就绪/失败都计数；全部完成 = ready，boot 门放行进主菜单 */
  done: function () {
    this.loaded++;
    if (this.loaded >= this.total && !this.ready) {
      this.ready = true;
      bootGate();                     // v1.5.3：素材就绪 且 存档读取/迁移结束 才进主菜单
    }
  }
};

/* ============================================================
 * LEVELS：数据驱动关卡（八幕完整剧情 v1.0）
 * 八幕 = 正德十二年出关始末（史实骨架：《明史·武宗本纪》+《张钦传》+《梁储传》）
 * 难度曲线（NES 式锯齿）：250 → 270 → 290 → 300 → 240(喘息) → 410(极速) → 320(最密) → 330(终局)
 * 字段：quotes = title screen「史册」页节录（每幕两条：明史 + 实录）
 *       tint  = 背景 PNG 之上的半透明色罩（夜色/破晓）
 * ============================================================ */
const LEVELS = [
  {
    id: 1, act: '第一幕', title: '紫禁城 · 起心动念',
    before: '正德十二年，秋。\n蒙古小王子屡犯边境，\n紫禁城里的朱厚照坐不住了——\n这一次，他要亲自去看看边关。\n可拦住他的不是蒙古人，\n是满朝的奏折。',
    after: '《明史 · 武宗本纪》：\n「十二年八月，帝微服如昌平。」\n出京的念头，再也按不住了。',
    scene: 'palace',
    sky: ['#ffd9a0', '#ffab6b'], far: '#9c4f3f', mid: '#c25e43', ground: '#6b4226',
    speed: 250, interval: [1.9, 2.6], types: ['shiwei', 'zouzhe'], length: 5000,
    sealAt: [],
    hint: '前两个侍卫：看到「现在起跳！」再跳（长按更高）；奏折：不好跳——别跳，跑过去！',
    gate: false,
    quotes: [
      { src: '《明史 · 梁储传》', text: '「帝好微行，尝出西安门，经宿返。储等谏，不听。」' },
      { src: '《明武宗实录》', text: '「江彬，宣府人，欲挟上自恣，始诱为西北之行。」' }
    ]
  },
  {
    id: 2, act: '第二幕', title: '微服昌平 · 夜驰出京',
    before: '趁夜出京，没有大臣拦得住\n这位向往战场的皇帝。\n他连名字都换了——「朱寿」，\n一个自己封的「大将军」。\n夜路疾驰，居庸关越来越近。',
    after: '《明史 · 梁储传》：\n「八月朔，微服从数十骑幸昌平。\n次日，储、冕、纪始觉，\n追至沙河不及，连疏请回銮。」',
    scene: 'road', tint: 'rgba(24,34,78,0.42)',
    sky: ['#f6c06a', '#d97a4a'], far: '#6f5a6e', mid: '#8d6a5f', ground: '#4e3a2a',
    speed: 270, interval: [1.6, 2.2], types: ['shiwei', 'zouzhe'], length: 6000,
    sealAt: [0.4],
    hint: '拾「大将军印」变身朱寿——无敌撞碎一切！',
    gate: false,
    quotes: [
      { src: '《明史 · 梁储传》', text: '「微服从数十骑幸昌平。储、冕、纪始觉，追至沙河不及。」' },
      { src: '《明武宗实录》', text: '「八月甲辰朔，上微服从德胜门出幸昌平，外廷犹无知者。」' }
    ]
  },
  {
    id: 3, act: '第三幕', title: '抵关 · 张钦闭关藏钥',
    before: '居庸关下，巡关御史张钦\n早得密报。他做了两件事：\n闭关门，藏钥匙。\n朱厚照第一次出关，被挡了回去。',
    after: '《明史 · 武宗本纪》：\n「己酉，至居庸关，\n巡关御史张钦闭关拒命，乃还。」',
    scene: 'road',
    sky: ['#f6c06a', '#d97a4a'], far: '#6f5a6e', mid: '#8d6a5f', ground: '#4e3a2a',
    speed: 290, interval: [1.4, 2.0], types: ['shiwei', 'suo'], length: 5500,
    sealAt: [0.6],
    hint: '「锁」出现了——跳过它！谷大用也会赶来接驾！',
    gate: false,
    quotes: [
      { src: '《明史 · 武宗本纪》', text: '「己酉，至居庸关，巡关御史张钦闭关拒命，乃还。」' },
      { src: '《明武宗实录》', text: '张钦疏：「臣职守关，陛下即欲出，臣万死不敢奉诏。」' }
    ]
  },
  {
    id: 4, act: '第四幕', title: '关门对峙 · 敢言开关者斩',
    before: '关门之下，张钦负敕印，\n仗剑坐于门中：\n「敢言开关者，斩！」\n无人敢应——\n皇帝悻悻而回。',
    after: '第一次出关失败。\n但奏折拦不住、关门拦不住——\n他在等一个关防空虚的日子。',
    scene: 'pass',
    sky: ['#f6c06a', '#d97a4a'], far: '#3a3652', mid: '#4d4360', ground: '#2f2a3a',
    speed: 300, interval: [1.1, 1.6], types: ['shiwei', 'suo', 'zouzhe', 'zhangqin', 'qianjin'], length: 6500,
    sealAt: [0.3, 0.7],
    hint: '张钦亲自坐镇！跳过他，或引他撞上障碍！',
    gate: false,
    quotes: [
      { src: '《明史 · 张钦传》', text: '「钦乃负敕印，仗剑坐关门下曰：敢言开关者，斩！」' },
      { src: '《明武宗实录》', text: '「是奏达于朝，上亦不闻也。」' }
    ]
  },
  {
    id: 5, act: '第五幕', title: '暂退修整 · 奏折如雨',
    before: '悻悻而回后，\n群臣劝谏的奏折铺天盖地。\n最难拦住他的不是关，\n是奏折。\n——这一幕，小心奏折雨。',
    after: '《明史 · 梁储传》：\n「储等忧惧，请回銮益急。\n章十余上，帝不为动。」',
    scene: 'palace',
    sky: ['#ffd9a0', '#ffab6b'], far: '#9c4f3f', mid: '#c25e43', ground: '#6b4226',
    speed: 240, interval: [0.9, 1.4], types: ['zouzhe'], length: 7000,   // wip3.2：6500→7000（用户二次加长；讲席 12s 不动，退场后继续跑完余程）
    sealAt: [],
    hint: '小心奏折雨——这一幕，折子会从天上掉下来！',
    gate: false,
    quotes: [
      { src: '《明史 · 梁储传》', text: '「储等忧惧，请回銮益急。章十余上，帝不为动。」' },
      { src: '《明武宗实录》', text: '「臣等及府部各衙门官俱日诣左顺门跪进章奏，伏请回銮。」' }
    ]
  },
  {
    id: 6, act: '第六幕', title: '趁虚疾驰 · 白羊口',
    before: '数日后，张钦前往白羊口巡视，\n关防空虚。\n探子飞马来报：\n皇帝的车驾，\n正朝居庸关疾驰而来！',
    after: '《明史 · 武宗本纪》：\n「丙寅，夜微服出德胜门，如居庸关。\n辛未，出关，幸宣府。」\n——这一次，没人拦得住他。',
    scene: 'road', tint: 'rgba(255,140,50,0.22)',
    sky: ['#f6c06a', '#d97a4a'], far: '#6f5a6e', mid: '#8d6a5f', ground: '#4e3a2a',
    speed: 410, interval: [1.5, 2.2], types: ['shiwei', 'suo', 'zouzhe', 'zhangqin'], length: 7000,
    sealAt: [0.5],
    hint: '极速疾驰！破晓时分，冲向居庸关！',
    gate: false,
    quotes: [
      { src: '《明史 · 武宗本纪》', text: '「丙寅，夜微服出德胜门，如居庸关。辛未，出关，幸宣府。」' },
      { src: '《明史 · 张钦传》', text: '帝疾驰出关，「数问『御史安在』」——一路狂奔，一路回头。' }
    ]
  },
  {
    id: 7, act: '第七幕', title: '断后 · 谷大用守关',
    before: '谷大用奉命守居庸关，\n为皇帝断后、拒追谏诸臣。\n关门，近在眼前。\n——中段的他，会为你护驾。',
    after: '《明史 · 武宗本纪》：\n「令太监谷大用守关，无纵出者。」\n这一次，守关的太监\n成了皇帝的内应。',
    scene: 'pass',
    sky: ['#2d3a5e', '#7a5a72'], far: '#3a3652', mid: '#4d4360', ground: '#2f2a3a',
    speed: 320, interval: [0.95, 1.4], types: ['shiwei', 'suo', 'zouzhe', 'qianjin'], length: 8000,
    sealAt: [0.85],
    hint: '障碍最密！谷大用中段登场——碰触他获得护驾！',
    gate: false,
    quotes: [
      { src: '《明史 · 武宗本纪》', text: '「令太监谷大用守关，无纵出者。」' },
      { src: '《明武宗实录》', text: '「辛未，上度居庸关，遂幸宣府。」' }
    ]
  },
  {
    id: 8, act: '第八幕', title: '出关 · 痛哭失声',
    before: '最后一关。\n变身朱寿，撞开关门！\n或由谷大用开门相送——\n而张钦追至关下，\n将痛哭失声。',
    after: '',
    scene: 'pass',
    sky: ['#2d3a5e', '#7a5a72'], far: '#3a3652', mid: '#4d4360', ground: '#2f2a3a',
    speed: 330, interval: [1.0, 1.6], types: ['shiwei', 'suo', 'zouzhe', 'zhangqin'], length: 12000,
    sealAt: [0.92],                 // 印贴着关口出：变身 6s 足以裹挟到关门，保证以大将军形态出关
    compAt: 0.82,                   // 谷大用提前赶到关下候驾（守关放行，史实：谷大用守关纵帝出）
    hint: '疾驰！变身朱寿，撞开关门，出关！',
    gate: true,
    quotes: [
      { src: '《明史 · 武宗本纪》', text: '「丁未，亲督诸军御之，战五日。辛亥，寇引去，驻跸大同。」' },
      { src: '《明武宗实录》', text: '「是役也，斩虏首十六级，而我军死者五十二人，乘舆几陷。」' }
    ]
  }
];

/* 幕 5 彩蛋：奏折随机挂载的谏言文案（drawZouzhe 漂字） */
const ZOUZHE_MEMOS = [
  '臣恳请陛下回銮！', '伏惟陛下珍重圣躬', '章十上，伏乞圣断',
  '祖宗之法不可废！', '臣等泣血恳谏', '伏阙上书，请罢巡幸'
];

/* ---------- 无限跑酷模式（背景：居庸关夜色） ---------- */
const ENDLESS = {
  scene: 'pass',
  sky: ['#1c2748', '#4a3d66'],
  far: '#2c2a45',
  mid: '#3d3355',
  ground: '#262138'
};

/* ---------- 主菜单背景 ---------- */
const MENU_BG = {
  scene: 'pass',
  sky: ['#2a3560', '#7a5a72'],
  far: '#3a3652',
  mid: '#4d4360',
  ground: '#2f2a3a'
};

/* ---------- 障碍物定义 ---------- */
const OBST_DEF = {
  shiwei: { w: 26, h: 44, fly: false },       // 守关侍卫（地面 · 跳过他）
  suo: { w: 28, h: 20, fly: false },          // 侍卫掷出的锁（明代横式广锁 · 地面 · 跳过）
  zouzhe: { w: 24, h: 14, fly: true },        // 飞来的奏折（空中 · 千万别跳）
  zhangqin: { w: 30, h: 48, fly: false },     // 追击型 BOSS：巡关御史张钦（巡逻→追击，不会跳跃）
  qianjin: { w: 24, h: 240, fly: false }      // v1.2.0 千斤闸（关城吊闸 · 定点时间障碍 · 四拍相位机）
};

/* ---------- 千斤闸（v1.2.0 wip1 · 四拍相位机，调研修订见 Wiki §3.1.1） ----------
 * 拍① 升 1.2s（无碰撞）→ 拍② 顶停 0.7s（通过窗口+节奏锚点）→ 拍③ 前摇 0.35s（震动+音效）→ 拍④ 落闸贴地 0.5s（唯一致死态）
 * 竖屏公平性：玩家不能停——spawn 相位校验保证抵达时必处安全相位带（升半开~顶停），永不「入屏即必死」 */
const QJ = {
  up: 1.2, top: 0.7, tele: 0.35, down: 0.5,   // 四拍时长（s）
  slam: 0.1,                                   // 拍④头部砸地段（0.1s 内 150→0，余下 0.4s 贴地封死）
  w: 24,                                       // 闸体宽（与 OBST_DEF.qianjin.w 一致）
  raise: 150,                                  // 全升后闸底离地净空（玩家高 57 的 2.6 倍，跑过无需操作）
  leaf: 240,                                   // 闸体全高（顶到地；满跳顶点 197px 也越不过）
  warnDist: 420,                               // 预警距离 = 生成点外推距离：闸一生成即在预警带内，屏外全程亮灯（≈1.0-1.4s）
  gap: 260                                     // 与其他障碍的最小水平间距（wip5）：满跳全程水平位移 ≈204px，落地后仍留 ≥56px 地面缓冲
};

/* ---------- 高台（单向平台）v1.3.0 ----------
   敌台垛口薄板：X 轴永不阻挡；Y 轴仅当「上一帧脚底整体在台面之上」才可站立（位置比较法）。
   「薄板=可穿越」视觉惯例：板厚 ≤8px、无支撑柱，玩家一眼读懂单向语义。 */
const PLAT = {
  h: 70,                                       // 台面离地高（现有轻点跳即可上）
  w: 130,                                      // 基准台宽（wip3 80→130；wip4 起为低速基准值，实际宽度按速度自适应）
  wRef: 280,                                   // 宽度基准速（无限模式起步速 280px/s：低于此速不放大）
  wGain: 0.54,                                 // 宽度增益：速度每快 1px/s 台宽 +0.54px——满跳滞空 0.68s 恒定，
                                               // 落台时机窗 = (台宽+20)/速度，按此增益把窗口拉回恒定 ~0.54s
  wMax: 300,                                   // 台宽上限（顶速 520+变身 15% ≈ 600px/s 时 → 300px）
  snap: 24,                                    // 落台吸附带：下落中脚底距台面 ≤24px 且横向在台上 → 直接吸附落台
  th: 8,                                       // 板厚
  edge: 4,                                     // 台缘判定内缩（左右各 4px，防边缘擦碰）
  sealChance: 0.65,                            // 台上放大将军印的概率（wip3：台上拾取引路，学 Temple Run 2「金币位置=操作提示」）
  interval: [6, 9],                            // 生成间隔（s）：wip3 [7,10]→[6,9]，提高习惯曝光（先无限实测期）
  dist: 20 * 150,                              // 无限模式 20 里后登场（wip5 40→20 里：更早建立「高台=第二路线」认知，先实测再配关卡）
  gapObs: 190,                                 // 与飞行奏折最小间距（wip5 起地面障碍不再拒平台生成——平台可生成在障碍上方，见 spawnPlatform）
  dropAir: 0.76,                               // v1.3.3 满跳离台全程滞空 s = 0.68s 满跳 + 70px 台高余程坠落 ≈0.76s——
                                               // 离台落点 = 0.76×速度，随速度线性外移（顶速 600 → 456px）。
                                               // 旧固定 300px 坠落带在高速下盖不住满跳落点（用户实测：跳台下台撞近距离地面障碍）
  dropPad: 150,                                // 落地带垫层 = 落地后反应跑道 0.25s×600px/s：带宽 = dropAir×speed + dropPad
                                               // （顶速 600 → 606px / 起步 280 → 363px），带内不生成任何障碍
  gapGate: 260                                 // 与千斤闸最小间距（= QJ.gap，闸叶全高会扫过台面，互斥）
};
/* 相位推进：o.phase 0=升 1=顶停 2=前摇 3=落闸；o.pt 拍内计时。进前摇/落闸播报音效（读时机关键通道） */
function qjAdvance(o, dt) {
  o.pt += dt;
  const durs = [QJ.up, QJ.top, QJ.tele, QJ.down];
  while (o.pt >= durs[o.phase]) {
    o.pt -= durs[o.phase];
    o.phase = (o.phase + 1) % 4;
    if (o.phase === 3) { AudioSys.gateSlam(); burst(o.x + QJ.w / 2, G - 4, 6, '#8a8494'); }
    else if (o.phase === 2) AudioSys.gateTele();
  }
}
/* 闸体落放比例 0=全升 1=贴地；净空 = 闸底离地高度（<57 即物理不可通过）。
   拍①匀速升起；拍②③全升；拍④前 0.1s 快速砸地（ slamming），余下 0.4s 贴地封死 */
function qjDrop(o) {
  if (o.phase === 0) return 1 - o.pt / QJ.up;
  if (o.phase === 1 || o.phase === 2) return 0;
  return Math.min(1, o.pt / QJ.slam);
}
function qjOpening(o) { return QJ.raise * (1 - qjDrop(o)); }
/* spawn 相位校验：让闸在玩家抵达时恰处安全相位带 A∈[0.6, 1.76]（升半开 75px ~ 顶停末端，留 0.14s 余量）。
   A − t_a 可为负 → 取模回卷，闸可能以「贴地/前摇」态入屏再升起——玩家看得见完整四拍，抵达时必安全 */
function qjCalibrate(o) {
  const tA = (o.x - (PLAYER_X + PLAYER_W)) / Math.max(60, speed);   // 抵达耗时（speed 为生成帧实测值）
  const cycle = QJ.up + QJ.top + QJ.tele + QJ.down;
  const A = 0.6 + Math.random() * (1.76 - 0.6);
  let pos = ((A - tA) % cycle + cycle) % cycle;
  const durs = [QJ.up, QJ.top, QJ.tele, QJ.down];
  o.phase = 0;
  while (pos >= durs[o.phase]) { pos -= durs[o.phase]; o.phase++; }
  o.pt = pos;
}

/* ---------- 运行时状态 ---------- */
let state = 'boot';            // boot=素材加载页（wip3.6，就绪/超时后转 menu）/ menu / story / play / clear / finale / gameover
let paused = false;            // 游戏内暂停（仅 play 态有效；暂停时逻辑冻结、渲染暂停菜单）
let mode = 'level';            // level / endless
let levelIndex = 0;
let gt = 0, last = 0;
let player, obstacles, items, particles, gate;
let dist, speed, spawnT, sealT, transformT, hintT, shakeT;
let reviveInvuln = 0;                  // v1.5.0 再起包复活后的短暂免疫（1.2s）：只免碰撞、不改速度、不触发变身特效与成就判定
let usedSeals, gateDone, finaleT, finaleSmashed, finaleCry;
let outro = false, outroT = 0;          // v1.0.0 出关演出（马里奥式走关）
let outroNext = 'finale';               // 演出去向：幕8='finale' 终章字幕；其余幕='clear' 结算页（v1.0.3 各幕均有驰出演出，不再瞬间冻结）
let jumpCueStage = 0;                   // v1.0.3 幕1 教学：0=无 1=预备（长按教学） 2=现在起跳 3=本局已完成
let jumpCuePassed = 0;                  // v1.0.3 幕1：已过身侍卫计数（教满前 2 个侍卫后收课）
let zouzheCueStage = 0;                 // v1.0.3 幕1 教学：0=无 2=「不好跳」提示中 3=已完成（奏折：别跳跑过去）
let spawnCount = 0;                     // v1.0.3 幕1 教学脚本计数（第1、2障碍=侍卫、第3=奏折）
let firstObstDone = false;              // 幕 3 首障碍必为「锁」的一次性开关
let qjTaught = false;                   // v1.2.0 千斤闸首见教学（每跑一次）
let qjCool = 0;                         // v1.2.0-wip4 千斤闸登场冷却（s）：闸横穿全屏 2.3s，冷却防连续闸成「闸海」
let platforms = [];                     // v1.3.0 高台（单向平台）：{ x: 屏幕x, rel: 相对地面负偏移（防旋转） }
let platT = 0;                          // 高台生成计时器（s）
let platTaught = false;                 // 高台首见教学（每会话一次，不随跑重置）
let yang = null;                        // v1.4.0 杨廷和（幕5 讲席段）：{ x, state, st, t, lectureT, cursor, leaveT }
let projectiles = [];                   // v1.4.0-wip2 批注弹幕：{ kind, x, y, w, h, warn, t }（梁储 moshu 复用此数组）
let hintText = '';
let hintStory = false;   // v1.0.3 提示双通道：剧情播报（true）不受提示开关屏蔽，教学提示（false）受 hintsOn 控制
/* v1.5.3：存档值不再在声明处同步读存储——由 hydrateStore() 启动灌入 → applyStoredState() 复原（见存储层） */
let endlessBest = 0;
let companion = null, companionSpawnAt = -1, companionUsed = false;
let uiButtons = [];
/* v1.0.0 八幕扩关：story 翻页（剧情页/史册页）、菜单选关页、进度解锁 */
let storyPage = 0;              // story 态：0=剧情页 1=史册页
let menuPage = 'main';          // menu 态：main=主菜单 levels=选关页
let unlockedActs = 0;           // v1.5.3：存档值由 applyStoredState 灌入
let hintsOn = true;             // v1.0.3 游戏提示开关（默认开；v1.5.3 由 applyStoredState 从存档恢复）
let tutorUsed = false;          // v1.0.3 幕1教学：首个地面障碍挂起跳提示标（每跑一次）
let assist = false;             // v1.0.3 幕1辅助模式（本幕累计死亡≥3次自动开启，节奏放慢）
function unlockAct(i) {
  if (i > unlockedActs) { unlockedActs = i; store.set('ming_escape_unlocked', String(unlockedActs)); }
}

/* ---------- 成就系统（v1.4.0「功名簿」）----------
 * 平台无关设计（为 TapTap / Steam 上架铺路）：
 *   - 游戏逻辑只在关键节点调用 unlockAch / feirenCheck / yingzhouReached，不感知存储与展示
 *   - 解锁状态持久化走 store（小红书容器本地存储）；换平台只替换这一层，引擎与埋点复用
 *   - 容器「数据不保证永久持久化」：清档后成就可重新达成，没有任何内容依赖成就存档才可触达 */
const ACH = {
  weiwu:   { name: '威武大将军', short: '初通八幕', desc: '初次通过关卡模式全八关' },
  feiren:  { name: '中国人能飞', short: '越过飞行奏折', desc: '在关卡或无限模式跳过一枚正在飞行的奏折（幕 5 掉落的不算）' },
  xuanfu:  { name: '夜趋宣府', short: '奔袭二百三十里', desc: '在无限模式奔袭 230 明里，直抵宣府——朱厚照出关后的第一个驻跸之地' },
  yanghe:  { name: '阳和督师', short: '奔袭四百七十里', desc: '在无限模式奔袭 470 明里，直抵阳和——应州之战的前线大营' },
  yingzhou: { name: '驰赴应州', short: '奔袭五百九十里', desc: '在无限模式奔袭约 590 明里，直抵应州之战战场' },
  /* v1.4.1 功名簿第二辑（9 项）：全部沿用 name/short/desc 三字段与本地存档结构，不加隐藏/稀有度字段 */
  shanshen:  { name: '闪身步', short: '临门身法', desc: '在侍卫即将贴身时起跳，不借变身或护驾干净越过侍卫' },
  duobuqi:   { name: '惹不起躲不起', short: '绕开御史', desc: '跳过巡逻的张钦且不触发追击，不借变身或护驾' },
  dali:      { name: '大力出奇迹', short: '硬撞千斤闸', desc: '变身朱寿期间迎面撞碎一扇千斤闸' },
  niudun:    { name: '牛顿棺材板', short: '踩空硬拔', desc: '走下高台踩空后，一瞬起跳并活着落地' },
  meikai:    { name: '梅开二度', short: '两连撞晕', desc: '同一局内两次引追兵张钦撞障碍退场' },
  maozi:     { name: '帽子戏法', short: '三连撞晕', desc: '同一局内三次引追兵张钦撞障碍退场' },
  dasi:      { name: '大四喜', short: '四连撞晕', desc: '同一局内四次引追兵张钦撞障碍退场' },
  qinzhan:   { name: '亲斩一人', short: '应州一级', desc: '变身朱寿后亲手撞碎首个非张钦障碍' },
  wuzongchu: { name: '无纵出者', short: '关门内应', desc: '第七幕带护驾未消耗的谷大用通关' }
};
const ACH_KEY = 'ming_escape_ach';
let achUnlocked = {};             // v1.5.3：启动存储读取完成后由 applyStoredState 灌入（解析失败按空档处理）
let achToast = null;              // 当前展示的解锁横幅 { id, t }（t 剩余秒数）
let achScroll = 0;                // v1.4.0-wip1.3 功名簿纵向滚动偏移（游戏坐标 px）
let achScrollMax = 0;             // 本帧绘制的最大可滚动量（内容超出视口时 > 0）
let achDragPt = null;             // 功名簿拖拽滚动：指针上一帧屏幕坐标 {x,y}，null = 未在拖拽（wip2.2 主轴随朝向）
function achSave() {
  /* wip3.1 性能修复：localStorage 同步写挪出关键帧（setTimeout 0 = 本帧渲染完再落盘）。
     首次解锁「中国人能飞」恰发生在幕5大跳越飞行奏折的瞬间——原实现同一帧内做
     序列化+同步I/O+四振荡器音效，移动 WebView 上是一次可感知的顿帧 */
  setTimeout(function () { store.set(ACH_KEY, JSON.stringify(achUnlocked)); }, 0);
}
function unlockAch(id) {
  if (!ACH[id] || achUnlocked[id]) return false;
  achUnlocked[id] = 1;
  achSave();
  achToast = { id: id, t: 3.2 };
  AudioSys.transform();           // 复用变身号角：解锁是荣耀时刻
  return true;
}
/* 成就「驰赴应州」阈值（可测纯函数）：约 590 明里 = 居庸关→应州之战战场。
   里程出处（wip1.2）：居庸关→宣府 230 里 + 宣府→阳和 240 里 = 470 里，直取
   《皇明九边考》卷四驿路原文（30+20+30+30+40+20+60 / 60+60+60+60）；
   阳和→应州战场约 120 里（现代约 65~70 公里 ÷ 明里 576m 交叉验证，
   《读史方舆纪要》应州「府南一百二十里」旁证大同盆地里距）。
   1 明里 = 360 步 = 1800 营造尺，营造尺 0.32m → 1 里 ≈ 0.576 公里 */
function yingzhouReached(px) { return px >= 590 * PX_PER_LI; }
/* 三级奔袭链（同一驿路、同一出处，累计里程逐级解锁）：
   夜趋宣府 230 里（居庸关→宣府，六驿）、《皇明九边考》卷四原文逐驿累加 */
function xuanfuReached(px) { return px >= 230 * PX_PER_LI; }
/* 阳和督师 470 里（居庸关→阳和，宣府段四卫），同上前 230 里 + 60×4 */
function yangheReached(px) { return px >= 470 * PX_PER_LI; }
/* 成就「中国人能飞」判定（可测纯函数）：
   水平重叠期间玩家脚底整体高于奏折飞行带（G-100）= 从其头顶越过 → 'crossed'；
   过身后（奏折右缘越出玩家左缘）→ 'pass'。教学说「别跳」，但满跳（顶点 197px）
   恰能从 100px 高的飞行奏折头顶掠过——敢于打破教学直觉的玩家应得此成就。
   撞上即死不会走到结算；掉落型奏折（o.fall，幕 5）全程不计 */
function feirenCheck(o, playerY) {
  if (!o || o.type !== 'zouzhe' || o.fall) return null;
  const d = OBST_DEF.zouzhe;
  const bandTop = G - FLY_OBST_OFFSET;
  if (o.airCrossed) return (o.x + d.w < PLAYER_X) ? 'pass' : 'crossed';
  const overl = PLAYER_X + PLAYER_W > o.x && PLAYER_X < o.x + d.w;
  if (overl && playerY + PLAYER_H <= bandTop) { o.airCrossed = true; return 'crossed'; }
  return null;
}

/* v1.4.1 功名簿第二辑：单局计数/标记（对象引用每次 resetRun 整体换新，跨局不残留；不进 localStorage） */
function newAchRunState() {
  return { zqCrash: 0, transformSmash: 0, coyoteJump: false };
}
let achRun = newAchRunState();

/* 「闪身步」起跳窗口（可测纯函数）：视觉间距 gap = o.x - (PLAYER_X + PLAYER_W)，
   玩家碰撞盒右缘为 PLAYER_X + 25（比视觉右缘 100 内缩 3px），碰撞接触余程为 gap + 6。
   接触前 0.06–0.16s 起跳；已按 60fps 与 dt=0.033 两档、速度 212.5–520、点按至满按各时长模拟验证可过。 */
function shanshenWindowOk(gap, spd) {
  if (!(gap >= 0 && spd > 0)) return false;
  const ct = (gap + 6) / spd;
  return ct >= 0.06 && ct <= 0.16;
}

/* 「闪身步 / 惹不起躲不起」越障跟踪（可测纯状态迁移，仿 feirenCheck 挂在障碍移动循环内）：
   返回待解锁成就 ID（'shanshen' / 'duobuqi'）或 null。
   - 过身（o.x + d.w < PLAYER_X）时障碍右缘已不可能再碰玩家碰撞盒（左缘 PLAYER_X+3），不会「撞死还算跳过」；
   - 全程要求不借变身（transformT 或中途拾印置 >0 立即作废）、不靠护驾撞死（o.dead 作废）；
   - 重叠期须离地且非站台白捡（踩高台从侍卫头顶经过不算身法）；惹不起躲不起全程不得进追击/甩尾。 */
function achJumpCheck(o, pl, transT) {
  if (!o || (!o.achShan && !o.achSkip)) return null;
  const tag = o.achShan ? 'shanshen' : 'duobuqi';
  const d = OBST_DEF[o.type];
  if (o.dead || transT > 0) { o.achShan = false; o.achSkip = false; return null; }
  if (tag === 'duobuqi' && (o.chasing || o.shaken)) { o.achSkip = false; return null; }
  if (pl) {
    const overl = PLAYER_X + PLAYER_W > o.x && PLAYER_X < o.x + d.w;
    if (overl) {
      if (pl.onGround || pl.support) o.achClean = false;
      else o.achAir = true;
    }
  }
  if (o.x + d.w < PLAYER_X) {
    const ok = !!(o.achAir && o.achClean);
    o.achShan = false; o.achSkip = false; o.achAir = false; o.achClean = false;
    return ok ? tag : null;
  }
  return null;
}

/* 「梅开二度 / 帽子戏法 / 大四喜」同局 2→3→4 引怪撞晕链（可测纯函数）：按阈值升序返回，
   由 unlockAch 幂等过滤已解锁项；正常逐次 +1 每次只新跨一级，不会同帧覆盖横幅 */
function zqCrashChainIds(n) {
  const ids = [];
  if (n >= 2) ids.push('meikai');
  if (n >= 3) ids.push('maozi');
  if (n >= 4) ids.push('dasi');
  return ids;
}

/* 「无纵出者」（可测纯函数）：第七幕（levelIndex=6）通关时谷大用仍在跟随护驾。
   关卡模式 companionUsed 保证每幕只登场一次，following 为 true 即护驾从未被消耗。 */
function wuzongchuQualified(lvIdx, comp) {
  return lvIdx === 6 && !!(comp && comp.following);
}

/* ---------- 杨廷和 · 幕5 讲席段（v1.4.0-wip2 弹幕实装）----------
 * 「以老师身份压着朱厚照」的互动模型（时间压力型，与张钦/梁储的空间压力错位）：
 *   ① 老师不动：入画站定后不移动、不碰撞致死——玩家必须从他身前「路过课堂」；
 *   ② 批注即提问：三问固定循环（可背拍）——贴地批注（朱笔扫地）= 跳，
 *      半空批注（朱笔当头）= 别跳；玩家用身体动作「回答」老师的批注，答错（撞上）即死；
 *   ③ 上课减速：开讲期间全场减速 YANG.slow——「讲课的时候谁都别想跑」；
 *   ④ 以臣名君：变身朱寿无效——照讲照批，提示明示（Nioh 3 式假安全窗点破，不做暗算）；
 *   ⑤ 护驾挡批注：谷大用可替陛下挡 1 次批注，挡后讲席缩短（「被搅了局」）。
 * 军规来源（计划书 §二）：循环可背拍(Cuphead) / 反应窗 ≥0.6s(Cuphead 洋葱 0.67s) /
 * 判定窗放宽(NecroDancer) / 前摇即节拍器(掷笔双音) / 假安全窗点破(Nioh 3) */
const YANG_SEG = { enter: 0.35 };    // 幕5 进度 ≥35% 入画（讲席结束由时长驱动，不锁进度）
const YANG = {
  x: 0.72,          // 站位（VW 比例）——他站在路上等你经过，玩家从其身前跑过
                    // wip2.8：0.62→0.72 右移，批注脱手→玩家飞行路径 +~50px，目视来弹时间更长
  slow: 0.85,       // 开讲减速系数（标准档；v1.7.0 三档配置化时并入 YANG.diff）
  warn: 1.5,        // 朱渍影显影时长（s）：落点提前读位（Jetpack 定时事件范式，≥0.6s 军规×2）
                    // wip2.8：1.2→1.5，玩家脚下/头顶红影多亮 0.3s，起跳拍更从容
  fly: 0.90,        // wip2.9 脱手飞行系数：批注以 0.90×世界速左移（wip2.8 为 0.85，用户实测回调），来弹接近段仍被拉长
  duration: 12,     // 讲席时长（s）：站定开讲 → 引疾移疾
  leaveBoost: 55    // 退场拂袖额外离场速度（px/s）
};
/* 批注弹种注册表（弹幕底座 v1.4.0 正式建立，v1.5.0 梁储墨弹复用）：
   zhubi 朱批（幕5 · 杨廷和）：low 贴地带 / high 半空带，跳与不跳由弹带决定；
   moshu 墨弹（v1.5.0 梁储预留）：追驾笏板/奏疏，弹种动词「必须跳」——接口预留不实现 */
const PROJ_DEF = {
  zhubi: {
    w: 20, kill: true,
    lowOff: 34, lowH: 34,    // 贴地带：[G-34, G]（满跳 apex 140px 轻松越过）
    highOff: 107, highH: 24  // 半空带：[G-107, G-83]（玩家身高 57，头顶 G-57，穿行余量 26px）
  }
};
/* 三问固定循环（可背拍，学 Cuphead 拳套循环；绝对时间线，开讲起算）：
   第一问「贴地×2」→ 第二问「半空×2」→ 第三问「交替」；波间天然含 ≥1.5s 喘息。
   玩家第二遍进幕 5 就能背拍——压力来源从「反应」转为「执行背好的拍」 */
const YANG_SEQ = [
  { t: 0.8, kind: 'low' }, { t: 2.7, kind: 'low' },
  { t: 5.2, kind: 'high' }, { t: 7.1, kind: 'high' },
  { t: 9.6, kind: 'low' }, { t: 11.2, kind: 'high' }
];
function yangShouldSpawn(distPx, lvLen) { return distPx >= lvLen * YANG_SEG.enter; }
/* 批注弹带（可测纯函数）：kind → 世界坐标碰撞盒 { y, h } */
function projBand(kind) {
  const d = PROJ_DEF.zhubi;
  return kind === 'high' ? { y: G - d.highOff, h: d.highH } : { y: G - d.lowOff, h: d.lowH };
}
/* 掷批注：批注先「握在手中」显影朱渍影（前摇即节拍器，不判定），显影结束脱手随世界左移飞向玩家；
   半空批注落点地面投影闪烁读位 */
function yangThrow(kind) {
  const band = projBand(kind);
  projectiles.push({
    kind: kind, x: yang.x - 24, y: band.y, w: PROJ_DEF.zhubi.w, h: band.h,
    warn: kind === 'high' ? YANG.warn : YANG.warn * 0.65,  // 贴地批注可直接目视，显影约 2/3（wip2.8：0.72s→0.98s）
    t: 0
  });
  if (kind === 'high') AudioSys.zhubiHigh(); else AudioSys.zhubiLow();   // 前摇即节拍器：低笃=跳 高唰=别跳
}
/* 杨廷和四态推进（每帧调用）：enter 入画 → lecture 开讲（减速+掷批注）→ leave 移疾退场
   时间驱动（duration 12s），不锁进度——讲席中玩家减速慢行，进度自然落后 */
function yangAdvance(mv, dt) {
  if (!yang) return;
  yang.t += dt;
  if (yang.state === 'enter') {
    yang.st = 0;                                          // 候讲：持笏肃立随世界卷动入画
    yang.x -= mv;
    if (yang.x <= VW * YANG.x) {
      yang.x = VW * YANG.x;
      yang.state = 'lecture';
      yang.lectureT = 0;
      /* 讲席清场：既有 zouzhe 全清（含掉落型），生成暂停见 spawnObstacle 调用处——保住幕5「喘」的定位 */
      obstacles = obstacles.filter(function (o) { return o.type !== 'zouzhe'; });
      hintText = '杨阁老当道开讲——听讲！'; hintT = 2.5; hintStory = false;
      AudioSys.alert();
    }
  } else if (yang.state === 'lecture') {
    yang.st = 1;                                          // 开讲：展卷授课
    yang.lectureT += dt;
    while (yang.cursor < YANG_SEQ.length && yang.lectureT >= YANG_SEQ[yang.cursor].t) {
      yangThrow(YANG_SEQ[yang.cursor].kind);
      yang.cursor++;
    }
    if (yang.lectureT >= YANG.duration) {
      yang.state = 'leave';
      yang.leaveT = 0;
      hintText = '杨廷和引疾不入——「教过皇帝读书的老师，在路上等他。」'; hintT = 3; hintStory = true;
    }
  } else if (yang.state === 'leave') {
    yang.leaveT += dt;
    yang.st = yang.leaveT < 0.8 ? 2 : 3;                  // 移疾拱背 → 拂袖快步
    yang.x -= mv + (yang.st === 3 ? YANG.leaveBoost : 0) * dt;
    if (yang.x < -80) yang = null;
  }
}

/* ---------- 画布与自适应布局 ---------- */
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function layout() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  portrait = h > w;
  if (portrait) { VW = 270; VH = 480; } else { VW = 480; VH = 270; }
  const newG = portrait ? 300 : 224;
  if (player) player.y += (newG - G);   // 旋转中保持相对高度
  G = newG;
  /* 高清渲染：画布位图直接匹配窗口设备像素（含 DPR），不再固定 3 倍拉伸 */
  const cssScale = Math.min(w / VW, h / VH);
  const cssW = Math.floor(VW * cssScale);
  const cssH = Math.floor(VH * cssScale);
  canvas.style.width = cssW + 'px';
  canvas.style.height = cssH + 'px';
  let dpr = window.devicePixelRatio || 1;
  if (dpr > 2) dpr = 2;                              // wip3.1 高DPR性能保护 3→2：像素风 2x 已锐利，3x 手机渲染面积 9x→4x（fillText/measureText 光栅成本降约55%，治幕5大跳卡顿）
  if (cssW * dpr > 3840) dpr = 3840 / cssW;          // 超大屏位图上限（4K）
  if (cssH * dpr > 3840) dpr = Math.min(dpr, 3840 / cssH);
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);
  PIXEL_SCALE = canvas.width / VW;                   // 逻辑 → 物理像素（等比）
}
window.addEventListener('resize', layout);
layout();

/* ---------- 工具 ---------- */
function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
function fmtLi(px) { return Math.floor(px / PX_PER_LI); }
/* 行首禁则标点（避头）：这些字符不得出现在行首（v1.5.5 I-8 / I-17） */
const WRAP_NO_HEAD = '。，、；：！？）」』》〉】·…%,.;:!?)';
function wrapText(text, x, y, maxW, lh) {
  /* 先按手动 \n 分段，再按实际宽度自动断行（中文无空格，逐字贪心断行），
     防止竖屏长引文水平溢出屏幕。
     v1.5.5：断行处若新行首字命中行首禁则标点，把上一行末字一并下移一行（避头回退），
     避免「。」「，」「·」被甩到行首孤悬 */
  const paras = String(text).split('\n');
  let yy = y;
  for (let p = 0; p < paras.length; p++) {
    const src = paras[p];
    let line = '';
    for (let i = 0; i < src.length; i++) {
      const ch = src.charAt(i);
      const test = line + ch;
      if (line && ctx.measureText(test).width > maxW) {
        /* 断在空格上时不把空格挪到新行（否则「· 逃。——…」看着像行首孤悬的·）：
           先丢掉行尾空格，再让禁则标点走正常避头回退（v1.5.5 I-17） */
        if (ch === ' ') { continue; }
        /* 间隔号「·」与省略号「…」允许挂在上一行行尾（宽度只多几像素），
           省得它们掉到行首孤悬，也避免把前面的字硬拆出半个词 */
        if (ch === '·' || ch === '…') { line = test; continue; }
        while (line.length > 1 && line.charAt(line.length - 1) === ' ') line = line.slice(0, -1);
        let carry = '';
        if (WRAP_NO_HEAD.indexOf(ch) >= 0 && line.length > 1) {
          carry = line.charAt(line.length - 1);
          line = line.slice(0, -1);
        }
        ctx.fillText(line, x, yy);
        yy += lh;
        line = carry + ch;
      } else {
        line = test;
      }
    }
    if (line) { ctx.fillText(line, x, yy); yy += lh; }
  }
  return yy;
}
/* 单行文本按当前 ctx.font 截断到 maxW 内，超出补「…」（v1.5.5 I-7 榜单长昵称不压分数） */
function fitText(text, maxW) {
  const s = String(text == null ? '' : text);
  if (!(maxW > 0)) return '';
  if (ctx.measureText(s).width <= maxW) return s;
  let cut = s.length;
  while (cut > 1 && ctx.measureText(s.slice(0, cut) + '…').width > maxW) cut--;
  const out = s.slice(0, cut) + '…';
  return ctx.measureText(out).width <= maxW ? out : '…';
}

/* ---------- 流程控制 ---------- */
function currentLevel() { return mode === 'level' ? LEVELS[levelIndex] : null; }

function resetRun() {
  player = { y: G - PLAYER_H, vy: 0, onGround: true, support: null, form: 'zhuhouzhao', animT: 0, landT: 0, coyote: 0, jumpBuf: 0 };
  obstacles = [];
  items = [];
  platforms = [];                       // v1.3.0 高台
  platT = 5;                            // 开跑 5s 后才可能出首个平台（教学脚本前 5 障碍不受打扰）
  particles = [];
  gate = null;
  dist = 0;
  speed = 0;
  spawnT = 1.4;
  sealT = 9 + Math.random() * 5;
  transformT = 0;
  reviveInvuln = 0;
  hintT = 4.5;
  shakeT = 0;
  usedSeals = [];
  gateDone = false;
  finaleT = 0;
  finaleSmashed = false;
  finaleCry = false;
  companion = null;
  companionUsed = false;
  companionSpawnAt = mode === 'endless' ? 1500 + Math.random() * 2000 : -1;
  outro = false; outroT = 0;
  firstObstDone = false;
  tutorUsed = false;
  jumpCueStage = 0;
  jumpCuePassed = 0;
  zouzheCueStage = 0;
  spawnCount = 0;
  qjCool = 0;
  yang = null;
  projectiles = [];
  achRun = newAchRunState();             // v1.4.1 功名簿扩充：单局计数与土狼跳标记清零
  paused = false;
}

function startLevel(i) {
  mode = 'level';
  levelIndex = i;
  resetRun();
  hintText = LEVELS[i].hint; hintStory = (i !== 0);   // 幕1开场=基本操作教学（可屏蔽）；幕2-8开场=剧情导览（不屏蔽）
  /* v1.0.3 幕1辅助：本幕累计死亡≥3次自动开启（隐性防卡关，不改变判定只放慢节奏） */
  assist = (i === 0 && (parseInt(store.get('ming_escape_a1dies') || '0', 10) || 0) >= 3);
  if (assist) hintText = '辅助模式：节奏放慢 15% —— 长按跳得更高，看到「跳！」再起跳！'; hintStory = true;
  storyPage = 0;
  state = 'story';
}

/* ---------- v1.4.0-wip4 小红书端能力：万里榜 + 关注作者 ----------
   依据《小工具云存储&排行榜 JS API 接入说明》与《小工具 JS API》§3.15：
   - 能力探测：无 isSupport，一律方法存在性判断；容器外 window.xhs 为 undefined → 全部降级隐藏
   - 客户端门槛 9.51+：buildVersion ≥ 9510（末 3 位为编译序号，忽略；取不到版本号时以方法存在为准）
   - 万里榜：submitScore 只留最好成绩（低分提交无害）；getRankList 前百 + getMyRank 三态
     错误码：2002 榜单未就绪（退避 500/1/2/4s，绝不渲染成空榜）｜1005/10003 未授权（隐藏入口）
     1004 分数越界（计分已钳制，静默）｜2008/2999 提交场景不重试，无感降级
   - 关注作者：followAuthor / getFollowStatus；follow_status -1 失败 / 0 未关注 / 1 已关注 / 2 本人
     频控：确认框每账号每工具每自然日最多 10 次（15404 达上限提示；20002 关闭 / 10003 进行中静默）
   - 合规红线：只用平台返回的昵称头像，不自行采集或存储用户小红书资料 */
const XHS = {
  hasRank: false,
  hasReward: false,      // v1.5.0 赞赏（rewardAuthor）
  hasRetention: false,   // v1.5.0 关闭赞赏挽留（setCloseRetentionEnabled）
  hasPostNote: false,    // v1.5.0 带图发笔记（postNote）
  hasShare: false,       // v1.5.0 小工具分享面板（share）
  hasTempFile: false,    // v1.5.0 base64 转临时文件（writeTempFile）
  bv: 0,                 // 客户端版本判断值（末 3 位为编译序号，已在比较前 /1000 抹平）
  mt: function () { return (window.xhs && window.xhs.miniTool) ? window.xhs.miniTool : null; }
};
/* 能力探测（v1.5.0；v1.5.3 版本读取对齐在线文档 §3.6）：
   - 无 isSupport，一律按方法存在性判断；容器外 window.xhs 为 undefined → 全部降级隐藏
   - 版本：同步 launchOptions.miniToolEnv.buildVersion（文档首选）→ 旧字段 buildVersion / getBuildVersion() 兼容；
     getLaunchOptions() 异步兜底在 hydrateStore 里做，取到有效版本后调 xhsApplyCapabilities() 重算
   - 取不到版本号（XHS.bv=0）时非存储类能力仍以方法存在为准；存储层不得走兼容路径（见 hydrateStore）
   - 各能力按文档标注的最低客户端分别设门槛：榜单 9.51 / 赞赏·挽留 9.53.3 /
     分享 9.53 / postNote 9.43+ / 存相册 9.42+ / writeTempFile 未标注（有方法即可）
   - 关注作者（followAuthor / getFollowStatus）已于 2026-11-30 24:00 下线，v1.5.0 整段移除
     （平台公告要求移除依赖关注状态的相关逻辑；查询接口下线后统一返回「已关注」） */
function xhsApplyCapabilities() {
  const m = XHS.mt();
  XHS.hasRank = XHS.hasReward = XHS.hasRetention = XHS.hasPostNote = false;
  XHS.hasShare = XHS.hasTempFile = false;
  if (!m) { XHS.bv = 0; return; }
  const bv = XHS.bv;
  function ver(min) { return (bv === 0) ? true : (bv >= min); }
  XHS.hasRank = ver(9510) && typeof m.submitScore === 'function' && typeof m.getRankList === 'function' && typeof m.getMyRank === 'function';
  XHS.hasReward = ver(9533) && typeof m.rewardAuthor === 'function';
  XHS.hasRetention = XHS.hasReward && ver(9533) && typeof m.setCloseRetentionEnabled === 'function';
  XHS.hasPostNote = ver(9420) && typeof m.postNote === 'function';
  XHS.hasShare = ver(9530) && typeof m.share === 'function';
  XHS.hasTempFile = typeof m.writeTempFile === 'function';
}
function xhsDetect() {
  XHS.bv = 0;
  if (!XHS.mt()) { xhsApplyCapabilities(); return; }
  const bv = readBuildVersion(window.xhs.launchOptions) || readLegacyBuildVersion(window.xhs);
  XHS.bv = getClientVersion(bv) || 0;   // 判断值（末 3 位编译序号已在 /1000 时抹平）
  xhsApplyCapabilities();
}

/* ----- 端能力 toast（区别于成就横幅） ----- */
let miniToastData = null;          // { text, t }
function miniToast(text) { miniToastData = { text: text, t: 2.4 }; }
function drawMiniToast() {
  if (!miniToastData) return;
  const a = Math.min(1, miniToastData.t / 0.4);
  ctx.save(); ctx.globalAlpha = a;
  ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
  const w = ctx.measureText(miniToastData.text).width + 28;
  const y = portrait ? VH - 96 : VH - 60;
  ctx.fillStyle = 'rgba(10,10,18,0.88)'; ctx.fillRect(VW / 2 - w / 2, y, w, 26);
  ctx.strokeStyle = 'rgba(255,215,106,0.5)'; ctx.lineWidth = 1; ctx.strokeRect(VW / 2 - w / 2 + 0.5, y + 0.5, w - 1, 25);
  ctx.fillStyle = '#ffd76a'; ctx.fillText(miniToastData.text, VW / 2, y + 17);
  ctx.restore();
}

/* ----- 万里榜 ----- */
const RANK = {
  from: 'menu', tab: 'week', status: 'idle',   // idle / loading / ok / error
  list: [], mine: null, errMsg: '',
  scroll: 0, scrollMax: 0, dragPt: null,
  reqId: 0, backoffN: 0, pending: false
};
const RANK_PERIODS = [
  { key: 'all', label: '总' }, { key: 'month', label: '月' },
  { key: 'week', label: '周' }, { key: 'day', label: '日' }
];
function rankPeriodLabel(key) {
  for (let i = 0; i < RANK_PERIODS.length; i++) if (RANK_PERIODS[i].key === key) return RANK_PERIODS[i].label;
  return '周';
}
function openRank(from) {
  RANK.from = from; RANK.scroll = 0;
  state = 'rank';
  loadRank(true);
}
function closeRank() { state = RANK.from; }
function rankSetTab(key) {
  if (RANK.tab === key) return;
  RANK.tab = key; RANK.scroll = 0;
  loadRank(true);
}
function rankSubmit(li) {
  const m = XHS.mt();
  if (!XHS.hasRank || !m || RANK.pending) return;
  const score = Math.max(0, Math.min(99999, Math.floor(li)));   // [PLACEHOLDER] 上限依平台榜单配置区间校准
  RANK.pending = true;
  m.submitScore({ board: 1, score: score }).then(function (r) {
    RANK.pending = false;
    if (r && typeof r.score === 'number' && r.score > 0) miniToast('万里榜 · 历代最佳 ' + r.score + ' 里');
  }).catch(function (e) {
    RANK.pending = false;
    const c = e && e.errCode;
    if (c === 1005 || c === 10003) XHS.hasRank = false;   // 未授权 / 白名单拒绝：全部入口消失
  });
}
function loadRank(force) {
  const m = XHS.mt();
  if (!XHS.hasRank || !m) { RANK.status = 'error'; RANK.errMsg = '万里榜暂未开榜'; return; }
  if (RANK.status === 'loading' && !force) return;
  const req = ++RANK.reqId;
  RANK.status = 'loading'; RANK.backoffN = 0; RANK.mine = null;
  function fetchList() {
    m.getRankList({ board: 1, period: RANK.tab }).then(function (res) {
      if (req !== RANK.reqId) return;                       // 过期请求（已切 tab）丢弃
      RANK.list = (res && res.data) || [];
      RANK.status = 'ok';
      fetchMine();
    }).catch(function (e) {
      if (req !== RANK.reqId) return;
      const c = e && e.errCode;
      if (c === 1005 || c === 10003) { XHS.hasRank = false; RANK.status = 'error'; RANK.errMsg = '万里榜暂未开榜'; return; }
      if (c === 2002 && RANK.backoffN < 4) {                // 榜单未就绪：500ms/1s/2s/4s 退避
        RANK.backoffN++;
        setTimeout(function () { if (req === RANK.reqId) fetchList(); }, 500 * Math.pow(2, RANK.backoffN - 1));
        return;
      }
      RANK.status = 'error';
      RANK.errMsg = c === 2002 ? '榜单暂未就绪，稍后再来' : '榜单加载失败，请稍后再试';
    });
  }
  function fetchMine() {
    m.getMyRank({ board: 1, period: RANK.tab }).then(function (r) {
      if (req !== RANK.reqId) return;
      RANK.mine = r || { status: 'NO_SCORE' };
    }).catch(function () { if (req === RANK.reqId) RANK.mine = { status: 'NO_SCORE' }; });
  }
  fetchList();
}
/* 平台头像异步加载：就绪前用首字色块兜底，下一帧自动替换；null/失败 → 色块 */
const AV_CACHE = {};
function drawAvatar(url, name, cx, cy, r, seed) {
  let img = null;
  if (url) {
    let c = AV_CACHE[url];
    if (!c) {
      c = { img: null, ready: false, failed: false };
      AV_CACHE[url] = c;
      const im = new Image();
      im.onload = function () { c.img = im; c.ready = true; };
      im.onerror = function () { c.failed = true; };
      im.src = url;
    }
    if (c.ready) img = c.img;
  }
  const pal = ['#4a4660', '#5a4a3a', '#3a4a5a', '#544058'];
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  if (img) {
    const s = Math.min(img.width, img.height);
    ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, cx - r, cy - r, r * 2, r * 2);
  } else {
    ctx.fillStyle = pal[seed % pal.length];
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    ctx.fillStyle = '#d8d4e4'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText((name || '无').charAt(0), cx, cy + 3);
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
}
/* 结算页入口（v1.5.0）：无限模式 = 晒成绩 + 万里榜；过关页 = 晒本幕。v1.4.2 的关注作者入口已随
   followAuthor / getFollowStatus 接口下线整段移除（平台公告 2026-11-30 24:00 起）。 */
function drawGameoverXhsEntries() {
  /* 横屏按钮行 y150 h26（150..176）→ 晒成绩 182..204、万里榜 210..234、赏药丸 240..；竖屏同理顺延 */
  const yRank = portrait ? 304 : 210;
  const yShare = portrait ? 276 : 182;
  if (XHS.hasRank) {
    ctx.fillStyle = 'rgba(20,24,34,0.85)'; ctx.fillRect(VW / 2 - 90, yRank, 180, 24);
    ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 1;
    ctx.strokeRect(VW / 2 - 89.5, yRank + 0.5, 179, 23);
    ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('万里榜 · 谁跑得更远 ▸', VW / 2, yRank + 16);
    uiButtons.push({ x: VW / 2 - 90, y: yRank, w: 180, h: 24, cb: function () { openRank('gameover'); } });
  }
  sharePill(VW / 2 - 90, yShare, 180, 22, '晒成绩 ▸', function () { openShare('endless'); });
}
/* 通用分享药丸（v1.5.0）：结算页 / 通关页共用；主色暗金描边、不抢「再来一次」的视觉权重 */
function sharePill(x, y, w, h, label, cb) {
  if (!canShareScores()) return;   // 容器外 / 旧客户端：晒成绩入口整体隐藏（核心玩法不受影响）
  ctx.fillStyle = 'rgba(20,24,34,0.85)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 4);
  uiButtons.push({ x: x, y: y, w: w, h: h, cb: cb });
}

function startEndless() {
  mode = 'endless';
  assist = false;
  resetRun();
  hintText = '点按跳跃 · 拾「大将军印」变身朱寿！'; hintStory = true;
  state = 'play';
}

/* ============================================================
 * v1.5.0 红线（写入代码，待测试断言）：
 *   1. 全渠道（小红书小工具 / GitHub Pages / bilibili toy）核心体验永久免费、无广告、无付费墙。
 *   2. 收入机制只有两类，且都是「自愿」：① 自愿打赏（平台 rewardAuthor 客户端托管收费）；
 *      ② 随打赏赠送的补充内容（再起一次机会 / 护驾符）。赠礼是纯增益、非消耗品、不卡进度，
 *      免费玩家不花一分钱也能通关全部 8 幕 + 无限模式，任何关卡入口都不要求打赏/分享解锁。
 *   3. 不接第三方广告、不接站外支付、不索取任何个人信息。
 * ============================================================ */
const MONETIZE = { freeCore: true, ads: false, paywall: false, donationOnly: true };

/* ----- v1.5.0 自愿打赏赠礼（DROP / GIFT）-----
   边界（都是硬约束）：
   - 免费玩家零依赖：所有入口必须在未打赏时也完整可用；赠礼只在「已经主动打赏过」之后才发放。
   - 不依赖支付回执：rewardAuthor 成功只回 'rewardAuthor:ok'，不回传金额/是否支付（文档 §3.18），
     所以「是否打赏过」只能靠我们自己的本地标记 GIFT.rewarded 判断——用户点了赞赏按钮即视为一次
     自愿打赏（即使中途取消，平台侧也不会产生扣费）。
   - 发放幂等 + 上限：每次打赏只发一次赠礼，每天最多 3 次（防重复弹与滥用），标记持久化。
   - 非消耗品：再起包 = 本局死亡前多承受一次碰撞（不扣次数之外的任何资源，不改变速度/分数/成就判定）；
     护驾符 = 复活后额外召唤一次谷大用护驾（与关卡中本来就会登场的谷大用同机制，不叠加）。
   - 不付费也能拿到：无付费墙、无广告解锁、无强制付费、无任何形式的有偿复活入口。 */
const GIFT = {
  revives: 0,      // 待用「再起包」次数
  guard: 0,        // 待用「护驾符」张数
  rewarded: false, // 是否已进行过一次自愿打赏（用于解锁赠礼资格）
  dayKey: '',      // 今日日期键，跨天重置今日发放计数
  dayCount: 0,     // 今日已发放的打赏赠礼次数（上限 3）
  pending: false,  // 赞赏流程进行中（防重复调起）
  runsThisSession: 0
};
const GIFT_KEY = 'ming_escape_gift';
const GIFT_REVIVE_PER_DAY = 3;
const GIFT_REVIVE_MAX = 3;     // 再起包库存上限（防刷/防误操作堆叠）
const GIFT_GUARD_MAX = 3;
function applyGiftState() {
  /* v1.5.3：从存档恢复赠礼库存与每日计数；启动读取完成前按 0 库存默认值（由 applyStoredState 再次调用） */
  try {
    const gs = JSON.parse(store.get(GIFT_KEY) || '{}') || {};
    GIFT.revives = Math.max(0, Math.min(GIFT_REVIVE_MAX, gs.revives | 0));
    GIFT.guard = Math.max(0, Math.min(GIFT_GUARD_MAX, gs.guard | 0));
    GIFT.rewarded = !!gs.rewarded;
    GIFT.dayKey = typeof gs.dayKey === 'string' ? gs.dayKey : '';
    GIFT.dayCount = gs.dayCount | 0;
  } catch (e) {}
}
applyGiftState();
function giftSave() {
  try { store.set(GIFT_KEY, JSON.stringify({ revives: GIFT.revives, guard: GIFT.guard, rewarded: GIFT.rewarded, dayKey: GIFT.dayKey, dayCount: GIFT.dayCount })); } catch (e) {}
}
function todayKey() {
  const d = new Date();
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
}
/* 发放赠礼（幂等 + 每日 3 次上限）：仅在用户已完成一次自愿打赏后调用。
   返回 true 表示本次发放成功，false 表示今日已达上限（此时仅提示、不发放）。 */
function grantRewardGift() {
  const k = todayKey();
  if (GIFT.dayKey !== k) { GIFT.dayKey = k; GIFT.dayCount = 0; }
  if (GIFT.dayCount >= GIFT_REVIVE_PER_DAY) return false;
  GIFT.dayCount++;
  /* 随打赏赠送：1 个再起包 + 1 张护驾符（各自有库存上限；满了就只发另一项，都满了仍计次但不再堆叠） */
  if (GIFT.revives < GIFT_REVIVE_MAX) GIFT.revives++;
  if (GIFT.guard < GIFT_GUARD_MAX) GIFT.guard++;
  giftSave();
  return true;
}
/* 打赏入口（自愿）：先能力探测；9.53.3 以下静默隐藏，核心玩法不受影响。
   点按 → 调起平台赞赏 → 成功后发赠礼（再起包）并 toast；取消/失败不扣任何东西。 */
function onRewardTap() {
  const m = XHS.mt();
  if (!XHS.hasReward || GIFT.pending) return;
  GIFT.pending = true;
  m.rewardAuthor().then(function () {
    GIFT.pending = false;
    GIFT.rewarded = true;
    if (grantRewardGift()) miniToast('多谢赏赐 · 赠「再起包」与「护驾符」各一份');
    else { giftSave(); miniToast('今日谢礼已满，明天再来'); }
  }).catch(function (e) {
    GIFT.pending = false;
    const c = e && e.errCode;
    if (c === 20002) miniToast('操作已取消');
    else if (c === 15404) miniToast('今日赞赏已达上限，明天再来');
    /* 其它错误静默：不影响核心玩法 */
  });
}
/* 打赏入口药丸（4 个位置共用）：仅 hasReward 且已打过赏 / 或首次可打赏时显示。
   文案「赏」字低调、不闪烁诱导；容器外隐藏，核心入口永不依赖它。 */
function drawRewardPill(x, y, w, h, withCtxText) {
  if (!XHS.hasReward) return;
  ctx.save();
  ctx.globalAlpha = 0.78 + 0.22 * Math.sin(gt * 2.0);
  ctx.fillStyle = 'rgba(255,215,106,0.10)'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255,215,106,0.45)'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('赞赏作者', x + w / 2, y + h / 2 + 3);
  ctx.restore();
  uiButtons.push({ x: x, y: y, w: w, h: h, cb: onRewardTap });
}
/* 死亡时消费「再起包」（v1.5.0）：仅当玩家已打赏过且有库存才可用；免费玩家永远不会走到这里 */
function canUseRevive() { return GIFT.rewarded && GIFT.revives > 0; }
/* 死亡瞬间自动抵扣（而不是弹窗问「要不要复活」）：
   - 挡住本次致死碰撞、原地满状态、给 1.2s 免疫缓冲；
   - 不扣进度、不改速度、不重置连击/成就计数、不弹付费广告；
   - 仅已打赏过的玩家才会触发；免费玩家此函数恒 false → 走原 die() 流程，行为与 v1.4.2 完全一致。 */
function armReviveOnDeath() {
  if (!canUseRevive()) return false;
  GIFT.revives--;
  giftSave();
  player.y = G - PLAYER_H;
  player.vy = 0; player.onGround = true; player.support = null;
  reviveInvuln = 1.2;   // 只免碰撞的短暂缓冲：不复用 transformT（那会提速 15%、撞碎障碍并触发变身成就）
  shakeT = 0.15;
  hintText = '再起包：陛下神威，再冲一次！'; hintT = 2.2; hintStory = true;
  return true;
}
/* 保留旧名 useRevive 作为别名（外部/测试若引用），语义同 armReviveOnDeath */
function useRevive() { return armReviveOnDeath(); }
/* 打赏赠礼「护驾符」（v1.5.0）：无限模式内主动召唤一次谷大用护驾。
   边界：
   - 只在无限模式可用——关卡模式每幕谷大用只登场一次，且成就「无纵出者」以「护驾未消耗」为判定，
     赠礼不得动摇成就分发（付费/赠礼不能换成就）。
   - 已有护驾在场时不消耗（不叠加、不覆盖）。
   - 免费玩家看不到这个入口（GIFT.guard 恒 0）。 */
function canUseGuardCharm() {
  return mode === 'endless' && state === 'play' && !paused && !outro && GIFT.guard > 0 && !companion;
}
function consumeGuardCharm() {
  if (!canUseGuardCharm()) return false;
  GIFT.guard--;
  giftSave();
  companion = { x: VW - 60, y: G - COMP_H, vy: 0, onGround: true, animT: 0, following: true };
  hintText = '护驾符：谷大用又来了！'; hintT = 2.2; hintStory = true;
  AudioSys.alert();
  return true;
}

/* ============================================================
 * v1.5.0 晒成绩 / 战报（SHARE）
 *   入口：结算页「晒成绩 ▸」、通关页「晒本幕」、终章「晒战报」、主菜单「我的战报」。
 *   渠道按能力分别降级：postNote（带图发笔记）→ share（站内分享面板）→
 *   复制文案（剪贴板/文本兜底）→ 始终有「我的战报」页可看。
 *   容器外（浏览器/GitHub Pages/bilibili toy）不渲染任何分享入口，玩法完全不受影响。
 * ============================================================ */
const SHARE = {
  from: 'menu',            // gameover / clear / finale / menu
  data: null,              // 本次战报快照（endless/level/clear/finale 共用一份结构）
  ch: {},                  // 渠道可用性快照（this xhsDetect 后填充）
  busy: false,             // 正在生成/上传中（防重复点击）
  lastMsg: ''
};
/* 战报快照：由当前状态生成（纯函数，可测）。字段：
   mode, li, best, clearedActs, achDone, achTotal, levelIdx, smashed, dateKey
   注意：不含任何用户身份信息（不采集/不存储小红书昵称头像——平台合规红线） */
function makeReportData() {
  const ids = Object.keys(ACH);
  let done = 0;
  for (let i = 0; i < ids.length; i++) if (achUnlocked[ids[i]]) done++;
  let li = 0, best = endlessBest, cleared = Math.min(8, unlockedActs);
  let lvIdx = -1, smashed = false;
  if (mode === 'endless') {
    li = fmtLi(dist);
  } else if (mode === 'level') {
    lvIdx = levelIndex;
    li = 0;
  }
  // 终章：finale 态通过 startLevel(7) 进入，mode==='level' && levelIndex===7
  if (mode === 'level' && levelIndex === 7) { smashed = !!finaleSmashed; cleared = Math.max(cleared, 8); }
  return {
    mode: mode, li: li, best: best, cleared: cleared,
    achDone: done, achTotal: ids.length, levelIdx: lvIdx, smashed: smashed,
    dateKey: todayKey()
  };
}
/* 战报标题/副题文案（纯函数，可测） */
function reportTitle(d) {
  if (!d) return '居庸关';
  if (d.mode === 'endless') return (d.li >= d.best && d.best > 0 && d.li === d.best) ? '新纪录 · ' + d.best + ' 里' : '奔袭 ' + d.li + ' 里';
  if (d.levelIdx === 7) return d.smashed ? '出关 · 撞碎关门' : '出关 · 应州大捷';
  if (d.levelIdx >= 0) return '第 ' + (d.levelIdx + 1) + ' 幕 · 完';
  return '居庸关';
}
function reportBody(d) {
  if (!d) return '';
  const L = [];
  if (d.levelIdx >= 0) L.push('第 ' + (d.levelIdx + 1) + ' / 8 幕');
  L.push('已解锁 ' + d.cleared + ' / 8 幕');
  L.push('成就 ' + d.achDone + ' / ' + d.achTotal);
  if (d.best > 0) L.push('最远 ' + d.best + ' 里');
  L.push('正德十二年 · 逃');
  return L.join(' · ');
}
/* 生成战报海报（Canvas 2D，竖屏 3:4，供 postNote / share / 存相册）：
   返回 dataURL（png）或 null（画布不可用）。不依赖任何外部资源，字体用系统 sans-serif。 */
function makeReportPoster(d) {
  try {
    const W = 360, H = 480;
    let cv = null;
    if (typeof document !== 'undefined' && document.createElement) {
      cv = document.createElement('canvas');
      cv.width = W; cv.height = H;
    }
    if (!cv || !cv.getContext) return null;
    const g = cv.getContext('2d');
    if (!g) return null;
    // 背景（暗金墨绿）
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#1a1410'); bg.addColorStop(1, '#241a12');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    // 边框
    g.strokeStyle = '#c9a53e'; g.lineWidth = 2; g.strokeRect(10, 10, W - 20, H - 20);
    // 顶标
    g.fillStyle = '#c9a53e'; g.font = 'bold 13px sans-serif'; g.textAlign = 'center';
    g.fillText('正德十二年 · 逃', W / 2, 44);
    // 主标题
    g.fillStyle = '#ffd76a'; g.font = 'bold 30px sans-serif';
    g.fillText(reportTitle(d), W / 2, 90);
    // 主体数据
    g.fillStyle = '#e8e4d8'; g.font = '15px sans-serif';
    const lines = reportBody(d).split(' · ');
    let yy = 140;
    for (let i = 0; i < lines.length; i++) { g.fillText(lines[i], W / 2, yy); yy += 26; }
    // 分隔线
    g.strokeStyle = 'rgba(201,165,62,0.5)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(40, 232); g.lineTo(W - 40, 232); g.stroke();
    // 史料引文
    g.fillStyle = '#b8a878'; g.font = '11px sans-serif';
    g.fillText('「钦闻，追之，已不及。」', W / 2, 268);
    g.fillText('——《明史 · 张钦传》', W / 2, 286);
    // 成就进度条
    const done = d.achDone, tot = d.achTotal || 14;
    const bw = 250, bx = (W - bw) / 2, by = 330;
    g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(bx, by, bw, 12);
    g.fillStyle = '#ffd76a'; g.fillRect(bx, by, bw * Math.min(1, done / tot), 12);
    g.strokeStyle = '#c9a53e'; g.lineWidth = 1; g.strokeRect(bx + 0.5, by + 0.5, bw - 1, 11);
    g.fillStyle = '#9fe8b8'; g.font = 'bold 12px sans-serif';
    g.fillText('功名簿 ' + done + ' / ' + tot, W / 2, by + 32);
    // 底部落款
    g.fillStyle = '#8a86a0'; g.font = '10px sans-serif';
    g.fillText('《朱厚照出居庸关·逃》', W / 2, H - 34);
    return cv.toDataURL('image/png');
  } catch (e) { return null; }
}
/* 文案兜底（无 postNote/share 时也能「晒」）：可用于复制到剪贴板或用户手动发笔记 */
function reportText(d) {
  if (!d) return '';
  const t = reportTitle(d);
  const b = reportBody(d);
  const hist = (d.mode === 'level' && d.levelIdx === 7 && d.smashed) ? '大将军印一印拍碎居庸关关门。' : '';
  return '「' + t + '」' + b + '。' + hist + '——《朱厚照出居庸关·逃》';
}
/* 渠道可用性（能力探测后的静态快照；容器外全部 false） */
function canShareScores() {
  const host = window.location && window.location.hostname || '';
  return !/(^|\.)github\.io$/i.test(host) && !!XHS.mt() && (XHS.hasPostNote || XHS.hasShare);
}
function shareChannels() {
  return { postNote: XHS.hasPostNote, share: XHS.hasShare, tempFile: XHS.hasTempFile };
}
function openShare(from) {
  if (!canShareScores()) { miniToast('当前环境暂不支持分享'); return; }
  SHARE.from = from || 'menu';
  SHARE.data = makeReportData();
  SHARE.busy = false; SHARE.lastMsg = '';
  state = 'share';
}
/* 关闭分享卷 → 回到来源态（share 是一个「卷」，不改变当前玩法状态；关闭后恢复原状态） */
function closeShare() {
  state = (SHARE.from === 'gameover' || SHARE.from === 'clear' || SHARE.from === 'finale') ? SHARE.from : 'menu';
}
/* 分享动作 1：带图发小红书笔记（postNote）——1 张海报；mentionAuthor 需 9.62+，低版本省略该字段 */
function shareToNote() {
  if (!canShareScores()) return;
  if (!XHS.hasPostNote || SHARE.busy) return;
  const m = XHS.mt();
  const d = SHARE.data || makeReportData();
  const poster = makeReportPoster(d);
  if (!poster) { miniToast('海报生成失败，请稍后再试'); return; }
  SHARE.busy = true;
  const args = {
    title: ('《朱厚照出居庸关》' + reportTitle(d)).slice(0, 20),
    content: (reportText(d) + '\n\n#朱厚照出居庸关 #居庸关 #历史向游戏').slice(0, 1000),
    pageType: 'photo_publish',
    mediaInfo: { image_resources: [{ url: poster }] }
  };
  if (XHS.bv === 0 || XHS.bv >= 9620) args.mentionAuthor = 'template2';
  m.postNote(args).then(function () {
    SHARE.busy = false;
    miniToast('已打开笔记发布页，可继续编辑后发布');
  }).catch(function (e) {
    SHARE.busy = false;
    const c = e && e.errCode;
    if (c === 15501) { XHS.hasPostNote = false; miniToast('图片格式不被支持，已隐藏发笔记入口'); }
    else miniToast('发笔记暂不可用，可改用分享');
  });
}
/* 分享动作 2：站内分享面板（share，仅全屏容器；每天每工具 10 次频控，15503 达上限） */
function shareToPanel() {
  if (!canShareScores()) return;
  if (!XHS.hasShare || SHARE.busy) return;
  const m = XHS.mt();
  const d = SHARE.data || makeReportData();
  const poster = makeReportPoster(d);
  if (!poster) { miniToast('海报生成失败，请稍后再试'); return; }
  SHARE.busy = true;
  m.share({ type: 'image', image_resource: poster }).then(function () {
    SHARE.busy = false;
    miniToast('分享面板已打开');
  }).catch(function (e) {
    SHARE.busy = false;
    const c = e && e.errCode;
    if (c === 15503) miniToast('今日分享次数已达上限');
    else if (c === 15502) miniToast('请在游戏内全屏时分享');
    else miniToast('分享暂不可用');
  });
}
/* 战报文案兜底（v1.5.3）：容器禁用剪贴板写接口（在线文档 §4.1），
   按端能力规范改为「展示可选中文本，引导用户长按 / 选中后手动复制」——弹窗由 legend.js 的 openCopyBox 打开 */
function copyReportText() {
  if (!canShareScores()) return;
  const d = SHARE.data || makeReportData();
  const t = reportText(d);
  SHARE.lastMsg = t;
  if (typeof window.openCopyBox === 'function' && window.openCopyBox(t)) return;
  miniToast('长按选中上方文案手动复制');
}

/* v1.5.0 我的战报页（功名簿内 tab）：展示成绩 + 分享入口，免费玩家也能看 */
let achTab = 'ach';               // 'ach' | 'report' | 'share'
function openReportTab() { menuPage = 'ach'; achTab = 'report'; achScroll = 0; }
function openShareTab() { if (!canShareScores()) return; SHARE.data = makeReportData(); menuPage = 'ach'; achTab = 'share'; achScroll = 0; }

function toMenu() { paused = false; menuPage = 'main'; state = 'menu'; }

function retry() {
  if (mode === 'level') startLevel(levelIndex);
  else startEndless();
}

function nextLevel() {
  if (levelIndex + 1 < LEVELS.length) startLevel(levelIndex + 1);
  else toMenu();
}

/* ---------- 输入 ---------- */
function jump() {
  if (state !== 'play' || paused || outro) return;
  if (player.onGround || player.coyote > 0) {
    const fromGround = player.onGround && !player.support;   // v1.4.1 闪身步/惹不起躲不起限地面起跳（不含站台起跳）
    const usedCoyote = (!player.onGround && player.coyote > 0); // v1.4.1 牛顿棺材板：须在清零 coyote 前捕获
    player.onGround = false;
    player.support = null;           // v1.3.0 离开支撑面（地面或台面）
    player.coyote = 0;               // wip2.6 起跳即耗尽土狼窗口（防连跳二段跳）
    player.jumpBuf = 0;
    player.vy = JUMP_V;
    player.takeoffT = 0.07;          // wip16 起跳蹬伸窗口（约4帧，快速衰减，只此一段形变）
    player.cut = false;
    if (usedCoyote) achRun.coyoteJump = true;
    if (fromGround && transformT <= 0) {
      let bestShan = null;
      for (let si = 0; si < obstacles.length; si++) {
        const so = obstacles[si];
        if (so.dead) continue;
        if (so.type === 'shiwei' && shanshenWindowOk(so.x - (PLAYER_X + PLAYER_W), speed)) {
          if (!bestShan || so.x < bestShan.x) bestShan = so;
        } else if (so.type === 'zhangqin' && !so.chasing && !so.shaken) {
          so.achSkip = true; so.achAir = false; so.achClean = true;   // 全场张钦唯一，标记当前巡逻张钦
        }
      }
      if (bestShan) { bestShan.achShan = true; bestShan.achAir = false; bestShan.achClean = true; }
    }
    AudioSys.jump();
    dust(PLAYER_X + PLAYER_W / 2, G, 4);
  } else {
    /* wip2.6 跳跃缓冲：空中点按不再丢弃——存 120ms，落地瞬间自动起跳（治「起跳太迟」） */
    player.jumpBuf = FEEL.buffer;
  }
}
function releaseJump() {
  /* wip16：松手不再瞬间把 vy 拍到 JUMP_CUT（那一下就是「半空被拽住」），
     改为打标记，物理更新里按指数衰减平滑滑向 JUMP_CUT */
  if (state === 'play' && !player.onGround && player.vy < JUMP_CUT) player.cut = true;
}

canvas.addEventListener('pointerdown', function (e) {
  e.preventDefault();
  AudioSys.ensure();
  const r = canvas.getBoundingClientRect();
  const lx = (e.clientX - r.left) / r.width * VW;
  const ly = (e.clientY - r.top) / r.height * VH;
  if (state === 'menu' && menuPage === 'ach') achDragPt = { x: e.clientX, y: e.clientY };   // 功名簿：记录拖拽起点（松手清除）
  if (state === 'rank') RANK.dragPt = { x: e.clientX, y: e.clientY };   // 万里榜：拖拽滚动起点
  handleTap(lx, ly);
});
canvas.addEventListener('pointerup', function (e) {
  e.preventDefault();
  achDragPt = null;
  RANK.dragPt = null;
  releaseJump();
});
/* v1.4.0-wip2.2 功名簿滚动三通道：滚轮（桌面）/ 指针拖拽（触屏+鼠标共用）/ 方向键
   主轴随朝向：竖屏上下滚、横屏左右滚（滚轮 deltaX 优先——Shift+滚轮/触控板横扫） */
canvas.addEventListener('wheel', function (e) {
  if (state === 'rank') {   // v1.4.0-wip4 万里榜滚动
    e.preventDefault();
    const d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    RANK.scroll += d > 0 ? 40 : -40;
    if (RANK.scroll < 0) RANK.scroll = 0;
    if (RANK.scroll > RANK.scrollMax) RANK.scroll = RANK.scrollMax;
    return;
  }
  if (state !== 'menu' || menuPage !== 'ach') return;
  e.preventDefault();
  const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
  achScroll += d > 0 ? 40 : -40;
}, { passive: false });
canvas.addEventListener('pointermove', function (e) {
  if (RANK.dragPt) {   // v1.4.0-wip4 万里榜拖拽滚动（纵向，两朝向一致）
    const r = canvas.getBoundingClientRect();
    RANK.scroll += (RANK.dragPt.y - e.clientY) * (VH / r.height);
    if (RANK.scroll < 0) RANK.scroll = 0;
    if (RANK.scroll > RANK.scrollMax) RANK.scroll = RANK.scrollMax;
    RANK.dragPt = { x: e.clientX, y: e.clientY };
    return;
  }
  if (!achDragPt) return;
  const r = canvas.getBoundingClientRect();
  if (portrait) achScroll += (achDragPt.y - e.clientY) * (VH / r.height);   // 屏幕像素差换算到游戏坐标
  else achScroll += (e.clientX - achDragPt.x) * (VW / r.width);             // 横屏：往左拖 = 往右滚
  achDragPt = { x: e.clientX, y: e.clientY };
});

window.addEventListener('keydown', function (e) {
  if (e.code === 'KeyP' || e.code === 'Escape') {
    e.preventDefault();
    if (e.code === 'Escape' && state === 'rank') { closeRank(); return; }   // 万里榜：Esc 返回
    if (e.code === 'Escape' && state === 'share') { closeShare(); return; } // v1.5.0 晒成绩卷：Esc 关闭
    togglePause();
    return;
  }
  /* 功名簿页：方向键 / PgUp·PgDn 滚动（v1.4.0-wip2.2 横屏补左右键） */
  if (state === 'menu' && menuPage === 'ach') {
    if (achTab !== 'ach') {
      if (e.code === 'Escape') { if (achTab === 'share') achTab = 'report'; else { achTab = 'ach'; achScroll = 0; } e.preventDefault(); return; }
      if (e.code === 'ArrowDown' || e.code === 'PageDown') { e.preventDefault(); achScroll += e.code === 'PageDown' ? 120 : 36; return; }
      if (e.code === 'ArrowUp' || e.code === 'PageUp') { e.preventDefault(); achScroll -= e.code === 'PageUp' ? 120 : 36; return; }
      if (e.code === 'ArrowRight') { e.preventDefault(); achScroll += 36; return; }
      if (e.code === 'ArrowLeft') { e.preventDefault(); achScroll -= 36; return; }
      return;
    }
    if (e.code === 'ArrowDown' || e.code === 'PageDown') { e.preventDefault(); achScroll += e.code === 'PageDown' ? 120 : 36; return; }
    if (e.code === 'ArrowUp' || e.code === 'PageUp') { e.preventDefault(); achScroll -= e.code === 'PageUp' ? 120 : 36; return; }
    if (e.code === 'ArrowRight') { e.preventDefault(); achScroll += 36; return; }
    if (e.code === 'ArrowLeft') { e.preventDefault(); achScroll -= 36; return; }
  }
  /* 万里榜页：方向键 / PgUp·PgDn 滚动（v1.4.0-wip4） */
  if (state === 'rank') {
    if (e.code === 'ArrowDown' || e.code === 'PageDown') { e.preventDefault(); RANK.scroll += e.code === 'PageDown' ? 120 : 36; }
    else if (e.code === 'ArrowUp' || e.code === 'PageUp') { e.preventDefault(); RANK.scroll -= e.code === 'PageUp' ? 120 : 36; }
    else return;
    if (RANK.scroll < 0) RANK.scroll = 0;
    if (RANK.scroll > RANK.scrollMax) RANK.scroll = RANK.scrollMax;
    return;
  }
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
    e.preventDefault();
    AudioSys.ensure();
    if (state === 'play') {
      if (paused) { paused = false; return; }   // 暂停中按空格 = 继续游戏
      if (!outro) jump();                        // 出关演出中自动奔跑，不响应跳跃
    } else {
      confirmAction();
    }
  }
});
window.addEventListener('keyup', function (e) {
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') releaseJump();
});

function togglePause() {
  if (state !== 'play') return;
  paused = !paused;
}
function toggleHints() {   // v1.0.3 游戏提示开关：教学底条 + HUD 提示条一并屏蔽，偏好持久化
  hintsOn = !hintsOn;
  store.set('ming_escape_hints', hintsOn ? '1' : '0');
}

function handleTap(lx, ly) {
  if (state === 'boot') return;                          // wip3.6 加载门：素材就绪前屏蔽点击
  /* 按钮优先（含游戏内右上角暂停键与暂停菜单按钮），再落到跳跃 */
  for (let i = 0; i < uiButtons.length; i++) {
    const b = uiButtons[i];
    if (lx >= b.x && lx <= b.x + b.w && ly >= b.y && ly <= b.y + b.h) { b.cb(); return; }
  }
  if (state === 'play') { if (!paused && !outro) jump(); return; }
  if (state === 'story') {
    /* 两页翻页：剧情页 → 史册页 → 出关 */
    if (storyPage === 0) storyPage = 1; else state = 'play';
    return;
  }
  if (state === 'finale' && finaleT > 9) { toMenu(); return; }
}

function confirmAction() {
  if (state === 'boot') return;                          // wip3.6 加载门：素材就绪前屏蔽按键确认
  if (state === 'story') {
    if (storyPage === 0) storyPage = 1; else state = 'play';
  }
  else if (state === 'menu') { if (menuPage === 'main') startLevel(0); }
  else if (state === 'clear') nextLevel();
  else if (state === 'gameover') retry();
  else if (state === 'finale' && finaleT > 9) toMenu();
}

/* ---------- 生成 ---------- */
/* ---------- v1.3.0 高台（单向平台）生成 ----------
   地形通道（独立于 obstacles，不参与障碍碰撞）：台面段净空、与障碍/闸双向间距互斥。
   平台与障碍同速左移、相对间距恒定，生成时查一次即可。冲突则本次放弃（等下一轮计时） */
function spawnPlatform() {
  const px = VW + 50;
  /* wip5 避障第二路线：地面障碍（侍卫44/锁20/张钦48，均 < 台高70，站台玩家天然免疫）
     不再拒平台生成——平台照常生成在障碍上方/紧后方，玩家可跳上台面从头顶越过障碍，
     而不是只能精准低跳。仍然互斥的两类：千斤闸（闸叶全高 240 扫过台面）与飞行奏折
     （固定高度 G-100 正落在台面与站台玩家的重叠区） */
  for (let i = 0; i < obstacles.length; i++) {
    const ox = obstacles[i];
    /* v1.3.1 修复「闸贴台尾」：旧检查只量闸距平台生成点 px <260，但台宽最大 300——
       闸可落在台尾右缘仅 70px 处（370-300），下台即撞闸叶。改为区间判定：
       闸不得出现在 [px-260, px+wMax+260)——左端防闸与上台起跳弧叠、右端保台尾落地缓冲 */
    if (ox.type === 'qianjin' && ox.x > px - PLAT.gapGate && ox.x < px + PLAT.wMax + PLAT.gapGate) return false;
    if (ox.type === 'zouzhe' && Math.abs(ox.x - px) < PLAT.gapObs) return false;
  }
  const rel = -PLAT.h;
  /* wip4 速度自适应台宽：满跳滞空 0.68s 不随速度变，落台时机窗 = (台宽+20)/速度 会随提速缩水
     （280px/s → 0.54s，520px/s → 0.29s）。生成时按当帧实测速度放大台宽，把窗口拉回恒定 ~0.54s——
     高速大跳依然有完整的落台反应时间，而不是只能飞过去 */
  const w = Math.round(Math.min(PLAT.wMax, PLAT.w + Math.max(0, speed - PLAT.wRef) * PLAT.wGain));
  platforms.push({ x: px, rel: rel, w: w });
  /* wip3 台上拾取引路：台面中央上方一枚大将军印——玩家为拾取主动落台/跑台，
     学 Temple Run 2「金币位置=操作提示」，比教学文案更直觉地曝光上台机制 */
  if (Math.random() < PLAT.sealChance) {
    items.push({ x: px + w / 2 - 9, rel: rel - 26, y: G + rel - 26, bob: Math.random() * 6, got: false });
  }
  if (!platTaught) {
    platTaught = true;
    hintText = '前方有高台——跳上去能避开障碍、甩掉追兵！'; hintT = 3; hintStory = false;
  }
  return true;
}

/* 玩家当前是否站在台面上（张钦甩尾等交互判定用） */
function playerOnPlatform() { return !!(player && player.onGround && player.support); }

/* v1.3.0 高台单向碰撞判定（位置比较法，可测纯函数）：返回本帧落上的平台或 null。
   仅当「上一帧脚底整体在台面之上」且本帧下落穿过台面才站立——
   不能只用 vy>0 当条件：跳跃弧线与平台重叠后再次下落但脚未达台面时必须继续穿透。
   wip4 两条高速宽容：①判定宽度用平台实际 w（速度自适应定宽）；②吸附带——下落中脚底
   距台面 ≤ PLAT.snap 且横向在台上时直接吸附落台（高速帧位移大，纯穿越判定时机过窄） */
function platLandCheck(prevFoot) {
  if (!player || player.vy <= 0) return null;
  for (let pi = 0; pi < platforms.length; pi++) {
    const p = platforms[pi];
    const top = G + p.rel;
    const w = p.w || PLAT.w;
    const foot = player.y + PLAYER_H;
    if (PLAYER_X + PLAYER_W > p.x + PLAT.edge && PLAYER_X < p.x + w - PLAT.edge) {
      if (prevFoot <= top + 1 && foot >= top) return p;              // 本帧穿越台面 → 站立
      if (foot >= top - PLAT.snap && foot < top) return p;           // 吸附带内 → 提前吸附
    }
  }
  return null;
}

function spawnObstacle() {
  let types;
  if (mode === 'endless') {
    types = dist > 3000 ? ['shiwei', 'suo', 'zouzhe'] : ['shiwei', 'suo'];
    if (dist > 120 * PX_PER_LI) types.push('zhangqin');   // 无限模式：过 120 里后张钦登场
    /* v1.2.0 wip1 千斤闸：过 60 里后登场。按 2026-09-15 约定，新障碍先只在无限模式实测
       效果（数值手感/可读性/节奏），玩家反馈确认后再回头配关卡（幕 4/幕 7）与难度参数 */
    if (dist > 60 * PX_PER_LI) types.push('qianjin');
  } else {
    types = currentLevel().types.slice();                 // 张钦按幕配置在 LEVELS types 里（幕 4/幕 6/幕 8，与锁同规则）
  }
  /* 张钦全场唯一：已在场则本次改为生成其他障碍 */
  if (types.indexOf('zhangqin') >= 0 && obstacles.some(function (o) { return o.type === 'zhangqin'; })) {
    types = types.filter(function (t) { return t !== 'zhangqin'; });
  }
  /* 千斤闸同屏唯一：升降周期 + 长驻屏（全高门洞横穿全屏），双闸叠屏在实测期密度过高 */
  if (types.indexOf('qianjin') >= 0 && obstacles.some(function (o) { return o.type === 'qianjin'; })) {
    types = types.filter(function (t) { return t !== 'qianjin'; });
  }
  /* v1.2.0-wip4 闸冷却：上一闸登场 6s 内不再抽中（横穿全屏 2.3s + 读相位余量），关卡/无限通用 */
  if (qjCool > 0) {
    types = types.filter(function (t) { return t !== 'qianjin'; });
  }
  /* v1.3.0 高台与障碍共存（wip5 同框 → v1.3.1 台尾补距 → v1.3.2 规则级互斥）：
     平台与所有障碍同速左移、相对间距恒定 → 生成时判定一次即可。四条铁律：
     ①千斤闸：平台在场期间不生成（全互斥）。闸叶 240px 全高扫台面；v1.3.1 只保证闸点距台尾
       ≥260，但跳离高台的满跳抛物线落点在台尾外 ~555px（0.68s 满跳 + 70px 余程坠落），
       260~555 段仍是盲区，且下台后反应跑道最短仅 115px（0.19s）——碎片补距堵不完，全互斥；
       反向 spawnPlatform 已拒闸区间 [px-260, px+wMax+260) 内生成；
     ②飞行奏折：平台在场期间不生成（全互斥）。奏折固定 G-100 与站台玩家头部（G-127）重叠；
       跳离抛物线在台尾外 23~387px 越过奏折高度带、387~555px 回落穿带——任何位置的奏折
       都可能撞上下台玩家；台前起跳带同理（旧「左缘 70px 内滤除」也是碎片补丁）；
     ③台尾强制坠落带：右缘外 drop 内不生成任何障碍——走落前飞 145px、满跳离台落点 0.76×速度
       （顶速 600 → 456px）都是不可操作的强制坠落，障碍落进这条带就是落地贴脸。
       v1.3.3 起带宽随速度伸缩：drop = 0.76×speed + 150（顶速 606 / 起步 363）——
       旧固定 300px 在高速下盖不住满跳落点（用户实测复现），低速下又挡得过宽；
     ④台面正下方照旧允许地面障碍（侍卫44/锁20/张钦48 < 台高70，站台玩家天然免疫）——
       「高台=避障第二路线」的核心体验保留 */
  if (platforms.length > 0) {
    const edgeR = platforms[0].x + platforms[0].w;
    const drop = Math.round(PLAT.dropAir * speed + PLAT.dropPad);   // v1.3.3 带宽随速度伸缩（满跳离台落点线性外移）
    types = types.filter(function (t) { return t !== 'qianjin' && t !== 'zouzhe'; });
    if (types.length === 0) return;                       // 纯奏折/闸池（如幕5）安全放弃，不崩溃
    if (VW + 50 > edgeR && VW + 50 < edgeR + drop) return;
  }
  const type = types[Math.floor(Math.random() * types.length)];
  /* v1.0.0 幕 3 教学点：本幕第一个障碍必为「锁」（hint 里教的正是它）
     v1.0.3 幕 4 教学点：本幕第一个障碍必为「张钦」并挂教学标（教「跳过他或引他撞障碍」） */
  let firstType = type;
  let isTutorZq = false;
  if (mode === 'level' && !firstObstDone) {
    firstObstDone = true;
    if (levelIndex === 2) firstType = 'suo';
    else if (levelIndex === 3) { firstType = 'zhangqin'; isTutorZq = true; }
  }
  /* v1.0.3 幕 1 教学脚本：第 1、2 个障碍=侍卫（各配起跳提示）、第 3 个=奏折（配「不好跳」提示），其余随机。
     spawnCount 先自增再判断——保证每次开启第一关顺序恒定（此前判断在自增前导致首障碍随机） */
  spawnCount++;
  if (mode === 'level' && levelIndex === 0) {
    if (spawnCount <= 2) firstType = 'shiwei';
    else if (spawnCount === 3) firstType = 'zouzhe';
  }
  /* v1.2.0-wip3 无限模式教学脚本（与幕1同款节奏，「大约头五个」）：前 2 个=侍卫（起跳教学）、
     第 3 个=奏折（别跳教学）、第 4 个=锁（跳过它）；第 5 个起回归随机池自然混出 */
  if (mode === 'endless') {
    if (spawnCount <= 2) firstType = 'shiwei';
    else if (spawnCount === 3) firstType = 'zouzhe';
    else if (spawnCount === 4) firstType = 'suo';
  }
  /* v1.0.0 幕 5 彩蛋：奏折随机挂谏言文案 */
  const memo = (firstType === 'zouzhe' && mode === 'level' && levelIndex === 4)
    ? ZOUZHE_MEMOS[Math.floor(Math.random() * ZOUZHE_MEMOS.length)] : null;
  const ob = { type: firstType, x: VW + 50, t: 0, dead: false, chasing: false, chaseT: 0, cool: 0, memo: memo, tutor: isTutorZq };
  /* v1.2.0-wip5 防重叠：新障碍与在场千斤闸的最小水平间距。闸叶全高 240px（不能跳），
     跳其他障碍的满跳水平位移 ≈204px——间距不足时跳跃弧线会扫进闸叶，或闸后贴脸出障碍形成必死局。
     所有障碍同速左移、相对间距恒定，spawn 时查一次即可；冲突则本次放弃生成（不置 tutorUsed/hint 等副作用），等下一轮 */
  if (firstType !== 'qianjin') {
    for (let gi = 0; gi < obstacles.length; gi++) {
      if (obstacles[gi].type === 'qianjin' && Math.abs(obstacles[gi].x - ob.x) < QJ.gap) return;
    }
  }
  /* v1.2.0 千斤闸初始化：spawn 相位校验（抵达必安全）+ 首闸教学播报（教学通道，受提示开关控制）。
     wip2b：默认生成点 VW+50 太贴屏，预警只亮 ~0.15s——改为生成点=预警带外缘（VW+420），
     一生成即亮灯、屏外全程预警；qjCalibrate 按实际 x 动态校准相位，安全带结论不受生成距离影响 */
  if (firstType === 'qianjin') {
    ob.x = VW + QJ.warnDist;   // 生成点 = 预警带外缘：一生成即亮灯，屏外全程预警（≈1.0-1.4s，随速度反比）
    qjCool = 6;                // wip4 登场冷却
    qjCalibrate(ob);
    if (!qjTaught) {
      qjTaught = true;
      hintText = '千斤闸升降有时——趁它升起时跑过去，千万别跳！'; hintT = 3; hintStory = false;
    }
  }
  /* v1.0.3 幕1教学：本跑首个「地面」障碍（侍卫）挂起跳提示标——
     奏折是飞行障碍（不能跳），提示必须出现在玩家遇到的第一个地上障碍上
     v1.2.0-wip3：无限模式同款（首个侍卫即首个障碍） */
  if ((mode === 'endless' || (mode === 'level' && levelIndex === 0)) && !tutorUsed && firstType === 'shiwei') {
    ob.tutor = true;
    tutorUsed = true;
  }
  /* v1.2.0-wip3 无限模式教学：第 4 个障碍=锁，一次性提示（教学通道，受「教学播报」开关控制） */
  if (mode === 'endless' && spawnCount === 4 && firstType === 'suo') {
    hintText = '地上有锁——跳过去！'; hintT = 2.5; hintStory = false;
  }
  /* v1.0.0 幕 5「奏折雨」：一半奏折从高空掉落——落地成路障（影子预警，引玩家跳过），
     与贴地飞行的奏折（不能跳）形成上下夹击，把「奏折如雨」具象化 */
  if (firstType === 'zouzhe' && mode === 'level' && levelIndex === 4 && Math.random() < 0.5) {
    ob.fall = true;
    ob.fy = G - 250 - Math.random() * 60;   // 当前高度（动态）
    ob.vy = 0;
    ob.landed = false;
  }
  obstacles.push(ob);
}

/* 障碍当前纵向位置：掉落型奏折用动态 fy，其余按 fly/地面固定 */
function obstY(o) {
  const d = OBST_DEF[o.type];
  if (o.fall) return o.fy;
  return d.fly ? G - FLY_OBST_OFFSET : G - d.h;
}

/* rel：相对地面线 G 的负偏移（旋转屏幕后自动跟随） */
function spawnSeal(x, rel) {
  items.push({ x: x, rel: rel, y: G + rel, bob: Math.random() * 6, got: false });
}

/* ---------- 主更新 ---------- */
function updatePlay(dt) {
  const lv = currentLevel();
  const SF = portrait ? PORTRAIT_SPEED : 1.0;
  let baseSpeed;
  if (mode === 'endless') baseSpeed = 280 + Math.min(240, dist / 60);
  else baseSpeed = lv.speed * (assist ? 0.85 : 1);   // v1.0.3 幕1辅助：死亡≥3次放慢 15%
  speed = baseSpeed * SF * (transformT > 0 ? 1.15 : 1);
  /* v1.4.0-wip2 讲席减速带：开讲期间全场减速——「上课的时候谁都别想跑」（只作用于 lecturing） */
  if (yang && yang.state === 'lecture') speed *= YANG.slow;

  /* 出关演出：世界继续滚动，玩家驰出门洞；变身形态冻结；数秒后进终章字幕 */
  if (outro) {
    outroT += dt;
    if (transformT > 0) transformT = Math.max(transformT, 0.5);
    if (outroT > (outroNext === 'clear' ? 2.4 : 2.8)) {
      outro = false;
      if (outroNext === 'clear') {
        AudioSys.clear();
        state = 'clear';          // 谷大用留在结算页背景（v1.0.3：幕终不消失，仅摘「护驾」标）
      } else {
        companion = null;         // 幕8 终章字幕为独立画面，随演出结束退场
        state = 'finale';
        finaleT = 0;
      }
    }
  }
  player.animT += dt;
  if (player.landT > 0) player.landT -= dt;
  if (player.takeoffT > 0) player.takeoffT -= dt;
  if (!player.onGround) {
    /* wip16 截跳平滑衰减：约 70ms 时间常数滑向 JUMP_CUT，到值即止；
       期间重力照常作用，视觉上是「升势放缓」而非「急刹车」 */
    if (player.cut && player.vy < JUMP_CUT) {
      player.vy += (JUMP_CUT - player.vy) * Math.min(1, dt * 14);
      if (player.vy >= JUMP_CUT) player.vy = JUMP_CUT;
    }
    const prevFoot = player.y + PLAYER_H;   // v1.3.0 位置比较法：上一帧脚底高度
    player.vy += GRAVITY * dt;
    player.y += player.vy * dt;
    if (player.y >= G - PLAYER_H) {
      player.y = G - PLAYER_H;
      player.vy = 0;
      player.onGround = true;
      player.support = null;
      player.landT = 0.10;                               // 落地压扁回弹（wip13：减半减短）
      dust(PLAYER_X + PLAYER_W / 2, G, 5);
      if (achRun.coyoteJump) { achRun.coyoteJump = false; unlockAch('niudun'); }
    } else {
      /* v1.3.0 高台单向碰撞：位置比较法（判定逻辑在 platLandCheck，可测纯函数） */
      const hitP = platLandCheck(prevFoot);
      if (hitP) {
        player.y = G + hitP.rel - PLAYER_H;
        player.vy = 0;
        player.onGround = true;
        player.support = hitP;
        player.landT = 0.10;
        dust(PLAYER_X + PLAYER_W / 2, G + hitP.rel, 5);
        if (achRun.coyoteJump) { achRun.coyoteJump = false; unlockAch('niudun'); }
      }
    }
  } else if (player.support) {
    /* v1.3.0 站在台面上：平台随世界左移，玩家固定 x——走出台缘即失去支撑下落（无 drop-through） */
    const p = player.support;
    if (!(PLAYER_X + PLAYER_W > p.x + PLAT.edge && PLAYER_X < p.x + (p.w || PLAT.w) - PLAT.edge)) {
      player.onGround = false;
      player.support = null;
      player.cut = false;
    } else if (Math.random() < dt * 6) {
      dust(PLAYER_X + 4, G + p.rel, 1);
    }
  } else if (Math.random() < dt * 6) {
    dust(PLAYER_X + 4, G, 1);
  }
  /* wip2.6 手感三件套计时器：着地持续刷新土狼窗口；空中衰减缓冲；
     落地时若缓冲仍在（≤120ms 前点按过）立即自动起跳 */
  if (player.onGround) player.coyote = FEEL.coyote;
  else if (player.coyote > 0) player.coyote -= dt;
  if (player.jumpBuf > 0) {
    player.jumpBuf -= dt;
    if (player.onGround && player.jumpBuf > 0) jump();
  }

  if (transformT > 0) {
    transformT -= dt;
    if (transformT <= 0) { transformT = 0; player.form = 'zhuhouzhao'; }
  }
  if (reviveInvuln > 0) reviveInvuln -= dt;
  if (hintT > 0) hintT -= dt;

  dist += speed * dt;

  /* v1.4.0-wip2 三级奔袭链：宣府 230 → 阳和 470 → 应州 590（明里，出关驿路累计） */
  if (mode === 'endless') {
    if (xuanfuReached(dist)) unlockAch('xuanfu');
    if (yangheReached(dist)) unlockAch('yanghe');
    if (yingzhouReached(dist)) unlockAch('yingzhou');
  }

  /* v1.4.0-wip2 杨廷和登场：幕5 讲席段 35% 起入画（弹幕师生互动见 yangAdvance） */
  if (mode === 'level' && levelIndex === 4 && !yang && !outro && yangShouldSpawn(dist, lv.length)) {
    yang = { x: VW + 40, state: 'enter', st: 0, t: 0, lectureT: 0, cursor: 0, leaveT: 0 };
  }

  /* 障碍生成节奏（竖屏放慢速度 → 间隔略放宽） */
  let ivMin, ivMax;
  if (mode === 'endless') {
    const k = Math.min(1, dist / 22000);
    ivMin = 1.5 - 0.75 * k;
    ivMax = 2.1 - 1.0 * k;
  } else {
    ivMin = lv.interval[0];
    ivMax = lv.interval[1];
  }
  if (portrait) { ivMin += 0.1; ivMax += 0.15; }
  spawnT -= dt;
  if (qjCool > 0) qjCool -= dt;
  /* v1.3.0 高台生成调度：无限模式 40 里后登场（2026-09-15 约定：先实测再配关卡） */
  platT -= dt;
  if (platT <= 0) {
    platT = PLAT.interval[0] + Math.random() * (PLAT.interval[1] - PLAT.interval[0]);
    if (mode === 'endless' && dist > PLAT.dist && !outro && platforms.length === 0) spawnPlatform();
  }
  const nearGate = mode === 'level' && lv.gate && dist > lv.length - 1000;
  if (spawnT <= 0) {
    spawnT = ivMin + Math.random() * (ivMax - ivMin);
    if (!nearGate && !outro && !(yang && yang.state === 'lecture')) spawnObstacle();   // 讲席段奏折暂停生成（wip2）
  }

  /* 随机大将军印：仅无限模式。关卡模式的印一律走 sealAt 剧情印——
     教学节奏必须可控（幕 1 纯教学无印、幕 5 奏折关无印），不允许随机补印 */
  sealT -= dt;
  if (sealT <= 0) {
    sealT = 9 + Math.random() * 5;
    if (mode === 'endless' && transformT <= 0) spawnSeal(VW + 40, -(59 - Math.random() * 12));
  }
  /* 剧情保证印（按关卡进度比例触发，确保关键演出必有变身）
     关卡（gate:true）的印贴地摆放（rel -34），奔跑路径上直接拾取，不可能错过 */
  if (mode === 'level' && lv.sealAt && !outro) {
    for (let i = 0; i < lv.sealAt.length; i++) {
      const p = lv.sealAt[i];
      if (dist >= lv.length * p && usedSeals.indexOf(p) < 0) {
        usedSeals.push(p);
        spawnSeal(VW + 40, lv.gate ? -34 : -54);
      }
    }
  }

  /* 终局关门 */
  if (mode === 'level' && lv.gate && !gate && dist >= lv.length - 460) {
    gate = { x: VW + 60, w: 96, broken: false, opened: false };
  }

  const mv = speed * dt;
  /* 玩家碰撞盒：道具拾取 / 障碍碰撞共用
     wip2.6 脚底宽容 2→5px：跳跃下落缘擦过障碍顶不再判死（治「起跳太早」最挫败的死法） */
  const pr = { x: PLAYER_X + 3, y: player.y + 3, w: PLAYER_W - 6, h: PLAYER_H - 8 };
  for (let i = 0; i < obstacles.length; i++) {
    const o = obstacles[i];
    o.x -= mv; o.t += dt;
    if (o.type === 'qianjin') qjAdvance(o, dt);   // v1.2.0 千斤闸四拍相位机（含前摇/落闸音效与落闸扬尘）
    /* v1.4.0 成就埋点「中国人能飞」：从飞行奏折头顶掠过（幕 5 掉落型不计） */
    if (feirenCheck(o, player.y) === 'pass') unlockAch('feiren');
    /* v1.4.1 功名簿扩充：闪身步 / 惹不起躲不起（在过滤与碰撞循环前判过身，撞死/被挡/变身自动作废） */
    const ajr = achJumpCheck(o, player, transformT);
    if (ajr) unlockAch(ajr);
    /* v1.0.0 幕 5 掉落型奏折：加速下坠，落地成路障（扬尘提示） */
    if (o.fall && !o.landed) {
      o.vy += 1400 * dt;
      o.fy += o.vy * dt;
      if (o.fy >= G - OBST_DEF.zouzhe.h) {
        o.fy = G - OBST_DEF.zouzhe.h;
        o.landed = true;
        burst(o.x + 12, G - 2, 5, '#d8cba8');
        AudioSys.hit();
      }
    }
    if (o.type === 'zhangqin') {
      if (o.chasing) {
        if (transformT > 0) {
          /* 玩家变身：张钦追不上「威武大将军」，放弃追击被甩在身后（shaken：不再参与碰撞） */
          o.chasing = false;
          o.shaken = true;
          hintText = '张钦追不上「大将军」，被远远甩在身后！'; hintT = 2; hintStory = true;
        } else if (playerOnPlatform()) {
          /* v1.3.0 高台甩尾：断锁发生在「上台」而非「下台」——失锁后张钦只剩世界流速左移，
             玩家 x 固定，物理上永不再接近，玩家随时下台都安全。shaken 态随世界左移退场 + 痛哭帧 */
          o.chasing = false;
          o.shaken = true;
          AudioSys.alert();
          hintText = '张钦上不了高台，跟丢了！'; hintT = 2; hintStory = true;
        } else {
          o.chaseT += dt;
          if (o.cool > 0) o.cool -= dt;
          /* 追击：前馈（抵消世界流速）+ 比例修正 → 稳定贴在玩家身后。
             「身后」= 玩家左侧（世界左卷 = 玩家向右跑，右侧是玩家的前方）。
             精灵边缘间距 10px；双方碰撞盒各内缩 2px → 盒间净距 15px。
             谷大用护驾时张钦退到内应身后：谷大用正挡在皇帝与追兵之间
             （对应「谷大用守关，毋纵廷臣出」的位置关系）。 */
          const zqGap = (companion && companion.following) ? 14 + COMP_W : 10;
          const err = o.x - (PLAYER_X - OBST_DEF.zhangqin.w - zqGap);
          const corr = Math.max(-240, Math.min(300, err * 3));  // 正=向前贴，负=回落
          o.x += (speed - corr) * dt;
        }
      } else {
        /* 巡逻：原地左右踱步（被甩状态同此：随世界流速漂向屏幕左侧退场） */
        o.x += Math.sin(o.t * 1.6) * 42 * dt;
      }
    }
  }
  /* 追击中的张钦撞上其他障碍物 → 被撞晕退场（奏折飞得太高撞不到他） */
  for (let i = 0; i < obstacles.length; i++) {
    const a = obstacles[i];
    if (a.type !== 'zhangqin' || !a.chasing || a.dead) continue;
    const ad = OBST_DEF.zhangqin;
    const abox = { x: a.x + 2, y: G - ad.h + 2, w: ad.w - 4, h: ad.h - 4 };
    for (let j = 0; j < obstacles.length; j++) {
      if (j === i) continue;
      const b = obstacles[j], bd = OBST_DEF[b.type];
      const boy = obstY(b);
      if (rectsOverlap(abox, { x: b.x + 2, y: boy + 2, w: bd.w - 4, h: bd.h - 4 })) {
        a.dead = true;
        achRun.zqCrash++;                 // v1.4.1 引怪撞晕链：只认追击态互撞退场（变身撞/护驾拦/甩尾均不到此）
        const zqIds = zqCrashChainIds(achRun.zqCrash);
        for (let zi = 0; zi < zqIds.length; zi++) unlockAch(zqIds[zi]);
        burst(a.x + ad.w / 2, G - ad.h / 2, 14, '#e0705a');
        AudioSys.smash();
        shakeT = 0.18;
        hintText = '张钦撞晕了！'; hintT = 1.5; hintStory = true;
        break;
      }
    }
  }
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    it.x -= mv;
    it.bob += dt;
    it.y = G + it.rel + Math.sin(it.bob * 4) * 4;
  }
  if (gate) gate.x -= mv;
  /* v1.3.0 高台随世界左移（地形通道，与障碍同速——相对间距恒定，spawn 查一次全程有效） */
  for (let pi = 0; pi < platforms.length; pi++) platforms[pi].x -= mv;
  /* v1.4.0-wip2 杨廷和四态推进：时间驱动状态机（入画→开讲减速+掷批注→移疾退场） */
  yangAdvance(mv, dt);
  /* v1.4.0-wip2 批注弹幕推进：随世界左移；warn 期为朱渍影显影（不判定）。
     v1.4.0-wip2.4 修复：显影期批注「握在手中」不随世界左移（钉在杨廷和手前，前摇即节拍器）——
     原实现显影期即随世界移动，而幕5 减速后批注从生成点飞到玩家仅约 0.8s，
     短于朱渍影时长（wip2.8 起 1.5s/0.98s），批注以无敌幽灵态穿过玩家：
     表现为「卷轴出现在玩家后面 / 还没扔出来就被玩家跑过」。
     改后显影结束才脱手，脱手 → 玩家全程 lethal 飞行约 0.9s ≥ 0.6s 反应窗军规 */
  for (let pi2 = projectiles.length - 1; pi2 >= 0; pi2--) {
    const pj = projectiles[pi2];
    pj.t += dt;
    if (pj.warn > 0) {
      pj.warn -= dt;
      if (yang) pj.x = yang.x - 24;                     // 仍在手中：跟随杨廷和（含退场拖手边缘情况）
    } else {
      pj.x -= mv * YANG.fly;                            // wip2.9：0.90×世界速，接近段拉长（脱手→玩家约 0.8s）
    }
    if (pj.x < -40) projectiles.splice(pi2, 1);
  }
  obstacles = obstacles.filter(function (o) { return o.x > -60; });
  /* v1.3.0 高台随世界左移；玩家脚下正踩的平台若被过滤会瞬间失去支撑——先摘支撑再过滤 */
  if (player.support && player.support.x < -PLAT.wMax) player.support = null;
  platforms = platforms.filter(function (p) { return p.x > -PLAT.wMax; });
  items = items.filter(function (it) { return it.x > -40 && !it.got; });

  /* 碰撞：道具（pr 已在障碍移动循环前定义，成就埋点共用） */
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (!it.got && rectsOverlap(pr, { x: it.x, y: it.y, w: 18, h: 18 })) {
      it.got = true;
      pickupSeal();
    }
  }
  items = items.filter(function (it) { return !it.got; });

  /* 碰撞：障碍 */
  for (let i = 0; i < obstacles.length; i++) {
    const o = obstacles[i];
    const d = OBST_DEF[o.type];
    const oy = obstY(o);
    /* 千斤闸特例：碰撞盒 = 当前闸体（升起时闸底悬空，跳进闸洞同样撞闸体——物理一致）；
       其余障碍 wip2.6 内缩 2→3px（每侧多 1px 宽容，早跳/迟跳都不再边缘擦死） */
    const obox = (o.type === 'qianjin')
      ? { x: o.x + 2, y: G - qjOpening(o) - QJ.leaf + 2, w: QJ.w - 4, h: QJ.leaf - 4 }
      : { x: o.x + 3, y: oy + 3, w: d.w - 6, h: d.h - 6 };
    if (rectsOverlap(pr, obox)) {
      if (reviveInvuln > 0) {
        /* 再起包免疫窗：障碍照常穿过不判死，也不触发任何「以碰撞为条件」的成就（避免赠礼换成就） */
        if (o.achShan) o.achShan = false;
        if (o.achSkip) o.achSkip = false;
        continue;
      }
      if (o.type === 'zhangqin' && o.shaken) {
        /* 被甩的张钦：漂离途中不再参与任何碰撞（玩家从他身边跑过） */
      } else if (transformT > 0) {
        /* 变身朱寿：无敌撞碎——迎面遇上张钦也一样撞碎；护驾不受影响、不消耗 */
        o.dead = true;
        burst(o.x + d.w / 2, oy + d.h / 2, 12, '#ffd76a');
        AudioSys.smash();
        shakeT = 0.12;
        /* v1.4.1 功名簿扩充：亲斩一人（不含张钦）在前、大力出奇迹在后——
           若变身首撞即千斤闸同帧双解锁，单槽横幅留给较稀罕的「大力出奇迹」，两条均入库 */
        if (o.type !== 'zhangqin') {
          achRun.transformSmash++;
          if (achRun.transformSmash >= 1) unlockAch('qinzhan');
        }
        if (o.type === 'qianjin') unlockAch('dali');
      } else if (o.type === 'zhangqin' && !o.chasing && companion && companion.following) {
        /* 谷大用护驾：直接拦下巡逻张钦，玩家脱身（护驾消耗） */
        o.dead = true;
        burst(o.x + d.w / 2, oy + d.h / 2, 16, '#e0705a');
        burst(companion.x + COMP_W / 2, companion.y + COMP_H / 2, 10, '#d8d0e8');
        AudioSys.smash();
        AudioSys.hit();
        shakeT = 0.2;
        companion = null;
        hintText = '谷大用拦下张钦：「休得惊驾，陛下快走！」'; hintT = 2.5; hintStory = true;
      } else if (o.type === 'zhangqin' && !o.chasing) {
        /* 普通形态碰到巡逻中的张钦：不判死，触发追击 */
        o.chasing = true; o.chaseT = 0; o.cool = 0.9;
        AudioSys.alert();
        hintText = '张钦追上来了！跳过他，或引他撞上其他障碍！'; hintT = 2.5; hintStory = true;
      } else if (o.type === 'zhangqin' && o.cool > 0) {
        /* 追击触发后的宽限期，不判死 */
      } else if (companion && companion.following) {
        /* 谷大用护驾：替陛下挡下一次撞击，护驾解除（玩家不死）——含追击张钦的抓捕 */
        o.dead = true;
        burst(o.x + d.w / 2, oy + d.h / 2, 16, '#e8b4c8');
        burst(companion.x + COMP_W / 2, companion.y + COMP_H / 2, 10, '#d8d0e8');
        AudioSys.smash();
        AudioSys.hit();
        shakeT = 0.2;
        companion = null;
        hintText = '谷大用挡下了这一击：「奴婢……告退！」'; hintT = 2.5; hintStory = true;
      } else if (armReviveOnDeath()) {
        /* v1.5.0 再起包：已打赏玩家的赠礼，同一局内替陛下挡下一次致死碰撞（不消耗进度、无广告参与） */
        o.dead = true;
        if (o.achShan) o.achShan = false;      // 赠礼代挡的碰撞不计入「闪身步」判定，与护驾同口径
        if (o.achSkip) o.achSkip = false;
      } else {
        die();
        return;
      }
    }
  }
  obstacles = obstacles.filter(function (o) { return !o.dead; });

  /* 碰撞：批注弹幕（v1.4.0-wip2）——杨廷和的杀招全在弹幕，本人不碰撞 */
  for (let pi3 = projectiles.length - 1; pi3 >= 0; pi3--) {
    const pj = projectiles[pi3];
    if (pj.warn > 0) continue;                          // 朱渍影显影期不判定（读位时间）
    /* wip2.6 批注碰撞盒四边内缩 2px（卷轴仅 20px 宽，1px 视觉重叠不判死） */
    if (!rectsOverlap(pr, { x: pj.x + 2, y: pj.y + 2, w: pj.w - 4, h: pj.h - 4 })) continue;
    if (reviveInvuln > 0) {
      /* 再起包免疫窗：批注照常掠过不判死、也不消耗第二包（与障碍同口径） */
      continue;
    }
    if (transformT > 0) {
      /* 变身朱寿：批注被撞散，但讲席照常——以臣名君，变身只免这一下、结束不了这堂课 */
      projectiles.splice(pi3, 1);
      burst(pj.x + pj.w / 2, pj.y + pj.h / 2, 10, '#e05a4a');
      AudioSys.smash();
      continue;
    }
    if (companion && companion.following) {
      /* 谷大用护驾：替陛下挡 1 次批注，讲席缩短 3s（「被搅了局」）
         v1.4.0-wip2.3 修复：先粒子后置空——原顺序 companion=null 后再读 companion.x，
         空指针异常每帧炸掉主循环（表现为游戏「假暂停」卡死） */
      projectiles.splice(pi3, 1);
      burst(pj.x + pj.w / 2, pj.y + pj.h / 2, 14, '#e05a4a');
      burst(companion.x + COMP_W / 2, companion.y + COMP_H / 2, 10, '#d8d0e8');
      companion = null;
      if (yang && yang.state === 'lecture') yang.lectureT += 3;
      AudioSys.smash();
      AudioSys.hit();
      shakeT = 0.2;
      hintText = '谷大用挡下批注：「阁老息怒，陛下这就听讲！」'; hintT = 2.5; hintStory = true;
      continue;
    }
    if (armReviveOnDeath()) { projectiles.splice(pi3, 1); shakeT = 0.15; continue; }
    die();
    return;
  }

  /* ---------- 谷大用（ companion 护驾） ----------
   * 规则：幕 3 起、关卡中段（默认 45%，可用 lv.compAt 覆写）从右侧入画；无限模式随机出现。
   * 公平性：登场前检查玩家前方空档——附近有障碍则推迟（下一帧重判），避免接驾路径被障碍切断。
   * 玩家碰触后跟随（同步跳跃），直到关卡结束 / 终局 / 玩家未变身时
   * 撞上障碍物——由谷大用替陛下挡下一次，护驾即解除。
   * 变身朱寿（无敌）时撞碎障碍物不算，护驾不受变身影响。 */
  if ((mode === 'level' && levelIndex >= 2 && !companionUsed && dist >= lv.length * (lv.compAt || 0.45)) ||
      (mode === 'endless' && !companion && dist >= companionSpawnAt)) {
    if (!companion) {
      /* 空档判定：玩家前方至屏幕右缘（含即将入屏者）均无存活障碍才登场 */
      let crowded = false;
      for (let i = 0; i < obstacles.length; i++) {
        const o = obstacles[i];
        if (!o.dead && o.x > PLAYER_X + 20 && o.x < VW + 80) { crowded = true; break; }
      }
      if (!crowded) {
        companion = { x: VW + 40, y: G - COMP_H, vy: 0, onGround: true, following: false, animT: 0 };
        if (mode === 'level') {
          companionUsed = true;                            // 关卡模式每幕只登场一次：错过/护驾消耗后不再刷新
          hintText = '谷大用赶来接驾——碰触他获得护驾！'; hintT = 2.5; hintStory = true;
          AudioSys.alert();
        } else {
          companionSpawnAt = dist + 2500 + Math.random() * 2000;
          /* v1.2.0-wip3b：无限模式登场也播同款提示（剧情通道不屏蔽）+ 登场音效，与关卡模式对齐 */
          hintText = '谷大用赶来接驾——碰触他获得护驾！'; hintT = 2.5; hintStory = true;
          AudioSys.alert();
        }
      }
    }
  }
  if (companion) {
    companion.animT += dt;
    if (companion.following) {
      /* 贴身护驾：横坐标钉死在玩家身后，纵坐标与玩家同步（脚底对齐 → 玩家跳他也跳，
         v1.3.0-wip2 恢复跟跳：谷大用跟随上台，护驾在台上同样有效——忠实侍从寸步不离） */
      companion.x = PLAYER_X - COMP_FOLLOW_DX;
      companion.y = player.y + (PLAYER_H - COMP_H);
      companion.vy = player.vy;
      companion.onGround = player.onGround;
    } else {
      companion.x -= mv;
      if (!companion.onGround) {
        companion.vy += GRAVITY * dt;
        companion.y += companion.vy * dt;
        if (companion.y >= G - COMP_H) {
          companion.y = G - COMP_H;
          companion.vy = 0;
          companion.onGround = true;
        }
      }
      const cr = { x: companion.x + 3, y: companion.y + 3, w: COMP_W - 6, h: COMP_H - 5 };
      if (rectsOverlap(pr, cr)) {
        companion.following = true;
        AudioSys.seal();
        AudioSys.transform();
        hintText = '谷大用：「陛下，奴婢护驾！」'; hintT = 2.5; hintStory = true;
      }
      if (companion.x < -60) companion = null;
    }
  }

  /* 关门判定 → 出关演出（outro）：变身朱寿=撞碎门（隐藏成就）；否则谷大用开门放行。
     音效用出关号角（victory）而非碰撞声——这不是撞墙，是通关。
     演出：清场（守军望驾而退）→ 世界继续滚动、玩家自动驰出门洞 → 数秒后进终章字幕 */
  if (gate && !gateDone && gate.x <= PLAYER_X + PLAYER_W) {
    gateDone = true;
    unlockAct(levelIndex + 1);
    /* v1.4.0 成就「威武大将军」：初次通过关卡模式全八关（末幕出关即达成，与变身撞门演出无关） */
    if (levelIndex === LEVELS.length - 1) unlockAch('weiwu');
    if (transformT > 0) {
      finaleSmashed = true;
      gate.broken = true;
      shakeT = 0.6;
      burst(gate.x + 20, G - 70, 30, '#e7c26a');
      burst(gate.x + 50, G - 40, 20, '#8a6a4a');
    } else {
      gate.opened = true;
      burst(gate.x + 48, G - 40, 18, '#e7c26a');
    }
    AudioSys.victory();
    /* 守军望驾而退：清空障碍与道具（带粒子退场），出关路上不再有任何威胁 */
    for (let i = 0; i < obstacles.length; i++) {
      if (obstacles[i].type !== 'zhangqin') burst(obstacles[i].x + 10, G - 20, 3, '#b8a890');
    }
    obstacles = [];
    items = [];
    /* v1.4.0-wip2.3 修复：幕终杨廷和与批注弹幕同步退场——原先讲席状态机独立于 outro，
       关卡结束画面上他仍站在原地、朱批悬在半空 */
    yang = null;
    projectiles = [];
    outro = true;
    outroT = 0;
    outroNext = 'finale';
    return;
  }

  /* v1.0.3 幕1 教学：前两个地面侍卫各给一次起跳时机提示——
     预备级（提前约170px）：「长按跳得更高」；起跳级（到理想起跳点）：脉冲标记 +「现在起跳！」。
     理想起跳点 = 侍卫距玩家前沿约 speed*0.40 px（满跳滞空 0.68s，起跳后恰在侍卫上方过顶）。
     cueCounted 标记过身侍卫只登记一次，两个都过身后收课 */
  if ((mode === 'endless' || (mode === 'level' && levelIndex === 0)) && jumpCueStage < 3 && !outro) {
    jumpCueStage = 0;
    const cueDist = Math.max(85, speed * 0.40);
    for (let i = 0; i < obstacles.length; i++) {
      const o = obstacles[i];
      if (o.type !== 'shiwei' || o.dead || o.cueCounted) continue;
      const gap = o.x - (PLAYER_X + PLAYER_W);
      if (gap < -40) { o.cueCounted = true; jumpCuePassed++; continue; }
      if (gap <= cueDist) jumpCueStage = 2;             // 到理想起跳点：现在起跳！
      else if (gap <= cueDist + 170) jumpCueStage = 1;  // 接近中：先教长按
      break;                                            // 只看最近一个未登记的侍卫
    }
    if (jumpCuePassed >= 2) jumpCueStage = 3;           // 前两个侍卫教完：收课
  }

  /* v1.0.3 幕1 教学：第一个奏折接近时提示「不好跳」——奏折离地100px，站立可跑过（玩家高57），
     跳跃顶点140px会撞上，正解是别跳。提示挂在最近的奏折上，过身即收课 */
  if ((mode === 'endless' || (mode === 'level' && levelIndex === 0)) && zouzheCueStage < 3 && !outro) {
    zouzheCueStage = 0;
    for (let i = 0; i < obstacles.length; i++) {
      const o = obstacles[i];
      if (o.type !== 'zouzhe' || o.dead) continue;
      const gap = o.x - (PLAYER_X + PLAYER_W);
      if (gap < -40) zouzheCueStage = 3;                // 奏折已过：教学完成
      else if (gap <= 180) zouzheCueStage = 2;          // 接近中：提示别跳
      break;                                            // 只看最近的奏折
    }
  }

  /* 普通关完成：不再瞬间冻结切结算页（观感等同按暂停），同样走驰出演出——
     胜利号角 + 障碍粒子退场清场 → 世界继续滚动、玩家继续奔跑 →「第X幕 · 完」横幅 → 结算页 */
  if (mode === 'level' && !lv.gate && dist >= lv.length && !outro) {
    unlockAct(levelIndex + 1);
    if (wuzongchuQualified(levelIndex, companion)) unlockAch('wuzongchu');   // v1.4.1 第七幕护驾未消耗通关
    AudioSys.victory();
    for (let i = 0; i < obstacles.length; i++) {
      if (obstacles[i].type !== 'zhangqin') burst(obstacles[i].x + 10, G - 20, 3, '#b8a890');
    }
    obstacles = [];
    items = [];
    yang = null;                       // v1.4.0-wip2.3：幕终同步退场（同 gate 路径）
    projectiles = [];
    outro = true;
    outroT = 0;
    outroNext = 'clear';
  }
}

function pickupSeal() {
  AudioSys.seal();
  AudioSys.transform();
  transformT = TRANSFORM_TIME;
  player.form = 'zhushou';
  shakeT = 0.15;
  burst(PLAYER_X + PLAYER_W / 2, player.y + PLAYER_H / 2, 16, '#ffd76a');
  /* v1.4.0-wip2 以臣名君：讲席中变身无效——照讲照批，提示明示（点破不暗算）。
     与张钦的关键差异：张钦被变身撞碎（shaken），杨廷和讲席照常——你逃不出课堂 */
  if (yang && yang.state === 'lecture') {
    hintText = '杨廷和头也不抬：「你叫什么，老臣都认得——你是皇帝。」'; hintT = 3; hintStory = true;
  }
}

function die() {
  AudioSys.hit();
  shakeT = 0.4;
  burst(PLAYER_X + PLAYER_W / 2, player.y + PLAYER_H / 2, 18, '#e05a4a');
  if (mode === 'endless') {
    const li = fmtLi(dist);
    if (li > endlessBest) { endlessBest = li; store.set('ming_escape_best', String(li)); }
    rankSubmit(li);   // v1.4.0-wip4 万里榜：结算提交一次（平台只留最好成绩，低分提交无害）
  }
  /* v1.0.3 幕1辅助计数：卡关玩家累计死亡≥3次后自动放慢节奏 */
  if (mode === 'level' && levelIndex === 0) {
    store.set('ming_escape_a1dies', String((parseInt(store.get('ming_escape_a1dies') || '0', 10) || 0) + 1));
  }
  companion = null;
  state = 'gameover';
}

/* ---------- 粒子 ---------- */
function dust(x, y, n) {
  for (let i = 0; i < n; i++) {
    particles.push({ x: x, y: y - 2, vx: -40 - Math.random() * 60, vy: -20 - Math.random() * 40, life: 0.3 + Math.random() * 0.2, max: 0.5, color: '#9a8a72', size: 1 + Math.random() * 2 });
  }
}
function burst(x, y, n, color) {
  for (let i = 0; i < n; i++) {
    particles.push({ x: x, y: y, vx: (Math.random() * 2 - 1) * 180, vy: -Math.random() * 220 - 40, life: 0.5 + Math.random() * 0.4, max: 0.9, color: color, size: 1 + Math.random() * 3 });
  }
}
function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.vy += 900 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
}
function drawParticles() {
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

/* ---------- 背景（三套场景，视差滚动，y 全部锚定地面线 G） ---------- */
function drawSky(sky) {
  const g = ctx.createLinearGradient(0, 0, 0, G);
  g.addColorStop(0, sky[0]);
  g.addColorStop(1, sky[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VW, G);
}
function drawGround(lv) {
  ctx.fillStyle = lv.ground;
  ctx.fillRect(0, G, VW, VH - G);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(0, G, VW, 3);
  const off = -(dist % 48);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let x = off; x < VW; x += 48) ctx.fillRect(x, G + 8, 2, VH - G - 8);
}
function bgPalace(lv) {
  drawSky(lv.sky);
  /* 远景宫墙与金顶 */
  const period = 130, off = -(dist * 0.15 % period);
  for (let x = off - period; x < VW + period; x += period) {
    ctx.fillStyle = lv.far;
    ctx.fillRect(x, G - 104, period - 14, 60);
    ctx.fillStyle = '#d4a017';
    ctx.beginPath();
    ctx.moveTo(x - 8, G - 104);
    ctx.lineTo(x + (period - 14) / 2, G - 120);
    ctx.lineTo(x + period - 6, G - 104);
    ctx.closePath();
    ctx.fill();
  }
  /* 云 */
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  const cp = 240, coff = -((dist * 0.05 + gt * 6) % cp);
  for (let x = coff; x < VW + cp; x += cp) {
    ctx.fillRect(x, G - 178, 44, 8);
    ctx.fillRect(x + 8, G - 184, 28, 6);
  }
}
function bgRoad(lv) {
  drawSky(lv.sky);
  /* 远山 */
  const p1 = 300, o1 = -(dist * 0.1 % p1);
  ctx.fillStyle = lv.far;
  for (let x = o1 - p1; x < VW + p1; x += p1) {
    ctx.beginPath();
    ctx.moveTo(x, G - 64);
    ctx.lineTo(x + 150, G - 146);
    ctx.lineTo(x + 300, G - 64);
    ctx.closePath();
    ctx.fill();
  }
  /* 中景丘陵 + 松树 */
  const p2 = 220, o2 = -(dist * 0.25 % p2);
  for (let x = o2 - p2; x < VW + p2; x += p2) {
    ctx.fillStyle = lv.mid;
    ctx.beginPath();
    ctx.moveTo(x, G - 34);
    ctx.quadraticCurveTo(x + 110, G - 104, x + 220, G - 34);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2e4a33';
    ctx.fillRect(x + 60, G - 74, 3, 12);
    ctx.beginPath();
    ctx.moveTo(x + 52, G - 72);
    ctx.lineTo(x + 61.5, G - 86);
    ctx.lineTo(x + 71, G - 72);
    ctx.closePath();
    ctx.fill();
  }
}
function bgPass(lv) {
  drawSky(lv.sky);
  /* 星 */
  ctx.fillStyle = '#e8e4ff';
  for (let i = 0; i < 26; i++) {
    const sx = (i * 97 + 31) % VW;
    const sy = (i * 53) % (G - 130) + 8;
    const tw = 0.5 + 0.5 * Math.sin(gt * 2 + i);
    ctx.globalAlpha = 0.3 + tw * 0.7;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  /* 月 */
  ctx.fillStyle = '#f5edd0';
  ctx.fillRect(VW - 88, 26, 18, 18);
  ctx.fillStyle = lv.sky[1];
  ctx.fillRect(VW - 94, 22, 10, 10);
  /* 远景：长城、敌楼与山 */
  const p1 = 340, o1 = -(dist * 0.12 % p1);
  ctx.fillStyle = lv.far;
  for (let x = o1 - p1; x < VW + p1; x += p1) {
    ctx.fillRect(x, G - 92, p1, 4);
    for (let c = 0; c < p1; c += 14) ctx.fillRect(x + c, G - 96, 7, 4);
    ctx.fillRect(x + 130, G - 118, 34, 30);
    ctx.fillRect(x + 136, G - 124, 22, 6);
    ctx.beginPath();
    ctx.moveTo(x, G - 92);
    ctx.lineTo(x + 170, G - 158);
    ctx.lineTo(x + 340, G - 92);
    ctx.closePath();
    ctx.fill();
  }
  /* 中景：关城轮廓（云台 + 门楼） */
  const p2 = 500, o2 = -(dist * 0.3 % p2);
  ctx.fillStyle = lv.mid;
  for (let x = o2 - p2; x < VW + p2; x += p2) {
    ctx.fillRect(x, G - 74, 70, 46);
    ctx.fillRect(x + 8, G - 86, 54, 12);
    ctx.beginPath();
    ctx.moveTo(x + 2, G - 86);
    ctx.lineTo(x + 35, G - 102);
    ctx.lineTo(x + 68, G - 86);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(x + 26, G - 56, 18, 28);
    ctx.fillStyle = lv.mid;
  }
}
function drawBackground(lv) {
  /* 优先用 AI 生成的像素画背景 PNG（1:1 同步滚动：每 480px 世界距离完整循环一次，等比铺满画布） */
  const bgKey = lv.scene === 'palace' ? 'bg_palace' : lv.scene === 'road' ? 'bg_road' : 'bg_pass';
  const img = Sprites.map[bgKey];
  if (img) {
    const destH = VH;
    const destW = img.width * destH / img.height;
    const dx = -(dist % destW);
    for (let x = dx - destW; x < VW; x += destW) {
      ctx.drawImage(img, 0, 0, img.width, img.height, x, 0, destW, destH);
    }
  } else if (lv.scene === 'palace') bgPalace(lv);
  else if (lv.scene === 'road') bgRoad(lv);
  else bgPass(lv);
  drawGround(lv);
  /* v1.0.0：夜色/破晓色罩（叠在 AI 背景 PNG 与地面之上，实体绘制之前） */
  if (lv.tint) {
    ctx.fillStyle = lv.tint;
    ctx.fillRect(0, 0, VW, VH);
  }
}

/* ---------- 实体绘制 ---------- */
function drawShiwei(x, y, t) {
  const img = Sprites.map.shiwei;
  if (img) {
    const n = SHEET_FRAMES.shiwei;
    const fw = img.width / n;
    const f = Math.floor(t * 8) % n;
    const bw = OBST_DEF.shiwei.w, bh = OBST_DEF.shiwei.h;
    const scale = Math.min(bw / fw, bh / img.height);
    const dw = fw * scale, dh = img.height * scale;
    ctx.drawImage(img, f * fw, 0, fw, img.height, x + (bw - dw) / 2, y + (bh - dh) / 2, dw, dh);
    return;
  }
  /* 占位：蓝袍侍卫，仗剑而立 */
  ctx.fillStyle = '#f0c8a0'; ctx.fillRect(x + 8, y + 2, 10, 9);
  ctx.fillStyle = '#1e293b'; ctx.fillRect(x + 6, y - 2, 14, 5);
  ctx.fillStyle = '#1e3a8a'; ctx.fillRect(x + 5, y + 11, 16, 22);
  ctx.fillStyle = '#93c5fd'; ctx.fillRect(x + 5, y + 13, 16, 2);
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(x + 1, y + 13, 4, 12);
  ctx.fillRect(x + 21, y + 13, 4, 12);
  ctx.fillStyle = '#3a2a1a';
  ctx.fillRect(x + 6, y + 33, 5, 11);
  ctx.fillRect(x + 15, y + 33, 5, 11);
  ctx.fillStyle = '#9aa0aa'; ctx.fillRect(x + 24, y + 4, 3, 34);
  ctx.fillStyle = '#d4a017'; ctx.fillRect(x + 22, y + 20, 7, 3);
}
function drawZhangqin(x, y, t, o) {
  const chasing = o && o.chasing;
  const bw = OBST_DEF.zhangqin.w, bh = OBST_DEF.zhangqin.h;
  // 站立：优先 Zhangqin_standing.png（单帧）；缺失则回退到追击表首帧
  // 追击：Zhangqin.png（横排奔跑动画，帧数见 SHEET_FRAMES.zhangqin）
  const standImg = Sprites.map.zhangqin_standing || Sprites.map.zhangqin;
  /* v1.3.0 被甩（高台跟丢/变身甩尾）：痛哭表 8 帧循环——被甩演出强化「追不上」的喜剧感 */
  const img = (o && o.shaken && Sprites.map.cry) ? Sprites.map.cry : (chasing ? Sprites.map.zhangqin : standImg);
  if (img) {
    const n = (o && o.shaken && Sprites.map.cry) ? SHEET_FRAMES.cry : (chasing ? SHEET_FRAMES.zhangqin : 1);     // 站立恒取单帧（首帧）
    const fw = img.width / n;
    const f = (o && o.shaken && Sprites.map.cry) ? (Math.floor(t * 8) % n) : (chasing ? (Math.floor(t * 10) % n) : 0);
    const scale = Math.min(bw / fw, bh / img.height);
    const dw = fw * scale, dh = img.height * scale;
    ctx.drawImage(img, f * fw, 0, fw, img.height, x + (bw - dw) / 2, y + (bh - dh) / 2, dw, dh);
  } else {
    /* 占位：绯袍御史张钦（乌纱帽），追击时前倾+怒目 */
    const lean = chasing ? 2 : 0;
    ctx.fillStyle = '#141420';                        // 乌纱帽+帽翅
    ctx.fillRect(x + 7 + lean, y - 2, 12, 5);
    ctx.fillRect(x + 2 + lean, y - 1, 5, 2); ctx.fillRect(x + 19 + lean, y - 1, 5, 2);
    ctx.fillStyle = '#f0c8a0';                        // 脸
    ctx.fillRect(x + 10 + lean, y + 3, 8, 7);
    if (chasing) {                                    // 怒目
      ctx.fillStyle = '#301810';
      ctx.fillRect(x + 11 + lean, y + 5, 2, 1); ctx.fillRect(x + 15 + lean, y + 5, 2, 1);
    }
    ctx.fillStyle = '#8c2f39';                        // 绯袍
    ctx.fillRect(x + 6 + lean, y + 10, 16, 24);
    ctx.fillStyle = '#c04040'; ctx.fillRect(x + 6 + lean, y + 12, 16, 2);
    ctx.fillStyle = '#d4a017';                        // 金腰带
    ctx.fillRect(x + 6 + lean, y + 20, 16, 2);
    ctx.fillStyle = '#26263a';                        // 腿
    ctx.fillRect(x + 8, y + 34, 5, 12); ctx.fillRect(x + 16, y + 34, 5, 12);
    ctx.fillStyle = '#101018';                        // 脚
    ctx.fillRect(x + 7, y + 45, 7, 3); ctx.fillRect(x + 15, y + 45, 7, 3);
    ctx.fillStyle = '#9aa0aa';                        // 佩剑
    ctx.fillRect(x + 24, y + 6, 3, 30);
    ctx.fillStyle = '#d4a017'; ctx.fillRect(x + 22, y + 22, 7, 3);
  }
  if (chasing && Math.floor(t * 6) % 2 === 0) {       // 追击感叹号
    ctx.fillStyle = '#e05a4a';
    ctx.fillRect(x + 13, y - 12, 4, 7);
    ctx.fillRect(x + 13, y - 3, 4, 2);
  }
}
/* 明代横式广锁（14×10 原生像素格，游戏内 2×）：
   纯长方枕形锁体（横式锁/枕头锁，无斜收不显圆）、顶部凹槽嵌直梁（V&A 嘉靖锁直梁形制）、
   正面无锁孔（广锁钥孔开在端面，正面本不可见）、一道弦纹、
   红绳绑钥匙缠于梁右端（台史博「红铜一字广锁」记载，红=威胁语义）。
   锁体静止绘制（用户要求不摆动）。 */
const SUO_GRID = [
  'OLLOMMMMMMRRLO',
  'OLLOMMMMMMMRLO',
  'OLBBBBBBBBBBDO',
  'OLBBBBBBBBBBDO',
  'OLBBBBBBBBBBDO',
  'OLDDDDDDDDDDDO',
  'OLBBBBBBBBBBDO',
  'OLBBBBBBBBBBDO',
  'OLBBBBBBBBBBDO',
  'OOOOOOOOOOOOOO'
];
const SUO_PAL = { O: '#241a08', L: '#d8ac48', B: '#bc9333', D: '#99732a', M: '#6b4e1c', R: '#a94438' };
function drawSuo(x, y) {
  const d = OBST_DEF.suo;
  const pw = d.w / 14, ph = d.h / 10;
  ctx.save();
  ctx.translate(x + d.w / 2, y + 2);
  for (let r = 0; r < SUO_GRID.length; r++) {
    const row = SUO_GRID[r];
    let c = 0;
    while (c < row.length) {
      const ch = row[c];
      let c2 = c;
      while (c2 < row.length && row[c2] === ch) c2++;
      if (ch !== '.') {
        ctx.fillStyle = SUO_PAL[ch];
        ctx.fillRect((c - 7) * pw, -2 + r * ph, (c2 - c) * pw + 0.5, ph + 0.5);
      }
      c = c2;
    }
  }
  ctx.restore();
}
function drawZouzhe(x, y, t, o) {
  /* 幕 5 彩蛋：谏言小字（深色底条 + 加大加亮，保证可读）
     wip3.1 性能修复：memoW 惰性缓存——原实现每帧对每枚可见奏折做 font切换+measureText，
     移动 WebView 上文本测量+光栅是帧耗时大头（幕5 全部奏折带 memo，其他幕没有），
     大跳接近奏折时屏上元素最多 → 卡感最强。宽度量一次存 ob，后续帧直接用 */
  if (o && o.memo) {
    if (o.memoW == null) {
      ctx.font = 'bold 10px sans-serif';
      o.memoW = ctx.measureText(o.memo).width;
    }
    ctx.font = 'bold 10px sans-serif';
    const tw = o.memoW;
    ctx.fillStyle = 'rgba(24,18,30,0.78)';
    ctx.fillRect(x + 12 - tw / 2 - 5, y - 21, tw + 10, 14);
    ctx.fillStyle = '#ffe9a8';
    ctx.textAlign = 'center';
    ctx.fillText(o.memo, x + 12, y - 10);
  }
  /* 掉落型：快速翻滚；飞行型：轻微摇摆 */
  const wob = (o && o.fall && !o.landed) ? o.t * 9 : Math.sin(t * 6) * 0.15;
  ctx.save();
  ctx.translate(x + 12, y + 7);
  ctx.rotate(wob);
  ctx.fillStyle = '#f5f0e0';
  ctx.fillRect(-12, -7, 24, 14);
  ctx.fillStyle = '#c04040';
  ctx.fillRect(-8, -3, 16, 2);
  ctx.fillRect(-8, 1, 16, 2);
  ctx.restore();
}
/* v1.2.0 千斤闸：门框先行（入屏第一帧即见石柱/横梁/闸槽——定点障碍的位置预告免费，玩家只需学相位）。
   闸叶只画在门框窗口内的可见段（升起时缩到门洞顶部，不悬出梁外）；拍③震动；拍④贴地一线红警示 */
/* v1.2.0-wip2 屏缘预警：闸体尚在屏右外侧逼近时，右缘闪双红感叹号（天天酷跑验证过的可读性手段）。
   入屏即收（门框先行已接管位置预告）；判定/透明度拆成纯函数便于测试 */
function qjWarnVisible(o) {
  return o.type === 'qianjin' && !o.dead && o.x > VW + 8 && o.x - VW < QJ.warnDist;
}
function qjWarnAlpha(t) {
  return 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 9));   // ≈1.4Hz 呼吸脉冲（gt 驱动，暂停也走）
}
function drawQjWarn() {
  const gate = obstacles.find(qjWarnVisible);
  if (!gate) return;
  const a = qjWarnAlpha(gt);
  /* 两个像素感叹号：竖条+点，右缘竖向中段（跑道核心区），深红衬底防浅色背景吞色 */
  const bx = VW - 30, by = G - 118;
  ctx.globalAlpha = a;
  for (let k = 0; k < 2; k++) {
    const x = bx + k * 13;
    ctx.fillStyle = '#501313';
    ctx.fillRect(x + 1, by + 1, 6, 18); ctx.fillRect(x + 1, by + 23, 6, 6);
    ctx.fillStyle = '#E24B4A';
    ctx.fillRect(x, by, 6, 18); ctx.fillRect(x, by + 22, 6, 6);
  }
  ctx.globalAlpha = 1;
}

function drawQianjin(o) {
  const drop = qjDrop(o);
  const open = qjOpening(o);
  const bx = o.x + ((o.phase === 2) ? Math.sin(o.pt * 80) * 1.2 : 0);   // 拍③ 前摇震动（音效同步）
  const leafBottom = G - open;
  const leafTop = leafBottom - QJ.leaf;
  /* 门框：两侧石柱 + 顶部横梁 + 闸槽阴影（恒定可见） */
  ctx.fillStyle = '#4e4660';
  ctx.fillRect(o.x - 6, G - QJ.leaf - 14, 6, QJ.leaf + 14);
  ctx.fillRect(o.x + QJ.w, G - QJ.leaf - 14, 6, QJ.leaf + 14);
  ctx.fillStyle = '#5f5772';
  ctx.fillRect(o.x - 8, G - QJ.leaf - 20, QJ.w + 16, 10);
  ctx.fillStyle = '#2e2940';
  ctx.fillRect(o.x - 2, G - QJ.leaf - 12, QJ.w + 4, 4);
  /* 闸体：铁制横棂闸叶，可见段裁切到门框窗口 [G-QJ.leaf, G] */
  const visTop = Math.max(leafTop, G - QJ.leaf);
  const visBottom = Math.min(leafBottom, G);
  if (visBottom > visTop) {
    ctx.fillStyle = '#332e40';
    ctx.fillRect(bx, visTop, QJ.w, visBottom - visTop);
    ctx.fillStyle = '#4a4358';
    for (let y = leafTop + 6; y < leafBottom - 4; y += 14) {
      if (y >= visTop && y + 4 <= visBottom) ctx.fillRect(bx + 2, y, QJ.w - 4, 4);
    }
    ctx.fillStyle = '#5c5468';
    ctx.fillRect(bx, visTop, 3, visBottom - visTop);
    ctx.fillStyle = '#241f30';
    ctx.fillRect(bx + QJ.w - 3, visTop, 3, visBottom - visTop);
    ctx.fillStyle = '#8a8494';
    for (let y = leafTop + 10; y < leafBottom - 6; y += 28) {
      if (y >= visTop && y + 2 <= visBottom) { ctx.fillRect(bx + 5, y, 2, 2); ctx.fillRect(bx + QJ.w - 7, y, 2, 2); }
    }
  }
  /* 唯一致死态强信号：贴地时闸底一线红 */
  if (o.phase === 3 && drop > 0.85) {
    ctx.fillStyle = '#c04040';
    ctx.fillRect(bx, G - 3, QJ.w, 3);
  }
}
/* v1.3.0 高台绘制：薄板 + 垛口齿（无支撑柱——「薄板=可穿越」视觉惯例），暗紫基调 */
function drawPlatforms() {
  for (let i = 0; i < platforms.length; i++) {
    const p = platforms[i];
    const w = p.w || PLAT.w;
    const top = Math.floor(G + p.rel);
    const x = Math.floor(p.x);
    ctx.fillStyle = '#6b6472';                        // 板身
    ctx.fillRect(x, top, w, PLAT.th);
    ctx.fillStyle = '#8a8292';                        // 顶面亮缘
    ctx.fillRect(x, top, w, 2);
    ctx.fillStyle = '#6b6472';                        // 垛口齿（wip4：宽台自动加密齿数，首尾对齐台缘）
    const nTeeth = Math.max(3, Math.round(w / 65));
    for (let t = 0; t < nTeeth; t++) ctx.fillRect(x + 8 + t * ((w - 22 - 14) / (nTeeth - 1)), top - 5, 14, 5);
    ctx.fillStyle = '#cfc8d8';                        // 底缘高亮：提示「这里是台面」
    ctx.fillRect(x, top + PLAT.th, w, 1);
  }
}

/* v1.4.0-wip2 批注弹幕绘制。
   v1.4.0-wip2.5 落点显影修正：朱渍影画在「命中点=玩家车道」而非卷轴当前位置——
   卷轴命中点永远是玩家所在车道，影子却画在杨廷和手边（屏幕右侧远处），
   预警从未在玩家身上显现，玩家「未显现前就已走过」命中时刻。
   现在：贴地批注 = 玩家脚下地面闪红条（跳）；半空批注 = 玩家头顶弹带高度闪红条（别跳）；
   握在手中阶段卷轴本体半透明画出（蓄力可读）；脱手后影子持续闪烁直至卷轴飞到/越过 */
function drawProjectiles() {
  for (let i = 0; i < projectiles.length; i++) {
    const p = projectiles[i];
    /* 朱渍影：画在玩家车道（弹带高度随弹种），卷轴未越过玩家期间全程可见 */
    if (p.x + p.w > PLAYER_X + 2) {
      const pulse = p.warn > 0 ? 8 : 16;                   // 脱手后脉冲加快（「就现在」）
      const a = (p.warn > 0 ? 0.2 : 0.3) + 0.16 * Math.sin(p.t * pulse);
      ctx.fillStyle = 'rgba(224,90,74,' + a.toFixed(2) + ')';
      if (p.kind === 'high') {
        const hb = projBand('high');
        ctx.fillRect(PLAYER_X - 8, hb.y, PROJ_DEF.zhubi.w + 16, hb.h);
      } else {
        ctx.fillRect(PLAYER_X - 8, G - 4, PROJ_DEF.zhubi.w + 16, 4);
      }
    }
    if (p.warn > 0) {
      /* 握在手中：卷轴本体半透明（蓄力中，尚未脱手） */
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = '#e05a4a';
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.globalAlpha = 1;
      continue;
    }
    ctx.fillStyle = '#e05a4a';
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.fillStyle = '#b03a2e';
    ctx.fillRect(p.x + 2, p.y + 1, p.w - 4, 2);
    ctx.fillStyle = '#fff0e0';
    ctx.fillRect(p.x + 4, p.y + p.h - 3, p.w - 8, 2);
  }
}
function drawObstacles() {
  for (let i = 0; i < obstacles.length; i++) {
    const o = obstacles[i];
    const d = OBST_DEF[o.type];
    const oy = obstY(o);
    /* 掉落型奏折：地面落点影子预警（引玩家提前起跳） */
    if (o.fall && !o.landed) {
      ctx.fillStyle = 'rgba(10,8,14,0.30)';
      ctx.beginPath();
      ctx.ellipse(o.x + 12, G - 2, 12, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (o.type === 'zhangqin') drawZhangqin(o.x, oy, o.t, o);
    else if (o.type === 'shiwei') drawShiwei(o.x, oy, o.t);
    else if (o.type === 'suo') drawSuo(o.x, oy);
    else if (o.type === 'qianjin') drawQianjin(o);
    else drawZouzhe(o.x, oy, o.t, o);
    /* v1.0.3 幕1教学：起跳提示——「预备…」→ 进入起跳窗闪「跳！」+ 长按教学副行。
       窗口按满跳滞空 0.68s × 幕1速度 250px/s ≈ 170px 设定 */
    if (o.tutor && (mode === 'endless' || (mode === 'level' && levelIndex === 0)) && !outro) {
      const gap = o.x - (PLAYER_X + PLAYER_W);
      if (o.x < VW + 30 && gap > -60) {
        const bob = Math.sin(gt * 6) * 3;
        const cx = o.x + d.w / 2;
        ctx.textAlign = 'center';
        if (gap <= 170) {
          ctx.globalAlpha = 0.75 + 0.25 * Math.sin(gt * 14);
          ctx.fillStyle = '#ffd76a';
          ctx.font = 'bold 20px sans-serif';
          ctx.fillText('跳！', cx, oy - 46 + bob);
          ctx.globalAlpha = 1;
        } else {
          ctx.fillStyle = 'rgba(232,228,216,0.85)';
          ctx.font = 'bold 12px sans-serif';
          ctx.fillText('预备…', cx, oy - 46 + bob);
        }
        ctx.fillStyle = '#ffd76a';
        ctx.beginPath();
        ctx.moveTo(cx, oy - 32 + bob);
        ctx.lineTo(cx - 6, oy - 40 + bob);
        ctx.lineTo(cx + 6, oy - 40 + bob);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(232,228,216,0.78)';
        ctx.font = '9px sans-serif';
        ctx.fillText('长按跳得更高', cx, oy - 64 + bob);
      }
    }
  }
}
function drawSealItem(it) {
  /* v1.4.2 起大将军印固定使用原本代码占位印章绘制，不加载外部 yin.png */
  ctx.fillStyle = '#ffd76a';
  ctx.fillRect(it.x + 2, it.y + 4, 14, 12);
  ctx.fillStyle = '#c04040';
  ctx.fillRect(it.x + 7, it.y, 4, 6);
  ctx.fillStyle = '#a02020';
  ctx.fillRect(it.x + 5, it.y + 8, 8, 2);
  ctx.fillRect(it.x + 5, it.y + 8, 2, 6);
  ctx.fillRect(it.x + 11, it.y + 8, 2, 6);
}
function drawItems() {
  for (let i = 0; i < items.length; i++) drawSealItem(items[i]);
}
function drawPlayer() {
  const t = player.animT;
  const x = PLAYER_X;
  const y = Math.floor(player.y);
  const zhushou = player.form === 'zhushou';
  const img = zhushou ? Sprites.map.zhushou : Sprites.map.zhuhouzhao;
  if (img) {
    const n = SHEET_FRAMES[zhushou ? 'zhushou' : 'zhuhouzhao'];
    const fw = img.width / n;
    /* v1.0.3-wip13 跳跃手感·去果冻版：
       空中完全不形变（拉伸/压扁/前倾叠在一起读起来像果冻，还显得人脱离跑道），
       动感只靠上升/下落换帧（跑步姿势本身就有腾跃感）；
       仅保留落地一瞬的小幅压扁（0.10s、≤5%，脚底锚点头下沉，不破坏贴地）。 */
    let f;
    if (player.onGround) f = Math.floor(t * 10) % n;
    else f = player.vy < 0 ? n - 2 : n - 1;
    /* 跑动颠步（与谷大用同款）：地面时每两帧整体上抬 1px，纯位移不形变，
       只在 onGround 生效——跳起/落地压扁期间自动归零，不会与 squash 打架 */
    const bob = player.onGround && player.landT <= 0 ? Math.floor(t * 10) % 2 : 0;
    /* 等比缩放，避免源帧被拉伸变形（仅改绘制，不动碰撞盒） */
    const scale = Math.min(PLAYER_W / fw, PLAYER_H / img.height);
    const dw = fw * scale, dh = img.height * scale;
    let sx = 1, sy = 1;
    if (player.onGround && player.landT > 0) {
      const k = player.landT / 0.10;
      sy = 1 - 0.05 * k; sx = 1 + 0.04 * k;                          // 落地压扁→弹回（减半减短）
    } else if (!player.onGround && player.takeoffT > 0) {
      /* wip16 起跳蹬伸：只在离地头几帧（0.07s 内 1→0 衰减），
         幅度 ≤6% 且快速收敛——是「蹬地一蹬」的脉冲，不是 wip12 那种全程拉伸的果冻 */
      const s = player.takeoffT / 0.07;
      sy = 1 + 0.06 * s; sx = 1 - 0.04 * s;
    }
    ctx.save();
    ctx.translate(x + PLAYER_W / 2, y + PLAYER_H - bob);
    ctx.scale(sx, sy);
    /* 锚点=脚底中心：精灵从 -dh 画到 0，脚底正好落在锚点上 */
    ctx.drawImage(img, f * fw, 0, fw, img.height, -dw / 2, -dh, dw, dh);
    ctx.restore();
  } else {
    /* 占位像素小人：朱厚照=黄龙袍 / 朱寿=红甲金盔 */
    const skin = '#f0c8a0';
    const robe = zhushou ? '#c0342c' : '#e2b007';
    const trim = zhushou ? '#ffd76a' : '#7a1f1f';
    if (zhushou) {
      ctx.fillStyle = 'rgba(255,215,106,0.28)';
      ctx.fillRect(x - 4, y - 4, PLAYER_W + 8, PLAYER_H + 8);
    }
    ctx.fillStyle = skin;
    ctx.fillRect(x + 6, y, 12, 10);
    ctx.fillStyle = zhushou ? '#ffd76a' : '#2b2b2b';
    ctx.fillRect(x + 5, y - 2, 14, 5);
    if (zhushou) ctx.fillRect(x + 10, y - 6, 4, 5);
    ctx.fillStyle = robe;
    ctx.fillRect(x + 4, y + 10, 16, 20);
    ctx.fillStyle = trim;
    ctx.fillRect(x + 4, y + 12, 16, 2);
    ctx.fillRect(x + 4, y + 18, 16, 2);
    ctx.fillStyle = robe;
    ctx.fillRect(x + 1, y + 12, 4, 10);
    ctx.fillRect(x + 19, y + 12, 4, 10);
    ctx.fillStyle = '#3a2a1a';
    if (player.onGround) {
      if (Math.floor(t * 10) % 2) {
        ctx.fillRect(x + 5, y + 30, 6, 10);
        ctx.fillRect(x + 13, y + 30, 6, 8);
      } else {
        ctx.fillRect(x + 5, y + 30, 6, 8);
        ctx.fillRect(x + 13, y + 30, 6, 10);
      }
    } else {
      ctx.fillRect(x + 5, y + 30, 6, 8);
      ctx.fillRect(x + 13, y + 28, 6, 8);
    }
  }
  /* 变身将尽：闪烁提示 */
  if (zhushou && transformT > 0 && transformT < 1 && Math.floor(transformT * 8) % 2) {
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fillRect(x - 2, y - 2, PLAYER_W + 4, PLAYER_H + 4);
  }
}
function drawGudayong(x, y, t, c) {
  const following = c && c.following;
  const img = following ? Sprites.map.gudayong_moving : Sprites.map.gudayong_standing;
  if (img) {
    const n = following ? SHEET_FRAMES.gudayong_moving : 1;
    const fw = img.width / n;
    /* 跳跃表现与朱厚照完全同款（wip14）：空中不播跑步循环，改用上升/下落两帧；
       落地一瞬小幅压扁（复用玩家的 landT——跟随态纵坐标与玩家同步，落地同帧）；
       地面跑动保留 1px 颠步，压扁/腾空时归零 */
    let f;
    if (following) {
      if (c.onGround) f = Math.floor(t * 10) % n;
      else f = player.vy < 0 ? n - 2 : n - 1;
    } else f = 0;                                       // 站立恒取首帧
    const bob = following && c.onGround && player.landT <= 0 ? Math.floor(t * 10) % 2 : 0;
    /* 等比缩放：各图原生尺寸 → COMP_W×COMP_H 盒内 */
    const scale = Math.min(COMP_W / fw, COMP_H / img.height);
    const dw = fw * scale, dh = img.height * scale;
    let sx = 1, sy = 1;
    if (following && c.onGround && player.landT > 0) {
      const k = player.landT / 0.10;
      sy = 1 - 0.05 * k; sx = 1 + 0.04 * k;            // 落地压扁→弹回（与玩家同款）
    } else if (following && !c.onGround && player.takeoffT > 0) {
      const s = player.takeoffT / 0.07;
      sy = 1 + 0.06 * s; sx = 1 - 0.04 * s;            // 起跳蹬伸（与玩家同款）
    }
    ctx.save();
    /* 锚点=盒底中心（颠步整体上抬、压扁时头下沉，脚底不脱离地面线） */
    ctx.translate(x + COMP_W / 2, y + COMP_H - bob);
    ctx.scale(sx, sy);
    ctx.drawImage(img, f * fw, 0, fw, img.height, -dw / 2, -dh, dw, dh);
    ctx.restore();
  } else {
    /* 占位：提督西厂的谷大用——大红蟒衣 · 乌纱描金曲脚帽 · 拂尘 · 无须老太监 */
    const bob = following && player.onGround ? Math.floor(t * 10) % 2 : 0;
    const yy = y + bob;
    ctx.fillStyle = '#141420';                          // 乌纱描金曲脚帽（帽体+两侧上翘曲脚）
    ctx.fillRect(x + 8, yy - 2, 14, 6);
    ctx.fillRect(x + 2, yy - 4, 6, 2);                  // 左曲脚
    ctx.fillRect(x + 22, yy - 4, 6, 2);                 // 右曲脚
    ctx.fillStyle = '#e8d0b8';                          // 苍白无须老脸
    ctx.fillRect(x + 11, yy + 4, 9, 8);
    ctx.fillStyle = '#301810';                          // 细眼
    ctx.fillRect(x + 13, yy + 7, 2, 1); ctx.fillRect(x + 17, yy + 7, 2, 1);
    ctx.fillStyle = '#8a1f2e';                          // 大红蟒衣（曳撒）
    ctx.fillRect(x + 5, yy + 12, 20, 28);
    ctx.fillStyle = '#c8a04a';                          // 金线蟒纹（胸背点缀）
    ctx.fillRect(x + 10, yy + 17, 3, 3); ctx.fillRect(x + 17, yy + 20, 3, 3);
    ctx.fillRect(x + 5, yy + 14, 20, 1);                // 领缘
    ctx.fillStyle = '#701822';                          // 下摆开衩阴影
    ctx.fillRect(x + 5, yy + 34, 20, 6);
    ctx.fillStyle = '#1a1a24';                          // 皂靴
    ctx.fillRect(x + 8, yy + 40, 6, 4); ctx.fillRect(x + 16, yy + 40, 6, 4);
    ctx.fillStyle = '#5a4a3a';                          // 拂尘杆（右手侧）
    ctx.fillRect(x + 25, yy + 12, 2, 16);
    ctx.fillStyle = '#e8e4dc';                          // 拂尘白丝
    ctx.fillRect(x + 24, yy + 28, 4, 9);
    ctx.fillStyle = '#d4a017';                          // 镶金腰带来一点权宦气派
    ctx.fillRect(x + 5, yy + 24, 20, 2);
  }
  if (following && !outro && state === 'play') {        // 护驾状态小标（幕终驰出/结算页不再显示，v1.0.3）
    ctx.fillStyle = 'rgba(20,24,34,0.72)';
    ctx.fillRect(x + 3, y - 16, 24, 12);
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 8px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('护驾', x + 15, y - 7);
  }
}
/* 杨廷和（内阁首辅 · 幕5 讲席）：v1.4.2 起固定使用两张正式单帧立绘（14×26 源图 → 绘制高 58）。
   态0/1 = Yangtinghe_stand.png（stand）；态2/3 = Yangtinghe_leaving.png（leaving）；
   早期预留的 Yangtinghe.png 四帧横排方案已废弃（加载键与绘制分支已移除）。
   不参与碰撞：讲席人物非障碍，玩家从其身前跑过。
   造型锚点：红袍（首辅服色，比张钦绯袍深两档）· 乌纱帽 + 帽翅 · 白发白须（正德朝 60+ 老臣）· 玉带 */
function drawYang(x, groundY, t, st, g) {
  const c = g || ctx;                                    // 外部（动作参考页）可传入独立画布上下文
  /* wip3.3/wip3.4/wip3.5：四态全部用正式立绘（单帧 14×26 → 高58）——
     态0 候讲静立（stand，无浮动）；态1 开讲持笏（stand，玩家/谷大用同款颠步抖动 0/1px）；
     态2 移疾拱背（leaving，静帧——拱背已含在素材里）；态3 拂袖快步（leaving，走路颤动 0→2px）。
     代码绘制路径保留为兜底（两张立绘均加载失败时） */
  const stand = Sprites.map.yang_stand;
  if (stand && (st === 0 || st === 1)) {
    const dh = 58;
    const dw = stand.width * dh / stand.height;
    const bob = st === 1 ? Math.floor(t * 10) % 2 : 0;   // wip3.5 更正：与玩家/谷大用同款颠步抖动（10Hz 0/1px 离散交替，原误用平滑正弦浮动）
    c.drawImage(stand, x + (32 - dw) / 2, groundY - dh - bob, dw, dh);
    return;
  }
  const leaving = Sprites.map.yang_leaving;
  if (leaving && (st === 2 || st === 3)) {
    const dh = 58;
    const dw = leaving.width * dh / leaving.height;
    const bob = st === 3 ? (0.5 + 0.5 * Math.sin(t * 9)) * 2 : 0;   // 快步走颤动频率高于呼吸（t*9）
    c.drawImage(leaving, x + (32 - dw) / 2, groundY - dh - bob, dw, dh);
    return;
  }
  const hunch = st === 2 ? 4 : 0;                        // 移疾：拱背，躯干整体下沉
  const lean = st === 3 ? -2 : (st === 1 ? 1 : 0);       // 退场前倾 / 开讲微扬
  const yy = groundY - hunch;
  /* 乌纱帽 + 帽翅 */
  c.fillStyle = '#141420';
  c.fillRect(x + 8 + lean, yy - 52, 13, 6);
  c.fillRect(x + 3 + lean, yy - 51, 5, 2);
  c.fillRect(x + 21 + lean, yy - 51, 5, 2);
  /* 脸 + 白发白须 */
  c.fillStyle = '#e8cfa8';
  c.fillRect(x + 10 + lean, yy - 46, 9, 8);
  c.fillStyle = '#e8e4dc';
  c.fillRect(x + 10 + lean, yy - 40, 8, 6);
  /* 眼：开讲凝目圆睁，其余闭目养神 */
  c.fillStyle = '#301810';
  if (st === 1) { c.fillRect(x + 11 + lean, yy - 44, 2, 2); c.fillRect(x + 15 + lean, yy - 44, 2, 2); }
  else { c.fillRect(x + 11 + lean, yy - 43, 2, 1); c.fillRect(x + 15 + lean, yy - 43, 2, 1); }
  /* 红袍躯干（移疾拱背时下摆拉长补足落地） */
  c.fillStyle = '#8f2333';
  c.fillRect(x + 5 + lean, yy - 34, 19, 24 + hunch);
  c.fillStyle = '#b8434f';
  c.fillRect(x + 5 + lean, yy - 32, 19, 2);            // 领缘
  c.fillStyle = '#d4a017';
  c.fillRect(x + 5 + lean, yy - 18, 19, 2);            // 玉带
  /* 四态手臂与道具 */
  if (st === 0) {
    /* 候讲：双手捧笏，笏板竖在胸前 */
    c.fillStyle = '#c8b078';
    c.fillRect(x + 13 + lean, yy - 31, 4, 13);
    c.fillStyle = '#e8cfa8';
    c.fillRect(x + 12 + lean, yy - 20, 3, 3);
    c.fillRect(x + 16 + lean, yy - 20, 3, 3);
  } else if (st === 1) {
    /* 开讲：右臂抬起展卷（经卷举至头侧），左臂按书 */
    c.fillStyle = '#8f2333';
    c.fillRect(x + 21 + lean, yy - 42, 3, 9);          // 抬臂袍袖
    c.fillStyle = '#e8cfa8';
    c.fillRect(x + 22 + lean, yy - 45, 3, 3);          // 手
    c.fillStyle = '#f5f0e0';
    c.fillRect(x + 25 + lean, yy - 49, 8, 4);          // 经卷
    c.fillStyle = '#e8cfa8';
    c.fillRect(x + 7 + lean, yy - 26, 3, 3);           // 左手
  } else if (st === 2) {
    /* 移疾：左手按腰后撑，右手垂抚胸前 */
    c.fillStyle = '#8f2333';
    c.fillRect(x + 23 + lean, yy - 24, 4, 3);          // 后撑袍袖
    c.fillStyle = '#e8cfa8';
    c.fillRect(x + 26 + lean, yy - 23, 3, 3);          // 按腰手
    c.fillRect(x + 8 + lean, yy - 24, 3, 3);           // 抚胸手
  } else {
    /* 退场：拂袖（右臂前甩）+ 迈步（左前右后） */
    c.fillStyle = '#8f2333';
    c.fillRect(x + lean - 2, yy - 28, 8, 3);           // 前甩袍袖
    c.fillStyle = '#e8cfa8';
    c.fillRect(x + lean - 5, yy - 28, 3, 3);           // 前伸手
    c.fillStyle = '#26263a';
    c.fillRect(x + 7, yy - 12, 5, 12);
    c.fillRect(x + 16, yy - 9, 5, 9);
    c.fillStyle = '#101018';
    c.fillRect(x + 6, yy - 3, 7, 3);
    c.fillRect(x + 15, yy - 3, 7, 3);
    return;                                              // 迈步腿已画，跳过公共腿部
  }
  /* 公共腿部（候讲/开讲/移疾：并步站立） */
  c.fillStyle = '#26263a';
  c.fillRect(x + 8, yy - 10, 5, 10 + hunch);
  c.fillRect(x + 16, yy - 10, 5, 10 + hunch);
  c.fillStyle = '#101018';
  c.fillRect(x + 7, yy + hunch - 3, 7, 3);
  c.fillRect(x + 15, yy + hunch - 3, 7, 3);
}
function drawGate() {
  if (!gate) return;
  const x = Math.floor(gate.x);
  const w = gate.w;
  const top = portrait ? 60 : 44;
  /* 城台 */
  ctx.fillStyle = '#6b6470';
  ctx.fillRect(x, top, w, G - top);
  ctx.fillStyle = '#57505e';
  for (let yy = top + 8; yy < G - 80; yy += 14) ctx.fillRect(x + 4, yy, w - 8, 2);
  /* 垛口 */
  ctx.fillStyle = '#7d7686';
  for (let c = 0; c < w; c += 16) ctx.fillRect(x + c, top - 8, 9, 8);
  /* 匾额 */
  ctx.fillStyle = '#20242e';
  ctx.fillRect(x + w * 0.2, top + 10, w * 0.6, 20);
  ctx.fillStyle = '#e7c26a';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('居庸关', x + w / 2, top + 25);
  /* 券门与门板 */
  const dx = x + w * 0.28;
  const dw = w * 0.44;
  ctx.fillStyle = '#241d18';
  ctx.fillRect(dx, G - 66, dw, 66);
  ctx.beginPath();
  ctx.arc(dx + dw / 2, G - 66, dw / 2, Math.PI, 0);
  ctx.fill();
  if (gate.broken) {
    ctx.fillStyle = '#7a4a2a';
    ctx.fillRect(dx - 14, G - 60, 12, 58);
    ctx.fillRect(dx + dw + 2, G - 50, 12, 48);
  } else if (gate.opened) {
    ctx.fillStyle = '#7a4a2a';
    ctx.fillRect(dx - 6, G - 60, 8, 58);
    ctx.fillRect(dx + dw - 2, G - 60, 8, 58);
  } else {
    ctx.fillStyle = '#7a4a2a';
    ctx.fillRect(dx, G - 64, dw / 2 - 2, 64);
    ctx.fillRect(dx + dw / 2 + 2, G - 64, dw / 2 - 2, 64);
    ctx.fillStyle = '#d4a017';
    for (let sy = G - 56; sy < G - 8; sy += 12) {
      ctx.fillRect(dx + 4, sy, 2, 2);
      ctx.fillRect(dx + dw - 6, sy, 2, 2);
    }
    ctx.fillRect(dx + dw / 2 - 1, G - 40, 2, 8);
  }
}

/* ---------- HUD 与界面（横/竖屏双布局） ---------- */
function button(x, y, w, h, label, cb, primary) {
  uiButtons.push({ x: x, y: y, w: w, h: h, cb: cb });
  ctx.fillStyle = primary ? '#b3541e' : 'rgba(20,24,34,0.85)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = primary ? '#ffd76a' : '#8a8fa0';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.fillStyle = primary ? '#fff8e8' : '#d8dbe4';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 4);
}
function drawHUD() {
  ctx.textAlign = 'left';
  /* 游戏内暂停键：左上角、进度条面板下方（与面板左对齐）；仅竖屏下移 15px 方便拇指触达 */
  if (state === 'play' && !paused) {
    const pbx = 8, pby = (portrait ? 53 : 38);
    uiButtons.push({ x: pbx, y: pby, w: 18, h: 18, cb: togglePause });
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(pbx, pby, 18, 18);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(pbx + 0.5, pby + 0.5, 17, 17);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(pbx + 5, pby + 4, 3, 10);
    ctx.fillRect(pbx + 10, pby + 4, 3, 10);
  }
  if (mode === 'level') {
    const lv = LEVELS[levelIndex];
    const hy = portrait ? 23 : 8;   /* 竖屏整体下移 15px，方便拇指操作；横版贴顶 */
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(8, hy, 190, 26);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 9px sans-serif';
    ctx.fillText(lv.act + ' · ' + lv.title, 14, hy + 11);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(14, hy + 14, 160, 5);
    ctx.fillStyle = '#ffd76a';
    ctx.fillRect(15, hy + 15, Math.min(1, dist / lv.length) * 158, 3);
  } else {
    const hy = portrait ? 23 : 8;
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(8, hy, 120, 26);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px sans-serif';
    ctx.fillText('奔袭 ' + fmtLi(dist) + ' 里', 14, hy + 11);
    ctx.fillStyle = '#9a9ab0';
    ctx.font = '9px sans-serif';
    ctx.fillText('最远 ' + endlessBest + ' 里', 14, hy + 21);
    /* v1.5.0 护驾符入口（仅已打赏且库存 > 0）：放 HUD 右侧，不遮挡暂停键与进度条；免费玩家不渲染 */
    if (canUseGuardCharm()) {
      const gy = hy + (portrait ? 28 : 30);   // 避开右上角「威武大将军」计时条（y8..28）与暂停键
      ctx.fillStyle = 'rgba(20,24,34,0.82)';
      ctx.fillRect(VW - 92, gy, 84, 22);
      ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 1;
      ctx.strokeRect(VW - 91.5, gy + 0.5, 83, 21);
      ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('护驾符 ' + GIFT.guard + ' ▸ 用', VW - 50, gy + 14);
      ctx.textAlign = 'left';
      uiButtons.push({ x: VW - 92, y: gy, w: 84, h: 22, cb: consumeGuardCharm });
    }
  }
  if (transformT > 0) {
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(VW - 96, 8, 88, 20);
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('威武大将军 朱寿', VW - 52, 18);
    ctx.fillRect(VW - 90, 21, 76 * (transformT / TRANSFORM_TIME), 4);
  }
  if (hintT > 0 && state === 'play' && !paused && (hintsOn || hintStory)) {   // 剧情播报不受提示开关屏蔽（wip18）；暂停时不画（v1.5.5）
    ctx.globalAlpha = Math.min(1, hintT);
    ctx.font = '9px sans-serif';
    ctx.textAlign = 'center';
    /* 竖屏逻辑宽仅 270px：超宽播报自动折两行（优先就近标点/空格断行），底条随之加高（wip21） */
    var hLines = [hintText];
    if (ctx.measureText(hintText).width > VW - 16) {
      var hMid = Math.ceil(hintText.length / 2), hCut = -1, hd;
      var hPunc = '，。！？：；、·…—　 ';
      for (hd = 0; hd < hMid && hCut < 0; hd++) {
        if (hPunc.indexOf(hintText.charAt(hMid - 1 - hd)) >= 0) hCut = hMid - hd;
        else if (hPunc.indexOf(hintText.charAt(hMid + hd)) >= 0) hCut = hMid + hd + 1;
      }
      if (hCut < 0) hCut = hMid;
      hLines = [hintText.slice(0, hCut), hintText.slice(hCut)];
    }
    var hW = 0;
    for (var hi = 0; hi < hLines.length; hi++) {
      var hw = ctx.measureText(hLines[hi]).width;
      if (hw > hW) hW = hw;
    }
    var htw = Math.min(VW - 10, Math.ceil(hW) + 20);
    var hbh = hLines.length > 1 ? 32 : 20;
    var hby = VH - 14 - hbh;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect((VW - htw) / 2, hby, htw, hbh);
    ctx.fillStyle = '#ffffff';
    for (hi = 0; hi < hLines.length; hi++) {
      ctx.fillText(hLines[hi], VW / 2, hby + 13 + hi * 12);
    }
    ctx.globalAlpha = 1;
  }
}
function drawPauseOverlay() {
  ctx.fillStyle = 'rgba(8,10,18,0.72)';
  ctx.fillRect(0, 0, VW, VH);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('圣驾暂驻', VW / 2, portrait ? VH / 2 - 52 : VH / 2 - 44);
  ctx.fillStyle = '#b8b4c8';
  ctx.font = '10px sans-serif';
  ctx.fillText('途中暂停 · 不计胜负', VW / 2, portrait ? VH / 2 - 30 : VH / 2 - 24);
  button(VW / 2 - 70, portrait ? VH / 2 - 4 : VH / 2 - 2, 140, 30, '继续亲政', function () { paused = false; }, true);
  button(VW / 2 - 70, portrait ? VH / 2 + 40 : VH / 2 + 40, 140, 30, '回銮 · 主菜单', toMenu, false);
  button(VW / 2 + 2, VH / 2 + 80, 88, 26, '角色与障碍图例', function () { window.openGameLegend(); }, false);
  button(VW / 2 - 90, VH / 2 + 80, 88, 26, '教学播报：' + (hintsOn ? '开' : '关'), toggleHints, false);
  ctx.fillStyle = '#6a6680';
  ctx.font = '9px sans-serif';
  ctx.fillText('按 P / Esc / 空格 也可继续', VW / 2, portrait ? VH / 2 + 122 : VH / 2 + 120);
}
function drawStoryOverlay() {
  const lv = LEVELS[levelIndex];
  ctx.fillStyle = 'rgba(8,10,18,0.72)';
  ctx.fillRect(0, 0, VW, VH);
  ctx.textAlign = 'center';
  if (storyPage === 0) {
    /* 页 1：剧情 */
    const yAct = portrait ? 90 : 62;
    const yTitle = portrait ? 122 : 88;
    const yText = portrait ? 165 : 120;
    const lh = portrait ? 20 : 18;
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(lv.act, VW / 2, yAct);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(lv.title, VW / 2, yTitle);
    ctx.fillStyle = '#e8e4d8';
    ctx.font = '11px sans-serif';
    wrapText(lv.before, VW / 2, yText, VW - 40, lh);
    if (Math.floor(gt * 2) % 2) {
      ctx.fillStyle = '#9a9ab0';
      ctx.font = '10px sans-serif';
      ctx.fillText('—— 点按任意处，翻页 ——', VW / 2, VH - 46);
    }
  } else {
    /* 页 2：史册（文献节录，明史 + 实录双源） */
    const yAct = portrait ? 80 : 56;
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('—— 史 册 ——', VW / 2, yAct);
    ctx.fillStyle = '#8a86a0';
    ctx.font = '9px sans-serif';
    ctx.fillText(lv.act + ' · ' + lv.title, VW / 2, yAct + 18);
    let yy = yAct + (portrait ? 58 : 42);
    for (let q = 0; q < lv.quotes.length; q++) {
      const qu = lv.quotes[q];
      ctx.fillStyle = '#c8a04a';
      ctx.font = 'bold 8px sans-serif';
      ctx.fillText(qu.src, VW / 2, yy);
      ctx.fillStyle = '#e8e4d8';
      ctx.font = '10px sans-serif';
      yy = wrapText(qu.text, VW / 2, yy + 15, VW - 56, 15) + 14;
    }
    if (Math.floor(gt * 2) % 2) {
      ctx.fillStyle = '#9a9ab0';
      ctx.font = '10px sans-serif';
      ctx.fillText('—— 点按任意处，出发 ——', VW / 2, VH - 46);
    }
  }
}
function drawClearOverlay() {
  const lv = LEVELS[levelIndex];
  ctx.fillStyle = 'rgba(8,10,18,0.72)';
  ctx.fillRect(0, 0, VW, VH);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7dd87d';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('本幕完成', VW / 2, portrait ? 110 : 58);
  ctx.fillStyle = '#e8e4d8';
  ctx.font = '11px sans-serif';
  wrapText(lv.after, VW / 2, portrait ? 150 : 92, VW - 40, 18);
  button(VW / 2 - 70, VH - 64, 140, 26, '下一幕 ▶', nextLevel, true);
  /* v1.5.0 通关页晒本幕：不抢「下一幕」主按钮的权重——横屏放左侧同基线，竖屏空间窄放下方一行 */
  if (portrait) sharePill(VW / 2 - 90, VH - 32, 180, 24, '晒本幕 ▸', function () { openShare('clear'); });
  else sharePill(VW / 2 - 150, VH - 64, 70, 26, '晒本幕', function () { openShare('clear'); });
}
/* ---------- v1.4.0-wip4 万里榜页面（设计稿 v3.2.1 规格） ---------- */
function drawRankTab(x, y, w, h, label, key) {
  const on = RANK.tab === key;
  ctx.fillStyle = on ? '#ffd76a' : 'rgba(20,24,34,0.85)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = on ? '#ffd76a' : '#8a8fa0'; ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.fillStyle = on ? '#1a1408' : '#a8a4bc';
  ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 3);
  uiButtons.push({ x: x, y: y, w: w, h: h, cb: function () { rankSetTab(key); } });
}
function drawRankBoard() {
  ctx.fillStyle = '#151a2c'; ctx.fillRect(0, 0, VW, VH);
  ctx.fillStyle = 'rgba(8,10,20,0.35)'; ctx.fillRect(0, 0, VW, VH);
  ctx.textAlign = 'center';
  const listTop = portrait ? 132 : 88;
  const rowH = portrait ? 30 : 22;
  const viewBottom = portrait ? 404 : 222;
  const viewH = viewBottom - listTop;
  const myY = portrait ? 444 : 246;
  const myH = portrait ? 36 : 24;

  button(8, portrait ? 40 : 38, 56, 20, '◀ 返回', closeRank, false);

  /* 标题 + 副题（横版副题独立行，标题-副题-列表三段净距 9px——设计稿 v3.2.1） */
  ctx.fillStyle = '#ffd76a';
  if (portrait) {
    ctx.font = 'bold 16px sans-serif'; ctx.fillText('万里榜', VW / 2, 68);
    ctx.fillStyle = '#b8b4c8'; ctx.font = '9px sans-serif'; ctx.fillText('看看你能让朱厚照走多远', VW / 2, 90);
  } else {
    ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('万里榜', 76, 52);
    ctx.fillStyle = '#b8b4c8'; ctx.font = '9px sans-serif'; ctx.fillText('看看你能让朱厚照走多远', 76, 70);
    ctx.textAlign = 'center';
  }

  /* 周期 tab：总/月/周/日（默认周） */
  const tw = portrait ? 60 : 54, th = 20;
  const tx0 = portrait ? 9 : 244, ty = portrait ? 102 : 38;
  for (let i = 0; i < RANK_PERIODS.length; i++) {
    const p = RANK_PERIODS[i];
    drawRankTab(tx0 + i * (tw + 4), ty, tw, th, p.label, p.key);
  }

  /* 列表区（裁剪 + 滚动） */
  const n = RANK.list.length;
  RANK.scrollMax = Math.max(0, n * rowH - viewH);
  if (RANK.scroll > RANK.scrollMax) RANK.scroll = RANK.scrollMax;
  if (RANK.scroll < 0) RANK.scroll = 0;

  ctx.save();
  ctx.beginPath(); ctx.rect(0, listTop, VW, viewH); ctx.clip();
  if (RANK.status === 'loading') {
    ctx.fillStyle = '#8a86a0'; ctx.font = '11px sans-serif';
    ctx.fillText('榜单加载中' + '…'.repeat(1 + Math.floor(gt * 2) % 3), VW / 2, listTop + viewH / 2);
  } else if (RANK.status === 'error') {
    ctx.fillStyle = '#e0a0a0'; ctx.font = '11px sans-serif';
    ctx.fillText(RANK.errMsg || '榜单加载失败', VW / 2, listTop + viewH / 2 - 12);
    button(VW / 2 - 50, listTop + viewH / 2 + 4, 100, 22, '重试', function () { loadRank(true); }, false);
  } else if (n === 0) {
    ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 13px sans-serif';
    ctx.fillText('虚位以待', VW / 2, listTop + viewH / 2 - 10);
    ctx.fillStyle = '#8a86a0'; ctx.font = '10px sans-serif';
    ctx.fillText('本期第一个出关的就是你', VW / 2, listTop + viewH / 2 + 12);
  } else {
    for (let i = 0; i < n; i++) {
      const it = RANK.list[i];
      const y = listTop + i * rowH - RANK.scroll;
      if (y + rowH < listTop || y > viewBottom) continue;
      const mineHere = RANK.mine && typeof RANK.mine.rank === 'number' && RANK.mine.rank === it.rank;
      if (mineHere) { ctx.fillStyle = 'rgba(255,215,106,0.07)'; ctx.fillRect(0, y, VW, rowH); }
      const rk = (typeof it.rank === 'number') ? it.rank : (i + 1);
      const rkColor = rk === 1 ? '#ffd76a' : rk === 2 ? '#c8ccd8' : rk === 3 ? '#d8a06a' : '#8a86a0';
      ctx.fillStyle = rkColor; ctx.font = 'bold ' + (portrait ? 11 : 10) + 'px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(String(rk), portrait ? 23 : 22, y + rowH / 2 + 4);
      const noName = (it.nickname == null || it.nickname === '');
      drawAvatar(it.avatar || null, it.nickname, portrait ? 46 : 50, y + rowH / 2, portrait ? 10 : 9, i);
      /* v1.5.5（I-7）：先量右侧分数宽，昵称可用宽 = 右边距 - 分数宽 - 8 净距 - 昵称起点 x，
         超宽用 fitText 逐字截断补「…」，保证长昵称不压住分数 */
      const scoreTxt = (typeof it.score === 'number' ? it.score : 0) + ' 里';
      ctx.font = 'bold ' + (portrait ? 11 : 10) + 'px sans-serif';
      const scoreW = ctx.measureText(scoreTxt).width;
      ctx.fillStyle = '#ffd76a'; ctx.textAlign = 'right';
      ctx.fillText(scoreTxt, VW - 12, y + rowH / 2 + 4);
      const nameX = portrait ? 62 : 66;
      ctx.fillStyle = noName ? '#8a86a0' : '#e8e4d8';
      ctx.font = (portrait ? 10 : 9) + 'px sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(fitText(noName ? '无名' : String(it.nickname), VW - 12 - scoreW - 8 - nameX), nameX, y + rowH / 2 + 4);
    }
  }
  ctx.restore();

  /* 渐隐 + 提示 */
  /* v1.5.5（I-14 / 自检）：渐隐终色对齐榜单合成底色——底是 #151a2c，全屏又叠了一层
     rgba(8,10,20,0.35)，合成后是 rgb(16,20,36)；用 #151a2c 收尾会比周围亮，留下一条横带接缝 */
  const grd = ctx.createLinearGradient(0, viewBottom - 26, 0, viewBottom);
  grd.addColorStop(0, 'rgba(16,20,36,0)'); grd.addColorStop(1, 'rgba(16,20,36,1)');
  ctx.fillStyle = grd; ctx.fillRect(0, viewBottom - 26, VW, 26);
  ctx.fillStyle = '#6a6680'; ctx.font = '8px sans-serif'; ctx.textAlign = 'center';
  if (portrait) {
    ctx.fillText('▼ 前 100 名 · 滚动查看', VW / 2, 420);
    ctx.fillText('新一期不沿用上期成绩 · 周榜每周一 0 点重置（北京时间）', VW / 2, 434);
  } else {
    ctx.fillText('▼ 前 100 名 · 新一期不沿用上期成绩 · 周榜每周一 0 点重置', VW / 2, 236);
  }

  /* 我的名次条：EXACT 精确 / OVER_LIMIT 10000+ / NO_SCORE 引导（NO_SCORE 是成功状态不是错误） */
  ctx.fillStyle = 'rgba(10,8,16,0.92)'; ctx.fillRect(0, myY, VW, myH);
  ctx.strokeStyle = 'rgba(255,215,106,0.4)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(0, myY + 0.5); ctx.lineTo(VW, myY + 0.5); ctx.stroke();
  ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
  const mine = RANK.mine, pl = rankPeriodLabel(RANK.tab);
  let mineText = '…', mineLead = false;
  if (RANK.status === 'ok' && mine) {
    if (mine.status === 'EXACT') mineText = '我 · 第 ' + mine.rank + ' 名 · ' + (typeof mine.score === 'number' ? mine.score : 0) + ' 里（' + pl + '榜）';
    else if (mine.status === 'OVER_LIMIT') mineText = '我 · 10000+' + (typeof mine.score === 'number' ? ' · ' + mine.score + ' 里' : '') + '（' + pl + '榜）';
    else if (mine.status === 'NO_SCORE') { mineText = '本期尚无成绩——去跑一里'; mineLead = true; }
    else mineText = '…';
  }
  ctx.fillStyle = mineLead ? '#e8e4d8' : '#ffd76a';
  ctx.fillText(mineText, VW / 2, myY + myH / 2 + 4);
  drawMiniToast();
}

function drawGameOverOverlay() {
  ctx.fillStyle = 'rgba(30,8,8,0.6)';
  ctx.fillRect(0, 0, VW, VH);
  ctx.textAlign = 'center';
  const yTitle = portrait ? 140 : 78;
  const yLine1 = portrait ? 172 : 104;
  const yLine2 = portrait ? 196 : 124;
  const yBtn = portrait ? 240 : 150;
  ctx.fillStyle = '#ff8a7a';
  ctx.font = 'bold 18px sans-serif';
  if (mode === 'level') {
    ctx.fillText('被拦下了！', VW / 2, yTitle);
    ctx.fillStyle = '#e8e4d8';
    ctx.font = '11px sans-serif';
    ctx.fillText('张钦：「想出关？先过本官这一关！」', VW / 2, yLine1);
  } else {
    ctx.fillText('追之不及？不，是抓个正着', VW / 2, yTitle);
    ctx.fillStyle = '#e8e4d8';
    ctx.font = '11px sans-serif';
    ctx.fillText('巡关御史张钦把你押回了京城……', VW / 2, yLine1);
    ctx.fillStyle = '#ffd76a';
    ctx.fillText('本次奔袭 ' + fmtLi(dist) + ' 里 · 最远 ' + endlessBest + ' 里', VW / 2, yLine2);
  }
  button(VW / 2 - 120, yBtn, 110, 26, mode === 'level' ? '重试本幕' : '再来一次', retry, true);
  button(VW / 2 + 10, yBtn, 110, 26, '回到主页', toMenu, false);
  if (mode === 'endless') drawGameoverXhsEntries();   // v1.4.0-wip4 万里榜 + v1.5.0 晒成绩（仅无限模式）
  /* v1.5.0 关卡模式结算：无万里榜，只给「晒本幕」入口（容器外隐藏） */
  if (mode === 'level') sharePill(VW / 2 - 90, portrait ? 276 : 182, 180, 22, '晒本幕 ▸', function () { openShare('gameover'); });
  /* v1.5.0 结算页底部只展示赠礼余量（无付费墙按钮、无广告复活） */
  const yGift = portrait ? 336 : 240;
  if (GIFT.rewarded) {
    ctx.fillStyle = '#8a86a0'; ctx.font = '9px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('再起包 ' + GIFT.revives + ' · 护驾符 ' + GIFT.guard, VW / 2, yGift);
  }
  drawRewardPill(VW / 2 - 80, yGift + (portrait ? 12 : 10), 160, 20, false);
  drawMiniToast();
}
function drawCryingZhangqin(x, y) {
  const img = Sprites.map.cry;
  if (img) {
    const n = SHEET_FRAMES.cry;
    const fw = img.width / n;
    const f = Math.floor(finaleT * 6) % n;
    ctx.drawImage(img, f * fw, 0, fw, img.height, x, y, 48, 48);
    return;
  }
  /* 占位：掩面痛哭的御史 */
  const bob = Math.sin(finaleT * 10) * 1.5;
  const yy = y + bob;
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x + 14, yy - 20, 20, 6);
  ctx.fillStyle = '#f0c8a0';
  ctx.fillRect(x + 16, yy - 14, 16, 12);
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(x + 12, yy - 2, 24, 26);
  ctx.fillStyle = '#93c5fd';
  ctx.fillRect(x + 12, yy, 24, 2);
  ctx.fillStyle = '#f0c8a0';
  ctx.fillRect(x + 14, yy - 12, 6, 8);
  ctx.fillRect(x + 28, yy - 12, 6, 8);
  ctx.fillStyle = '#7ec8f0';
  ctx.fillRect(x + 18, yy - 6 + (finaleT * 40) % 26, 2, 5);
  ctx.fillRect(x + 28, yy - 6 + (finaleT * 34) % 26, 2, 5);
}
function drawFinale() {
  ctx.fillStyle = 'rgba(6,8,18,0.66)';
  ctx.fillRect(0, 0, VW, VH);
  ctx.textAlign = 'center';
  if (finaleT > 0.3) {
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('—— 终 ——', VW / 2, portrait ? 60 : 46);
  }
  if (portrait) {
    /* 竖屏：人物居中，字幕在下方 */
    drawCryingZhangqin((VW - 48) / 2, 180);
    ctx.fillStyle = '#8a86a0';
    ctx.font = '9px sans-serif';
    ctx.fillText('巡关御史 · 张钦', VW / 2, 246);
  } else {
    /* 横屏：立绘放字幕文字块右侧、与其垂直对齐（字幕居中 x=180，右缘最坏 ~330；
     * 立绘底部 y124、标签 y138，远离按钮行 y218——v1.0.0-r4 自右上角左移贴字） */
    drawCryingZhangqin(336, 76);
    ctx.fillStyle = '#8a86a0';
    ctx.font = '9px sans-serif';
    ctx.fillText('巡关御史 · 张钦', 360, 138);
  }

  /* 字幕（按时间顺序切换） */
  let sub = '';
  let subSize = 12;
  let subColor = '#e8e4d8';
  let subBold = true;
  if (finaleT > 8.6) {
    sub = '你，成功出关！\n十月，应州之战，亲冒矢石——\n自此边境安定十余年。';
    subSize = 13;
    subColor = '#ffd76a';
  } else if (finaleT > 6.4) {
    if (finaleSmashed) {
      sub = '隐藏成就【威武大将军】解锁！\n此后你以『朱寿』之名巡边宣府——\n次年十月，应州之战，边境安定十余年。';
      subColor = '#ffd76a';
    } else {
      sub = '谷大用奉命代守关门。\n张钦，永远慢了一步。';
    }
  } else if (finaleT > 4.2) {
    /* 引文为《明史 · 张钦传》原文（已核对：「钦闻，追之，已不及」「钦感愤，西望痛哭」） */
    sub = '「钦闻，追之，已不及。」\n「钦感愤，西望痛哭。」\n——《明史 · 张钦传》';
    subSize = 10;
    subColor = '#b8b4c8';
    subBold = false;
  } else if (finaleT > 2.2) {
    sub = '御史张钦闻报疾追，\n但为时已晚——痛哭失声。';
  } else if (finaleT > 0.4) {
    sub = '居庸关外，尘烟未散。';
  }
  if (sub) {
    ctx.fillStyle = subColor;
    ctx.font = (subBold ? 'bold ' : '') + subSize + 'px sans-serif';
    if (portrait) wrapText(sub, VW / 2, 300, VW - 30, subSize + 8);
    else wrapText(sub, VW / 2 - 60, 84, 300, subSize + 6);
  }
  /* v1.0.0 终章实录节录：仅保留《明武宗实录》一手史料（原文已核对卷154：
     「是役也，斩虏首十六级，而我军死者五十二人」） */
  if (finaleT > 11) {
    ctx.fillStyle = '#b8b4c8';
    ctx.font = '9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('「是役也，斩虏首十六级。」——《明武宗实录》', VW / 2, portrait ? 364 : 170);
  }
  if (finaleT > 9) {
    const yBtn = portrait ? VH - 70 : VH - 52;
    button(VW / 2 - 120, yBtn, 110, 26, '再看一遍演出', function () { startLevel(levelIndex); }, false);
    button(VW / 2 + 10, yBtn, 110, 26, '返回主页', toMenu, true);
  }
  /* v1.5.0 终章晒战报（v1.4.0 关注落款随接口下线移除）：低权重药丸，放按钮行上方 */
  if (finaleT > 9) sharePill(VW / 2 - 90, portrait ? VH - 104 : VH - 84, 180, 22, '晒战报 ▸', function () { openShare('finale'); });
}
/* wip3.6 加载页（纯代码绘制，不依赖任何素材——占位即本页）：进度条走完才放行进主菜单 */
function drawBoot() {
  ctx.fillStyle = '#141822';
  ctx.fillRect(0, 0, VW, VH);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('朱厚照出居庸关', VW / 2, VH / 2 - 26);
  ctx.fillStyle = '#b8b4c8';
  ctx.font = '10px sans-serif';
  ctx.fillText('加载素材…', VW / 2, VH / 2 + 2);
  const pct = Sprites.total ? Sprites.loaded / Sprites.total : 0;
  const bw = 140, bx = VW / 2 - bw / 2, by = VH / 2 + 16;
  ctx.fillStyle = '#2a2f3e';
  ctx.fillRect(bx, by, bw, 8);
  ctx.fillStyle = '#ffd76a';
  ctx.fillRect(bx, by, Math.round(bw * pct), 8);
  ctx.fillStyle = '#6b6472';
  ctx.fillText(Sprites.loaded + ' / ' + Sprites.total, VW / 2, by + 24);
}
function drawMenu() {
  drawBackground(MENU_BG);
  ctx.fillStyle = 'rgba(8,10,18,0.35)';
  ctx.fillRect(0, 0, VW, VH);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 10px sans-serif';
  ctx.fillText('正德十二年·逃', VW / 2, portrait ? 120 : 40);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('朱厚照出居庸关', VW / 2, portrait ? 158 : 66);
  ctx.fillStyle = '#b8b4c8';
  ctx.font = '10px sans-serif';
  ctx.fillText('一场说走就走的出走 · 八幕完整篇章', VW / 2, portrait ? 184 : 88);
  button(VW / 2 - 90, portrait ? 224 : 108, 180, 30, '出关记 · 八幕选关', function () { menuPage = 'levels'; }, true);
  button(VW / 2 - 90, portrait ? 262 : 146, 180, 30, '居庸关 · 无限跑酷', startEndless, false);
  /* v1.4.0 功名簿：成就展示页入口（v1.5.0 起含「我的战报 / 晒成绩」页） */
  button(VW / 2 - 90, portrait ? 300 : 184, 180, 24, '功名簿 · 成就', function () { menuPage = 'ach'; achTab = 'ach'; achScroll = 0; }, false);
  button(VW / 2 + 2, portrait ? 334 : 214, 88, 22, '角色与障碍图例', function () { window.openGameLegend(); }, false);
  button(VW / 2 - 90, portrait ? 334 : 214, 88, 22, '教学播报：' + (hintsOn ? '开' : '关'), toggleHints, false);
  ctx.fillStyle = '#8a86a0';
  ctx.font = '9px sans-serif';
  ctx.fillText('史料：《明史 · 张钦传》《明史 · 武宗本纪》《明武宗实录》', VW / 2, portrait ? 380 : 248);
  ctx.fillStyle = '#6a6680';
  ctx.fillText('点按或空格跳跃 · 拾取大将军印可变身朱寿', VW / 2, portrait ? 400 : 262);
  /* 透明承诺 + 容器内自愿打赏（9.53.3+ 才有；免费玩家不点也没有任何损失——无付费墙） */
  ctx.fillStyle = '#5f6b5f';
  ctx.font = '9px sans-serif';
  drawRewardPill(portrait ? VW / 2 - 70 : VW - 152, portrait ? 438 : 10, 140, 16, false);
  drawMiniToast();
}

/* v1.0.0 选关页：通关一幕解锁下一幕（unlockedActs 持久化于 localStorage） */
function drawLevelSelect() {
  drawBackground(MENU_BG);
  ctx.fillStyle = 'rgba(8,10,18,0.5)';
  ctx.fillRect(0, 0, VW, VH);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('出关记 · 选幕', VW / 2, portrait ? 66 : 42);
  ctx.fillStyle = '#8a86a0';
  ctx.font = '9px sans-serif';
  ctx.fillText('通关一幕，解锁下一幕 · 已解锁 ' + Math.min(8, unlockedActs + 1) + ' / 8', VW / 2, portrait ? 84 : 58);
  const bw = 58, bh = 44, gx = 6, gy = 10;
  const x0 = (VW - (bw * 4 + gx * 3)) / 2;
  const y0 = portrait ? 108 : 72;
  for (let i = 0; i < 8; i++) {
    const col = i % 4, row = Math.floor(i / 4);
    const x = x0 + col * (bw + gx);
    const y = y0 + row * (bh + gy);
    if (i <= unlockedActs) {
      const lv = LEVELS[i];
      button(x, y, bw, bh, '第' + (i + 1) + '幕', function () { startLevel(i); }, true);
      ctx.fillStyle = '#e8d8b0';
      ctx.font = '7px sans-serif';
      ctx.textAlign = 'center';
      /* 幕名两行截取（首 6 字） */
      const nm = lv.title.split(' · ')[0];
      ctx.fillText(nm.length > 6 ? nm.slice(0, 6) : nm, x + bw / 2, y + bh - 6);
    } else {
      ctx.fillStyle = 'rgba(20,24,34,0.7)';
      ctx.fillRect(x, y, bw, bh);
      ctx.strokeStyle = '#4a4658';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, bw - 1, bh - 1);
      ctx.fillStyle = '#6a6680';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('第' + (i + 1) + '幕', x + bw / 2, y + bh / 2 - 2);
      ctx.font = '8px sans-serif';
      ctx.fillText('未解锁', x + bw / 2, y + bh / 2 + 12);
    }
  }
  button(VW / 2 - 70, portrait ? VH - 92 : VH - 58, 140, 28, '◀ 返回', function () { menuPage = 'main'; }, false);
}

/* v1.4.0 功名簿 · 成就展示页：解锁项金框金字，未解锁灰态（描述仍然可见——给玩家目标感）。
   清档（容器清缓存）后成就重新可达，不做任何依赖存档的一次性内容。
   响应式双布局（wip1.1）：桌面横屏三列并排（480×270 竖向稀缺，横向摊开不再挤压）；
   移动竖屏单列分行。卡内固定「名 / 简 / 述 / 状态」四行轨道，杜绝文字叠印 */
function drawAchPage() {
  /* v1.5.0 功名簿三页：成就（idle）/ 我的战报（report，成绩展示区）/ 晒成绩（share，渠道面板） */
  if (achTab === 'report') { drawReportTab(); return; }
  if (achTab === 'share') { drawShareSheet(true); return; }
  drawBackground(MENU_BG);
  ctx.fillStyle = 'rgba(8,10,18,0.55)';
  ctx.fillRect(0, 0, VW, VH);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('功名簿 · 成就', VW / 2, portrait ? 66 : 34);
  const ids = Object.keys(ACH);
  let done = 0;
  for (let i = 0; i < ids.length; i++) if (achUnlocked[ids[i]]) done++;
  ctx.fillStyle = '#8a86a0';
  ctx.font = '9px sans-serif';
  ctx.fillText('已解锁 ' + done + ' / ' + ids.length, VW / 2, portrait ? 84 : 50);
  /* v1.5.0 我的战报入口：与成就页并列，任何玩家都能看 */
  /* v1.4.0-wip2.2 双朝向布局：竖屏单列纵滚（拇指上下）；横屏单行横滚——
     宽屏横向空间天然富余，卡片排成一行从右往左滚，第二行不再被返回键截断 */
  const n = ids.length;
  const btnY = portrait ? VH - 92 : VH - 32;
  const y0 = portrait ? 104 : 66;
  const viewH = btnY - 10 - y0;
  let cardW, cardH, gapX, gapY, contentLen;
  if (portrait) {
    cardW = VW - 48; cardH = 84; gapX = 0; gapY = 12;
    contentLen = n * (cardH + gapY);                        // 纵向内容长
  } else {
    cardW = 176; cardH = viewH - 4; gapX = 14; gapY = 0;    // 横向：卡高吃满视口
    contentLen = n * cardW + (n - 1) * gapX;                // 横向内容长
  }
  /* 滚动量收敛：每帧按实际内容长度夹取（竖屏按高度、横屏按宽度），输入侧随便改 */
  achScrollMax = portrait ? Math.max(0, contentLen - viewH) : Math.max(0, contentLen - (VW - 48));
  if (achScroll > achScrollMax) achScroll = achScrollMax;
  if (achScroll < 0) achScroll = 0;
  /* 卡片区裁剪 + 主轴平移：卡片滚出视口的部分不压表头、不压返回键 */
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, y0 - 4, VW, viewH + 8);
  ctx.clip();
  if (portrait) ctx.translate(0, -achScroll); else ctx.translate(-achScroll, 0);
  for (let i = 0; i < ids.length; i++) {
    const a = ACH[ids[i]];
    const got = !!achUnlocked[ids[i]];
    const x = portrait ? 24 : 24 + i * (cardW + gapX);
    const y = portrait ? y0 + i * (cardH + gapY) : y0;
    const cx = x + cardW / 2;
    ctx.fillStyle = got ? 'rgba(60,46,10,0.55)' : 'rgba(20,24,34,0.7)';
    ctx.fillRect(x, y, cardW, cardH);
    ctx.strokeStyle = got ? '#d4a017' : '#4a4658';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, cardW - 1, cardH - 1);
    ctx.fillStyle = got ? '#ffd76a' : '#8a86a0';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText((got ? '◆ ' : '◇ ') + a.name, cx, y + (portrait ? 18 : 24));
    ctx.fillStyle = got ? '#c9a53e' : '#6a6680';
    ctx.font = '8px sans-serif';
    ctx.fillText(a.short, cx, y + (portrait ? 30 : 38));
    ctx.fillStyle = got ? '#e8e4d8' : '#6a6680';
    ctx.font = '9px sans-serif';
    wrapText(a.desc, cx, y + (portrait ? 44 : 54), cardW - 14, portrait ? 13 : 12);
    ctx.fillStyle = got ? '#9fe8b8' : '#55516a';
    ctx.font = 'bold 9px sans-serif';
    ctx.fillText(got ? '已解锁' : '未解锁', cx, y + cardH - 8);
  }
  ctx.restore();
  /* 滚动条指示（内容未超出视口时不画）：竖屏右缘纵条 / 横屏底部横条 */
  if (achScrollMax > 0) {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    if (portrait) {
      const th = Math.max(18, Math.floor(viewH * viewH / contentLen));
      const ty = y0 + Math.floor((viewH - th) * (achScroll / achScrollMax));
      ctx.fillRect(VW - 7, y0, 4, viewH);
      ctx.fillStyle = '#8a8fa0';
      ctx.fillRect(VW - 7, ty, 4, th);
    } else {
      const trackW = VW - 48;
      const tw = Math.max(24, Math.floor(trackW * trackW / contentLen));
      const tx = 24 + Math.floor((trackW - tw) * (achScroll / achScrollMax));
      ctx.fillRect(24, y0 + viewH + 3, trackW, 4);
      ctx.fillStyle = '#8a8fa0';
      ctx.fillRect(tx, y0 + viewH + 3, tw, 4);
    }
  }
  button(VW / 2 - 96, btnY, 92, 28, '我的战报', openReportTab, false);
  button(VW / 2 + 4, btnY, 92, 28, '◀ 返回', function () { menuPage = 'main'; }, false);
}

/* ---------- v1.5.0 我的战报 / 晒成绩（成绩展示区 + 渠道面板） ---------- */
function drawReportTab() {
  drawBackground(MENU_BG);
  ctx.fillStyle = 'rgba(8,10,18,0.6)';
  ctx.fillRect(0, 0, VW, VH);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('我的战报', VW / 2, portrait ? 56 : 32);
  const d = makeReportData();
  ctx.fillStyle = '#b8b4c8';
  ctx.font = '9px sans-serif';
  /* 数据卡：两列 */
  const rows = [
    ['已解锁幕数', d.cleared + ' / 8'],
    ['功名簿', d.achDone + ' / ' + d.achTotal],
    ['无限最远', d.best + ' 里'],
    ['本局奔袭', d.mode === 'endless' ? (d.li + ' 里') : (d.mode === 'level' ? ('第 ' + (d.levelIdx + 1) + ' 幕') : '—')]
  ];
  const cw = portrait ? 210 : 300, cx = VW / 2 - cw / 2;
  const y0 = portrait ? 100 : 66, rh = portrait ? 34 : 26;
  for (let i = 0; i < rows.length; i++) {
    const y = y0 + i * rh;
    ctx.fillStyle = 'rgba(20,24,34,0.8)';
    ctx.fillRect(cx, y, cw, rh - 4);
    ctx.strokeStyle = '#4a4658'; ctx.lineWidth = 1;
    ctx.strokeRect(cx + 0.5, y + 0.5, cw - 1, rh - 5);
    ctx.fillStyle = '#8a86a0'; ctx.font = '10px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(rows[i][0], cx + 10, y + rh - 14);
    ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'right';
    ctx.fillText(rows[i][1], cx + cw - 10, y + rh - 13);
    ctx.textAlign = 'center';
  }
  const by = y0 + rows.length * rh + (portrait ? 14 : 10);
  if (canShareScores()) button(VW / 2 - 90, by, 180, 26, '晒成绩 ▸', openShareTab, true);
  button(VW / 2 - 90, by + 34, 180, 24, '成就列表', function () { achTab = 'ach'; achScroll = 0; }, false);
  button(VW / 2 - 70, VH - (portrait ? 60 : 30), 140, 24, '◀ 返回', function () { menuPage = 'main'; }, false);
  drawMiniToast();
}
/* 分享渠道面板（state==='share'，或功名簿里 achTab==='share'）：
   - 仅列出当前能力可用的渠道；容器外整块隐藏提示
   - 任何渠道失败都不改变玩法状态、不阻塞返回 */
function drawShareSheet(inMenu) {
  if (!canShareScores()) { if (inMenu) { achTab = 'report'; drawReportTab(); } else closeShare(); return; }
  if (!inMenu) { drawBackground(MENU_BG); ctx.fillStyle = 'rgba(8,10,18,0.72)'; ctx.fillRect(0, 0, VW, VH); }
  else { ctx.fillStyle = 'rgba(8,10,18,0.82)'; ctx.fillRect(0, 0, VW, VH); }
  const d = SHARE.data || makeReportData();
  const ch = shareChannels();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('晒成绩', VW / 2, portrait ? 56 : 34);
  ctx.fillStyle = '#e8e4d8';
  ctx.font = '11px sans-serif';
  const bw = portrait ? VW - 32 : 330, bx = (VW - bw) / 2;
  ctx.font = '10px sans-serif';
  const end = wrapText(reportText(d), VW / 2, portrait ? 88 : 56, bw - 12, portrait ? 16 : 13);
  let y = end + (portrait ? 16 : 4);
  const bh = portrait ? 29 : 22, gap = portrait ? 8 : 4;
  if (ch.postNote) { button(bx, y, bw, bh, '发小红书笔记（带战报图）', shareToNote, true); y += bh + gap; }
  if (ch.share) { button(bx, y, bw, bh, '分享给好友', shareToPanel, ch.postNote ? false : true); y += bh + gap; }
  button(bx, y, bw, bh, '战报文案（长按复制）', copyReportText, false); y += bh + gap + 4;
  if (inMenu) button(VW / 2 - 70, VH - (portrait ? 60 : 30), 140, 24, '◀ 返回', function () { achTab = 'report'; }, false);
  else button(VW / 2 - 70, VH - (portrait ? 60 : 30), 140, 24, '◀ 返回', closeShare, false);
  drawMiniToast();
}

/* ---------- 总渲染 ---------- */
function render() {
  uiButtons.length = 0;
  ctx.setTransform(PIXEL_SCALE, 0, 0, PIXEL_SCALE, 0, 0);
  ctx.imageSmoothingEnabled = false;
  if (state === 'boot') { drawBoot(); return; }   // wip3.6 加载门：素材就绪前只呈现纯代码加载页
  if (state === 'menu') {
    if (menuPage === 'levels') drawLevelSelect();
    else if (menuPage === 'ach') drawAchPage();
    else drawMenu();
    return;
  }
  if (state === 'rank') { drawRankBoard(); return; }   // v1.4.0-wip4 万里榜页面
  if (state === 'share') { drawShareSheet(); return; }  // v1.5.0 晒成绩 / 战报分享卷
  const bg = mode === 'level' ? LEVELS[levelIndex] : ENDLESS;
  ctx.save();
  if (shakeT > 0) ctx.translate(Math.floor(Math.random() * 8 - 4), Math.floor(Math.random() * 8 - 4));
  drawBackground(bg);
  if (state === 'finale') {
    drawFinale();
  } else {
    drawGate();
    drawPlatforms();
    /* v1.4.0 杨廷和：讲席人物画在障碍层之下（背景人物，玩家从其身前跑过） */
    if (yang) drawYang(Math.floor(yang.x), G, yang.t, yang.st);
    drawObstacles();
    drawProjectiles();
    drawQjWarn();
    drawItems();
    if (companion) drawGudayong(Math.floor(companion.x), Math.floor(companion.y), companion.animT, companion);
    drawPlayer();
    drawParticles();
    /* v1.0.3 幕1 起跳教学标记（世界坐标；深色底条保证任何背景下可读；wip23 教学播报「关」时屏蔽） */
    if (hintsOn && jumpCueStage === 1) {
      ctx.textAlign = 'center';
      ctx.font = 'bold 12px sans-serif';
      const tw1 = ctx.measureText('长按跳得更高').width;
      ctx.fillStyle = 'rgba(20,24,34,0.8)';
      ctx.fillRect(PLAYER_X + PLAYER_W / 2 - tw1 / 2 - 7, G - PLAYER_H - 50, tw1 + 14, 19);
      ctx.fillStyle = '#ffe9a8';
      ctx.fillText('长按跳得更高', PLAYER_X + PLAYER_W / 2, G - PLAYER_H - 36);
    } else if (hintsOn && jumpCueStage === 2) {
      const pulse = 0.55 + 0.45 * Math.sin(gt * 9);
      ctx.globalAlpha = pulse;
      ctx.fillStyle = '#ffd76a';
      /* 地面脉冲三角（起跳点，加大版） */
      ctx.beginPath();
      ctx.moveTo(PLAYER_X + PLAYER_W / 2, G - 17 - pulse * 6);
      ctx.lineTo(PLAYER_X + PLAYER_W / 2 - 12, G - 2);
      ctx.lineTo(PLAYER_X + PLAYER_W / 2 + 12, G - 2);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.textAlign = 'center';
      ctx.font = 'bold 16px sans-serif';
      const tw2 = ctx.measureText('现在起跳！').width;
      ctx.fillStyle = 'rgba(20,24,34,0.82)';
      ctx.fillRect(PLAYER_X + PLAYER_W / 2 - tw2 / 2 - 8, G - 96, tw2 + 16, 24);
      ctx.fillStyle = '#ffd76a';
      ctx.fillText('现在起跳！', PLAYER_X + PLAYER_W / 2, G - 78);
      ctx.font = 'bold 11px sans-serif';
      const tw3 = ctx.measureText('按住不放跳更高').width;
      ctx.fillStyle = 'rgba(20,24,34,0.8)';
      ctx.fillRect(PLAYER_X + PLAYER_W / 2 - tw3 / 2 - 7, G - 68, tw3 + 14, 18);
      ctx.fillStyle = '#ffe9a8';
      ctx.fillText('按住不放跳更高', PLAYER_X + PLAYER_W / 2, G - 55);
    }
    /* v1.0.3 幕1 奏折「不好跳」提示（深色底条 + 警示红，区别于起跳金） */
    if (hintsOn && zouzheCueStage === 2) {
      ctx.globalAlpha = 0.75 + 0.25 * Math.sin(gt * 9);
      ctx.textAlign = 'center';
      ctx.font = 'bold 13px sans-serif';
      const tw4 = ctx.measureText('不好跳——别跳，跑过去！').width;
      ctx.fillStyle = 'rgba(40,12,12,0.85)';
      ctx.fillRect(PLAYER_X + PLAYER_W / 2 - tw4 / 2 - 8, G - PLAYER_H - 52, tw4 + 16, 21);
      ctx.fillStyle = '#ff9a8a';
      ctx.fillText('不好跳——别跳，跑过去！', PLAYER_X + PLAYER_W / 2, G - PLAYER_H - 37);
      ctx.globalAlpha = 1;
    }
    /* v1.0.3 教学延伸（与幕1教学同体系）：幕2印拾取 / 幕3护驾 / 幕4张钦应对——
       均为条件持续显示（道具/角色在屏内即显示，完成或过身后自动消失）；
       教学播报「关」时整体屏蔽（wip23），播报类 HUD 提示不受开关影响 */
    if (hintsOn && mode === 'level' && !outro) {
      /* 幕2：大将军印在屏内且未变身——玩家头顶金字提示 */
      if (levelIndex === 1 && transformT <= 0) {
        for (let i = 0; i < items.length; i++) {
          const it = items[i];
          if (!it.got && it.x < VW) {
            ctx.globalAlpha = 0.75 + 0.25 * Math.sin(gt * 8);
            ctx.textAlign = 'center';
            ctx.font = 'bold 13px sans-serif';
            const twS = ctx.measureText('接住大将军印！').width;
            const sx = Math.max(twS / 2 + 8, Math.min(PLAYER_X + PLAYER_W / 2, VW - twS / 2 - 8));
            ctx.fillStyle = 'rgba(30,22,4,0.85)';
            ctx.fillRect(sx - twS / 2 - 8, G - PLAYER_H - 52, twS + 16, 21);
            ctx.fillStyle = '#ffd76a';
            ctx.fillText('接住大将军印！', sx, G - PLAYER_H - 37);
            ctx.globalAlpha = 1;
            break;
          }
        }
      }
      /* 幕3：谷大用在屏内未跟随——他头顶绿字提示（跟随成功即消失） */
      if (levelIndex === 2 && companion && !companion.following && companion.x < VW - 10) {
        ctx.globalAlpha = 0.75 + 0.25 * Math.sin(gt * 8);
        ctx.textAlign = 'center';
        ctx.font = 'bold 13px sans-serif';
        const twC = ctx.measureText('碰触谷大用——获得护驾！').width;
        const cx = Math.max(twC / 2 + 10, Math.min(companion.x + COMP_W / 2, VW - twC / 2 - 10));
        ctx.fillStyle = 'rgba(14,26,20,0.85)';
        ctx.fillRect(cx - twC / 2 - 8, companion.y - 32, twC + 16, 21);
        ctx.fillStyle = '#9fe8b8';
        ctx.fillText('碰触谷大用——获得护驾！', cx, companion.y - 17);
        ctx.globalAlpha = 1;
      }
      /* 幕4：首个张钦在屏内未触发追击——玩家头顶红字预教学（触发追击后由 HUD hint 接管） */
      if (levelIndex === 3) {
        for (let i = 0; i < obstacles.length; i++) {
          const o = obstacles[i];
          if (o.tutor && !o.chasing && !o.dead && o.x < VW) {
            ctx.globalAlpha = 0.75 + 0.25 * Math.sin(gt * 8);
            ctx.textAlign = 'center';
            ctx.font = 'bold 13px sans-serif';
            /* 竖屏逻辑宽仅 270px：用短文案 + 水平钳制，保证底条完全在屏内 */
            const zqText = portrait ? '张钦拦路！跳过或引他撞障碍' : '张钦拦路！跳过他，或引他撞上其他障碍';
            const twZ = ctx.measureText(zqText).width;
            const zx = Math.max(twZ / 2 + 8, Math.min(PLAYER_X + PLAYER_W / 2, VW - twZ / 2 - 8));
            ctx.fillStyle = 'rgba(40,12,12,0.85)';
            ctx.fillRect(zx - twZ / 2 - 8, G - PLAYER_H - 52, twZ + 16, 21);
            ctx.fillStyle = '#ff9a8a';
            ctx.fillText(zqText, zx, G - PLAYER_H - 37);
            ctx.globalAlpha = 1;
            break;
          }
        }
      }
    }
  }
  ctx.restore();
  drawHUD();
  /* v1.4.0 成就解锁横幅：全局可见（含终章演出中解锁的威武大将军） */
  if (achToast) {
    const ta = achToast;
    const alpha = ta.t > 2.7 ? (3.2 - ta.t) / 0.5 : (ta.t < 0.5 ? ta.t / 0.5 : 1);
    const bw = 216, bh = 34;
    const bx = (VW - bw) / 2, by = portrait ? 148 : 118;
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.fillStyle = 'rgba(40,30,6,0.92)';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = '#d4a017';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('成就解锁 · ' + ACH[ta.id].name, VW / 2, by + 14);
    ctx.fillStyle = '#e8e4d8';
    ctx.font = '9px sans-serif';
    ctx.fillText(ACH[ta.id].short, VW / 2, by + 27);
    ctx.globalAlpha = 1;
  }
  /* v1.0.0 出关演出横幅：幕8「出关」金字；其余幕「第X幕 · 完」+ 本幕标题（v1.0.3） */
  if (outro) {
    const a = outroT < 0.4 ? outroT / 0.4 : (outroT > 2.2 ? Math.max(0, 1 - (outroT - 2.2) / 0.6) : 1);
    const lvB = LEVELS[levelIndex];
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    if (outroNext === 'clear') {
      ctx.fillStyle = '#ffd76a';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText(lvB.act + ' · 完', VW / 2, portrait ? 130 : 104);
      ctx.fillStyle = '#e8e4d8';
      ctx.font = '11px sans-serif';
      ctx.fillText(lvB.title, VW / 2, (portrait ? 130 : 104) + 24);
    } else {
      ctx.fillStyle = '#ffd76a';
      ctx.font = 'bold 32px sans-serif';
      ctx.fillText('出 关', VW / 2, portrait ? 130 : 104);
      ctx.fillStyle = '#e8e4d8';
      ctx.font = '11px sans-serif';
      ctx.fillText('居庸关外，天高海阔', VW / 2, (portrait ? 130 : 104) + 26);
    }
    ctx.globalAlpha = 1;
  }
  if (state === 'story') drawStoryOverlay();
  else if (state === 'clear') drawClearOverlay();
  else if (state === 'gameover') drawGameOverOverlay();
  else if (state === 'play' && paused) drawPauseOverlay();
}

/* ---------- 主循环 ---------- */
function frame(now) {
  if (!last) last = now;
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  gt += dt;
  if (paused) {
    /* 暂停：逻辑全部冻结，仅渲染暂停菜单（gt 继续走只影响装饰动画） */
    render();
    requestAnimationFrame(frame);
    return;
  }
  if (state === 'play') {
    updatePlay(dt);
  } else if (state === 'finale') {
    finaleT += dt;
    if (!finaleCry && finaleT > 1.0) { finaleCry = true; AudioSys.cry(); }
  }
  updateParticles(dt);
  if (achToast) { achToast.t -= dt; if (achToast.t <= 0) achToast = null; }   // v1.4.0 成就横幅计时
  if (miniToastData) { miniToastData.t -= dt; if (miniToastData.t <= 0) miniToastData = null; }   // v1.4.0-wip4 端能力 toast 计时
  if (shakeT > 0) shakeT -= dt;
  render();
  requestAnimationFrame(frame);
}

/* ---------- 启动 ---------- */
Sprites.load();
resetRun();
xhsDetect();          // v1.5.0 小红书端能力探测：榜单/赞赏/分享/发笔记/存相册（容器外=全降级隐藏）
hydrateStore();       // v1.5.3 存储读取/迁移：容器内走容器 Storage（≥9.46.0），容器外网页版沿用 localStorage
/* v1.5.0 赞赏挽留：已开通赞赏能力时，允许用户点关闭容器时由客户端拉起赞赏挽留（不改变任何玩法） */
(function initCloseRetention() {
  if (!XHS.hasRetention) return;
  const m = XHS.mt();
  try { m.setCloseRetentionEnabled({ enabled: true }); } catch (e) {}
})();
/* wip3.6 超时兜底：个别素材挂起时不无限等加载页（8s 强制放行，晚到的图随 onload 自行补位，缺失者走占位绘制）；
   v1.5.3：放行同样要等存档读取结束（bootGate） */
setTimeout(function () {
  if (!Sprites.ready) {
    Sprites.ready = true;
    bootGate();
  }
}, 8000);
requestAnimationFrame(frame);
