import { createApp } from "vue"
import { createPinia } from "pinia"
import piniaPluginPersistedstate from "pinia-plugin-persistedstate"
import ElementPlus from "element-plus"
import "element-plus/dist/index.css"

import "./style.css"
import "./assets/base.css"
import App from "./App.vue"
import { useThemeStore } from "./stores/theme"

const app = createApp(App)
const pinia = createPinia()

pinia.use(piniaPluginPersistedstate)

app.use(pinia)
app.use(ElementPlus)
// 在挂载前先初始化主题
const themeStore = useThemeStore(pinia)
themeStore.initTheme()

app.mount("#app")
