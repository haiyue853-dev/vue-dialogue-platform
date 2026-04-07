<template>
  <div class="day1-page">
    <el-card class="card">
      <template #header>
        <div class="header">
          <span>Vue-LLM Mine</span>
          <el-tag type="success">Day 1</el-tag>
        </div>
      </template>

      <p class="intro">恭喜你，项目初始化已经完成。今天目标是确认基础运行链路。</p>

      <el-alert
        title="现在你已经接入 Vue + Pinia + Element Plus"
        type="success"
        :closable="false"
        show-icon
      />

      <ul class="todo">
        <li>1. 运行 npm run dev</li>
        <li>2. 确认页面正常显示这个卡片</li>
        <li>3. 明天开始搭建左右布局（App 骨架）</li>
      </ul>
    </el-card>
  </div>
</template>

<style scoped>
.day1-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.card {
  width: min(680px, 100%);
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-weight: 600;
}

.intro {
  margin: 0 0 16px;
  color: #334155;
}

.todo {
  margin: 16px 0 0;
  padding-left: 18px;
  color: #334155;
  line-height: 1.8;
}
</style>
