import axios from "axios"
// Day12 新增：创建 axios 实例，后面所有接口都通过它发请求
const request = axios.create({
  baseURL: "https://api.deepseek.com",
  timeout: 60000,
  headers: {
    "Content-Type": "application/json",
  },
})

// Day13 新增：保存当前请求的 AbortController，后面用来手动中断流式请求
let currentAbortController = null

// Day12 新增：流式聊天方法
export const chatStream = async (messages, options = {}) => {
  const {
    onChunk,
    onDone,
    onError,
    model = "deepseek-chat",
    apiKey = "",
  } = options
  try {
    // Day13 新增：每次发起流式请求前，创建新的中断控制器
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
          Authorization: `Bearer ${apiKey}`,
        },
        onDownloadProgress(event) {
          const rawText = event.event?.target?.responseText || ""
          const lines = rawText.split("\n")
          for (const line of lines) {
            const trimmed = line.trim()
            if (!trimmed.startsWith("data:")) continue
            const jsonText = trimmed.replace(/^data:\s*/, "")
            if (jsonText === "[DONE]") {
              onDone?.()
              return
            }
            try {
              const data = JSON.parse(jsonText)
              const content = data.choices?.[0]?.delta?.content || ""
              if (content) {
                onChunk?.(content)
              }
            } catch (error) {
              // Day12 当前先忽略半截 JSON，等下一次下载进度补全
            }
          }
        },
      }
    )
    return response
  } catch (error) {
    if (error.name === "CanceledError" || error.code === "ERR_CANCELED") {
      onDone?.()
      return
    }

    onError?.(error)
    throw error
  }
}

// Day13 新增：提供给外部调用的“停止生成”方法
export const abortStream = () => {
  if (currentAbortController) {
    currentAbortController.abort()
    currentAbortController = null
  }
}