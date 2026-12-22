<script setup lang="ts">
import { computed } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import { LogOut, PackagePlus, ShieldCheck, ShoppingBag, Store, UserRound } from "@lucide/vue";
import { api } from "../services/api";
import { notify, setUser, user } from "../stores/state";

const route = useRoute();
const router = useRouter();
const links = [
  { to: "/", label: "逛闲置" },
  { to: "/publish", label: "发布闲置" },
  { to: "/me", label: "我的拾集" },
  { to: "/operator", label: "运营台" },
];
const isActive = (to: string) => (to === "/" ? route.path === "/" || route.path.startsWith("/items/") : route.path === to);
const initial = computed(() => (user.value?.displayName || "拾").slice(0, 1));
async function logout() {
  try {
    await api.post("/api/auth/logout");
    setUser(null); notify("已退出登录");
    if (route.meta.requiresAuth || route.meta.requiresOperator) await router.push("/");
  } catch (e) { notify(e instanceof Error ? e.message : "退出失败", "error"); }
}
</script>

<template>
  <header class="navbar bg-base-100 border-b border-base-300 sticky top-0 z-40 min-h-16 px-4 lg:px-8">
    <div class="max-w-7xl mx-auto w-full flex items-center gap-2">
      <RouterLink to="/" class="flex items-center gap-2 shrink-0">
        <span class="bg-primary text-primary-content rounded-box p-2 flex items-center"><Store :size="20" aria-hidden="true" /></span>
        <span class="text-xl font-bold tracking-tight">拾集</span>
        <span class="badge badge-ghost badge-sm hidden sm:inline-flex">校园闲置</span>
      </RouterLink>
      <nav class="flex items-center gap-1 ml-2 overflow-x-auto" aria-label="主导航">
        <RouterLink v-for="l in links" :key="l.to" :to="l.to" class="btn btn-ghost btn-sm gap-1.5" :class="{ 'btn-active': isActive(l.to) }">
          <PackagePlus v-if="l.to === '/publish'" :size="15" aria-hidden="true" />
          <ShieldCheck v-else-if="l.to === '/operator'" :size="15" aria-hidden="true" />
          <ShoppingBag v-else-if="l.to === '/'" :size="15" aria-hidden="true" />
          <UserRound v-else :size="15" aria-hidden="true" />
          <span class="hidden sm:inline">{{ l.label }}</span>
          <span class="sm:hidden">{{ l.label.slice(0, 2) }}</span>
        </RouterLink>
      </nav>
      <div class="ml-auto flex items-center gap-2">
        <template v-if="user">
          <RouterLink to="/me" class="btn btn-ghost btn-sm gap-2 px-2">
            <div class="avatar placeholder"><div class="bg-primary text-primary-content rounded-full w-7"><span class="text-xs">{{ initial }}</span></div></div>
            <span class="hidden md:inline">{{ user.displayName }}</span>
          </RouterLink>
          <button type="button" class="btn btn-ghost btn-sm btn-square" aria-label="退出登录" @click="logout"><LogOut :size="16" aria-hidden="true" /></button>
        </template>
        <RouterLink v-else to="/login" class="btn btn-primary btn-sm gap-1.5"><UserRound :size="15" aria-hidden="true" /> 登录 / 注册</RouterLink>
      </div>
    </div>
  </header>
</template>
