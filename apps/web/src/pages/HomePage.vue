<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { RouterLink } from "vue-router";
import { ArrowRight, Bike, BookOpen, Headphones, Lamp, MapPin, Package, Search, Shirt, Sparkles } from "@lucide/vue";
import { api } from "../services/api";
import { meta, stats, yuanShort } from "../stores/state";
import type { Item, Want } from "../types";

const items = ref<Item[]>([]); const wants = ref<Want[]>([]);
const loading = ref(true); const error = ref("");
const q = ref(""); const category = ref(""); const condition = ref(""); const sort = ref("new");
const categories = computed(() => meta.value.categories.length ? meta.value.categories : ["数码电子", "生活日用", "运动户外", "服饰箱包", "图书资料", "其他"]);
const catCount = (name: string) => stats.value?.categories.find((c) => c.name === name)?.count ?? 0;
const icons: Record<string, any> = { "数码电子": Headphones, "生活日用": Lamp, "运动户外": Bike, "服饰箱包": Shirt, "图书资料": BookOpen, "其他": Package };
const iconFor = (c: string) => icons[c] || Package;
async function loadItems() {
  loading.value = true; error.value = "";
  try {
    const p = new URLSearchParams();
    if (q.value.trim()) p.set("q", q.value.trim());
    if (category.value) p.set("category", category.value);
    if (condition.value) p.set("condition", condition.value);
    p.set("sort", sort.value);
    items.value = (await api.get<{ items: Item[]; total: number }>(`/api/items?${p.toString()}`)).items;
  } catch (e) { error.value = e instanceof Error ? e.message : "加载失败"; } finally { loading.value = false; }
}
async function loadWants() { try { wants.value = (await api.get<{ wants: Want[] }>("/api/wants")).wants; } catch {} }
function pickCategory(c: string) { category.value = category.value === c ? "" : c; void loadItems(); }
onMounted(() => { void loadItems(); void loadWants(); });
</script>

