<template>
  <!-- 右侧聊天区域 -->

<section class="chat-wrap">
  <!-- 顶部栏 -->
   <header class="chat-header">
    <h3>当前会话: {{ currentConversation }}</h3>
    <div class="header-actions">
      <el-select
    v-model="selectedModel"
    size="small"
    class="model-select"
    placeholder="选择模型"
    :teleported="false"
      >
      <el-option
      v-for="item in modelOptions"
      :key="item.value"
      :label="item.label"
      :value="item.value"
      />
      </el-select>
      <el-button plain 
      size="small"
      @click="handleExportCurrentConversation"
      >
      导出 Markdown
      </el-button>
      <el-button plain size="small" @click="handleExportCurrentConversationText">
      导出文本
      </el-button>
    </div>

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
          v-memo="[
            message.id,
            message.content,
            message.model,
            reasoningList[index],
            reasonVisibility[index],
            deleteMode,
            isDeleteCandidate(index),
            isSelectedForDelete(index),
            isTyping && index === messages.length - 1,
          ]"
          class="message-row"
          :class="message.role"
        >
        <div
          class="message-card"
          :class="{
            'deleting-candidate': deleteMode && isDeleteCandidate(index),
            'deleting-selected': deleteMode && isSelectedForDelete(index),
          }"
        >
        <!-- assistant 还没出字时，先显示加载态，不显示空白消息框 -->
    <div
    v-if="message.role === 'assistant' && isAssistantLoading(message, index)"
    class="message-bubble assistant-loading"
    >
    <span class="loading-dot"></span>
    <span class="loading-dot"></span>
    <span class="loading-dot"></span>
   <span class="loading-text">正在思考...</span>
   </div>

<!-- assistant 已经开始出字后，再切换成正常 markdown 气泡 -->
<div
  v-else-if="message.role === 'assistant'"
  class="message-bubble markdown-body"
  :class="{ streaming: isStreamingAssistantMessage(message,index)}"
  v-html="renderMessageContent(message,index)"
>
</div>

<!-- user 消息保持原样 -->
    <div v-else class="message-bubble">
       {{ message.content }}
    </div>



        <div
          v-if="shouldShowReasoning(message, index)"
          class="reasoning-wrap"
            >
             <button class="reasoning-toggle" @click="handleToggleReasoning(index)">
              {{ reasonVisibility[index] ? "收起思考过程" : "展开思考过程" }}
             </button>

              <div v-if="reasonVisibility[index]" class="reasoning-content">
             {{ reasoningList[index] }}
              </div>
        </div>
         <div v-if="!isAssistantLoading(message, index)" class="message-actions">
          <el-button text size="small" @click="handleCopyText(message)">
            复制文本
          </el-button>
          <el-button
          v-if="message.role === 'assistant'"
          text
          size="small"
          @click="handleCopyMarkdown(message)"   
          >
          复制 Markdown
          </el-button>
          <el-button 
          v-if="!deleteMode"
          class="delete-trigger-btn"
          text 
          size="small" 
          type="danger" 
          @click="handleDeleteMessage(index)">
            删除
          </el-button>
          <el-button
          v-if="message.role === 'assistant'"
          text
          size="small"
          type="primary"
          @click="handleRegenerateMessage(message,index)"
          >
          重新生成
          </el-button>
          </div>

          <div v-if="deleteMode && isDeleteCandidate(index)" class="inline-delete-check">
            <el-checkbox
              :model-value="isSelectedForDelete(index)"
              @change="(checked) => toggleDeleteSelection(index, checked)"
            >
              选中删除
            </el-checkbox>
          </div>

          
        </div>      
      </div>
    </div>

    <div v-if="deleteMode" class="inline-delete-footer">
      <span class="inline-delete-hint">已选中 {{ selectedDeleteIndices.length }} 条消息</span>
      <div class="inline-delete-actions">
        <el-button size="small" @click="cancelDeleteMode">取消</el-button>
        <el-button size="small" type="danger" @click="confirmDeleteMessages">删除选中</el-button>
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
    <div class="chat-input-inner">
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
      <el-button 
        v-if="!isTyping"
        type="primary" 
        :disabled="!canSend" 
        @click="sendMessage">
        发送
      </el-button>
      <el-button
      v-else
      type="danger"
      plain
      @click="stopGenerate"
      >
      停止生成
      </el-button>
      
    </div>
  </footer>
  
