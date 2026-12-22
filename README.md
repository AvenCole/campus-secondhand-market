# 拾集 · 校园闲置物品交易小程序

> 把闲置，交给下一位同学。

拾集是一个面向高校学生的校园闲置物品交易网页应用。学生把宿舍里用不到的台灯、耳机、自行车、教材、运动装备挂出来，同校同学按分类浏览、搜索、申请预定，卖家确认后双方在校园自提点见面完成交易；找不到的东西还可以发到求购墙。界面基于 Vue 3 + daisyUI 5 组件库构建，线上版本部署在 Cloudflare Workers。

- **在线访问**：<https://shiji.alexai.work/>
- **源码仓库**：<https://github.com/AvenCole/campus-secondhand-market>
- **Release 下载**：<https://github.com/AvenCole/campus-secondhand-market/releases/latest>

![主界面](docs/screenshots/online-home.png)

## 是什么

- **逛闲置**：15 件初始闲置、6 个分类（数码电子 / 生活日用 / 运动户外 / 服饰箱包 / 图书资料 / 其他），支持关键词搜索、分类、成色和价格排序。
- **申请预定**：登录学生账号后选择自提点提交预定，闲置立即变为「已预定」；卖家确认后双方看到联系方式，见面后完成交易，物品标记为已售出；取消或婉拒后物品自动恢复在售。
- **发布闲置**：填写名称、分类、成色、价格、原价、自提点和补充说明，发布后立即出现在首页。
- **我的拾集**：集中查看我发布的、我买到的、我卖出的和我的求购，可下架/重新上架、确认/婉拒/完成预定、关闭求购。
- **求购墙**：看不到合适的闲置时，发布一条求购（名称、分类、心理价、说明），也可以关闭自己的求购。
- **运营台**：查看闲置总数、在售、已预定、已售出、待确认、求购数量与分类供给；按闲置下架/恢复；管理自提点（新增、启用/停用）。

## 给谁用

- 在校学生：想低价买同校同学的闲置，或把自己的闲置转给需要的人；
- 毕业/搬宿舍的同学：带不走的台灯、收纳、运动装备、教材，直接挂出来校内自提；
- 学生活动组织者/运营同学：查看闲置供给与预定情况，维护自提点，处理不合规的发布。

## 怎么用

在线体验：打开 <https://shiji.alexai.work/>，不登录也可以浏览和搜索闲置；点「登录 / 注册」，在体验账号区一键填入学生账号 `linxi` 或运营账号 `fengen`（密码见登录页）。学生账号体验发布闲置、申请预定、我的拾集；运营账号进入运营台查看统计、下架闲置、管理自提点。

本机运行（Node.js ≥ 22.5、npm）：

```bash
npm install
npm run seed      # 初始化 data/store.json：4 个账号、3 个自提点、15 件闲置、4 条求购、3 条预定记录
npm run build
npm start         # http://127.0.0.1:3015
```

开发模式：`npm run dev`；测试：`npm test`（8 组接口集成测试）。

## 体验账号

登录页「体验账号」可一键填入，两个账号共用体验密码（见登录页）。

| 角色 | 用户名 | 说明 |
|---|---|---|
| 学生 | `linxi` | 浏览、发布闲置、申请预定、我的拾集 |
| 运营 | `fengen` | 运营概览、闲置管理、自提点管理 |

## 技术栈

| 层 | 技术 |
|---|---|
| 前端 | Vue 3.5 + Vue Router 5 + Vite 8 + TypeScript 6 + Tailwind CSS 4 + daisyUI 5 + `@lucide/vue` |
| 后端（本机） | Node.js + Express 5（统一 API 处理器 `server/api.js`） |
| 后端（线上） | Cloudflare Workers + Durable Object（`ShijiStateV2`，`worker/index.js`） |
| 数据 | 初始数据在 `server/seed-data.js`；本机 `data/store.json`，线上 Durable Object 存储 |
| 测试 | Node.js 内置测试运行器，8 组接口集成测试 |
| 部署 | `npx wrangler deploy`，自定义域名 `shiji.alexai.work` |

## 去哪下载

- Release 附件直链：<https://github.com/AvenCole/campus-secondhand-market/releases/download/v1.0.0/campus-secondhand-market-v1.0.0-source.zip>
- Release 页面：<https://github.com/AvenCole/campus-secondhand-market/releases/tag/v1.0.0>

## 已知限制

- 当前为校内试点版本：不接真实支付与担保交易，交易在校内自提点当面完成；不提前转账。
- 线上数据保存在 Durable Object 存储；正式运营前需迁移到正式数据库并配置定期备份。
- 不收集学号、身份证等敏感信息；体验账号姓名均为化名。
- 暂不支持图片上传与站内聊天，避免在 MVP 中引入存储与审核成本。

## 许可

校园创业实践项目，仅用于学习、展示与试点。
