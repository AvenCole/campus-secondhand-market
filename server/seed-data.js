import { hashPassword } from "./auth.js";
import { CATEGORIES, CONDITIONS } from "./constants.js";

const ago = (now, minutes) => new Date(now - minutes * 60000).toISOString();

export function buildSeedState() {
  const now = Date.now();
  const seedHash = (() => {
    const prev = globalThis.__SHIJI_SEEDING__;
    globalThis.__SHIJI_SEEDING__ = true;
    try { return hashPassword("shiji2026"); } finally { globalThis.__SHIJI_SEEDING__ = prev; }
  })();

  const users = [
    { id: 1, username: "fengen", displayName: "冯恩", role: "operator", contact: "学生服务中心 运营组", createdAt: ago(now, 60 * 24 * 30) },
    { id: 2, username: "linxi", displayName: "林溪", role: "student", contact: "微信 linxi_0521", createdAt: ago(now, 60 * 24 * 20) },
    { id: 3, username: "zhouyu", displayName: "周屿", role: "student", contact: "微信 zhouyu_0418", createdAt: ago(now, 60 * 24 * 18) },
    { id: 4, username: "chenmo", displayName: "陈默", role: "student", contact: "QQ 14502008", createdAt: ago(now, 60 * 24 * 15) },
  ].map((u) => ({ ...u, passwordHash: seedHash }));

  const pickupPoints = [
    { id: 1, name: "图书馆东门自提架", location: "图书馆东门一层", hours: "08:00-21:30", note: "靠近还书处，有监控", active: true },
    { id: 2, name: "1号宿舍楼大厅置物架", location: "1号宿舍楼一层大厅", hours: "全天", note: "宿管阿姨代看", active: true },
    { id: 3, name: "学生活动中心服务台", location: "学生活动中心一层", hours: "09:00-20:00", note: "社团活动期间有人值守", active: true },
  ];

  const rawItems = [
    [1, "头戴式蓝牙耳机", "数码电子", "几乎全新", 12900, 29900, "用了两次，降噪正常，附充电线和收纳袋", 1, 2, "available", 60 * 24 * 5],
    [2, "UCC 校园代步自行车", "运动户外", "轻微使用痕迹", 18000, 45900, "骑了一学期，刹车已调，送车锁和雨披", 2, 3, "available", 60 * 24 * 4],
    [3, "大学英语四级真题 2026", "图书资料", "轻微使用痕迹", 1500, 3980, "听力部分已做，阅读和翻译空着", 1, 4, "available", 60 * 24 * 4],
    [4, "宿舍护眼台灯", "生活日用", "几乎全新", 3900, 8900, "三档调光，可充电，搬宿舍带不走", 1, 2, "available", 60 * 24 * 3],
    [5, "斯伯丁室外篮球", "运动户外", "轻微使用痕迹", 5500, 12900, "打了几次，气足，室内外都可以", 2, 3, "available", 60 * 24 * 3],
    [6, "复古帆布托特包", "服饰箱包", "全新", 4500, 9900, "买重了一个，吊牌还在", 3, 4, "available", 60 * 24 * 2],
    [7, "宿舍静音小风扇", "生活日用", "几乎全新", 2900, 6900, "USB 充电，三档风速，声音很小", 2, 2, "available", 60 * 24 * 2],
    [8, "民谣吉他 41 寸", "其他", "轻微使用痕迹", 26000, 69900, "社团退下来的练习琴，带琴包和变调夹", 3, 3, "reserved", 60 * 24 * 3],
    [9, "20 寸登机箱", "服饰箱包", "轻微使用痕迹", 9900, 26900, "万向轮顺滑，箱面有轻微划痕", 1, 4, "available", 60 * 24 * 2],
    [10, "白色运动鞋 42 码", "服饰箱包", "轻微使用痕迹", 6900, 19900, "穿过三次，已清洗晾干", 2, 2, "available", 60 * 24 * 1],
    [11, "平板电脑折叠支架", "数码电子", "全新", 1900, 4900, "未拆封，铝合金材质", 1, 3, "available", 60 * 24 * 1],
    [12, "多肉盆栽（带盆）", "生活日用", "全新", 1200, 2500, "社团活动剩的，带陶盆和营养土", 3, 4, "available", 60 * 12],
    [13, "自动折叠雨伞", "生活日用", "几乎全新", 1500, 3900, "黑色，一键开合，已售出", 2, 2, "sold", 60 * 36],
    [14, "羊毛混纺围巾", "服饰箱包", "几乎全新", 4900, 15900, "灰色，洗过一次，已下架", 1, 3, "off", 60 * 48],
    [15, "87 键机械键盘", "数码电子", "轻微使用痕迹", 8900, 21900, "青轴，灯效正常，已售出", 3, 4, "sold", 60 * 60],
  ];
  const items = rawItems.map((r) => ({
    id: r[0], title: r[1], category: r[2], condition: r[3], priceCents: r[4], originalPriceCents: r[5],
    description: r[6], pickupPointId: r[7], sellerId: r[8], status: r[9], createdAt: ago(now, r[10]),
  }));

  const wants = [
    { id: 1, userId: 3, title: "求购宿舍小冰箱", category: "生活日用", maxPriceCents: 20000, note: "单门即可，最好能在 1 号宿舍楼自提", status: "open", createdAt: ago(now, 180) },
    { id: 2, userId: 2, title: "求购考研英语一真题", category: "图书资料", maxPriceCents: 2000, note: "2025 或 2026 版都可以，带解析", status: "open", createdAt: ago(now, 360) },
    { id: 3, userId: 4, title: "求购羽毛球拍一对", category: "运动户外", maxPriceCents: 8000, note: "入门款即可，周末使用", status: "open", createdAt: ago(now, 620) },
    { id: 4, userId: 2, title: "求购蓝牙音箱", category: "数码电子", maxPriceCents: 5000, note: "已经收到，关闭求购", status: "closed", createdAt: ago(now, 1400) },
  ];

  const reservations = [
    { id: 1, itemId: 8, buyerId: 2, sellerId: 3, pickupPointId: 3, priceCents: 26000, note: "周六下午活动中心门口自提", status: "pending", createdAt: ago(now, 120), confirmedAt: null, completedAt: null, cancelledAt: null, cancelledBy: null },
    { id: 2, itemId: 15, buyerId: 3, sellerId: 4, pickupPointId: 3, priceCents: 8900, note: "", status: "completed", createdAt: ago(now, 2880), confirmedAt: ago(now, 2800), completedAt: ago(now, 2700), cancelledAt: null, cancelledBy: null },
    { id: 3, itemId: 13, buyerId: 4, sellerId: 2, pickupPointId: 2, priceCents: 1500, note: "", status: "completed", createdAt: ago(now, 4200), confirmedAt: ago(now, 4100), completedAt: ago(now, 4000), cancelledAt: null, cancelledBy: null },
  ];

  return {
    meta: { version: 1, seededAt: new Date(now).toISOString(), categories: CATEGORIES, conditions: CONDITIONS },
    users, sessions: [], pickupPoints, items, wants, reservations,
    nextIds: { user: 5, pickupPoint: 4, item: 16, want: 5, reservation: 4 },
  };
}
