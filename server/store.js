import {
  APP_NAME, CATEGORIES, CONDITIONS, DEMO_PASSWORD, SESSION_TTL_MS,
} from "./constants.js";
import { AppError, badRequest, conflict, forbidden, notFound, unauthorized } from "./errors.js";
import { hashPassword, randomHex, sha256, verifyPassword } from "./auth.js";

const isoNow = () => new Date().toISOString();
const BAD_WORDS = /(代写|代考|答案出售|盗版|管制刀具|处方药|烟酒)/;

function toIntCents(v, field, { min = 1, max = 999999 } = {}) {
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw badRequest(`${field}需为 ${min}—${max} 的整数（单位：分）`);
  return n;
}
function clean(v, max = 200) { return String(v ?? "").trim().slice(0, max); }

export class ShijiStore {
  constructor(state, { onChange = null } = {}) { this.state = state; this.onChange = onChange; this.dirty = false; }
  touch() { this.dirty = true; if (this.onChange) this.onChange(this); }
  resetDirty() { this.dirty = false; }
  nextId(kind) { const ids = (this.state.nextIds ||= {}); const v = Number(ids[kind] || 1); ids[kind] = v + 1; return v; }
  findUserById(id) { return this.state.users.find((u) => Number(u.id) === Number(id)) || null; }
  findUserByUsername(username) { const k = clean(username).toLowerCase(); return this.state.users.find((u) => String(u.username).toLowerCase() === k) || null; }
  publicUser(u) { if (!u) return null; return { id: Number(u.id), username: u.username, displayName: u.displayName, role: u.role, contact: u.contact || "", createdAt: u.createdAt }; }

  register({ username, displayName, password, contact }) {
    const un = clean(username); const dn = clean(displayName, 20); const pw = String(password || ""); const ct = clean(contact, 40);
    if (!/^[A-Za-z][A-Za-z0-9_]{2,19}$/.test(un)) throw badRequest("用户名需以字母开头，由 3—20 位字母、数字或下划线组成");
    if (dn.length < 1 || dn.length > 20) throw badRequest("昵称需为 1—20 个字");
    if (pw.length < 6 || pw.length > 64) throw badRequest("密码需为 6—64 位");
    if (this.findUserByUsername(un)) throw conflict("这个用户名已被使用");
    const user = { id: this.nextId("user"), username: un, displayName: dn, role: "student", contact: ct, passwordHash: hashPassword(pw), createdAt: isoNow() };
    this.state.users.push(user); this.touch(); return this.publicUser(user);
  }
  login({ username, password }) {
    const u = this.findUserByUsername(username);
    if (!u || !verifyPassword(String(password || ""), u.passwordHash)) throw new AppError(401, "用户名或密码不正确");
    return this.publicUser(u);
  }
  createSession(userId) {
    const token = randomHex(32); const now = Date.now();
    this.state.sessions = this.state.sessions.filter((s) => Number(s.expiresAt) > now);
    this.state.sessions.push({ tokenHash: sha256(token), userId: Number(userId), expiresAt: now + SESSION_TTL_MS });
    this.touch(); return { token, expiresAt: now + SESSION_TTL_MS };
  }
  getSessionUser(token) {
    if (!token) return null;
    const s = this.state.sessions.find((x) => x.tokenHash === sha256(token));
    if (!s || Number(s.expiresAt) < Date.now()) return null;
    const u = this.findUserById(s.userId);
    return u ? this.publicUser(u) : null;
  }
  deleteSession(token) {
    if (!token) return;
    const before = this.state.sessions.length;
    this.state.sessions = this.state.sessions.filter((x) => x.tokenHash !== sha256(token));
    if (before !== this.state.sessions.length) this.touch();
  }

  getMeta() {
    const student = this.findUserByUsername("linxi") || this.state.users.find((u) => u.role === "student");
    const operator = this.findUserByUsername("fengen") || this.state.users.find((u) => u.role === "operator");
    return {
      appName: APP_NAME,
      demo: {
        student: { username: student?.username || "linxi", displayName: student?.displayName || "学生账号", password: DEMO_PASSWORD },
        operator: { username: operator?.username || "fengen", displayName: operator?.displayName || "运营账号", password: DEMO_PASSWORD },
        password: DEMO_PASSWORD,
      },
      categories: CATEGORIES, conditions: CONDITIONS,
    };
  }
  getStats() {
    const its = this.state.items;
    return {
      totalItems: its.length,
      availableItems: its.filter((l) => l.status === "available").length,
      soldItems: its.filter((l) => l.status === "sold").length,
      openWants: this.state.wants.filter((w) => w.status === "open").length,
      pickupPoints: this.state.pickupPoints.filter((p) => p.active).length,
      completedReservations: this.state.reservations.filter((r) => r.status === "completed").length,
      categories: CATEGORIES.map((c) => ({ name: c, count: its.filter((l) => l.status === "available" && l.category === c).length })),
    };
  }

