<template>
  <!--
    整个 Day2 页面最外层容器。
    这里的目标只有一个：把页面切成“左侧栏 + 右侧聊天区”两部分。
  -->
  <div class="layout-root">
    <!--
      左侧区域：用于放会话列表。
      这里使用 aside 是因为它语义上适合“侧边内容”。
    -->
    <aside class="left-panel">
      <!--
        监听子组件抛出的 callR 事件。
        你可以把它理解成：
        “左侧栏在告诉父组件：我选中了一个会话，请你处理一下。”
      -->
      <ConversationSidebar @callR="handleHistorySelect" />
    </aside>

    <!--
      右侧区域：用于放聊天主区域。
      将来消息列表、输入框、模型回复等内容都会放到这里。
    -->
    <section class="right-panel">
      <!--
        ref="chatPanelRef" 的作用：
        让父组件拿到 ChatMessage 这个子组件实例的“引用”。

        为什么需要它？
        因为我们希望：
        左侧点一个会话 -> 父组件收到通知 -> 父组件再命令右侧组件切换当前会话。

        这是一种常见的“兄弟组件通信”中转方式：
        左侧子组件 -> 父组件 -> 右侧子组件
      -->
      <ChatMessage ref="chatPanelRef" />
    </section>
  </div>
</template>

<script setup>
// ref 是 Vue 的响应式 API。
// 这里我们用它来保存“右侧聊天组件的引用”。
import { ref } from "vue";

// 导入左侧会话栏组件
import ConversationSidebar from "./ConversationSidebar.demo.vue";

// 导入右侧聊天区组件
import ChatMessage from "./chatMessage.demo.vue";

// chatPanelRef 初始值先设为 null，表示：
// 组件还没挂载时，暂时还拿不到右侧组件实例。
const chatPanelRef = ref(null);

// 这是父组件处理“左侧选中某个会话”的函数。
// 参数 conversation 就是左侧组件 emit 传过来的值，比如“示例会话”。
const handleHistorySelect = (conversation) => {
  // 这里通过 ref 调用右侧子组件暴露出来的方法 selecthistory。
  //
  // ?. 是可选链，意思是：
  // 如果 chatPanelRef.value 存在，并且 selecthistory 方法也存在，才执行调用；
  // 否则就安全跳过，不会报错。
  //
  // 这行代码可以翻译成一句人话：
  // “把左侧选中的会话名，告诉右侧聊天区。”
  chatPanelRef.value?.selecthistory?.(conversation);
};
</script>

<style scoped>
/*
  layout-root 是整个页面的左右布局容器。
  display: flex 表示启用弹性布局，让子元素横向排列。
*/
.layout-root {
  height: 100vh; /* 整个页面占满一个视口高度 */
  display: flex;
  background: #020617;
}

/*
  左侧面板固定宽度。
  这里设置了一个常用桌面端宽度：360px。
*/
.left-panel {
  width: 360px;
  min-width: 300px;
  max-width: 420px;
  height: 100%;
}

/*
  右侧面板占据剩余所有空间。
  flex: 1 的意思就是“把剩下的位置都分给我”。
*/
.right-panel {
  flex: 1;
  min-width: 0; /* 这行很常见，防止 flex 子项内容过长时把布局撑坏 */
  height: 100%;
}

/*
  简单做一个响应式处理：
  当屏幕宽度 <= 1024px 时，把左侧栏缩窄一点。
  这还不算完整移动端方案，只是 Day2 的简单适配。
*/
@media (max-width: 1024px) {
  .left-panel {
    width: 300px;
    min-width: 260px;
  }
}
</style>
