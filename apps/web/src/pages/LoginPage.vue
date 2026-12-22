<script setup lang="ts">
import { onMounted, reactive, ref } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import { LogIn, UserPlus, UserRound } from "@lucide/vue";
import { api } from "../services/api";
import { meta, notify, setUser, user } from "../stores/state";
import type { User } from "../types";

const route = useRoute(); const router = useRouter();
const mode = ref<"login" | "register">("login"); const busy = ref(false); const error = ref("");
const loginForm = reactive({ username: "", password: "" });
const regForm = reactive({ username: "", displayName: "", contact: "", password: "" });
function fillDemo(role: "student" | "operator", silent = false) {
  mode.value = "login"; error.value = "";
  const acc = role === "operator" ? meta.value.demo.operator : meta.value.demo.student;
  loginForm.username = acc.username; loginForm.password = acc.password || meta.value.demo.password;
  if (!silent) notify(role === "operator" ? "已填入运营账号" : "已填入学生账号");
}
async function submitLogin() {
  if (busy.value) return; error.value = ""; busy.value = true;
  try {
    const data = await api.post<{ user: User }>("/api/auth/login", loginForm);
    setUser(data.user); notify(`欢迎回来，${data.user.displayName}`);
    const t = typeof route.query.redirect === "string" && route.query.redirect.startsWith("/") ? route.query.redirect : "";
    await router.push(t || (data.user.role === "operator" ? "/operator" : "/"));
  } catch (e) { error.value = e instanceof Error ? e.message : "登录失败"; } finally { busy.value = false; }
}
async function submitRegister() {
  if (busy.value) return; error.value = "";
  if (regForm.password.length < 6) { error.value = "密码至少 6 位"; return; }
  busy.value = true;
  try { const data = await api.post<{ user: User }>("/api/auth/register", regForm); setUser(data.user); notify("注册成功"); await router.push("/"); }
  catch (e) { error.value = e instanceof Error ? e.message : "注册失败"; } finally { busy.value = false; }
}
onMounted(() => { if (route.query.role === "operator") fillDemo("operator", true); });
</script>

