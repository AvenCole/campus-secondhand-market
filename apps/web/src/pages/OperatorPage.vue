<script setup lang="ts">
import { onMounted, reactive, ref } from "vue";
import { RefreshCw } from "@lucide/vue";
import { api } from "../services/api";
import { formatTime, notify, statusLabel, user, yuanShort } from "../stores/state";
import type { Item, OperatorOverview, PickupPoint } from "../types";

const overview = ref<OperatorOverview | null>(null); const items = ref<Item[]>([]); const points = ref<PickupPoint[]>([]);
const tab = ref<"overview" | "items" | "pickups">("overview");
const loading = ref(true); const error = ref(""); const busy = ref("");
const newPoint = reactive({ name: "", location: "", hours: "09:00-20:00", note: "" });
function badgeClass(status: string) {
  if (status === "available" || status === "open" || status === "completed") return "badge-success";
  if (["pending", "reserved", "confirmed"].includes(status)) return "badge-warning";
  if (status === "sold") return "badge-neutral";
  return "badge-ghost";
}
async function loadAll() {
  loading.value = true; error.value = "";
  try {
    const [ov, its, pp] = await Promise.all([
      api.get<OperatorOverview>("/api/operator/overview"),
      api.get<{ items: Item[] }>("/api/operator/items"),
      api.get<{ pickupPoints: PickupPoint[] }>("/api/operator/pickup-points"),
    ]);
    overview.value = ov; items.value = its.items; points.value = pp.pickupPoints;
  } catch (e) { error.value = e instanceof Error ? e.message : "加载失败"; } finally { loading.value = false; }
}
async function refresh() { await loadAll(); notify("数据已刷新"); }
async function moderate(item: Item) {
  busy.value = `i-${item.id}`;
  try { const res = await api.post<{ notice?: string }>(`/api/operator/items/${item.id}/status`, { action: item.status === "available" ? "off" : "restore" }); notify(res.notice || "已更新"); await loadAll(); }
  catch (e) { notify(e instanceof Error ? e.message : "操作失败", "error"); } finally { busy.value = ""; }
}
async function togglePoint(p: PickupPoint) {
  busy.value = `p-${p.id}`;
  try { const res = await api.post<{ notice?: string }>(`/api/operator/pickup-points/${p.id}/toggle`); notify(res.notice || "已更新"); await loadAll(); }
  catch (e) { notify(e instanceof Error ? e.message : "操作失败", "error"); } finally { busy.value = ""; }
}
async function addPoint() {
  if (!newPoint.name.trim() || !newPoint.location.trim()) { notify("请填写自提点名称和位置", "error"); return; }
  busy.value = "add";
  try { const res = await api.post<{ notice?: string }>("/api/operator/pickup-points", { ...newPoint }); notify(res.notice || "已新增自提点"); newPoint.name = ""; newPoint.location = ""; newPoint.note = ""; await loadAll(); }
  catch (e) { notify(e instanceof Error ? e.message : "新增失败", "error"); } finally { busy.value = ""; }
}
onMounted(() => { void loadAll(); });
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div><span class="badge badge-outline mb-2">运营台</span><h1 class="text-2xl font-bold tracking-tight">闲置审核与自提点管理</h1></div>
      <div class="flex items-center gap-2"><span class="badge badge-neutral badge-sm">{{ user?.displayName }} · 运营</span><button type="button" class="btn btn-outline btn-sm gap-1.5" :disabled="loading" @click="refresh"><RefreshCw :size="14" aria-hidden="true" /> 刷新</button></div>
    </div>
    <div v-if="loading && !overview" class="card bg-base-100 border border-base-300"><div class="card-body items-center py-14 text-base-content/50"><span class="loading loading-spinner loading-md"></span><p class="text-sm">正在汇总数据…</p></div></div>
    <div v-else-if="error && !overview" class="alert alert-error"><span>{{ error }}</span><button type="button" class="btn btn-sm" @click="loadAll">重试</button></div>
    <template v-else-if="overview">
      <section class="stats stats-vertical sm:stats-horizontal w-full bg-base-100 border border-base-300 shadow-xs overflow-x-auto">
        <div class="stat"><div class="stat-title text-xs">闲置总数</div><div class="stat-value text-2xl font-num">{{ overview.counts.itemsTotal }}</div></div>
        <div class="stat"><div class="stat-title text-xs">在售</div><div class="stat-value text-2xl font-num text-success">{{ overview.counts.available }}</div></div>
        <div class="stat"><div class="stat-title text-xs">已预定</div><div class="stat-value text-2xl font-num text-warning">{{ overview.counts.reserved }}</div></div>
        <div class="stat"><div class="stat-title text-xs">已售出</div><div class="stat-value text-2xl font-num">{{ overview.counts.sold }}</div></div>
        <div class="stat"><div class="stat-title text-xs">待确认</div><div class="stat-value text-2xl font-num">{{ overview.counts.pendingReservations }}</div></div>
        <div class="stat"><div class="stat-title text-xs">求购中</div><div class="stat-value text-2xl font-num">{{ overview.counts.wantsOpen }}</div></div>
      </section>
      <div role="tablist" class="tabs tabs-box bg-base-200 w-fit">
        <button v-for="t in [{ key: 'overview', label: '概览' }, { key: 'items', label: '闲置管理' }, { key: 'pickups', label: '自提点' }]" :key="t.key" type="button" role="tab" class="tab" :class="{ 'tab-active': tab === t.key }" @click="tab = t.key as any">{{ t.label }}</button>
      </div>

      <section v-if="tab === 'overview'" class="grid gap-5 xl:grid-cols-2">
        <div class="card bg-base-100 border border-base-300"><div class="card-body p-5 gap-3">
          <h2 class="font-bold">分类供给</h2>
          <ul class="space-y-3">
            <li v-for="c in overview.categoryStats" :key="c.name">
              <div class="flex items-center justify-between text-xs font-medium mb-1"><span>{{ c.name }}</span><span class="text-base-content/50 font-num">在售 {{ c.available }} / 共 {{ c.total }}</span></div>
              <progress class="progress progress-primary w-full h-2" :value="c.available" :max="Math.max(1, overview.counts.itemsTotal)"></progress>
            </li>
          </ul>
        </div></div>
        <div class="card bg-base-100 border border-base-300 overflow-hidden"><div class="card-body p-0">
          <h2 class="font-bold px-5 pt-5 pb-2">最新预定</h2>
          <div class="overflow-x-auto"><table class="table table-sm"><tbody>
            <tr v-for="r in overview.recentReservations" :key="r.id">
              <td class="font-medium">{{ r.buyer?.displayName || "同学" }} → {{ r.item?.title || "闲置" }}</td>
              <td class="font-num text-base-content/60">{{ yuanShort(r.priceCents) }}</td>
              <td><span class="badge badge-sm" :class="badgeClass(r.status)">{{ statusLabel(r.status) }}</span></td>
              <td class="text-right text-xs text-base-content/50 font-num">{{ formatTime(r.createdAt) }}</td>
            </tr>
          </tbody></table></div>
        </div></div>
        <div class="card bg-base-100 border border-base-300 xl:col-span-2 overflow-hidden"><div class="card-body p-0">
          <h2 class="font-bold px-5 pt-5 pb-2">最新发布</h2>
          <div class="overflow-x-auto"><table class="table table-sm"><tbody>
            <tr v-for="it in overview.recentItems" :key="it.id">
              <td class="font-medium">{{ it.title }}</td><td class="text-base-content/60">{{ it.category }} · {{ yuanShort(it.priceCents) }}</td>
              <td><span class="badge badge-sm" :class="badgeClass(it.status)">{{ statusLabel(it.status) }}</span></td>
              <td class="text-right text-xs text-base-content/50 font-num">{{ formatTime(it.createdAt) }}</td>
            </tr>
          </tbody></table></div>
        </div></div>
      </section>

      <section v-if="tab === 'items'" class="card bg-base-100 border border-base-300 overflow-hidden">
        <div class="overflow-x-auto"><table class="table table-sm">
          <thead><tr><th>物品</th><th>分类 / 成色</th><th>卖家</th><th>自提点</th><th>状态</th><th class="text-right">操作</th></tr></thead>
          <tbody>
            <tr v-for="it in items" :key="it.id" class="hover">
              <td><div class="font-medium">{{ it.title }}</div><div class="text-xs text-base-content/50 font-num">{{ formatTime(it.createdAt) }} · {{ yuanShort(it.priceCents) }}</div></td>
              <td class="text-xs">{{ it.category }}<div class="text-base-content/50">{{ it.condition }}</div></td>
              <td class="text-xs">{{ it.seller?.displayName || "同学" }}</td>
              <td class="text-xs">{{ it.pickupPoint?.name || "校内自提" }}</td>
              <td><span class="badge badge-sm" :class="badgeClass(it.status)">{{ statusLabel(it.status) }}</span></td>
              <td class="text-right">
                <button v-if="it.status === 'available'" type="button" class="btn btn-outline btn-xs" :disabled="busy === `i-${it.id}`" @click="moderate(it)">下架</button>
                <button v-else-if="it.status === 'off'" type="button" class="btn btn-primary btn-xs" :disabled="busy === `i-${it.id}`" @click="moderate(it)">恢复上架</button>
                <span v-else class="text-xs text-base-content/40">无需处理</span>
              </td>
            </tr>
          </tbody>
        </table></div>
      </section>

      <section v-if="tab === 'pickups'" class="grid gap-5 xl:grid-cols-2 items-start">
        <div class="card bg-base-100 border border-base-300 overflow-hidden"><div class="card-body p-0">
          <h2 class="font-bold px-5 pt-5 pb-2">自提点列表</h2>
          <ul class="divide-y divide-base-200">
            <li v-for="p in points" :key="p.id" class="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
              <div class="min-w-0"><div class="font-semibold text-sm">{{ p.name }}</div><p class="text-xs text-base-content/50 mt-0.5">{{ p.location }} · {{ p.hours }} · {{ p.note || "无备注" }} · 关联闲置 {{ p.itemCount || 0 }} 件</p></div>
              <div class="flex items-center gap-2"><span class="badge badge-sm" :class="p.active ? 'badge-success' : 'badge-ghost'">{{ p.active ? "启用中" : "已停用" }}</span><button type="button" class="btn btn-outline btn-xs" :disabled="busy === `p-${p.id}`" @click="togglePoint(p)">{{ p.active ? "停用" : "启用" }}</button></div>
            </li>
          </ul>
        </div></div>
        <div class="card bg-base-100 border border-base-300"><div class="card-body p-5 gap-3">
          <h2 class="font-bold">新增自提点</h2>
          <label class="form-control w-full"><div class="label py-1"><span class="label-text text-sm">名称</span></div><input v-model="newPoint.name" class="input input-bordered input-sm w-full" maxlength="30" placeholder="如：2号宿舍楼大厅置物架" /></label>
          <label class="form-control w-full"><div class="label py-1"><span class="label-text text-sm">位置</span></div><input v-model="newPoint.location" class="input input-bordered input-sm w-full" maxlength="40" placeholder="如：2号宿舍楼一层大厅" /></label>
          <div class="grid gap-3 sm:grid-cols-2">
            <label class="form-control w-full"><div class="label py-1"><span class="label-text text-sm">开放时间</span></div><input v-model="newPoint.hours" class="input input-bordered input-sm w-full" maxlength="20" placeholder="全天 / 09:00-20:00" /></label>
            <label class="form-control w-full"><div class="label py-1"><span class="label-text text-sm">备注</span></div><input v-model="newPoint.note" class="input input-bordered input-sm w-full" maxlength="40" placeholder="如：宿管代看" /></label>
          </div>
          <button type="button" class="btn btn-primary btn-sm btn-block" :disabled="busy === 'add'" @click="addPoint">{{ busy === "add" ? "新增中…" : "新增自提点" }}</button>
        </div></div>
      </section>
    </template>
  </div>
</template>