</section>
</template>





<script setup>
import{computed, ref,onBeforeUnmount, onMounted, nextTick, watch} from "vue"
import { ElMessage } from "element-plus"
import { useSessionStore } from "../stores/session"
import { chatStream,abortStream } from "../apis/deepseek"
import MarkdownIt from "markdown-it"
import hljs from "highlight.js"
import "highlight.js/styles/github-dark.css"
import JSZip  from "jszip"
import * as pdfjsLib from "pdfjs-dist"
import pdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url"



// Day15 新增：缓存还没真正写进消息里的增量文本
const pendingDeltas = ref("")

// Day15 新增：记录当前 requestAnimationFrame 的 id，方便取消
const rafId = ref(null)

// Day15 新增：自动滚动节流时间戳
const lastAutoScrollTime = ref(0)

// Day15 新增：自动追底的最小间隔，单位毫秒
const AUTO_SCROLL_INTERVAL = 80

// Day15 新增：标记底层流是否已经结束
const streamFinished = ref(false)

// Day15 新增：每一帧最多追加多少个字符，做成更自然的打字效果
const STREAM_STEP = 4

// Day17 新增：聊天滚动容器引用
const chatMainRef = ref(null)

// Day17 新增：标记当前是否为程序触发滚动，避免误判为用户离开底部
const isProgrammaticScroll = ref(false)

// Day17 新增：是否允许自动滚动到底部
const autoScroll = ref(true)

// Day17 新增：是否显示“新消息”提示按钮
const showNewMessageTip = ref(false)

// Day17 新增：判断距离底部多近算“在底部”
const BOTTOM_THRESHOLD = 24

// Day18 新增：当前已选择的附件列表
const attachments = ref([])

// Day27 新增：是否进入“消息删除选择模式"
const deleteMode = ref(false)
// Day27 新增：当前可选择删除的消息下标范围
const deleteCandidateIndices = ref([])
// Day27 新增：用户已勾选的消息下标
const selectedDeleteIndices = ref([])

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

// Day29 新增：当前选中的模型
const selectedModel = computed({
  get: () => sessionStore.model,
  set: (value) => sessionStore.setModel(value),
})

// Day29 新增：模型下拉选项
const modelOptions = [
  {
    label: "普通模式",
    value: "deepseek-chat",
  },
  {
    label: "深度思考",
    value: "deepseek-reasoner",
  },
]

// Day29 新增：按消息自己的模型判断是否显示 reasoning
const isReasonerMessage = (message) => message?.model === "deepseek-reasoner"




// Day24 新增：当前会话每条消息的推理文本
const reasoningList = computed(() => {
  return sessionStore.reason[sessionStore.curname] || []
})

// Day24 新增：当前会话每条消息的推理展开状态
const reasonVisibility = computed(() => {
  return sessionStore.showReason[sessionStore.curname] || []
})

// Day11 新增：是否正在“生成中”
const isTyping = ref(false)

// Day12 新增：先把 key 写在本地变量里，后面可再改成更安全的配置方式
// Day28修改：从 .env 读取 key（Vite 约定前缀必须是 VITE_）
const API_KEY = import.meta.env.VITE_DEEPSEEK_API_KEY || ""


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

// Day28 新增：判断当前 assistant 是否还处于“加载中但还没出字”
const isAssistantLoading = (message, index) => {
  if (!isStreamingAssistantMessage(message, index)) return false
  return !(message.content || "").trim()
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

  isProgrammaticScroll.value = true
  el.scrollTop=el.scrollHeight
  lastAutoScrollTime.value = Date.now()

  requestAnimationFrame(() => {
    isProgrammaticScroll.value = false
  })

  if(forceAutoScroll){
    autoScroll.value = true
    showNewMessageTip.value = false
  }
}

