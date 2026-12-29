import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useToastStore = defineStore('toast', () => {
  const toasts = ref([])

  const show = (message, type = 'success', duration = 3500) => {
    const id = Date.now() + Math.random()
    toasts.value.push({ id, message, type })
    setTimeout(() => {
      remove(id)
    }, duration)
  }

  const success = (msg, dur) => show(msg, 'success', dur)
  const error = (msg, dur = 4500) => show(msg, 'error', dur)
  const info = (msg, dur) => show(msg, 'info', dur)
  const warning = (msg, dur = 4000) => show(msg, 'warning', dur)

  const remove = (id) => {
    toasts.value = toasts.value.filter((t) => t.id !== id)
  }

  return { toasts, show, success, error, info, warning, remove }
})
