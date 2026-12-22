import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildSeedState } from "./seed-data.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DATA_FILE = process.env.STORE_PATH || path.resolve(ROOT, "data", "store.json");

const state = buildSeedState();
fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2), "utf8");
console.log(`[seed] 已重置 ${DATA_FILE}：${state.users.length} 个账号、${state.items.length} 件闲置、${state.wants.length} 条求购、${state.reservations.length} 条预定`);