  pickupPointById(id) { return this.state.pickupPoints.find((p) => Number(p.id) === Number(id)) || null; }
  listPickupPoints() { return this.state.pickupPoints.map((p) => ({ id: p.id, name: p.name, location: p.location, hours: p.hours, note: p.note, active: Boolean(p.active) })); }

  itemView(l) {
    const seller = this.findUserById(l.sellerId); const pp = this.pickupPointById(l.pickupPointId);
    return {
      id: Number(l.id), title: l.title, category: l.category, condition: l.condition,
      priceCents: Number(l.priceCents), originalPriceCents: Number(l.originalPriceCents || 0),
      description: l.description || "", pickupPointId: Number(l.pickupPointId),
      pickupPoint: pp ? { id: pp.id, name: pp.name, location: pp.location, hours: pp.hours } : null,
      seller: seller ? { id: seller.id, displayName: seller.displayName } : null,
      status: l.status, createdAt: l.createdAt,
    };
  }
  listItems({ q, category, pickupPointId, condition, sort } = {}) {
    const kw = clean(q, 60).toLowerCase(); const cat = clean(category); const cond = clean(condition); const pp = pickupPointId ? Number(pickupPointId) : null;
    let list = this.state.items.filter((l) => l.status === "available");
    if (kw) list = list.filter((l) => `${l.title} ${l.category} ${l.description}`.toLowerCase().includes(kw));
    if (cat && cat !== "全部") list = list.filter((l) => l.category === cat);
    if (cond && cond !== "全部") list = list.filter((l) => l.condition === cond);
    if (pp) list = list.filter((l) => Number(l.pickupPointId) === pp);
    if (sort === "priceAsc") list = [...list].sort((a, b) => a.priceCents - b.priceCents);
    else if (sort === "priceDesc") list = [...list].sort((a, b) => b.priceCents - a.priceCents);
    else list = [...list].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    return { items: list.map((l) => this.itemView(l)), total: list.length };
  }
  getItem(id, viewerId) {
    const l = this.state.items.find((x) => Number(x.id) === Number(id));
    if (!l) throw notFound("这件闲置不存在或已下架");
    const view = this.itemView(l);
    const seller = this.findUserById(l.sellerId);
    const viewer = viewerId ? this.findUserById(viewerId) : null;
    const active = this.state.reservations.find((r) => Number(r.itemId) === Number(l.id) && ["pending", "confirmed"].includes(r.status) && (viewer && (Number(r.buyerId) === Number(viewer.id) || Number(r.sellerId) === Number(viewer.id))));
    view.myReservation = active ? this.reservationDetail(active, viewer) : null;
    if (viewer && seller && (Number(viewer.id) === Number(seller.id) || (view.myReservation && view.myReservation.status === "confirmed"))) {
      view.seller = { id: seller.id, displayName: seller.displayName, contact: seller.contact || "" };
    }
    return view;
  }
  createItem(userId, payload) {
    const user = this.findUserById(userId);
    if (!user) throw unauthorized();
    if (user.role !== "student") throw forbidden("运营账号不发布闲置，请使用学生账号");
    const title = clean(payload.title, 60); const category = clean(payload.category, 20); const condition = clean(payload.condition, 20); const description = clean(payload.description, 240);
    if (title.length < 2) throw badRequest("请填写物品名称（2—60 个字）");
    if (!CATEGORIES.includes(category)) throw badRequest("请选择分类");
    if (!CONDITIONS.includes(condition)) throw badRequest("请选择成色");
    if (BAD_WORDS.test(`${title} ${description}`)) throw badRequest("请勿发布违规或违禁物品");
    const priceCents = toIntCents(payload.priceCents, "价格");
    const original = payload.originalPriceCents === undefined || payload.originalPriceCents === null || payload.originalPriceCents === "" ? 0 : toIntCents(payload.originalPriceCents, "原价", { min: 0 });
    const pp = this.pickupPointById(payload.pickupPointId);
    if (!pp || !pp.active) throw badRequest("请选择有效的自提点");
    const item = {
      id: this.nextId("item"), title, category, condition, priceCents, originalPriceCents: original,
      description, pickupPointId: Number(pp.id), sellerId: Number(user.id), status: "available", createdAt: isoNow(),
    };
    this.state.items.push(item); this.touch(); return this.itemView(item);
  }
  setItemStatus(userId, itemId, action) {
    const l = this.state.items.find((x) => Number(x.id) === Number(itemId));
    if (!l) throw notFound("闲置物品不存在");
    if (Number(l.sellerId) !== Number(userId)) throw forbidden("只能操作自己发布的闲置");
    if (action === "off") { if (l.status !== "available") throw conflict("当前状态不能下架"); l.status = "off"; }
    else if (action === "open") { if (l.status !== "off") throw conflict("当前状态不能重新上架"); l.status = "available"; }
    else throw badRequest("不支持的操作");
    this.touch(); return { item: this.itemView(l), notice: action === "off" ? "已下架" : "已重新上架" };
  }

