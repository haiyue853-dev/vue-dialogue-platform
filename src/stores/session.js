import { defineStore } from "pinia"
import { ref, computed } from "vue"

const now = () => Date.now()

export const useSessionStore = defineStore("session", () => {
  // 默认先给一个会话，避免初始空状态下 push 报错
  const session = ref({
    默认会话: {
      messages: [],
      updatedAt: now(),
    },
  })

  // 当前查看的会话
  const curname = ref("默认会话")
  // 会话是否在侧栏可见（Day9 新增）
  const visibility = ref({
    默认会话: true,
  })

  // 记录“待激活空会话”（Day9 新增）
  // 场景：点了新建但还没发第一条消息
  const pendingConversation = ref(null)

  // 保证某个会话存在
  const ensureSession = (name) => {
    if (!session.value[name]) {
      session.value[name] = {
        messages: [],
        updatedAt: now(),
      }
    }
    if (visibility.value[name] === undefined) {
      visibility.value[name] = true
    }
  }

  // Day22 新增：创建一个空白会话，并初始化可见性
  const createEmptySession = (name) => {
    const sessionName = name || "默认会话"

    session.value[sessionName] = {
      messages: [],
      updatedAt: now(),
    }

    visibility.value[sessionName] = true
    return sessionName
  }

  // Day22 新增：从剩余会话中找最近活跃的会话名
  const getLatestSessionName = (excludeName) => {
    const candidates = Object.entries(session.value)
      .filter(([name]) => name !== excludeName)
      .sort((a, b) => (b[1].updatedAt || 0) - (a[1].updatedAt || 0))

    return candidates[0]?.[0] || null
  }
  //Day22新增：重命名迁移
  const renameSession = (oldName, newName) => {
    const trimedName = (newName || "").trim()
    if (!oldName || !session.value[oldName]) return { ok: false, message: "原会话不存在" }
    if (!trimedName) return { ok: false, message: "会话名不能为空" }
    if (oldName === trimedName) return { ok: true, name: oldName }
    if (session.value[trimedName]) return { ok: false, message: "会话名已存在" }

    session.value[trimedName] = session.value[oldName]
    delete session.value[oldName]

    visibility.value[trimedName] = visibility.value[oldName]
    delete visibility.value[oldName]
    if (pendingConversation.value === oldName) {
      pendingConversation.value = trimedName
    }
    if (curname.value === oldName) {
      curname.value = trimedName
    }

    return { ok: true, name: trimedName }

  }
  // Day22 新增：删除单个会话，并处理当前会话回退
  const removeSession = (name) => {
    if (!name || !session.value[name]) {
      return { ok: false, message: "会话不存在" }
    }

    delete session.value[name]
    delete visibility.value[name]

    if (pendingConversation.value === name) {
      pendingConversation.value = null
    }

    const remainingNames = Object.keys(session.value)

    if (remainingNames.length === 0) {
      const fallbackName = createEmptySession("默认会话")
      curname.value = fallbackName
      return { ok: true, current: fallbackName }
    }

    if (curname.value === name) {
      const fallbackName = getLatestSessionName()
      curname.value = fallbackName
      return { ok: true, current: fallbackName }
    }

    return { ok: true, current: curname.value }
  }
  // Day22 新增：清空全部会话，并恢复一个可用的默认空白会话
  const clearAllSessions = () => {
    session.value = {}
    visibility.value = {}
    pendingConversation.value = null

    const fallbackName = createEmptySession("默认会话")
    curname.value = fallbackName

    return fallbackName
  }



  // 切换当前会话
  const setCurrent = (name) => {
    const target = name || "默认会话"
    ensureSession(target)
    curname.value = target
  }

  // 往当前会话追加消息，并更新活跃时间
  const sessionpush = (msg) => {
    ensureSession(curname.value)
    session.value[curname.value].messages.push(msg)
    session.value[curname.value].updatedAt = now()
    // Day9 关键：空白会话首次有真实内容后，才显示在侧栏
    const hasContent = Boolean((msg?.content || "").trim())
    if (hasContent && visibility.value[curname.value] === false) {
      visibility.value[curname.value] = true
    }
    // 如果当前会话是 pending，且已经可见，清掉 pending 标记
    if (pendingConversation.value === curname.value && visibility.value[curname.value]) {
      pendingConversation.value = null
    }
  }


  // 读取当前会话消息
  const getcurmsgs = () => {
    ensureSession(curname.value)
    return session.value[curname.value].messages
  }

  // 新建会话并切换
  // Day9 关键：新建会话逻辑
  const newChat = () => {
    // 1) 如果已有 pending 且仍是空会话，直接切回去，不新建

    if (pendingConversation.value) {
      const pendingName = pendingConversation.value
      const pending = session.value[pendingName]
      if (pending && pending.messages.length === 0) {
        curname.value = pendingName
        return pendingName
      }
      // 如果 pending 已经不空了，清掉标记
      pendingConversation.value = null
    }


    // 2) 创建新的空会话（默认不显示）
    let index = 1
    let newName = `新对话${index}`
    while (session.value[newName]) {
      index++
      newName = `新对话${index}`
    }
    //Day22修改:创建空会话
    createEmptySession(newName)

    // 关键：新建空会话先隐藏
    visibility.value[newName] = false
    pendingConversation.value = newName
    curname.value = newName

    return newName
  }

  // 给侧栏展示用：会话名 + 预览 + 更新时间  
  // 给侧栏：只返回“可见会话”
  const sessionList = computed(() =>
    Object.entries(session.value)
      .filter(([name]) => visibility.value[name] !== false)
      .map(([name, data]) => {
        const lastMsg = data.messages[data.messages.length - 1]
        const preview = (lastMsg?.content || "").trim() || "暂无消息"
        return {
          name,
          updatedAt: data.updatedAt || 0,
          preview,
        }
      })
  )

  return {
    session,
    curname,
    visibility, // Day9 新增
    pendingConversation, // Day9 新增
    setCurrent,
    sessionpush,
    getcurmsgs,
    newChat,
    sessionList,
    createEmptySession,
    getLatestSessionName,
    renameSession,
    removeSession,
    clearAllSessions
  }


},
  {
    persist: true
  }
)
