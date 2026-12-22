<script setup lang="ts">
import { RouterView } from "vue-router";
import AppHeader from "./components/AppHeader.vue";
import { message, messageType } from "./stores/state";
</script>

<template>
  <div class="min-h-dvh flex flex-col">
    <a class="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50" href="#main">跳到主要内容</a>
    <AppHeader />
    <main id="main" class="flex-1 w-full max-w-7xl mx-auto px-4 lg:px-8 py-6">
      <RouterView v-slot="{ Component }">
        <Transition name="page" mode="out-in">
          <component :is="Component" />
        </Transition>
      </RouterView>
    </main>
    <footer class="footer footer-center p-6 text-xs text-base-content/50 gap-1">
      <p>拾集 · 校园闲置物品交易小程序</p>
      <p>发布只填必要信息 · 校内自提 · 不提前转账</p>
    </footer>
    <div v-if="message" class="toast toast-end z-50">
      <div class="alert shadow-lg" :class="messageType === 'error' ? 'alert-error' : 'alert-success'">
        <span>{{ message }}</span>
      </div>
    </div>
  </div>
</template>

<style>
.page-enter-active, .page-leave-active { transition: opacity 0.15s ease; }
.page-enter-from, .page-leave-to { opacity: 0; }
</style>
