
<script setup>
// ref 是 Vue 的响应式 API。
// 这里我们用它来保存“右侧聊天组件的引用”。
import { ref } from "vue"
//导入组件
import ConversationSidebar from "./components/chat/ConversationSidebar.vue";
import ChatMessage from "./views/chatMessage.vue";
const chatPanelRef = ref(null)
const handleHistorySelect=(conversation)=>{
  chatPanelRef.value?.selecthistory?.(conversation)
}


</script>
<template>
  <!-- 左侧+右侧聊天部分 -->
   <div class="layout-root">
    <!-- 左侧区域：用于放会话列表。 -->
     <aside class="left-panel">
      <!-- 监听子组件抛出的callR事件 -->
       <ConversationSidebar @callR="handleHistorySelect" />

     </aside>
     <!-- 右侧区域 -->
      <section class="right-panel">
        <ChatMessage ref="chatPanelRef" />

      </section>

   </div>
  
</template>
<style scoped>
.layout-root{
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
  min-width: 0; /* 这行很常见，防止 flex 子项内容过长时把布局撑坏 */
  height: 100%;
}
@media (max-width: 1024px){
.left-panel {
  width: 300px;
  min-width: 260px;

}
}



</style>