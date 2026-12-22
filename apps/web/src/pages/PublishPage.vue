<script setup lang="ts">
import { onMounted, reactive, ref } from "vue";
import { useRouter } from "vue-router";
import { ImagePlus, PackagePlus, ShieldCheck } from "@lucide/vue";
import { api } from "../services/api";
import { meta, notify } from "../stores/state";
import type { Item, PickupPoint } from "../types";

const router = useRouter();
const points = ref<PickupPoint[]>([]); const busy = ref(false); const error = ref("");
const form = reactive({ title: "", category: "", condition: "", price: "", originalPrice: "", description: "", pickupPointId: 0 });
onMounted(async () => {
  try {
    points.value = (await api.get<{ pickupPoints: PickupPoint[] }>("/api/pickup-points")).pickupPoints;
    if (points.value.length) form.pickupPointId = points.value[0].id;
    if (!form.category) form.category = meta.value.categories[0] || "生活日用";
    if (!form.condition) form.condition = meta.value.conditions[0] || "几乎全新";
  } catch (e) { notify(e instanceof Error ? e.message : "加载自提点失败", "error"); }
});
async function submit() {
  if (busy.value) return; error.value = "";
  const price = Number(form.price), orig = form.originalPrice ? Number(form.originalPrice) : 0;
  if (!form.title.trim() || form.title.trim().length < 2) { error.value = "请填写物品名称（至少 2 个字）"; return; }
  if (!Number.isFinite(price) || price <= 0) { error.value = "请填写正确的价格"; return; }
  if (!form.pickupPointId) { error.value = "请选择自提点"; return; }
  busy.value = true;
  try {
    const item = await api.post<Item>("/api/items", {
      title: form.title.trim(), category: form.category, condition: form.condition,
      priceCents: Math.round(price * 100), originalPriceCents: orig > 0 ? Math.round(orig * 100) : 0,
      description: form.description.trim(), pickupPointId: form.pickupPointId,
    });
    notify("发布成功，已经出现在在售闲置里"); await router.push(`/items/${item.id}`);
  } catch (e) { error.value = e instanceof Error ? e.message : "发布失败"; } finally { busy.value = false; }
}
</script>

<template>
  <div class="max-w-5xl mx-auto space-y-4">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div><span class="badge badge-outline mb-2">发布闲置</span><h1 class="text-2xl font-bold tracking-tight">把闲置挂出来，等同学来接走</h1><p class="text-sm text-base-content/60 mt-1">发布免费，写清成色和自提点更容易成交。</p></div>
    </div>
    <div class="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(250px,0.7fr)] items-start">
      <section class="card bg-base-100 border border-base-300">
        <div class="card-body p-6 gap-4">
          <div class="grid gap-3">
            <label class="form-control w-full"><div class="label py-1"><span class="label-text font-medium">物品名称 <span class="text-error">*</span></span></div><input v-model="form.title" class="input input-bordered w-full" maxlength="60" placeholder="如：宿舍护眼台灯 / 头戴蓝牙耳机" required /></label>
            <div class="grid gap-3 sm:grid-cols-2">
              <label class="form-control w-full"><div class="label py-1"><span class="label-text font-medium">分类 <span class="text-error">*</span></span></div><select v-model="form.category" class="select select-bordered w-full"><option v-for="c in meta.categories" :key="c">{{ c }}</option></select></label>
              <label class="form-control w-full"><div class="label py-1"><span class="label-text font-medium">成色 <span class="text-error">*</span></span></div><select v-model="form.condition" class="select select-bordered w-full"><option v-for="c in meta.conditions" :key="c">{{ c }}</option></select></label>
            </div>
            <div class="grid gap-3 sm:grid-cols-2">
              <label class="form-control w-full"><div class="label py-1"><span class="label-text font-medium">转让价（元） <span class="text-error">*</span></span></div><input v-model="form.price" class="input input-bordered w-full font-num" type="number" min="1" max="9999" step="0.01" placeholder="39" required /></label>
              <label class="form-control w-full"><div class="label py-1"><span class="label-text font-medium">原价（元，选填）</span></div><input v-model="form.originalPrice" class="input input-bordered w-full font-num" type="number" min="0" max="99999" step="0.01" placeholder="89" /></label>
            </div>
            <label class="form-control w-full"><div class="label py-1"><span class="label-text font-medium">自提点 <span class="text-error">*</span></span></div><select v-model.number="form.pickupPointId" class="select select-bordered w-full"><option v-for="p in points" :key="p.id" :value="p.id">{{ p.name }}（{{ p.hours }}）</option></select></label>
            <label class="form-control w-full"><div class="label py-1"><span class="label-text font-medium">补充说明（选填）</span></div><textarea v-model="form.description" class="textarea textarea-bordered w-full" rows="4" maxlength="240" placeholder="使用多久、有没有划痕、配件是否齐全、希望什么时候自提"></textarea></label>
          </div>
          <div v-if="error" role="alert" class="alert alert-error py-2 text-sm"><span>{{ error }}</span></div>
          <button type="button" class="btn btn-primary btn-block gap-2" :disabled="busy" @click="submit">
            <span v-if="busy" class="loading loading-spinner loading-sm"></span><PackagePlus v-else :size="18" aria-hidden="true" /> {{ busy ? "发布中…" : "发布到拾集" }}
          </button>
        </div>
      </section>
      <aside class="space-y-4">
        <div role="alert" class="alert alert-info items-start text-sm"><ShieldCheck :size="18" class="shrink-0 mt-0.5" aria-hidden="true" /><div><div class="font-semibold">发布小提示</div><ul class="mt-1 list-disc pl-4 space-y-1 text-xs leading-relaxed opacity-85"><li>写清成色和使用痕迹，同学更容易下决定。</li><li>只在校内自提点见面，不提前转账、不扫陌生码。</li><li>不要发布违禁品、盗版资料、代写代考等信息。</li><li>发布后可在「我的拾集」查看预定并随时下架。</li></ul></div></div>
        <div class="card bg-base-100 border border-base-300"><div class="card-body p-5"><h2 class="font-bold flex items-center gap-2"><ImagePlus :size="17" aria-hidden="true" /> 价格怎么定？</h2><p class="text-xs leading-relaxed text-base-content/60">按「还能不能用」而不是「原价多少」来定：九成新的小家电一般是原价 4—6 折；资料类看笔记完整度；原价只作参考。</p></div></div>
      </aside>
    </div>
  </div>
</template>
