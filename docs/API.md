# API 文档

统一响应：`{ "ok": true, "data": {} }` / `{ "ok": false, "error": "..." }`；认证使用 HttpOnly Cookie `shiji_session`（7 天）。

| 方法 | 路径 | 权限 | 说明 |
|---|---|---|---|
| GET | `/api/health` | 公开 | 健康检查 |
| GET | `/api/meta` | 公开 | 站点配置、分类、成色、体验账号 |
| GET | `/api/stats` | 公开 | 在售、求购、自提点、分类供给统计 |
| POST | `/api/auth/register` | 公开 | 注册学生账号并登录 |
| POST | `/api/auth/login` | 公开 | 登录 |
| POST | `/api/auth/logout` | 登录 | 退出 |
| GET | `/api/auth/me` | 可选 | 当前用户 |
| GET | `/api/pickup-points` | 公开 | 启用的自提点列表 |
| GET | `/api/items?q=&category=&condition=&pickupPointId=&sort=` | 公开 | 在售闲置列表（搜索、分类、成色、自提点、排序） |
| GET | `/api/items/:id` | 可选 | 闲置详情；登录后可看到与自己相关的预定 |
| POST | `/api/items` | 学生 | 发布闲置 `{ title, category, condition, priceCents, originalPriceCents, description, pickupPointId }` |
| POST | `/api/items/:id/status` | 本人 | `{ action: "off" \| "open" }` 下架 / 重新上架 |
| GET | `/api/wants` | 公开 | 求购墙（开放中的求购） |
| POST | `/api/wants` | 学生 | 发布求购 `{ title, category, maxPriceCents, note }` |
| POST | `/api/wants/:id/close` | 本人 | 关闭求购 |
| GET | `/api/me` | 登录 | 我发布的、我买到的、我卖出的、我的求购 |
| POST | `/api/reservations` | 学生 | 申请预定 `{ itemId, pickupPointId, note }`，闲置锁定为已预定 |
| POST | `/api/reservations/:id/confirm` | 卖家 | 确认预定，双方可见联系方式 |
| POST | `/api/reservations/:id/cancel` | 买卖双方 | 取消 / 婉拒，闲置恢复在售 |
| POST | `/api/reservations/:id/complete` | 买卖双方 | 确认完成交易，闲置标记已售出 |
| GET | `/api/operator/overview` | 运营 | 统计概览、分类供给、最新预定与发布 |
| GET | `/api/operator/items` | 运营 | 全部闲置 |
| POST | `/api/operator/items/:id/status` | 运营 | `{ action: "off" \| "restore" }` 下架 / 恢复 |
| GET | `/api/operator/pickup-points` | 运营 | 自提点列表 |
| POST | `/api/operator/pickup-points` | 运营 | 新增自提点 |
| POST | `/api/operator/pickup-points/:id/toggle` | 运营 | 启用 / 停用自提点 |
| GET | `/api/operator/reservations` | 运营 | 全部预定记录 |

约束：闲置价格、原价单位为分；同一件闲置同时只能存在一条待确认/已确认的预定；不能预定自己发布的闲置；学生只能操作自己的闲置、求购和预定；运营接口仅运营账号可用；发布内容会拦截盗版、代写代考、管制刀具、处方药、烟酒等违规词。
