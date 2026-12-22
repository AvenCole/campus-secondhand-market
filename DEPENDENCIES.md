# 依赖与环境说明（DEPENDENCIES）

- Node.js 26.13.1（最低 ≥ 22.5，纯 JS 依赖，无原生编译模块）、npm 12.2.2；Windows 11 验证通过。
- 后端：`express ^5.3.0`（本机 HTTP API 与静态资源）；`node:crypto`（密码哈希、会话令牌哈希）。
- 线上：Cloudflare Workers + Durable Object（`worker/index.js`，`ShijiStateV2`）。
- 前端（apps/web）：Vue 3.5 / Vue Router 5 / Vite 8 / TypeScript 6 / vue-tsc 3.4 / Tailwind CSS 4 / @tailwindcss/vite 4 / daisyUI 5 / @vitejs/plugin-vue 6 / @lucide/vue 1.89。
- 数据：初始数据在 `server/seed-data.js`（4 个账号、3 个自提点、15 件闲置、4 条求购、3 条预定）；本机 `data/store.json`，`npm run seed` 可重置；线上 Durable Object 存储。接口见 `docs/API.md`，数据模型见 `docs/data-model.md`。
- 启动：`npm install` → `npm run seed` → `npm run build` → `npm start`（http://127.0.0.1:3015）；测试 `npm test`。
- 常见故障：端口 3015 被占用可设置 `PORT`；页面旧内容重新 `npm run build`；线上重新部署执行 `npx wrangler deploy`（配置见 `wrangler.jsonc`）。
