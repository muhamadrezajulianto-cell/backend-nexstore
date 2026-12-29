<template>
  <teleport to="body">
    <div v-if="open" class="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px]">
      <div class="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-md w-full p-6">
        <h3 class="text-lg font-bold text-slate-900 mb-2">{{ title }}</h3>
        <p class="text-sm text-slate-600 mb-6">{{ message }}</p>
        <div class="flex items-center justify-end gap-3">
          <button type="button" class="btn-secondary" @click="$emit('cancel')">
            {{ cancelText }}
          </button>
          <button
            type="button"
            class="inline-flex items-center justify-center rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition-colors"
            :class="danger ? 'bg-rose-600 hover:bg-rose-700' : 'bg-brand-500 hover:bg-brand-600'"
            @click="$emit('confirm')"
          >
            {{ confirmText }}
          </button>
        </div>
      </div>
    </div>
  </teleport>
</template>

<script setup>
defineProps({
  open: Boolean,
  title: { type: String, default: 'Konfirmasi' },
  message: { type: String, default: 'Apakah Anda yakin ingin melanjutkan?' },
  confirmText: { type: String, default: 'Ya, Lanjutkan' },
  cancelText: { type: String, default: 'Batal' },
  danger: { type: Boolean, default: false },
})
defineEmits(['confirm', 'cancel'])
</script>
