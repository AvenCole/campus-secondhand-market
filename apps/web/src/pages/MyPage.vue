<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { RouterLink } from "vue-router";
import { CheckCircle2, PackagePlus, XCircle } from "@lucide/vue";
import { api } from "../services/api";
import { formatTime, notify, statusLabel, yuanShort } from "../stores/state";
import type { MyData } from "../types";

const data = ref<MyData | null>(null); const loading = ref(true); const error = ref(""); const busy = ref("");
const tab = ref<"items" | "bought" | "sold" | "wants">("items");
const tabs = computed(() => [
  { key: "items" as const, label: "我发布的", n: data.value?.items.length ?? 0 },
  { key: "bought" as const, label: "我买到的", n: data.value?.bought.length ?? 0 },
  { key: "sold" as const, label: "我卖出的", n: data.value?.sold.length ?? 0 },
  { key: "wants" as const, label: "我的求购", n: data.value?.wants.length ?? 0 },
]);
function badgeClass(status: string) {
  if (status === "available" || status === "open" || status === "completed") return "badge-success";
  if (["pending", "reserved", "confirmed"].includes(status)) return "badge-warning";
  if (status === "sold") return "badge-neutral";
  return "badge-ghost";
}
async function load() {
  loading.value = true; error.value = "";
  try { data.value = await api.get<MyData>("/api/me"); } catch (e) { error.value = e instanceof Error ? e.message : "加载失败"; } finally { loading.value = false; }
}
async function act(path: string, body: unknown, key: string) {
  if (busy.value) return; busy.value = key;
  try { const res = await api.post<{ notice?: string }>(path, body); notify(res.notice || "操作成功"); await load(); }
  catch (e) { notify(e instanceof Error ? e.message : "操作失败", "error"); } finally { busy.value = ""; }
}
onMounted(() => { void load(); });
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div><span class="badge badge-outline mb-2">我的拾集</span><h1 class="text-2xl font-bold tracking-tight">我发布的、买到的和卖出的</h1></div>
      <RouterLink to="/publish" class="btn btn-primary btn-sm gap-1.5"><PackagePlus :size="15" aria-hidden="true" /> 发布闲置</RouterLink>
    </div>
    <div v-if="loading && !data" class="card bg-base-100 border border-base-300"><div class="card-body items-center py-14 text-base-content/50"><span class="loading loading-spinner loading-md"></span><p class="text-sm">正在整理你的闲置…</p></div></div>
    <div v-else-if="error && !data" class="alert alert-error"><span>{{ error }}</span><button type="button" class="btn btn-sm" @click="load">重试</button></div>
    <template v-else-if="data">
      <div role="tablist" class="tabs tabs-box bg-base-200 w-full sm:w-fit overflow-x-auto">
        <button v-for="t in tabs" :key="t.key" type="button" role="tab" class="tab gap-1.5 whitespace-nowrap" :class="{ 'tab-active': tab === t.key }" @click="tab = t.key"><span>{{ t.label }}</span><span class="badge badge-xs badge-ghost font-num">{{ t.n }}</span></button>
      </div>

      <section v-if="tab === 'items'" class="space-y-3">
        <div v-if="!data.items.length" class="card bg-base-100 border border-dashed border-base-300"><div class="card-body items-center py-10 text-base-content/60"><p class="text-sm">还没有发布过闲置。</p><RouterLink to="/publish" class="btn btn-primary btn-sm">去发布第一件</RouterLink></div></div>
        <article v-for="it in data.items" :key="it.id" class="card bg-base-100 border border-base-300">
          <div class="card-body p-4 flex-row flex-wrap items-start justify-between gap-3">
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2"><RouterLink :to="`/items/${it.id}`" class="font-semibold hover:text-primary">{{ it.title }}</RouterLink><span class="badge badge-sm" :class="badgeClass(it.status)">{{ statusLabel(it.status) }}</span></div>
              <p class="text-xs text-base-content/50 mt-1">{{ it.category }} · {{ it.condition }} · 发布于 {{ formatTime(it.createdAt) }} · {{ it.pickupPoint?.name || "校内自提" }}</p>
              <p v-if="it.description" class="text-xs text-base-content/65 mt-1 leading-relaxed">{{ it.description }}</p>
            </div>
            <div class="flex flex-col items-end gap-2">
              <span class="text-lg font-bold font-num">{{ yuanShort(it.priceCents) }}</span>
              <div class="flex flex-wrap justify-end gap-1.5">
                <RouterLink :to="`/items/${it.id}`" class="btn btn-outline btn-xs">查看</RouterLink>
                <button v-if="it.status === 'available'" type="button" class="btn btn-outline btn-xs" :disabled="busy === `off-${it.id}`" @click="act(`/api/items/${it.id}/status`, { action: 'off' }, `off-${it.id}`)">下架</button>
                <button v-if="it.status === 'off'" type="button" class="btn btn-primary btn-xs" :disabled="busy === `on-${it.id}`" @click="act(`/api/items/${it.id}/status`, { action: 'open' }, `on-${it.id}`)">重新上架</button>
              </div>
            </div>
          </div>
        </article>
      </section>

      <section v-if="tab === 'wants'" class="space-y-3">
        <div v-if="!data.wants.length" class="card bg-base-100 border border-dashed border-base-300"><div class="card-body items-center py-10 text-base-content/60"><p class="text-sm">还没有发过求购。</p></div></div>
        <article v-for="w in data.wants" :key="w.id" class="card bg-base-100 border border-base-300">
          <div class="card-body p-4 flex-row flex-wrap items-start justify-between gap-3">
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2"><span class="font-semibold">{{ w.title }}</span><span class="badge badge-sm" :class="badgeClass(w.status)">{{ statusLabel(w.status) }}</span></div>
              <p class="text-xs text-base-content/50 mt-1">{{ w.category }} · 心理价 {{ yuanShort(w.maxPriceCents) }} · {{ formatTime(w.createdAt) }}</p>
              <p v-if="w.note" class="text-xs text-base-content/65 mt-1 leading-relaxed">{{ w.note }}</p>
            </div>
            <button v-if="w.status === 'open'" type="button" class="btn btn-outline btn-xs" :disabled="busy === `w-${w.id}`" @click="act(`/api/wants/${w.id}/close`, {}, `w-${w.id}`)">关闭求购</button>
          </div>
        </article>
      </section>

      <section v-if="tab === 'bought' || tab === 'sold'" class="space-y-3">
        <div v-if="!(tab === 'bought' ? data.bought : data.sold).length" class="card bg-base-100 border border-dashed border-base-300"><div class="card-body items-center py-10 text-base-content/60 gap-2"><p class="text-sm">{{ tab === 'bought' ? "还没有买到的闲置，去首页看看。" : "还没有卖出记录。" }}</p><RouterLink to="/" class="btn btn-outline btn-sm">去逛闲置</RouterLink></div></div>
        <article v-for="r in (tab === 'bought' ? data.bought : data.sold)" :key="r.id" class="card bg-base-100 border border-base-300">
          <div class="card-body p-4 flex-row flex-wrap items-start justify-between gap-3">
            <div class="min-w-0 flex-1 space-y-1">
              <div class="flex flex-wrap items-center gap-2">
                <RouterLink v-if="r.item" :to="`/items/${r.item.id}`" class="font-semibold hover:text-primary">{{ r.item.title }}</RouterLink>
                <span class="badge badge-sm" :class="badgeClass(r.status)">{{ statusLabel(r.status) }}</span>
                <span class="badge badge-outline badge-sm">{{ tab === 'bought' ? '我买的' : '我卖的' }}</span>
              </div>
              <p class="text-xs text-base-content/50">{{ yuanShort(r.priceCents) }} · 自提点 {{ r.pickupPoint?.name || "—" }} · 发起于 {{ formatTime(r.createdAt) }}</p>
              <p class="text-xs text-base-content/65">{{ tab === 'bought' ? `卖家：${r.seller?.displayName || '同学'}` : `买家：${r.buyer?.displayName || '同学'}` }}{{ r.note ? ` · 备注：${r.note}` : "" }}</p>
              <div v-if="['confirmed', 'completed'].includes(r.status)" class="alert alert-success py-1.5 px-3 text-xs"><span>联系方式：{{ tab === 'bought' ? (r.seller?.contact || '卖家未填') : (r.buyer?.contact || '买家未填') }}</span></div>
              <p v-if="r.status === 'pending' && tab === 'bought'" class="text-xs text-base-content/50">等待卖家确认，确认后显示联系方式</p>
            </div>
            <div class="flex flex-wrap justify-end gap-1.5">
              <button v-if="tab === 'sold' && r.status === 'pending'" type="button" class="btn btn-primary btn-xs gap-1" :disabled="busy === `c-${r.id}`" @click="act(`/api/reservations/${r.id}/confirm`, {}, `c-${r.id}`)"><CheckCircle2 :size="13" aria-hidden="true" /> 确认预定</button>
              <button v-if="['pending', 'confirmed'].includes(r.status)" type="button" class="btn btn-outline btn-xs gap-1" :disabled="busy === `x-${r.id}`" @click="act(`/api/reservations/${r.id}/cancel`, {}, `x-${r.id}`)"><XCircle :size="13" aria-hidden="true" /> {{ tab === 'sold' ? '婉拒 / 取消' : '取消预定' }}</button>
              <button v-if="r.status === 'confirmed'" type="button" class="btn btn-primary btn-xs" :disabled="busy === `d-${r.id}`" @click="act(`/api/reservations/${r.id}/complete`, {}, `d-${r.id}`)">完成交易</button>
              <RouterLink v-if="r.item" :to="`/items/${r.item.id}`" class="btn btn-outline btn-xs">查看物品</RouterLink>
            </div>
          </div>
        </article>
      </section>
    </template>
  </div>
</template>
