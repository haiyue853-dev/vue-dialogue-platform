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
   <main ref ="chatMainRef" class="chat-main" @scroll="handleScroll">
    <!-- 如果message是空的那么就显示空状态 -->
    <div v-if="messages.length === 0" class="empty-wrap">
        <el-empty description="还没有消息，先发送一句话试试" />
    </div>
    <!-- 如果有数据就渲染，for便利把消息渲染 -->
    <div v-else class="message-list">
        <div
          v-for="(message,index) in messages"
          :key="message.id"
          class="message-row"
          :class="message.role"
        >
        <div v-if="message.role === 'assistant'" 
        class="message-bubble markdown-body" 
        :class="{ streaming: isStreamingAssistantMessage(message,index)}"
        v-html="renderMessageContent(message,index)">

        </div>
<div v-else class="message-bubble">
  {{ message.content }}
</div>
        </div>
      </div>
    

      <div v-if="showNewMessageTip" class="new-message-tip">
  <el-button type="primary" size="small" round @click="scrollToBottom(true)">
    新消息，回到底部
  </el-button>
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
      <input 
       ref="fileInputRef"
       type="file"
       multiple
       accept=".txt,.md,.json,.csv,.docx,.pdf"
       style="display: none"
       @change="handleFileChange"
      >
      <div class="input-side-tools">
   <el-button plain @click="fileInputRef?.click()">选择文件</el-button>
      </div>


<div v-if="attachments.length" class="attachment-list">
  <div v-for="item in attachments" :key="item.id" class="attachment-chip">
    <div class="attachment-info">
      <strong>{{ item.name }}</strong>
      <p>{{ item.preview }}</p>
    </div>
    <el-button text @click="removeAttachment(item.id)">删除</el-button>
  </div>
</div>
      
      <el-input
        v-model="inputMessage"
        type="textarea"
        :autosize="{minRows:1,maxRows:4}"
        resize="none"
        placeholder="请输入你想发送的话"
        class="chat-input"
        @keydown="handleInputKeydown"
      />
      <!--
        点击按钮时，调用 sendMessage。
      -->
      <el-button type="primary" :disabled="!canSend" @click="sendMessage">
        {{isTyping?"生成中...":"发送"}}
      </el-button>
    </footer>

</section>
</template>





<script setup>
import{computed, ref,onBeforeUnmount} from "vue"
import { useSessionStore } from "../stores/session"
import { chatStream,abortStream } from "../apis/deepseek"
import MarkdownIt from "markdown-it"
import hljs from "highlight.js"
import "highlight.js/styles/github-dark.css"
import JSZip  from "jszip"
import * as pdfjsLib from "pdfjs-dist"
import pdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url"



// Day15 新增：缓存还没真正写进消息里的增量文本
const pendingDeltas = ref([])

// Day15 新增：记录当前 requestAnimationFrame 的 id，方便取消
const rafId = ref(null)

// Day15 新增：记录上一次真正刷入页面的时间
const lastFlushTime = ref(0)

// Day15 新增：最小刷新间隔，单位毫秒
const FLUSH_INTERVAL = 50

// Day17 新增：聊天滚动容器引用
const chatMainRef = ref(null)

// Day17 新增：是否允许自动滚动到底部
const autoScroll = ref(true)

// Day17 新增：是否显示“新消息”提示按钮
const showNewMessageTip = ref(false)

// Day17 新增：判断距离底部多近算“在底部”
const BOTTOM_THRESHOLD = 24

// Day18 新增：当前已选择的附件列表
const attachments = ref([])

// Day18 新增：文件选择 input 的 DOM 引用
const fileInputRef = ref(null)

// Day18 新增：允许上传的文本文件扩展名
const ALLOWED_EXTENSIONS = [".txt", ".md", ".json", ".csv",".docx",".pdf"]

// Day18 新增：单文件大小限制，这里先限制为 200 KB
const MAX_FILE_SIZE = 200 * 1024
// Day20
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker
/*
  currentConversation 保存当前正在查看的会话名称。
  初始值设为“未选择”，表示页面刚打开时还没有选中任何会话。
*/
/** 1) 取会话仓库实例 */
const sessionStore = useSessionStore()
/** 2) 输入框仍然是组件内本地状态 */
const inputMessage = ref("")

