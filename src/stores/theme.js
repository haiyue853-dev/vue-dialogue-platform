import { defineStore } from "pinia"
import { ref } from "vue"
export const useThemeStore = defineStore("theme", () => {
  // 当前主题，默认先用 light
  const theme = ref("light")

  const toggleTheme = () => {

    theme.value = theme.value === "light" ? "dark" : "light"
    // 保存本地
    localStorage.setItem("app-theme", theme.value)

    // 把主题挂到 html 标签上，方便 CSS 读取
    document.documentElement.setAttribute("data-theme", theme.value)
  }
  // 初始化主题，一打开就读取本地存储
  const initTheme = () => {
    const savedTheme = localStorage.getItem("app-theme")
    theme.value = savedTheme || "light"

    //  同步给html标签
    document.documentElement.setAttribute("data-theme", theme.value)
  }

  return {
    theme,
    toggleTheme,
    initTheme,
  }

}
)



