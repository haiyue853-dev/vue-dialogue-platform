<template>
  <!-- 左侧 -->
   <aside class="sidebar-wrap">
    <header class="sidebar-header">
      <h2>
        vue-llm-mine
      </h2>

    </header>
    <section class="sidebar-actions">
      <el-button type="primary" class="w-full" @click="handleNewChat">
        新建对话 
      </el-button>
      <el-button class="w-full" type="danger" plain @click="handleClearAllSessions">
         清空全部会话
      </el-button>
      <el-input 
        class="session-search"
        placeholder="搜索会话"
        v-model="searchKeyword"
        clearable
        />
    
        <el-button class="w-full" @click="themeStore.toggleTheme()">
          切换主题：当前 {{ themeStore.theme }}
        </el-button>
    </section>
    <!--
      真实会话列表
      不再写死“实例会话/产品需求讨论”
    -->
    <section class="sidebar-list">
      <template v-if="displayList.length">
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
        <div class="session-actions">
      <el-button text size="small" @click.stop="handleRenameSession(item.name)">
      重命名
      </el-button>
        <el-button text size="small" type="danger" @click.stop="handleDeleteSession(item.name)">
      删除
        </el-button>
        </div>
      </div>
    </template>
    <div v-else class="list-empty">
    {{ searchKeyword.trim() ? "没有匹配的会话" : "暂无会话" }}
    </div>

    </section>
   </aside>

  
</template>

<script setup>
import { computed, ref } from "vue"
import { ElMessage, ElMessageBox } from "element-plus"
import { useThemeStore } from "../../stores/theme"
import { useSessionStore } from "../../stores/session"

const themeStore = useThemeStore()
const sessionStore = useSessionStore()
const searchKeyword = ref("")

// Day22 新增：统一切换当前会话
const syncCurrentConversation = () => {
  sessionStore.setCurrent(sessionStore.curname)
}
const handleNewChat=()=>{
  sessionStore.newChat()
}


// Day22 新增：重命名会话
const handleRenameSession = async (name) => {
  try {
    const { value } = await ElMessageBox.prompt("请输入新的会话名称", "重命名会话", {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      inputValue: name,
      inputValidator: (inputValue) => {
        if (!inputValue || !inputValue.trim()) {
          return "会话名不能为空"
        }
        return true
      },
    })

    const result = sessionStore.renameSession(name, value)

    if (!result.ok) {
      ElMessage.error(result.message)
      return
    }

    ElMessage.success("重命名成功")
    syncCurrentConversation()
  } catch {
    // 用户取消时不处理
  }
}
// Day22 新增：删除单个会话
const handleDeleteSession = async (name) => {
  try {
    await ElMessageBox.confirm(`确定删除会话「${name}」吗？`, "删除会话", {
      confirmButtonText: "删除",
      cancelButtonText: "取消",
      type: "warning",
    })

    const result = sessionStore.removeSession(name)

    if (!result.ok) {
      ElMessage.error(result.message)
      return
    }

    ElMessage.success("删除成功")
    syncCurrentConversation()
  } catch {
    // 用户取消时不处理
  }
}

// Day22 新增：清空全部会话
const handleClearAllSessions = async () => {
  try {
    await ElMessageBox.confirm("确定清空全部会话吗？该操作不可撤销。", "清空全部", {
      confirmButtonText: "清空",
      cancelButtonText: "取消",
      type: "warning",
    })

    sessionStore.clearAllSessions()
    ElMessage.success("已清空全部会话")
    syncCurrentConversation()
  } catch {
    // 用户取消时不处理
  }
}

/**
 * 点击某个已有会话
 * 直接切换当前会话
 */
 const handleSelectSession = (name) => {
  sessionStore.setCurrent(name)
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
.session-actions {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
  margin-top: 8px;
}

.session-actions :deep(.el-button) {
  padding: 4px 6px;
}
.session-search {
  width: 100%;
}

.list-empty {
  padding: 14px 10px;
  border: 1px dashed var(--border-color);
  border-radius: 8px;
  color: var(--sub-text-color);
  font-size: 13px;
  text-align: center;
}


</style>
