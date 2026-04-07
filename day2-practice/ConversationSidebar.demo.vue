<template>
  <!--
    左侧会话栏组件。
    目前是 Day2 练习版：
    重点不是把功能做完整，而是先把“结构”和“通信方式”搭起来。
  -->
  <aside class="sidebar-wrap">
    <!-- 顶部标题区域 -->
    <header class="sidebar-header">
      <h2>Vue-LLM Mine</h2>
      <p>Day2 左侧会话栏（练习版）</p>
    </header>

    <!--
      操作区域：
      将来会放“新建对话”“搜索会话”等真实功能。
      现在先做静态占位，帮助你理解结构分层。
    -->
    <section class="sidebar-actions">
      <!--
        disabled 表示按钮禁用。
        为什么今天先禁用？
        因为 Day2 只练布局和组件通信，
        真正的新建会话逻辑要等 Day3/Day6 接 Pinia 后再做。
      -->
      <el-button type="primary" class="w-full" disabled>
        新建对话（Day3+ 接 Pinia）
      </el-button>

      <!--
        搜索输入框先占位。
        clearable 表示有清空按钮。
        但因为 disabled，所以现在不能输入。
      -->
      <el-input
        placeholder="搜索会话（Day3+ 实现）"
        disabled
        clearable
      />

      <!--
        这个按钮是今天最关键的“演练按钮”。
        点击后会执行 emitDemoSelect。
        作用不是做真实业务，而是演示：
        子组件如何把数据通知给父组件。
      -->
      <el-button class="w-full" @click="emitDemoSelect">
        演练：选择“示例会话”
      </el-button>
    </section>

    <!--
      下面这个列表只是静态展示，模拟“会话列表”的样子。
      其中 active 表示当前高亮项。
    -->
    <section class="sidebar-list">
      <div class="fake-item active">示例会话</div>
      <div class="fake-item">产品需求讨论</div>
      <div class="fake-item">代码评审记录</div>
    </section>
  </aside>
</template>

<script setup>
/*
  defineEmits 用来声明：
  当前组件会向父组件发送哪些事件。

  这里我们声明了一个事件名：callR
  你可以把它理解成“调用右侧区域”的简写名字。
  名字本身不是 Vue 固定要求，只是我们自己定义的。
*/
const emit = defineEmits(["callR"]);

/*
  点击“演练按钮”时会触发这个函数。

  emit("callR", "示例会话") 的意思是：
  1. 向父组件发送一个名为 callR 的事件
  2. 同时附带一个参数“示例会话”

  父组件收到后，就可以知道：
  “左侧栏当前希望切换到示例会话。”
*/
const emitDemoSelect = () => {
  emit("callR", "示例会话");
};
</script>

<style scoped>
/*
  左侧栏整体容器。
  使用纵向 flex 布局，让标题、按钮区、列表区从上往下排。
*/
.sidebar-wrap {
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

/* 标题文字样式 */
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

/*
  操作区纵向排列。
  每个按钮/输入框之间留 10px 间距。
*/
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

/*
  每一项假数据的样式。
  现在它只是一个普通 div，不是真正可点击的数据项。
*/
.fake-item {
  padding: 10px 12px;
  border-radius: 8px;
  background: #1f2937;
  cursor: default;
  font-size: 14px;
}

/*
  active 表示当前选中状态。
  将来真实项目里，你会根据当前会话 id 动态加这个类。
*/
.fake-item.active {
  background: #374151;
  border: 1px solid #4b5563;
}
</style>
