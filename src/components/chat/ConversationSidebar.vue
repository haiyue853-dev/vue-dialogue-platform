<template>
  <!-- 左侧 -->
   <aside class="sidebar-wrap">
    <header class="sidebar-header">
      <h2>
        vue-llm-mine
      </h2>
      <p>左边会话栏</p>

    </header>
    <section class="sidebar-actions">
      <el-button type="primary" class="w-full" @click="handleNewChat">
        新建对话
      </el-button>
      <el-input placeholder="搜索会话(标题/预览)"
        v-model="searchKeyword"
        clearable
        />
      
        <el-button class="w-full" @click="emitDemoSelect">
           演练：选择会话
        </el-button>
        <el-button class="w-full" @click="themeStore.toggleTheme()">
          切换主题：当前 {{ themeStore.theme }}
        </el-button>
    </section>
    <!--
      真实会话列表
      不再写死“实例会话/产品需求讨论”
    -->
    <section class="sidebar-list">
      <div
      v-for="item in displayList"
      :key="item.name"
      class="session-item"
      :class="{ active: item.name === sessionStore.curname }"
      @click="handleSelectSession(item.name)"
      >
      <div class="session-top">
        <span class="session-title">{{ item.name }}</span>
        <span class="session-time">{{ formatTime(item.updatedAt) }}</span>
      </div>
      <p class="session-preview">{{ item.preview }}</p>
      </div>

    </section>
   </aside>

  
</template>

<script setup>
import { computed, ref } from "vue"
import { useThemeStore } from "../../stores/theme"
import { useSessionStore } from "../../stores/session"

const emit = defineEmits(["callR"])
const themeStore = useThemeStore()
const sessionStore = useSessionStore()
const searchKeyword = ref("")
/**
 * 点击“演练按钮”时：
 * 如果示例会话不存在，就先创建
 * 再通知父组件切换右侧
 */
const emitDemoSelect = () => {
  sessionStore.setCurrent("示例会话")
  emit("callR", "示例会话")
  }
 

const handleNewChat=()=>{
  const name = sessionStore.newChat()
  emit("callR", name)

}
/**
 * 点击某个已有会话
 * 通知父组件切换右侧
 */
 const handleSelectSession = (name) => {
  emit("callR", name)
}
// Day8 核心：搜索 + 排序
const displayList = computed(() => {
  const keyword = searchKeyword.value.trim().toLowerCase();
  return sessionStore.sessionList
    .filter((item) => {
      if (!keyword) return true
      return (
        item.name.toLowerCase().includes(keyword) ||
        item.preview.toLowerCase().includes(keyword)
      )
    })
    .sort((a, b) => b.updatedAt - a.updatedAt)
});
const formatTime = (ts) => {
  if (!ts) return "--:--"
  const d = new Date(ts)
  const hh = String(d.getHours()).padStart(2, "0")
  const mm = String(d.getMinutes()).padStart(2, "0")
  return `${hh}:${mm}`
}

</script>

<style scoped>
.sidebar-wrap {
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 16px;
  background: var(--sidebar-bg);
  color: var(--text-color);
  border-right: 1px solid var(--border-color);
  box-sizing: border-box;
}

.sidebar-header h2 {
  margin: 0;
  font-size: 18px;
}
/* 副标题样式 */
.sidebar-header p {
  margin: 6px 0 0;
  color: var(--sub-text-color);
  font-size: 13px;
}
.sidebar-actions {
  display: flex;
  flex-direction: column;
  gap: 10px;

}
.sidebar-actions :deep(.el-button + .el-button) {
  margin-left: 0;
}

/* 通用全宽类名 */
.w-full {
  width: 100%;
}
/* 会话列表区域 */
.sidebar-list {
  margin-top: 6px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  overflow-y: auto;
}


.session-item {
  padding: 10px 12px;
  border-radius: 8px;
  background: var(--item-bg);
  border: 1px solid transparent;
  cursor: pointer;
}
.session-item.active {
  background: var(--item-active-bg);
  border-color: var(--border-color);
}
.session-top {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}
.session-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-color);
}
.session-time {
  font-size: 12px;
  color: var(--sub-text-color);
}
.session-preview {
  margin: 6px 0 0;
  font-size: 12px;
  color: var(--sub-text-color);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}


</style>
