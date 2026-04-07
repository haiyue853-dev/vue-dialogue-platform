<template>
  <!--
    右侧聊天主区域。
    当前 Day2 版本只做两件事：
    1. 显示当前选中了哪个会话
    2. 用空状态占位，告诉你未来消息列表会放这里
  -->
  <section class="chat-wrap">
    <!-- 顶部栏：显示当前会话标题 -->
    <header class="chat-header">
      <h3>当前会话：{{ currentConversation }}</h3>
      <span>Day2 右侧聊天区（练习版）</span>
    </header>

    <!-- 主内容区：暂时用空状态占位 -->
    <main class="chat-main">
      <el-empty description="这里将来放消息列表（Day3+）" />
    </main>
  </section>
</template>

<script setup>
import { ref } from "vue";

/*
  currentConversation 保存当前正在查看的会话名称。
  初始值设为“未选择”，表示页面刚打开时还没有选中任何会话。
*/
const currentConversation = ref("未选择");

/*
  这个函数的职责是：
  接收父组件传来的会话名，然后更新页面顶部显示的标题。

  conversationName 例如可能是：
  - "示例会话"
  - "产品需求讨论"
  - "代码评审记录"
*/
const selecthistory = (conversationName) => {
  // 如果 conversationName 有值，就显示它；
  // 如果没有传值，就回退成“未选择”。
  currentConversation.value = conversationName || "未选择";
};

/*
  defineExpose 的作用：
  把当前组件内部的方法“暴露给父组件”。

  默认情况下，父组件不能直接调用子组件内部函数。
  但通过 defineExpose，父组件拿到 ref 后，就能调用这个方法。

  也就是说，父组件之后可以这样做：
  chatPanelRef.value.selecthistory("示例会话")
*/
defineExpose({
  selecthistory,
});
</script>

<style scoped>
/*
  右侧聊天区整体容器。
  用纵向 flex，让顶部栏固定在上面，主体内容占满剩余空间。
*/
.chat-wrap {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #0f172a;
  color: #e2e8f0;
}

/* 顶部栏样式 */
.chat-header {
  height: 64px;
  padding: 0 20px;
  border-bottom: 1px solid #1e293b;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

/* 当前会话标题 */
.chat-header h3 {
  margin: 0;
  font-size: 16px;
}

/* 右上角小提示文字 */
.chat-header span {
  color: #94a3b8;
  font-size: 13px;
}

/*
  主内容区占满剩余空间，并让占位内容居中显示。
*/
.chat-main {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
