<template>
  <!-- 右侧聊天区域 -->

<section class="chat-wrap">
  <!-- 顶部栏 -->
   <header class="chat-header">
    <h3>当前会话{{ currentConversation }}</h3>
    <span>右侧聊天</span>

   </header>

   <!-- 中间消息去专门显示消息列表 -->
   <!-- 主内容区 -->
   <main class="chat-main">
    <!-- 如果message是空的那么就显示空状态 -->
    <div v-if="messages.length === 0" class="empty-wrap">
        <el-empty description="还没有消息，先发送一句话试试" />
    </div>
    <!-- 如果有数据就渲染，for便利把消息渲染 -->
    <div v-else class="message-list">
        <div
          v-for="message in messages"
          :key="message.id"
          class="message-row"
          :class="message.role"
        >
          <div class="message-bubble">
            {{ message.content }}
          </div>
        </div>
      </div>
    
   </main>
 <!--
      底部输入区域。
      这里放一个文本输入框和一个发送按钮。
    -->
    <footer class="chat-input-area">
      <!--
        v-model="inputMessage" 的意思：
        输入框里的内容，会自动同步到 inputMessage 这个 ref 变量里。
      -->
      <el-input
        v-model="inputMessage"
        placeholder="请输入你想发送的话"
        class="chat-input"
      />
      <!--
        点击按钮时，调用 sendMessage。
      -->
      <el-button type="primary" @click="sendMessage">
        发送
      </el-button>
    </footer>



</section>
</template>





<script setup>
import{ref} from "vue"
/*
  currentConversation 保存当前正在查看的会话名称。
  初始值设为“未选择”，表示页面刚打开时还没有选中任何会话。
*/
const currentConversation = ref("未选择")
const messages = ref([])
/*
  inputMessage 保存输入框当前的内容。
  初始值是空字符串，表示输入框一开始没有输入内容。
*/

const inputMessage = ref("")

const sendMessage =() =>{

  const text=inputMessage.value.trim()
  if(!text) return
  messages.value.push({
    id:Date.now(),
    role:"user",
    content:text,
    }
  )
/*
    发送成功后，把输入框清空。
    因为输入框和 inputMessage 是双向绑定的，
    所以这里只要把变量清空，页面输入框也会自动清空。
  */
  inputMessage.value = ""
 
}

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
  background: var(--panel-bg);
  color: var(--text-color);
}

/* 顶部栏样式 */
.chat-header {
  height: 64px;
  padding: 0 20px;
  border-bottom: 1px solid var(--border-color);
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
}

/* 当前会话标题 */
.chat-header h3 {
  margin: 0;
  font-size: 16px;
}

/* 右上角小提示文字 */
.chat-header span {
  color: var(--sub-text-color);
  font-size: 13px;
}

/*
  主内容区占满剩余空间，并让占位内容居中显示。
*/
.chat-main {
  flex: 1;
  padding: 16px;
  overflow-y: auto;
}
/* 空状态容器，方便居中显示 */
.empty-wrap {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}
/* 消息列表纵向排列 */
.message-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.message-row {
  display: flex;
}
/*
  用户消息靠右显示。
  因为我们给 message-row 动态加了 role 类名。
  如果 role 是 user，这一行就会加上 .user。
*/
.message-row.user {
  justify-content: flex-end;
}
/*
  消息气泡样式。
*/
.message-bubble {
  max-width: 70%;
  padding: 10px 14px;
  border-radius: 12px;
  background: var(--item-bg);
  color: var(--text-color);
  border: 1px solid var(--border-color);
  line-height: 1.6;
  word-break: break-word;
}
/*
  user 消息单独给一个颜色区分。
*/
.message-row.user .message-bubble {
  background: #3b82f6;
  color: white;
  border-color: #3b82f6;
}
/*
  底部输入区。
*/
.chat-input-area {
  padding: 16px;
  border-top: 1px solid var(--border-color);
  display: flex;
  gap: 12px;
  align-items: center;
  flex-shrink: 0;
}
/* 输入框占满剩余空间 */
.chat-input {
  flex: 1;
}

</style>