<script setup>
import { ref, onMounted, onBeforeUnmount } from "vue"
import { useSessionStore } from "./stores/session"
import ConversationSidebar from "./components/chat/ConversationSidebar.vue"
import ChatMessage from "./views/chatMessage.vue"

const sessionStore = useSessionStore()

// Day25：是否移动端
const isMobile = ref(false)
// Day25：侧栏是否打开（移动端抽屉）
const sidebarOpen = ref(true)

const handleResize = () => {
  isMobile.value = window.innerWidth <= 768
  // 桌面端默认展开，移动端默认收起
  sidebarOpen.value = !isMobile.value
}

const openSidebar = () => {
  sidebarOpen.value = true
}

const closeSidebar = () => {
  if (isMobile.value) {
    sidebarOpen.value = false
  }
}

const handleHistorySelect = (conversation) => {
  sessionStore.setCurrent(conversation)
  // 移动端点完会话后自动收起侧栏
  closeSidebar()
}

onMounted(() => {
  handleResize()
  window.addEventListener("resize", handleResize)
})

onBeforeUnmount(() => {
  window.removeEventListener("resize", handleResize)
})
</script>
<template>
  <div class="layout-root">
    <!-- 移动端：打开侧栏按钮 -->
    <button
      v-if="isMobile && !sidebarOpen"
      class="mobile-menu-btn"
      @click="openSidebar"
    >
      会话
    </button>

    <!-- 移动端遮罩：点击关闭侧栏 -->
    <div
      v-if="isMobile && sidebarOpen"
      class="mobile-overlay"
      @click="closeSidebar"
    ></div>

    <aside class="left-panel" :class="{ open: sidebarOpen, mobile: isMobile }">
      <ConversationSidebar @callR="handleHistorySelect" />
    </aside>

    <section class="right-panel">
      <ChatMessage />
    </section>
  </div>
</template>
<style scoped>
.layout-root {
  height: 100vh;
  display: flex;
  background: var(--app-bg);
}

.left-panel {
  width: 360px;
  min-width: 300px;
  max-width: 420px;
  height: 100%;
}

.right-panel {
  flex: 1;
  min-width: 0;
  height: 100%;
}

/* 移动端菜单按钮（默认隐藏） */
.mobile-menu-btn {
  display: none;
}

/* 遮罩（默认隐藏） */
.mobile-overlay {
  display: none;
}

@media (max-width: 1024px) {
  .left-panel {
    width: 300px;
    min-width: 260px;
  }
}

@media (max-width: 768px) {
  .mobile-menu-btn {
    display: block;
    position: fixed;
    top: 12px;
    left: 12px;
    z-index: 1200;
    border: 1px solid var(--border-color);
    background: var(--panel-bg);
    color: var(--text-color);
    border-radius: 8px;
    padding: 6px 10px;
    cursor: pointer;
  }

  .mobile-overlay {
    display: block;
    position: fixed;
    inset: 0;
    background: rgba(2, 6, 23, 0.45);
    z-index: 1100;
  }

  .left-panel.mobile {
    position: fixed;
    left: 0;
    top: 0;
    bottom: 0;
    width: min(82vw, 320px);
    min-width: unset;
    max-width: unset;
    z-index: 1201;
    transform: translateX(-100%);
    transition: transform 0.25s ease;
  }

  .left-panel.mobile.open {
    transform: translateX(0);
  }

  .right-panel {
    width: 100%;
  }
}
</style>