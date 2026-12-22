<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import { ArrowLeft, Bike, BookOpen, CheckCircle2, Clock3, Headphones, Lamp, MapPin, Package, ShieldCheck, Shirt, UserRound } from "@lucide/vue";
import { api } from "../services/api";
import { formatTime, notify, statusLabel, user, yuanShort } from "../stores/state";
import type { Item, PickupPoint, Reservation } from "../types";

const route = useRoute(); const router = useRouter();
const item = ref<Item | null>(null); const points = ref<PickupPoint[]>([]);
const loading = ref(true); const error = ref(""); const busy = ref("");
const form = reactive({ pickupPointId: 0, note: "" });
const icons: Record<string, any> = { "数码电子": Headphones, "生活日用": Lamp, "运动户外": Bike, "服饰箱包": Shirt, "图书资料": BookOpen, "其他": Package };
const iconFor = (c: string) => icons[c] || Package;
const reservation = computed<Reservation | null>(() => item.value?.myReservation || null);
const canReserve = computed(() => item.value?.status === "available" && user.value?.role === "student");
const reserveBlockedByRole = computed(() => item.value?.status === "available" && user.value?.role === "operator");
const isSeller = computed(() => reservation.value?.myRole === "seller");
function badgeClass(status: string) {
  if (status === "available" || status === "open" || status === "completed") return "badge-success";
  if (["pending", "reserved", "confirmed"].includes(status)) return "badge-warning";
  if (status === "sold") return "badge-neutral";
  return "badge-ghost";
}
async function load() {
  loading.value = true; error.value = "";
  try {
    item.value = await api.get<Item>(`/api/items/${route.params.id}`);
    if (user.value?.role === "student") {
      points.value = (await api.get<{ pickupPoints: PickupPoint[] }>("/api/pickup-points")).pickupPoints;
      if (!form.pickupPointId) form.pickupPointId = item.value.pickupPointId || points.value[0]?.id || 0;
    }
  } catch (e) { error.value = e instanceof Error ? e.message : "加载失败"; } finally { loading.value = false; }
}
async function act(path: string, body?: unknown, key = "act") {
  if (busy.value) return; busy.value = key;
  try { const res = await api.post<{ notice?: string }>(path, body); notify(res.notice || "操作成功"); await load(); }
  catch (e) { notify(e instanceof Error ? e.message : "操作失败", "error"); } finally { busy.value = ""; }
}
function reserve() {
  if (!item.value) return;
  if (!form.pickupPointId) { notify("请选择自提点", "error"); return; }
  void act("/api/reservations", { itemId: item.value.id, pickupPointId: form.pickupPointId, note: form.note }, "reserve");
}
function goLogin() { void router.push({ path: "/login", query: { redirect: route.fullPath } }); }
watch(() => route.params.id, () => { form.pickupPointId = 0; form.note = ""; void load(); });
onMounted(() => { void load(); });
</script>

