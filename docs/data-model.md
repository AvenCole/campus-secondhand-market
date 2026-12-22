# 数据模型与业务规则

状态以单个 JSON 对象保存：本机 `data/store.json`，线上 Durable Object 存储 key `state`。

## 结构

- **users**：`{ id, username, displayName, role: "student" | "operator", contact, passwordHash, createdAt }`。
- **pickupPoints**：`{ id, name, location, hours, note, active }`。初始 3 个：图书馆东门自提架、1 号宿舍楼大厅置物架、学生活动中心服务台。
- **items**：`{ id, title, category, condition, priceCents, originalPriceCents, description, pickupPointId, sellerId, status, createdAt }`。分类 6 类：数码电子 / 生活日用 / 运动户外 / 服饰箱包 / 图书资料 / 其他；成色 4 档：全新 / 几乎全新 / 轻微使用痕迹 / 明显使用痕迹。状态：`available`（在售）/ `reserved`（已预定）/ `sold`（已售出）/ `off`（已下架）。
- **wants**：`{ id, userId, title, category, maxPriceCents, note, status: "open" | "closed", createdAt }`。
- **reservations**：`{ id, itemId, buyerId, sellerId, pickupPointId, priceCents, note, status, createdAt, confirmedAt, completedAt, cancelledAt, cancelledBy }`。状态：`pending`（待卖家确认）/ `confirmed`（待自提）/ `completed`（已完成）/ `cancelled`（已取消）。

## 状态机与规则

```text
available（在售）──买家申请预定──▶ reserved（已预定）
   ▲                                  │
   │                            ┌─────┴─────┐
   │                     卖家确认 │           │ 取消/婉拒
   │                            ▼           ▼
   │                      confirmed      available（恢复在售）
   │                            │
   │                            └──双方确认完成──▶ completed，物品变为 sold（已售出）
```

- 发布闲置需要学生账号，校验名称、分类、成色、价格、自提点，并拦截违规词（盗版、代写代考、管制刀具、处方药、烟酒等）。
- 同一件闲置只能有一条 `pending` / `confirmed` 的预定；不能预定自己发布的闲置；预定时可另选自提点。
- 手机号/联系方式只在 `confirmed` / `completed` 后向买卖双方展示；`pending` 阶段不展示。
- 取消或婉拒后，预定变为 `cancelled`，闲置从 `reserved` 恢复为 `available`，可被其他同学重新预定。
- 卖家确认后才能完成交易；完成后闲置变为 `sold`，不能重复完成或取消。
- 运营可下架违规/需整改的在售闲置（`available → off`）或恢复（`off → available`），已预定/已售出的闲置不可直接下架。

## 初始数据规模

| 项目 | 数量 |
|---|---|
| 账号 | 4（1 运营 + 3 学生） |
| 自提点 | 3 |
| 闲置 | 15（在售 11、已预定 1、已售出 2、已下架 1） |
| 求购 | 4（开放 3、已关闭 1） |
| 预定 | 3（待确认 1、已完成 2） |