/** 3) 当前会话名改为从 store 读 */
const currentConversation = computed(() => sessionStore.curname)

const messages = computed(() => sessionStore.getcurmsgs())
// Day11 新增：是否正在“生成中”
const isTyping = ref(false)
// Day11 新增：保存当前假流式定时器 id
const streamTimer = ref(null)
// Day12 新增：先把 key 写在本地变量里，后面可再改成更安全的配置方式
const API_KEY = ""


// Day14 新增：创建 markdown 解析器，并配置代码块高亮
const md = new MarkdownIt({
  html: false,
  breaks: true,
  highlight(code, lang) {
    if (lang && hljs.getLanguage(lang)) {
      return hljs.highlight(code, { language: lang }).value
    }
    return hljs.highlightAuto(code).value
  },
})


/*
  inputMessage 保存输入框当前的内容。
  初始值是空字符串，表示输入框一开始没有输入内容。
*/


const canSend=computed(()=>{
  const hasText = inputMessage.value.trim().length > 0
  const hasAttachments = attachments.value.length > 0
  return (hasText || hasAttachments)&& !isTyping.value

})

// Day16 新增：判断当前消息是否是“正在流式输出的最后一条 assistant”
const isStreamingAssistantMessage = (message, index) => {
  if (!isTyping.value) return false
  if (message.role !== "assistant") return false
  return index === messages.value.length - 1
}

// Day17 新增：判断当前是否已经接近底部
const isNearBottom = () => {
  const el = chatMainRef.value
  if (!el) return true

  const distanceToBottom = el.scrollHeight - el.scrollTop - el.clientHeight
  return distanceToBottom <= BOTTOM_THRESHOLD
}

const scrollToBottom = (forceAutoScroll = false) => { 
  const el= chatMainRef.value
  if(!el) return
  el.scrollTop=el.scrollHeight
  if(forceAutoScroll){
    autoScroll.value = true
    showNewMessageTip.value = false
  }
}

// Day18 新增：判断文件扩展名是否在白名单内
const isAllowedFile = (file) => {
  const lowerName=file.name.toLowerCase()
  return ALLOWED_EXTENSIONS.some(((ext)=>lowerName.endsWith(ext)))
}
// Day18 新增：把文本文件读成字符串，并截断生成预览
const readTextFile = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = () => {
      const rawText = String(reader.result||"")
      const preview = rawText.slice(0, 500)
      
    resolve({
        id: `${file.name}-${Date.now()}`,
        name: file.name,
        size: file.size,
        type: file.type || "text/plain",
        content: rawText,
        preview
      })
    }
    reader.onerror = () =>{
    reject(new Error("文件读取失败"))
  }
  reader.readAsText(file,"utf-8")
  })
}

const readDocxFile = async (file) => { 
  try{
    const arrayBuffer = await file.arrayBuffer()
    const zip= await JSZip.loadAsync(arrayBuffer)
    const documentFile = zip.file("word/document.xml")
    if (!documentFile) {
      return {
        id: `${file.name}-${Date.now()}`,
        name: file.name,
        size: file.size,
        type: file.type || "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        content: "[docx 解析失败：未找到正文文件]",
        preview: "[docx 解析失败：未找到正文文件]",
      }
    }
    const xmlText = await documentFile.async("string")
    const paragraphs = xmlText
      .split(/<\/w:p>/)
      .map((block) => {
        const matches = [...block.matchAll(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g)]
        return matches.map((item) => item[1]).join("")
      })
      .map((text) => text.trim())
      .filter(Boolean)
    const rawText = paragraphs.join("\n")
    const finalText = rawText || "[docx 解析结果为空]"
    const preview = finalText.slice(0, 500)
    return {
      id: `${file.name}-${Date.now()}`,
      name: file.name,
      size: file.size,
      type: file.type || "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      content: finalText,
      preview,
    }

  }
  catch(error){
    return {
      id:`${file.name}-${Date.now()}`,
      name: file.name,
      size: file.size,
      type: file.type||"application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      content:"[docx 解析失败，请检查文件是否损坏]",
      preview:"[docx 解析失败，请检查文件是否损坏]"
    }
  }
}


