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
      <el-input>
        placeholder="搜索会话(Day3+ 实现)"
        disabled
        clearable
        <el-button class="w-full" @click="emitDemoSelect">
           演练：选择会话
        </el-button>
      </el-input>

    </section>

    <section class="sidebar-list">
      <div class="fake-item active">实例会话</div>
      <div class="fake-item">产品需求讨论</div>
      <div class="fake-item">代码审评记录</div>

    </section>
   </aside>

  
</template>

<script setup>
const emit = defineEmits(["callR"]);
const emitDemoSelect = () => {
  emit("callR", "示例会话");
};
</script>

<style scoped>
.sidebar-wrap{
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 16px;
  background: #111827;
  color: #f3f4f6;
  border-right: 1px solid #1f2937;
  box-sizing: border-box;

}
.sidebar-header h2 {
  margin: 0;
  font-size: 18px;
}
/* 副标题样式 */
.sidebar-header p {
  margin: 6px 0 0;
  color: #9ca3af;
  font-size: 13px;
}
.sidebar-actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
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
  background: #1f2937;
  cursor: default;
  font-size: 14px;
}

.fake-item.active {
  background: #374151;
  border: 1px solid #4b5563;
}

</style>
