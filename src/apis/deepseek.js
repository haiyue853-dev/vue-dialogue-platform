import axios from "axios"
import { ElMessage } from "element-plus"

/**
 * 统一 axios 实例
 * - baseURL 用 DeepSeek 官方 v1 路径
 * - Accept 设置 event-stream，明确告诉服务端要流式返回
 */
const request = axios.create({
  baseURL: "https://api.deepseek.com/v1",
  timeout: 120000,
  headers: {
    "Content-Type": "application/json",
    Accept: "text/event-stream",
  },
})

/**
 * 记录当前流式请求的中断控制器
 * 点击“停止生成”时会用到
 */
let currentAbortController = null

/**
 * DeepSeek 流式对话
 * @param {Array} messages - 会话上下文消息
 * @param {Object} options - 回调和配置
 * @param {Function} options.onChunk - 普通内容增量回调
 * @param {Function} options.onReasoning - 推理内容增量回调
 * @param {Function} options.onDone - 流结束回调
 * @param {Function} options.onError - 错误回调
 * @param {String} options.model - 模型名（默认 deepseek-chat）
 * @param {String} options.apiKey - 可选，优先于环境变量
 */
export const chatStream = async (messages, options = {}) => {
  const {
    onChunk,
    onDone,
    onError,
    onReasoning,
    model = "deepseek-chat",
    apiKey = "",
  } = options

  // 优先用传入 key；没有就读 .env 里的 VITE_DEEPSEEK_API_KEY
  const resolvedApiKey = (apiKey || import.meta.env.VITE_DEEPSEEK_API_KEY || "").trim()

  // 没有 key 直接中断，避免发无效请求
  if (!resolvedApiKey) {
    const error = new Error("未配置 DeepSeek API Key")
    ElMessage.error("请先配置 VITE_DEEPSEEK_API_KEY")
    onError?.(error)
    throw error
  }

  // 避免 onDownloadProgress 每次都从头重复处理
  let processedLineCount = 0

  try {
    // 每次请求都创建新的控制器
    currentAbortController = new AbortController()

    const response = await request.post(
      "/chat/completions",
      {
        model,
        messages,
        stream: true,
      },
      {
        signal: currentAbortController.signal,
        responseType: "text",
        headers: {
          Authorization: `Bearer ${resolvedApiKey}`,
        },
        onDownloadProgress(event) {
          // 不同浏览器/axios 适配取值
          const rawText =
            event.event?.target?.responseText ||
            event.event?.currentTarget?.response ||
            ""

          // 只保留 data: 开头行（SSE 格式）
          const lines = rawText
            .split("\n")
            .map((line) => line.trim())
            .filter((line) => line.startsWith("data:"))

          // 从“上次处理到的位置”继续，避免重复回调
          for (let i = processedLineCount; i < lines.length; i += 1) {
            const line = lines[i]
            const jsonText = line.replace(/^data:\s*/, "")

            // 服务端流结束标志
            if (jsonText === "[DONE]") {
              onDone?.()
              processedLineCount = lines.length
              return
            }

            try {
              const data = JSON.parse(jsonText)
              const delta = data.choices?.[0]?.delta

              // 推理模型的思考内容
              if (delta?.reasoning_content) {
                onReasoning?.(delta.reasoning_content)
              }

              // 普通回答内容
              if (delta?.content) {
                onChunk?.(delta.content)
              }
            } catch {
              // 可能是半截 JSON，下一次 progress 会补全
            }
          }

          // 更新处理游标
          processedLineCount = lines.length
        },
      }
    )

    return response
  } catch (error) {
    // 用户主动点击“停止生成”
    if (error?.name === "CanceledError" || error?.code === "ERR_CANCELED") {
      onDone?.()
      return
    }

    onError?.(error)
    ElMessage.error(error?.response?.data?.error?.message || "流式请求失败")
    throw error
  }
}

/**
 * 外部调用中断流式请求
 */
export const abortStream = () => {
  if (currentAbortController) {
    currentAbortController.abort()
    currentAbortController = null
  }
}