<template>
  <div class="max-w-xl mx-auto space-y-5">
    <div class="text-center"><h1 class="text-2xl font-bold tracking-tight">登录拾集</h1><p class="text-sm text-base-content/55 mt-1">登录后可发布闲置、申请预定、管理求购。</p></div>
    <div v-if="user" class="card bg-base-100 border border-base-300"><div class="card-body items-center text-center gap-3">
      <div class="avatar placeholder"><div class="bg-primary text-primary-content rounded-full w-12"><span class="text-base">{{ user.displayName.slice(0, 1) }}</span></div></div>
      <p class="font-bold">你已登录为 {{ user.displayName }}</p>
      <div class="flex flex-wrap justify-center gap-2">
        <RouterLink to="/" class="btn btn-primary btn-sm">去逛闲置</RouterLink>
        <RouterLink to="/publish" class="btn btn-outline btn-sm">发布闲置</RouterLink>
        <RouterLink v-if="user.role === 'operator'" to="/operator" class="btn btn-outline btn-sm">进入运营台</RouterLink>
        <RouterLink v-else to="/me" class="btn btn-outline btn-sm">我的拾集</RouterLink>
      </div>
    </div></div>
    <template v-else>
      <div class="card bg-base-100 border border-base-300">
        <div class="card-body p-5 gap-3">
          <div class="flex items-center justify-between"><h2 class="font-bold">体验账号</h2><span class="text-xs text-base-content/50 font-num">密码 {{ meta.demo.password }}</span></div>
          <div class="grid gap-3 sm:grid-cols-2">
            <div class="card bg-base-200"><div class="card-body p-4 gap-2"><span class="badge badge-primary badge-sm self-start">学生端</span><p class="text-sm font-semibold">{{ meta.demo.student.displayName }} · <span class="font-normal font-num text-base-content/60">{{ meta.demo.student.username }}</span></p><button type="button" class="btn btn-primary btn-sm btn-block gap-1" @click="fillDemo('student')"><UserRound :size="14" aria-hidden="true" /> 一键填入学生账号</button></div></div>
            <div class="card bg-base-200"><div class="card-body p-4 gap-2"><span class="badge badge-neutral badge-sm self-start">运营端</span><p class="text-sm font-semibold">{{ meta.demo.operator.displayName }} · <span class="font-normal font-num text-base-content/60">{{ meta.demo.operator.username }}</span></p><button type="button" class="btn btn-outline btn-sm btn-block gap-1" @click="fillDemo('operator')"><UserRound :size="14" aria-hidden="true" /> 一键填入运营账号</button></div></div>
          </div>
        </div>
      </div>
      <div class="card bg-base-100 border border-base-300">
        <div class="card-body p-0">
          <div role="tablist" class="tabs tabs-box bg-base-200 m-3">
            <button type="button" role="tab" class="tab gap-1.5" :class="{ 'tab-active': mode === 'login' }" @click="mode = 'login'; error = ''"><LogIn :size="15" aria-hidden="true" /> 登录</button>
            <button type="button" role="tab" class="tab gap-1.5" :class="{ 'tab-active': mode === 'register' }" @click="mode = 'register'; error = ''"><UserPlus :size="15" aria-hidden="true" /> 注册</button>
          </div>
          <form v-if="mode === 'login'" class="space-y-4 p-5 pt-2" @submit.prevent="submitLogin">
            <label class="form-control w-full"><div class="label py-1"><span class="label-text font-medium">用户名</span></div><input v-model="loginForm.username" class="input input-bordered w-full" placeholder="如 linxi / fengen" autocomplete="username" required /></label>
            <label class="form-control w-full"><div class="label py-1"><span class="label-text font-medium">密码</span></div><input v-model="loginForm.password" type="password" class="input input-bordered w-full" placeholder="请输入密码" autocomplete="current-password" required /></label>
            <div v-if="error" role="alert" class="alert alert-error py-2 text-sm"><span>{{ error }}</span></div>
            <button type="submit" class="btn btn-primary btn-block" :disabled="busy"><span v-if="busy" class="loading loading-spinner loading-sm"></span>{{ busy ? "登录中…" : "登录" }}</button>
          </form>
          <form v-else class="space-y-4 p-5 pt-2" @submit.prevent="submitRegister">
            <label class="form-control w-full"><div class="label py-1"><span class="label-text font-medium">用户名</span></div><input v-model="regForm.username" class="input input-bordered w-full" placeholder="字母开头，3—20 位字母数字下划线" required /></label>
            <label class="form-control w-full"><div class="label py-1"><span class="label-text font-medium">昵称</span></div><input v-model="regForm.displayName" class="input input-bordered w-full" maxlength="20" placeholder="同学们怎么称呼你" required /></label>
            <label class="form-control w-full"><div class="label py-1"><span class="label-text font-medium">联系方式（选填）</span></div><input v-model="regForm.contact" class="input input-bordered w-full" maxlength="40" placeholder="如：微信 xxx" /></label>
            <label class="form-control w-full"><div class="label py-1"><span class="label-text font-medium">密码</span></div><input v-model="regForm.password" type="password" class="input input-bordered w-full" minlength="6" placeholder="至少 6 位" autocomplete="new-password" required /></label>
            <div v-if="error" role="alert" class="alert alert-error py-2 text-sm"><span>{{ error }}</span></div>
            <button type="submit" class="btn btn-primary btn-block" :disabled="busy"><span v-if="busy" class="loading loading-spinner loading-sm"></span>{{ busy ? "注册中…" : "注册" }}</button>
          </form>
        </div>
      </div>
      <p class="text-center text-xs"><RouterLink to="/" class="link link-hover text-base-content/60">先随便逛逛</RouterLink></p>
    </template>
  </div>
</template>