const scheduleAutoScroll = (force = false) => {
  if (!autoScroll.value && !force) {
    showNewMessageTip.value = true
    return
  }

  const now = Date.now()
  if (!force && now - lastAutoScrollTime.value < AUTO_SCROLL_INTERVAL) {
    return
  }

  requestAnimationFrame(() => {
    scrollToBottom(force)
  })
}
// Day28 新增：页面首次挂载后，自动滚到最新消息
onMounted(() => {
  nextTick(() => {
    scheduleAutoScroll(true)
  })
})

// Day28 新增：切换会话后，等待消息列表渲染完成再滚到底部
watch(
  () => currentConversation.value,
  () => {
    nextTick(() => {
      scheduleAutoScroll(true)
    })
  }
)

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
  catch{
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
  } catch {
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


// Day18 新增：根据文件后缀选择对应解析器
const parseAttachment = async (file) => {
  const lowerName = file.name.toLowerCase()

  if (lowerName.endsWith(".docx")) {
    return readDocxFile(file)
  }

  if (lowerName.endsWith(".pdf")) {
    return readPdfFile(file)
  }

  return readTextFile(file)
}

// Day18 新增：处理用户选择文件
const handleFileChange = async (event) => {
  const files = Array.from(event.target.files || [])
  if (!files.length) return

  for (const file of files) {
    if (!isAllowedFile(file)) {
      ElMessage.warning(`文件类型不支持：${file.name}`)
      continue
    }

    if (file.size > MAX_FILE_SIZE) {
      ElMessage.warning(`文件太大：${file.name}`)
      continue
    }

    try {
      const attachment = await parseAttachment(file)
      attachments.value.push(attachment)
    } catch {
      ElMessage.error(`读取失败：${file.name}`)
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
  if (isProgrammaticScroll.value) return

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

const shouldShowReasoning = (message, index) => {
  return isReasonerMessage(message) && message.role === "assistant" && Boolean((reasoningList.value[index] || "").trim())
}
// Day25 新增：把当前会话消息拼成 Markdown 文本
const buildConversationMarkdown = ()=>{
  const title = currentConversation.value||"未命名会话"
  const lines =[`# 会话: ${title}`, ""]

  messages.value.forEach((message) => {
    const roleTitle = message.role ==="user"?"## User":"## Assistant"
    lines.push(roleTitle)
    lines.push("")
    lines.push(message.content || "")
    lines.push("")

  })

  return lines.join("\n")
}

// Day25 新增：把当前会话消息拼成纯文本
const buildConversationText = () => {
  const title = currentConversation.value || "未命名会话"
  const lines = [`会话：${title}`, ""]
  messages.value.forEach((message) => {
    const roleTitle = message.role === "user" ? "[User]" : "[Assistant]"
    lines.push(roleTitle)
    lines.push(message.content || "")
    lines.push("")
  })
  return lines.join("\n")
}





// Day25 新增：下载文本文件
const downloadTextFile = (filename, content, mimeType = "text/plain;charset=utf-8") => {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")

  link.href = url
  link.download = filename
  link.click()

  URL.revokeObjectURL(url)
}
// Day25 新增：导出当前会话 Markdown
const handleExportCurrentConversation = () => {
  if (!messages.value.length) {
    ElMessage.warning("当前会话暂无消息可导出")
    return
  }

  const safeName = (currentConversation.value || "未命名会话").replace(/[\\/:*?"<>|]/g, "-")
  const markdown = buildConversationMarkdown()

  downloadTextFile(`${safeName}.md`, markdown, "text/markdown;charset=utf-8")
  ElMessage.success("Markdown 导出成功")
}

// Day25 新增：导出当前会话纯文本
const handleExportCurrentConversationText = () => {
  if (!messages.value.length) {
    ElMessage.warning("当前会话暂无消息可导出")
    return
  }

  const safeName = (currentConversation.value || "未命名会话").replace(/[\\/:*?"<>|]/g, "-")
  const text = buildConversationText()

  downloadTextFile(`${safeName}.txt`, text, "text/plain;charset=utf-8")
  ElMessage.success("文本导出成功")
}



// Day23 新增：复制指定文本到剪贴板
const copyToClipboard = async (text, successMessage ) => {
  try{
    await navigator.clipboard.writeText(text||"")
    ElMessage.success(successMessage)
  }
  catch{
    ElMessage.error("复制失败")
  }
}
// Day23 新增：复制纯文本
const handleCopyText =  async (message) => {
 await copyToClipboard(message.content||"", "已复制纯文本")
}
// Day23 新增：复制 Markdown 原文
const handleCopyMarkdown = async (message) => {
  await copyToClipboard(message.content|| "","已复制 Markdown 原文")
}

// Day24 新增：切换某条消息推理的展开状态
const handleToggleReasoning = (index) => {
  sessionStore.toggleReasonVisibility(index)
}

// Day27 新增：构建“从当前 user 到下一条 user 前”的默认删除范围
const buildDeleteRangeFromUser = (startIndex) => {
  const list = messages.value
  if (!list[startIndex] || list[startIndex].role !== "user") {
    return [startIndex]
  }

  let endIndex = list.length - 1
  for (let i = startIndex + 1; i < list.length; i += 1) {
    if (list[i].role === "user") {
      endIndex = i - 1
      break
    }
  }

  const indices = []
  for (let i = startIndex; i <= endIndex; i += 1) {
    indices.push(i)
  }
  return indices
}

// Day27 新增：判断某条消息是否在候选范围内
const isDeleteCandidate = (index) => deleteCandidateIndices.value.includes(index)

// Day27 新增：判断某条消息是否已勾选删除
const isSelectedForDelete = (index) => selectedDeleteIndices.value.includes(index)

// Day27 新增：切换某条候选消息的勾选状态
const toggleDeleteSelection = (index, checked) => {
  const set = new Set(selectedDeleteIndices.value)
  if (checked) {
    set.add(index)
  } else {
    set.delete(index)
  }
  selectedDeleteIndices.value = [...set].sort((a, b) => a - b)
}

// Day27 新增：点击删除后进入内联选择模式
const handleDeleteMessage = (index) => {
  const list = messages.value
  if (index < 0 || index >= list.length) {
    ElMessage.error("消息下标无效")
    return
  }

  const target = list[index]
  const defaultIndices = target.role === "user" ? buildDeleteRangeFromUser(index) : [index]

  deleteCandidateIndices.value = [...defaultIndices]
  selectedDeleteIndices.value = [...defaultIndices]
  deleteMode.value = true
}

// Day27 新增：取消删除模式
const cancelDeleteMode = () => {
  deleteMode.value = false
  deleteCandidateIndices.value = []
  selectedDeleteIndices.value = []
}

// Day27 新增：确认批量删除
const confirmDeleteMessages = () => {
  const result = sessionStore.removeMessagesByIndices(selectedDeleteIndices.value)
  if (!result.ok) {
    ElMessage.error(result.message)
    return
  }

  cancelDeleteMode()
  ElMessage.success(`已删除 ${result.count} 条消息`)
}

// Day23 新增：重新生成 assistant 消息
const handleRegenerateMessage = async (message, index) => { 
  if(message.role !== "assistant"){
    ElMessage.error("只有assistant 消息支持重新生成")
    return 
  }
  if(isTyping.value){
    ElMessage.warning("正在生成，请稍后再试")
    return 
  }
  const historyBefore = sessionStore.getMessagesBefore(index)
  const lastUserMessage=[...historyBefore].reverse().find((item) => item.role === "user")
  const requestModel = message.model || selectedModel.value
  if(!lastUserMessage){
    ElMessage.error("未找到可用于重新生成的用户消息")
    return
  }
  sessionStore.replaceCurrentMessages(historyBefore)
  sessionStore.sessionpush({
    id: Date.now(),
    role: "assistant",
    content: "",
    model: requestModel
  })
  requestAnimationFrame(() => {
    scrollToBottom(true)
  })
  await fakeStreamReply(lastUserMessage.content||"", requestModel)

}


// Day15 新增：把缓冲区里的内容一次性合并写入最后一条 assistant 消息
const flushBuffer = () => {
  if (!pendingDeltas.value) {
    if (streamFinished.value) {
      isTyping.value = false
      streamFinished.value = false
    }
    return
  }

  const currentMessages = sessionStore.getcurmsgs()
  const lastMessage = currentMessages[currentMessages.length - 1]

  if (!lastMessage || lastMessage.role !== "assistant") {
    pendingDeltas.value = ""
    streamFinished.value = false
    return
  }

  const nextText = pendingDeltas.value.slice(0, STREAM_STEP)
  lastMessage.content += nextText
  pendingDeltas.value = pendingDeltas.value.slice(STREAM_STEP)

  if (autoScroll.value) {
    scheduleAutoScroll()
  } else {
    showNewMessageTip.value = true
  }

  if (pendingDeltas.value) {
    scheduleFlush()
    return
  }

  if (streamFinished.value) {
    isTyping.value = false
    streamFinished.value = false
  }
}

// Day15 新增：用 requestAnimationFrame 调度刷新，并结合最小间隔做节流
const scheduleFlush = () => {
  if (rafId.value) return

  rafId.value = requestAnimationFrame(() => {
    rafId.value = null
    flushBuffer()
  })
}



// Day12 修改：从“假流式”切换为“真实流式调用”
const fakeStreamReply = async (text, requestModel = selectedModel.value) => {
  isTyping.value = true
  streamFinished.value = false
  pendingDeltas.value = ""

  try {
    await chatStream(
      [
        {
          role: "user",
          content: text,
        },
      ],
      {
        // 推荐先固定 reasoner，便于验证你 Day24 的 reasoning 展示
        model: requestModel,
        apiKey: API_KEY,
        onChunk(chunk) {
          pendingDeltas.value += chunk
          scheduleFlush()
        },
        onReasoning(reasoningDelta) {
          if(requestModel !== "deepseek-reasoner") return

          sessionStore.reasonAdd(reasoningDelta)
          scheduleAutoScroll()
        },
        onDone() {
          streamFinished.value = true
          flushBuffer()
        },
        onError(error) {
          console.error("流式请求失败：", error)
          console.error("响应详情：", error?.response?.data)
          console.error("状态码：", error?.response?.status)
          streamFinished.value = true
          flushBuffer()
          if (!pendingDeltas.value) {
            isTyping.value = false
          }
        }
      }
    )
  } catch {
    isTyping.value = false
  }
}

// Day13 新增：手动停止当前生成
const stopGenerate = () => {
  abortStream()
  streamFinished.value = true
  flushBuffer()
  if (!pendingDeltas.value) {
    isTyping.value = false
  }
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
  const requestModel = selectedModel.value

  sessionStore.sessionpush({
  id: Date.now(),
  role: "user",
  content: finalUserContent
})
sessionStore.sessionpush({
  id: Date.now() + 1,
  role: "assistant",
  content: "",
  model: requestModel
})

/*
    发送成功后，把输入框清空。
    因为输入框和 inputMessage 是双向绑定的，
    所以这里只要把变量清空，页面输入框也会自动清空。
  */
  inputMessage.value = ""
  //Day21 新增：清空附件
  attachments.value=[]

  fakeStreamReply(finalUserContent, requestModel)
  
  requestAnimationFrame(() => {
    scheduleAutoScroll(true)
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
// Day11 新增：组件销毁前清掉定时器，避免残留任务
onBeforeUnmount(() => {
  if (rafId.value) {
    cancelAnimationFrame(rafId.value)
    rafId.value = null
  }

  pendingDeltas.value = ""
  streamFinished.value = false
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
.header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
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

.message-row.user .message-card {
  align-items: flex-end;
  width: fit-content;
  max-width: 70%;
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
  width: fit-content;
  max-width: 100%;
  min-width: 96px;
  white-space: nowrap;
  word-break: normal;
  overflow-wrap: normal;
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
  flex-shrink: 0;
}
.chat-input-inner{
  display: flex;
  gap: 12px;
  align-items:center;
  width:100%;
}

/* 输入框占满剩余空间 */
.chat-input {
  flex: 1;
  min-width:0;
}
/* 提高按钮可点击面积 */
.chat-input-area :deep(.el-button) {
  min-height: 40px;
  padding: 0 14px;
}

/* 移动端优化 */
@media (max-width: 768px) {
  .chat-header {
    padding: 0 12px 0 52px; /* 给左上角“会话按钮”留空间 */
    height: 56px;
  }

  .chat-header h3 {
    font-size: 14px;
    max-width: 100%;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .chat-main {
    padding: 10px;
  }
  .message-bubble {
    max-width: 84%;
  }
  .message-card {
    max-width: 84%;
  }
  .message-row.user .message-card {
    max-width: 84%;
  }
  .message-row.user .message-bubble {
    min-width: 72px;
  }
  .chat-input-area {
    padding: 10px;
  }
  .chat-input-inner {
    gap: 8px;
  }
  .input-side-tools :deep(.el-button) {
    min-width: 78px;
  }
  .chat-input-area :deep(.el-button) {
    min-height: 42px;
    font-size: 13px;
  }
  .attachment-chip {
    padding: 8px 10px;
  }
  .attachment-info p {
    font-size: 11px;
  }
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

.message-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-width: 70%;
}

.message-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.message-actions :deep(.el-button) {
  padding: 2px 6px;
}

.reasoning-wrap {
  margin-top: 8px;
  padding: 8px 10px;
  border: 1px dashed var(--border-color);
  border-radius: 8px;
  background: color-mix(in srgb, var(--item-bg) 80%, transparent);
}

.reasoning-toggle {
  border: none;
  background: transparent;
  color: var(--sub-text-color);
  cursor: pointer;
  font-size: 12px;
  padding: 0;
}

.reasoning-content {
  margin-top: 6px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--sub-text-color);
  white-space: pre-wrap;
}

.message-card.deleting-candidate {
  border: 1px dashed color-mix(in srgb, #f59e0b 65%, var(--border-color));
  background: color-mix(in srgb, #fef3c7 40%, transparent);
  border-radius: 12px;
  padding: 6px;
}

.message-card.deleting-selected {
  border: 1px solid #f59e0b;
  background: color-mix(in srgb, #f59e0b 18%, transparent);
}

.inline-delete-check {
  margin-top: 4px;
}

.inline-delete-footer {
  position: sticky;
  bottom: 8px;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 12px;
  padding: 10px 12px;
  border: 1px solid var(--border-color);
  border-radius: 10px;
  background: var(--panel-bg);
}

.inline-delete-hint {
  color: var(--sub-text-color);
  font-size: 13px;
}

.inline-delete-actions {
  display: flex;
  gap: 8px;
}

.assistant-loading {
  display: inline-flex;
  flex-direction: row;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  width: fit-content;
  max-width: 100%;
  white-space: nowrap;
  word-break: normal;
  overflow-wrap: normal;
  color: var(--sub-text-color);
}

.loading-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: #94a3b8;
  animation: thinking-bounce 1.2s infinite ease-in-out;
}

.loading-dot:nth-child(2) {
  animation-delay: 0.15s;
}

.loading-dot:nth-child(3) {
  animation-delay: 0.3s;
}

.loading-text {
  margin-left: 4px;
  font-size: 13px;
  color: var(--sub-text-color);
}

@keyframes thinking-bounce {
  0%, 80%, 100% {
    transform: scale(0.8);
    opacity: 0.45;
  }
  40% {
    transform: scale(1);
    opacity: 1;
  }
}

.model-select {
  width: 132px;
}

</style>