// Day20 新增：读取 PDF 文本内容
const readPdfFile = async (file) => {
  try {
    const arrayBuffer = await file.arrayBuffer()
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise
    const pageTexts = []

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber)
      const textContent = await page.getTextContent()
      const pageText = textContent.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ")
        .trim()

      if (pageText) {
        pageTexts.push(pageText)
      }
    }

    const rawText = pageTexts.join("\n\n")
    const finalText = rawText || "[pdf 解析结果为空，可能是扫描版文件]"
    const preview = finalText.slice(0, 500)

    return {
      id: `${file.name}-${Date.now()}`,
      name: file.name,
      size: file.size,
      type: file.type || "application/pdf",
      content: finalText,
      preview,
    }
  } catch (error) {
    return {
      id: `${file.name}-${Date.now()}`,
      name: file.name,
      size: file.size,
      type: file.type || "application/pdf",
      content: "[pdf 解析失败，请检查文件是否损坏或是否为扫描版]",
      preview: "[pdf 解析失败，请检查文件是否损坏或是否为扫描版]",
    }
  }
}


// Day18 新增：处理用户选择文件
const handleFileChange = async (event) => {
  const files = Array.from(event.target.files || [])
  if (!files.length) return

  for (const file of files) {
    if (!isAllowedFile(file)) {
      alert(`文件类型不支持：${file.name}`)
      continue
    }

    if (file.size > MAX_FILE_SIZE) {
      alert(`文件太大：${file.name}`)
      continue
    }

    try {
      const lowerName = file.name.toLowerCase()

      let attachment

      if (lowerName.endsWith(".docx")) {
        attachment = await readDocxFile(file)
      } else if (lowerName.endsWith(".pdf")) {
        attachment = await readPdfFile(file)
      } else {
        attachment = await readTextFile(file)
      }
      attachments.value.push(attachment)
    } catch (error) {
      alert(`读取失败：${file.name}`)
    }
  }

  event.target.value = ""
}

// Day18 新增：删除某个已选附件
const removeAttachment = (id) => {
  attachments.value = attachments.value.filter((item) => item.id !== id)
}

// Day17 新增：用户滚动消息区时，更新自动滚动状态和新消息提示状态
const handleScroll = () => {
  const nearBottom = isNearBottom()

  autoScroll.value = nearBottom

  if (nearBottom) {
    showNewMessageTip.value = false
  }
}


// Day14 x：把 assistant 的 Markdown 文本转成 HTML
// Day16修改:
const renderMessageContent = (message, index) => {
  if (isStreamingAssistantMessage(message, index)) {
    return message.content || ""
  }

  if (message.role !== "assistant") {
    return message.content
  }

  return md.render(message.content || "")
}


// Day15 新增：把缓冲区里的内容一次性合并写入最后一条 assistant 消息
const flushBuffer = () => {
  if (!pendingDeltas.value.length) return

  const currentMessages = sessionStore.getcurmsgs()
  const lastMessage = currentMessages[currentMessages.length - 1]

  if (!lastMessage || lastMessage.role !== "assistant") {
    pendingDeltas.value = []
    return
  }

  lastMessage.content += pendingDeltas.value.join("")
  pendingDeltas.value = []
  lastFlushTime.value = Date.now()
}

// Day15 新增：用 requestAnimationFrame 调度刷新，并结合最小间隔做节流
const scheduleFlush = () => {
  if (rafId.value) return

  rafId.value = requestAnimationFrame(() => {
    rafId.value = null

    const now = Date.now()
    const diff = now - lastFlushTime.value

    if (diff >= FLUSH_INTERVAL) {
      flushBuffer()
      return
    }

    setTimeout(() => {
      flushBuffer()
    }, FLUSH_INTERVAL - diff)
  })
}



