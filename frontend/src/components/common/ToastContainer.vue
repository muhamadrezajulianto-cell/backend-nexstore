<template>
  <div class="fixed top-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
    <transition-group
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="translate-y-2 opacity-0 scale-95"
      enter-to-class="translate-y-0 opacity-100 scale-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100 scale-100"
      leave-to-class="opacity-0 scale-95"
    >
      <div
        v-for="toast in toastStore.toasts"
        :key="toast.id"
        class="pointer-events-auto flex items-start gap-3 rounded-xl border bg-white px-4 py-3 shadow-lg"
        :class="typeBorder(toast.type)"
      >
        <CheckCircle2 v-if="toast.type === 'success'" class="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
        <AlertCircle v-else-if="toast.type === 'error'" class="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
        <AlertTriangle v-else-if="toast.type === 'warning'" class="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
        <Info v-else class="w-5 h-5 text-sky-500 shrink-0 mt-0.5" />
        <p class="text-sm font-medium text-slate-800 flex-1 leading-snug">{{ toast.message }}</p>
        <button
          @click="toastStore.remove(toast.id)"
          class="text-slate-400 hover:text-slate-600 transition-colors"
          aria-label="Tutup notifikasi"
        >
          <X class="w-4 h-4" />
        </button>
      </div>
    </transition-group>
  </div>
</template>

<script setup>
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-vue-next'
import { useToastStore } from '@/stores/toast'

const toastStore = useToastStore()

const typeBorder = (type) => {
  switch (type) {
    case 'success': return 'border-emerald-200'
    case 'error': return 'border-rose-200'
    case 'warning': return 'border-amber-200'
    default: return 'border-slate-200'
  }
}
</script>
