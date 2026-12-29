<template>
  <div class="flex flex-col items-center justify-center text-center py-14 px-6 bg-white rounded-2xl border border-slate-200/70">
    <div class="w-16 h-16 rounded-2xl bg-brand-50 text-brand-500 flex items-center justify-center mb-4">
      <component :is="icon" class="w-8 h-8" />
    </div>
    <h3 class="text-base font-bold text-slate-900 mb-1.5">{{ title }}</h3>
    <p class="text-sm text-slate-500 max-w-md mb-6">{{ description }}</p>
    <slot name="action" />
  </div>
</template>

<script setup>
import { PackageOpen } from 'lucide-vue-next'

defineProps({
  icon: { type: [Object, Function], default: () => PackageOpen },
  title: { type: String, default: 'Belum ada data' },
  description: { type: String, default: 'Item yang Anda cari belum tersedia saat ini.' },
})
</script>