<template>
  <div class="space-y-6">
    <section class="card bg-base-100 border border-base-300 shadow-sm">
      <div class="card-body gap-5 p-6 lg:p-8">
        <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div class="max-w-2xl">
            <span class="badge badge-outline mb-3">校园闲置 · 同校自提</span>
            <h1 class="text-3xl lg:text-4xl font-bold tracking-tight">把闲置，交给下一位同学</h1>
            <p class="mt-2 text-sm lg:text-base text-base-content/60 leading-relaxed">搬宿舍带不走的台灯、只用过两次的耳机、多出来的教材和运动装备——发到拾集，让同校同学来接走。</p>
          </div>
          <div class="stats stats-horizontal bg-base-200 rounded-box border border-base-300 shrink-0">
            <div class="stat py-3 px-4"><div class="stat-title text-xs">在售闲置</div><div class="stat-value text-xl font-num">{{ stats?.availableItems ?? 0 }}</div></div>
            <div class="stat py-3 px-4"><div class="stat-title text-xs">求购</div><div class="stat-value text-xl font-num">{{ stats?.openWants ?? 0 }}</div></div>
            <div class="stat py-3 px-4"><div class="stat-title text-xs">自提点</div><div class="stat-value text-xl font-num">{{ stats?.pickupPoints ?? 0 }}</div></div>
          </div>
        </div>
        <div class="flex flex-col sm:flex-row gap-3">
          <label class="join flex-1 max-w-2xl">
            <span class="join-item btn btn-ghost btn-sm btn-square pointer-events-none"><Search :size="17" aria-hidden="true" /></span>
            <input v-model="q" type="search" class="input input-bordered join-item flex-1" placeholder="搜闲置：耳机、自行车、台灯、四级真题…" @keyup.enter="loadItems" />
            <button type="button" class="btn btn-primary join-item" @click="loadItems">搜索</button>
          </label>
          <RouterLink to="/publish" class="btn btn-outline gap-1.5"><Sparkles :size="16" aria-hidden="true" /> 发布闲置</RouterLink>
        </div>
      </div>
    </section>

    <div class="flex flex-wrap gap-2" aria-label="闲置分类">
      <button type="button" class="btn btn-sm" :class="category ? 'btn-outline' : 'btn-primary'" @click="pickCategory('')">全部</button>
      <button v-for="c in categories" :key="c" type="button" class="btn btn-sm gap-1.5" :class="category === c ? 'btn-primary' : 'btn-outline'" @click="pickCategory(c)">
        <component :is="iconFor(c)" :size="14" aria-hidden="true" /> {{ c }} <span class="badge badge-sm badge-ghost font-num">{{ catCount(c) }}</span>
      </button>
    </div>

    <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px] items-start">
      <section class="min-w-0">
        <div class="flex flex-wrap items-end justify-between gap-3 mb-3">
          <div><h2 class="text-xl font-bold">{{ category || "全部在售闲置" }}</h2><p class="text-xs text-base-content/50 mt-1">{{ loading ? "正在加载…" : `共 ${items.length} 件可预定` }}</p></div>
          <div class="flex gap-2">
            <select v-model="condition" class="select select-bordered select-sm" aria-label="成色筛选" @change="loadItems"><option value="">全部成色</option><option v-for="c in meta.conditions" :key="c">{{ c }}</option></select>
            <select v-model="sort" class="select select-bordered select-sm" aria-label="排序" @change="loadItems"><option value="new">最新发布</option><option value="priceAsc">价格从低到高</option><option value="priceDesc">价格从高到低</option></select>
          </div>
        </div>
        <div v-if="error" class="alert alert-error"><span>{{ error }}</span><button type="button" class="btn btn-sm" @click="loadItems">重试</button></div>
        <div v-else-if="!loading && items.length === 0" class="card bg-base-100 border border-dashed border-base-300"><div class="card-body items-center text-center py-12"><p class="text-base-content/60">没有找到匹配的闲置，换个关键词，或者发一条求购。</p><RouterLink to="/publish" class="btn btn-primary btn-sm mt-2">发布闲置</RouterLink></div></div>
        <div v-else class="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          <RouterLink v-for="it in items" :key="it.id" :to="`/items/${it.id}`" class="card bg-base-100 border border-base-300 hover:shadow-md hover:-translate-y-0.5 transition-all">
            <figure class="relative h-36 bg-base-200 flex items-center justify-center">
              <component :is="iconFor(it.category)" :size="48" :stroke-width="1.5" class="text-base-content/25" aria-hidden="true" />
              <span class="badge badge-neutral badge-sm absolute right-3 top-3">{{ it.condition }}</span>
              <span class="badge badge-ghost badge-xs absolute left-3 top-3">{{ it.category }}</span>
            </figure>
            <div class="card-body p-4 gap-2">
              <h3 class="font-semibold leading-snug line-clamp-2">{{ it.title }}</h3>
              <p class="text-xs text-base-content/55 line-clamp-2 leading-relaxed">{{ it.description || "卖家没有填写更多说明，可以点进去问问。" }}</p>
              <div class="flex items-baseline gap-2 mt-1"><span class="text-xl font-bold font-num">{{ yuanShort(it.priceCents) }}</span><span v-if="it.originalPriceCents" class="text-xs line-through text-base-content/40 font-num">{{ yuanShort(it.originalPriceCents) }}</span></div>
              <div class="flex items-center justify-between text-xs text-base-content/50 pt-2 border-t border-base-200 mt-1">
                <span class="inline-flex items-center gap-1 truncate"><MapPin :size="12" aria-hidden="true" /> {{ it.pickupPoint?.name || "校内自提" }}</span>
                <span class="truncate">{{ it.seller?.displayName || "同学" }}</span>
              </div>
            </div>
          </RouterLink>
        </div>
      </section>

      <aside class="space-y-4">
        <section class="card bg-base-100 border border-base-300">
          <div class="card-body p-5">
            <div class="flex items-center justify-between"><h2 class="font-bold">求购墙</h2><span class="badge badge-ghost badge-sm">{{ wants.length }} 条</span></div>
            <ul v-if="wants.length" class="divide-y divide-base-200">
              <li v-for="w in wants" :key="w.id" class="py-3 first:pt-1 last:pb-0">
                <div class="flex items-start justify-between gap-2"><span class="font-semibold text-sm">{{ w.title }}</span><span class="text-xs font-bold font-num text-primary whitespace-nowrap">{{ yuanShort(w.maxPriceCents) }}</span></div>
                <p class="text-xs text-base-content/55 mt-1 leading-relaxed">{{ w.category }} · {{ w.user?.displayName || "同学" }} · {{ w.note || "价格可商量" }}</p>
              </li>
            </ul>
            <p v-else class="text-xs text-base-content/50">求购墙暂时空着，发布闲置让同学来问你。</p>
          </div>
        </section>
        <section class="card bg-base-100 border border-base-300">
          <div class="card-body p-5">
            <h2 class="font-bold">有闲置？3 分钟挂出来</h2>
            <p class="text-xs text-base-content/60 leading-relaxed">写清成色、自提点和补充说明，同校同学就能看到。发布完全免费。</p>
            <RouterLink to="/publish" class="btn btn-primary btn-sm gap-1 mt-2">发布一件闲置 <ArrowRight :size="14" aria-hidden="true" /></RouterLink>
          </div>
        </section>
      </aside>
    </div>
  </div>
</template>