// Day12 修改：从“假流式”切换为“真实流式调用”
const fakeStreamReply = async (text) => {
  isTyping.value = true

  try {
    await chatStream(
      [
        {
          role: "user",
          content: text,
        },
      ],
      {
        apiKey: API_KEY,
        onChunk(chunk) {
          pendingDeltas.value.push(chunk)
          scheduleFlush()
          if(autoScroll.value){
            requestAnimationFrame(()=>{
              scrollToBottom()
            })
          }
          else{
            showNewMessageTip.value = true
          }

        },
        onDone() {
          flushBuffer()
          isTyping.value = false
        },
        onError(error) {
          console.error("流式请求失败：", error)
          flushBuffer()
          isTyping.value = false
        }
      }
    )
  } catch (error) {
    isTyping.value = false
  }
}

// Day13 新增：手动停止当前生成
const stopGenerate = () => {
  abortStream()
  isTyping.value = false
}


/** 6) 发送消息：写入 store，而不是本地数组 */
const sendMessage =() =>{

  const text=inputMessage.value.trim()
  const hasAttachments = attachments.value.length > 0
  if ((!text && !hasAttachments) || isTyping.value) return

  const attachmentText = attachments.value
  .map((item) => {
    return `【附件：${item.name}】\n${item.content}`
  })
  .join("\n\n")

  const finalUserContent = [text, attachmentText].filter(Boolean).join("\n\n")

  sessionStore.sessionpush({
  id: Date.now(),
  role: "user",
  content: finalUserContent
})
sessionStore.sessionpush({
  id: Date.now() + 1,
  role: "assistant",
  content: ""
})

/*
    发送成功后，把输入框清空。
    因为输入框和 inputMessage 是双向绑定的，
    所以这里只要把变量清空，页面输入框也会自动清空。
  */
  inputMessage.value = ""
  //Day21 新增：清空附件
  attachments.value=[]

  fakeStreamReply(finalUserContent)
  
  requestAnimationFrame(() => {
    scrollToBottom(true)
  })
 
}

const handleInputKeydown = (event) => {
  // Enter 且没有按 Shift -> 发送
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault(); // 阻止默认换行
    sendMessage();
  }
  // Shift+Enter 不拦截 -> 保持默认换行
}

/**
 * 8) 给父组件暴露切会话方法
 * 左侧点击“示例会话”后会调用到这里
 */
const selecthistory=(conversationName)=>{
  sessionStore.setCurrent(conversationName)
}
// Day11 新增：组件销毁前清掉定时器，避免残留任务
onBeforeUnmount(() => {
  if (streamTimer.value) {
    clearInterval(streamTimer.value)
    streamTimer.value = null
  }

  if (rafId.value) {
    cancelAnimationFrame(rafId.value)
    rafId.value = null
  }

  pendingDeltas.value = []
})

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

.markdown-body :deep(pre) {
  margin: 8px 0 0;
  padding: 12px;
  border-radius: 10px;
  overflow-x: auto;
  background: #0f172a;
}

.markdown-body :deep(code) {
  font-family: Consolas, "Courier New", monospace;
  font-size: 13px;
}

.markdown-body :deep(p) {
  margin: 0;
}

.markdown-body :deep(ul),
.markdown-body :deep(ol) {
  padding-left: 20px;
  margin: 8px 0 0;
}

.markdown-body :deep(h1),
.markdown-body :deep(h2),
.markdown-body :deep(h3) {
  margin: 10px 0 6px;
  line-height: 1.4;
}

.markdown-body :deep(a) {
  color: #60a5fa;
}

.markdown-body.streaming {
  white-space: pre-wrap;
}

.markdown-body.streaming :deep(*) {
  margin: 0;
}

.markdown-body.streaming {
  font-family: inherit;
}
.new-message-tip {
  position: sticky;
  bottom: 12px;
  display: flex;
  justify-content: center;
  margin-top: 12px;
  z-index: 2;
}



.input-side-tools {
  display: flex;
  align-items: center;
}

.attachment-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 8px;
}

.attachment-chip {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--item-bg);
  border: 1px solid var(--border-color);
}

.attachment-info {
  min-width: 0;
  flex: 1;
}

.attachment-info strong {
  display: block;
  font-size: 13px;
  color: var(--text-color);
}

.attachment-info p {
  margin: 4px 0 0;
  font-size: 12px;
  color: var(--sub-text-color);
  white-space: pre-wrap;
  word-break: break-word;
}
</style>