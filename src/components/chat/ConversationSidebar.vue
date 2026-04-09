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
      <el-button type="primary" class="w-full" disabled>
        新建对话(Day3+ 接 Pinia)
      </el-button>
      <el-input placeholder="搜索会话(Day3+ 实现)"
        disabled
        clearable
        />
      
        <el-button class="w-full" @click="emitDemoSelect">
           演练：选择会话
        </el-button>
        <el-button class="w-full" @click="themeStore.toggleTheme()">
          切换主题：当前 {{ themeStore.theme }}
        </el-button>
    </section>

    <section class="sidebar-list">
      <div class="fake-item active">实例会话</div>
      <div class="fake-item">产品需求讨论</div>
      <div class="fake-item">代码审评记录</div>

    </section>
   </aside>

  
</template>

<script setup>
import { useThemeStore } from "../../stores/theme"

const emit = defineEmits(["callR"])
const themeStore = useThemeStore()
const emitDemoSelect = () => {
  emit("callR", "示例会话")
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
}

.fake-item {
  padding: 10px 12px;
  border-radius: 8px;
  background: var(--item-bg);
  color: var(--text-color);
  cursor: default;
  font-size: 14px;
}

.fake-item.active {
  background: var(--item-active-bg);
  border: 1px solid var(--border-color);
}

</style>
