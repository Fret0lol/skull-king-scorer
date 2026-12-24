import { createApp } from 'vue'
import './style.css'
import App from './App.vue'

// iOS Safari doesn't always honour `touch-action: manipulation`, so rapid
// taps still trigger double-tap-to-zoom. Swallow the second tap's default
// action and replay it as a plain click so fast +/- taps keep registering.
let lastTouchEnd = 0
document.addEventListener(
  'touchend',
  (event) => {
    const now = Date.now()
    const isDoubleTap = now - lastTouchEnd < 350
    lastTouchEnd = now
    if (!isDoubleTap || event.touches.length > 0) return
    const target = event.target
    if (target.closest?.('input, select, textarea')) return
    event.preventDefault()
    target.click?.()
  },
  { passive: false },
)

createApp(App).mount('#app')