  wantView(w) {
    const u = this.findUserById(w.userId);
    return { id: Number(w.id), title: w.title, category: w.category, maxPriceCents: Number(w.maxPriceCents || 0), note: w.note || "", status: w.status, createdAt: w.createdAt, user: u ? { id: u.id, displayName: u.displayName } : null, isMine: false };
  }
  createWant(userId, payload) {
    const user = this.findUserById(userId);
    if (!user) throw unauthorized();
    if (user.role !== "student") throw forbidden("请使用学生账号发布求购");
    const title = clean(payload.title, 60); const category = clean(payload.category, 20); const note = clean(payload.note, 160);
    if (title.length < 2) throw badRequest("请填写求购物品名称");
    if (!CATEGORIES.includes(category)) throw badRequest("请选择分类");
    if (BAD_WORDS.test(`${title} ${note}`)) throw badRequest("请勿发布违规求购内容");
    const maxPriceCents = toIntCents(payload.maxPriceCents, "心理价", { min: 0 });
    const w = { id: this.nextId("want"), userId: Number(user.id), title, category, maxPriceCents, note, status: "open", createdAt: isoNow() };
    this.state.wants.push(w); this.touch(); return this.wantView(w);
  }
  listWants(viewerId) {
    return { wants: this.state.wants.filter((w) => w.status === "open").sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).map((w) => ({ ...this.wantView(w), isMine: Number(w.userId) === Number(viewerId) })) };
  }
  closeWant(userId, wantId) {
    const w = this.state.wants.find((x) => Number(x.id) === Number(wantId));
    if (!w) throw notFound("求购不存在");
    if (Number(w.userId) !== Number(userId)) throw forbidden("只能关闭自己的求购");
    if (w.status !== "open") throw conflict("该求购已经关闭");
    w.status = "closed"; this.touch(); return { notice: "求购已关闭" };
  }

  reservationDetail(r, viewer = null) {
    const item = this.state.items.find((l) => Number(l.id) === Number(r.itemId));
    const buyer = this.findUserById(r.buyerId); const seller = this.findUserById(r.sellerId); const pp = this.pickupPointById(r.pickupPointId);
    const showContact = ["confirmed", "completed"].includes(r.status);
    const detail = {
      id: Number(r.id), itemId: Number(r.itemId), item: item ? this.itemView(item) : null,
      buyer: buyer ? { id: buyer.id, displayName: buyer.displayName, contact: showContact ? buyer.contact || "" : null } : null,
      seller: seller ? { id: seller.id, displayName: seller.displayName, contact: showContact ? seller.contact || "" : null } : null,
      pickupPoint: pp ? { id: pp.id, name: pp.name, location: pp.location, hours: pp.hours } : null,
      priceCents: Number(r.priceCents), note: r.note || "", status: r.status,
      createdAt: r.createdAt, confirmedAt: r.confirmedAt || null, completedAt: r.completedAt || null,
      cancelledAt: r.cancelledAt || null, cancelledBy: r.cancelledBy || null,
    };
    if (viewer) detail.myRole = Number(viewer.id) === Number(r.buyerId) ? "buyer" : Number(viewer.id) === Number(r.sellerId) ? "seller" : null;
    return detail;
  }
  createReservation(userId, itemId, payload = {}) {
    const user = this.findUserById(userId);
    if (!user) throw unauthorized();
    if (user.role !== "student") throw forbidden("运营账号不参与闲置预定");
    const l = this.state.items.find((x) => Number(x.id) === Number(itemId));
    if (!l) throw notFound("这件闲置不存在或已下架");
    if (l.status !== "available") throw conflict(l.status === "reserved" ? "这件闲置已经被预定" : l.status === "sold" ? "这件闲置已经售出" : "这件闲置已下架");
    if (Number(l.sellerId) === Number(user.id)) throw conflict("不能预定自己发布的闲置");
    const ppId = Number(payload.pickupPointId || l.pickupPointId);
    const pp = this.pickupPointById(ppId);
    if (!pp || !pp.active) throw badRequest("请选择有效的自提点");
    if (this.state.reservations.some((r) => Number(r.itemId) === Number(l.id) && ["pending", "confirmed"].includes(r.status))) throw conflict("这件闲置已经被预定");
    const res = { id: this.nextId("reservation"), itemId: Number(l.id), buyerId: Number(user.id), sellerId: Number(l.sellerId), pickupPointId: Number(pp.id), priceCents: Number(l.priceCents), note: clean(payload.note, 80), status: "pending", createdAt: isoNow(), confirmedAt: null, completedAt: null, cancelledAt: null, cancelledBy: null };
    this.state.reservations.push(res); l.status = "reserved"; this.touch();
    return { reservation: this.reservationDetail(res, user), notice: "已向卖家发出预定，等待对方确认" };
  }
  listMy(userId) {
    const user = this.findUserById(userId);
    if (!user) throw unauthorized();
    const myItems = this.state.items.filter((l) => Number(l.sellerId) === Number(userId)).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).map((l) => this.itemView(l));
    const myWants = this.state.wants.filter((w) => Number(w.userId) === Number(userId)).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).map((w) => ({ ...this.wantView(w), isMine: true }));
    const bought = this.state.reservations.filter((r) => Number(r.buyerId) === Number(userId)).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).map((r) => this.reservationDetail(r, user));
    const sold = this.state.reservations.filter((r) => Number(r.sellerId) === Number(userId)).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).map((r) => this.reservationDetail(r, user));
    return { user: this.publicUser(user), items: myItems, wants: myWants, bought, sold };
  }
  confirmReservation(userId, resId) {
    const r = this.state.reservations.find((x) => Number(x.id) === Number(resId));
    if (!r) throw notFound("预定记录不存在");
    if (Number(r.sellerId) !== Number(userId)) throw forbidden("只有卖家可以确认预定");
    if (r.status === "cancelled") throw conflict("该预定已取消");
    if (r.status !== "pending") throw conflict("该预定当前不需要确认");
    r.status = "confirmed"; r.confirmedAt = isoNow(); this.touch();
    return { reservation: this.reservationDetail(r, this.findUserById(userId)), notice: "已确认预定，双方现在可以看到联系方式" };
  }
  cancelReservation(userId, resId) {
    const r = this.state.reservations.find((x) => Number(x.id) === Number(resId));
    if (!r) throw notFound("预定记录不存在");
    const isBuyer = Number(r.buyerId) === Number(userId); const isSeller = Number(r.sellerId) === Number(userId);
    if (!isBuyer && !isSeller) throw forbidden("无权操作这条预定");
    if (r.status === "completed") throw conflict("交易已完成，不能取消");
    if (r.status === "cancelled") throw conflict("该预定已经取消");
    r.status = "cancelled"; r.cancelledAt = isoNow(); r.cancelledBy = Number(userId);
    const l = this.state.items.find((x) => Number(x.id) === Number(r.itemId));
    if (l && l.status === "reserved") l.status = "available";
    this.touch();
    return { reservation: this.reservationDetail(r, this.findUserById(userId)), notice: isSeller ? "已婉拒预定，物品恢复可预定" : "预定已取消，物品恢复可预定" };
  }
  completeReservation(userId, resId) {
    const r = this.state.reservations.find((x) => Number(x.id) === Number(resId));
    if (!r) throw notFound("预定记录不存在");
    const isBuyer = Number(r.buyerId) === Number(userId); const isSeller = Number(r.sellerId) === Number(userId);
    if (!isBuyer && !isSeller) throw forbidden("无权操作这条预定");
    if (r.status === "completed") throw conflict("交易已经完成");
    if (r.status === "cancelled") throw conflict("预定已取消，不能完成交易");
    if (r.status !== "confirmed") throw conflict("卖家确认后才能完成交易");
    r.status = "completed"; r.completedAt = isoNow();
    const l = this.state.items.find((x) => Number(x.id) === Number(r.itemId));
    if (l) l.status = "sold";
    this.touch();
    return { reservation: this.reservationDetail(r, this.findUserById(userId)), notice: "交易已完成，物品已标记为已售出" };
  }

  getOperatorOverview() {
    const its = this.state.items; const rs = this.state.reservations; const ws = this.state.wants;
    const completed = rs.filter((r) => r.status === "completed");
    const categoryStats = CATEGORIES.map((c) => ({ name: c, available: its.filter((l) => l.category === c && l.status === "available").length, total: its.filter((l) => l.category === c).length }));
    const recentReservations = [...rs].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 8).map((r) => this.reservationDetail(r));
    const recentItems = [...its].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 6).map((l) => this.itemView(l));
    return {
      generatedAt: isoNow(),
      counts: {
        itemsTotal: its.length, available: its.filter((l) => l.status === "available").length, reserved: its.filter((l) => l.status === "reserved").length,
        sold: its.filter((l) => l.status === "sold").length, off: its.filter((l) => l.status === "off").length,
        wantsOpen: ws.filter((w) => w.status === "open").length, wantsTotal: ws.length,
        pendingReservations: rs.filter((r) => r.status === "pending").length, confirmedReservations: rs.filter((r) => r.status === "confirmed").length,
        completedReservations: completed.length, cancelledReservations: rs.filter((r) => r.status === "cancelled").length,
        users: this.state.users.length, pickupPoints: this.state.pickupPoints.filter((p) => p.active).length,
      },
      completionValueCents: completed.reduce((s, r) => s + Number(r.priceCents || 0), 0),
      categoryStats, recentReservations, recentItems,
    };
  }
  getOperatorItems() {
    return { items: [...this.state.items].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).map((l) => this.itemView(l)) };
  }
  moderationSetStatus(itemId, action) {
    const l = this.state.items.find((x) => Number(x.id) === Number(itemId));
    if (!l) throw notFound("闲置物品不存在");
    if (action === "off") { if (l.status !== "available") throw conflict("只有可预定的物品可以下架"); l.status = "off"; }
    else if (action === "restore") { if (l.status !== "off") throw conflict("只有已下架的物品可以恢复"); l.status = "available"; }
    else throw badRequest("不支持的操作");
    this.touch(); return { item: this.itemView(l), notice: action === "off" ? "已下架该物品" : "已恢复上架" };
  }
  getOperatorPickupPoints() { return { pickupPoints: this.state.pickupPoints.map((p) => ({ ...p, active: Boolean(p.active), itemCount: this.state.items.filter((l) => Number(l.pickupPointId) === Number(p.id)).length })) }; }
  addPickupPoint(payload) {
    const name = clean(payload.name, 30); const location = clean(payload.location, 40); const hours = clean(payload.hours, 20) || "09:00-20:00"; const note = clean(payload.note, 40);
    if (name.length < 2) throw badRequest("请填写自提点名称");
    if (location.length < 2) throw badRequest("请填写自提点位置");
    if (this.state.pickupPoints.some((p) => p.name === name)) throw conflict("已存在同名自提点");
    const pp = { id: this.nextId("pickupPoint"), name, location, hours, note, active: true };
    this.state.pickupPoints.push(pp); this.touch();
    return { pickupPoint: pp, notice: "已新增自提点" };
  }
  togglePickupPoint(id) {
    const pp = this.pickupPointById(id);
    if (!pp) throw notFound("自提点不存在");
    pp.active = !pp.active; this.touch();
    return { pickupPoint: { ...pp, active: Boolean(pp.active) }, notice: pp.active ? "已启用自提点" : "已停用自提点" };
  }
  getOperatorReservations() {
    return { reservations: [...this.state.reservations].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).map((r) => this.reservationDetail(r)) };
  }
  getHealth() { return { ok: true, app: APP_NAME, time: isoNow(), items: this.state.items.length }; }
}

export { CATEGORIES, CONDITIONS };
