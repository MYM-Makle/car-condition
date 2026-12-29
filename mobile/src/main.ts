import { createApp } from 'vue'
import App from './App.vue'
import { router } from './router.ts'
import './fonts.css'
import './style.css'

const root = document.documentElement
root.dataset.theme = 'ceramic'
try {
  const saved = localStorage.getItem('eado_glass_theme')
  if (saved && ['obsidian','ceramic','champagne','custom'].includes(saved)) root.dataset.theme = saved
  root.dataset.mode = localStorage.getItem('eado_custom_mode') || 'dark'
  root.style.setProperty('--custom', localStorage.getItem('eado_custom_accent') || '#38bdf8')
} catch {}

const app = createApp(App).use(router)
void router.isReady().then(() => app.mount('#app'))
