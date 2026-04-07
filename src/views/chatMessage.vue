<template>
  <!-- 右侧聊天区域 -->

<section class="chat-wrap">
  <!-- 顶部栏 -->
   <header class="chat-header">
    <h3>当前会话{{ currentConversation }}</h3>
    <span>右侧聊天</span>

   </header>
   <!-- 主内容区 -->
   <main class="chat-main">
    <el-empty description="这里将来放消息列表（Day3+）" />
   </main>

</section>
</template>








<script setup>
import{ref} from "vue"
/*
  currentConversation 保存当前正在查看的会话名称。
  初始值设为“未选择”，表示页面刚打开时还没有选中任何会话。
*/
const currentConversation = ref("未选择")
const selecthistory=(conversationName)=>{
  currentConversation.value = conversationName || "未选择"
}
defineExpose({
  selecthistory
})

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