<template>
  <div class="space-y-4">
    <RouterLink to="/" class="btn btn-ghost btn-sm -ml-2 gap-1"><ArrowLeft :size="15" aria-hidden="true" /> 返回逛闲置</RouterLink>
    <div v-if="loading && !item" class="card bg-base-100 border border-base-300"><div class="card-body items-center py-16 text-base-content/50"><span class="loading loading-spinner loading-md"></span><p class="text-sm">正在打开这件闲置…</p></div></div>
    <div v-else-if="error || !item" class="card bg-base-100 border border-base-300"><div class="card-body items-center py-12 gap-3"><p class="text-sm">{{ error || "这件闲置不存在" }}</p><RouterLink to="/" class="btn btn-outline btn-sm">回到首页</RouterLink></div></div>
    <div v-else class="grid gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(300px,0.8fr)] items-start">
      <section class="card bg-base-100 border border-base-300 overflow-hidden">
        <figure class="relative h-56 lg:h-64 bg-base-200 flex items-center justify-center">
          <component :is="iconFor(item.category)" :size="92" :stroke-width="1.2" class="text-base-content/20" aria-hidden="true" />
          <span class="badge badge-neutral absolute right-4 top-4">{{ item.condition }}</span>
          <span class="badge badge-outline absolute left-4 top-4 bg-base-100">{{ item.category }}</span>
        </figure>
        <div class="card-body p-6">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <h1 class="text-2xl font-bold tracking-tight">{{ item.title }}</h1>
            <span class="badge badge-lg" :class="badgeClass(item.status)">{{ statusLabel(item.status) }}</span>
          </div>
          <div class="flex items-baseline gap-3 mt-1"><span class="text-3xl font-bold font-num">{{ yuanShort(item.priceCents) }}</span><span v-if="item.originalPriceCents" class="text-sm line-through text-base-content/40 font-num">原价 {{ yuanShort(item.originalPriceCents) }}</span></div>
          <p class="text-sm leading-relaxed text-base-content/70 mt-2">{{ item.description || "卖家没有填写更多说明，预定后可以在自提点当面确认。" }}</p>
          <div class="divider my-4"></div>
          <dl class="space-y-3 text-sm">
            <div class="flex gap-3"><dt class="w-24 shrink-0 text-base-content/50 flex items-center gap-1.5"><MapPin :size="15" aria-hidden="true" /> 自提点</dt><dd class="font-medium">{{ item.pickupPoint?.name || "校内自提" }}<span class="block text-xs font-normal text-base-content/50 mt-0.5">{{ item.pickupPoint?.location }} · {{ item.pickupPoint?.hours }}</span></dd></div>
            <div class="flex gap-3"><dt class="w-24 shrink-0 text-base-content/50 flex items-center gap-1.5"><Clock3 :size="15" aria-hidden="true" /> 发布时间</dt><dd class="font-medium">{{ formatTime(item.createdAt) }}</dd></div>
            <div class="flex gap-3"><dt class="w-24 shrink-0 text-base-content/50 flex items-center gap-1.5"><UserRound :size="15" aria-hidden="true" /> 卖家</dt><dd class="font-medium">{{ item.seller?.displayName || "同学" }}<span v-if="item.seller?.contact" class="block text-xs font-normal text-base-content/50 mt-0.5">联系方式：{{ item.seller.contact }}</span></dd></div>
          </dl>
        </div>
      </section>

      <aside class="card bg-base-100 border border-base-300 sticky top-20">
        <div class="card-body p-5">
          <template v-if="reservation">
            <div class="flex items-center gap-2"><h2 class="card-title text-lg">我的预定</h2><span class="badge badge-sm" :class="badgeClass(reservation.status)">{{ statusLabel(reservation.status) }}</span></div>
            <p class="text-sm text-base-content/65 bg-base-200 rounded-box px-3 py-2">{{ reservation.note || "没有备注，请按自提点时间见面。" }}</p>
            <div v-if="['confirmed', 'completed'].includes(reservation.status)" class="alert alert-success text-sm block space-y-1.5">
              <p><b>卖家</b> {{ reservation.seller?.displayName }} · {{ reservation.seller?.contact || "未填联系方式" }}</p>
              <p><b>买家</b> {{ reservation.buyer?.displayName }} · {{ reservation.buyer?.contact || "未填联系方式" }}</p>
              <p class="text-xs opacity-70">约定自提点：{{ reservation.pickupPoint?.name }}（{{ reservation.pickupPoint?.location }}）</p>
            </div>
            <p v-else class="text-xs text-base-content/55 flex items-start gap-1.5 leading-relaxed"><ShieldCheck :size="15" class="shrink-0 mt-0.5" aria-hidden="true" /> {{ isSeller ? "确认后双方可以看到联系方式，并约定自提。" : "等待卖家确认，确认后显示联系方式。" }}</p>
            <div class="flex flex-col gap-2 mt-1">
              <button v-if="isSeller && reservation.status === 'pending'" type="button" class="btn btn-primary btn-block gap-1.5" :disabled="busy === 'confirm'" @click="act(`/api/reservations/${reservation.id}/confirm`, {}, 'confirm')"><CheckCircle2 :size="16" aria-hidden="true" /> 确认预定</button>
              <button v-if="['pending', 'confirmed'].includes(reservation.status)" type="button" class="btn btn-outline btn-block" :disabled="busy === 'cancel'" @click="act(`/api/reservations/${reservation.id}/cancel`, {}, 'cancel')">{{ isSeller ? "婉拒 / 取消" : "取消预定" }}</button>
              <button v-if="reservation.status === 'confirmed'" type="button" class="btn btn-primary btn-block" :disabled="busy === 'complete'" @click="act(`/api/reservations/${reservation.id}/complete`, {}, 'complete')">确认完成交易</button>
            </div>
            <p class="text-xs text-base-content/50 mt-1">{{ reservation.status === "completed" ? "交易已完成，这件闲置已标记为已售出。" : reservation.status === "cancelled" ? "这次预定已取消，闲置已重新上架。" : isSeller ? "同学正在等你确认，确认后请约定自提时间。" : "已向卖家发出预定，请留意卖家确认。" }}</p>
          </template>

          <template v-else-if="canReserve">
            <h2 class="card-title text-lg">我想要这件</h2>
            <p class="text-sm text-base-content/60 leading-relaxed">先发预定，卖家确认后会在自提点见面，确认前不显示联系方式。</p>
            <label class="form-control w-full"><div class="label py-1"><span class="label-text text-sm font-medium">自提点</span></div><select v-model.number="form.pickupPointId" class="select select-bordered w-full"><option v-for="p in points" :key="p.id" :value="p.id">{{ p.name }}（{{ p.hours }}）</option></select></label>
            <label class="form-control w-full"><div class="label py-1"><span class="label-text text-sm font-medium">给卖家留句话（选填）</span></div><textarea v-model="form.note" class="textarea textarea-bordered w-full" rows="2" maxlength="80" placeholder="如：周三下午在图书馆东门自提"></textarea></label>
            <button type="button" class="btn btn-primary btn-block" :disabled="busy === 'reserve'" @click="reserve"><span v-if="busy === 'reserve'" class="loading loading-spinner loading-sm"></span>{{ busy === "reserve" ? "提交中…" : "申请预定" }}</button>
          </template>

          <template v-else-if="reserveBlockedByRole">
            <h2 class="card-title text-lg">运营账号只处理审核</h2>
            <p class="text-sm text-base-content/60 leading-relaxed">运营账号不参与闲置预定，请使用学生账号体验「申请预定—确认—完成」流程。</p>
          </template>

          <template v-else-if="!user">
            <h2 class="card-title text-lg">登录后申请预定</h2>
            <p class="text-sm text-base-content/60 leading-relaxed">这件闲置还在售。登录学生账号即可申请预定，卖家确认后显示自提联系方式。</p>
            <button type="button" class="btn btn-primary btn-block" @click="goLogin">去登录 / 注册</button>
          </template>

          <template v-else>
            <h2 class="card-title text-lg">{{ item.status === "reserved" ? "已被其他同学预定" : item.status === "sold" ? "这件闲置已售出" : "这件闲置已下架" }}</h2>
            <p class="text-sm text-base-content/60 leading-relaxed">{{ item.status === "reserved" ? "如果对方取消，物品会重新回到在售列表；你也可以先看看其他闲置。" : "可以回首页看看其他在售闲置，或发一条求购。" }}</p>
            <RouterLink to="/" class="btn btn-outline btn-block">去看其他闲置</RouterLink>
          </template>
        </div>
      </aside>
    </div>
  </div>
</template>
