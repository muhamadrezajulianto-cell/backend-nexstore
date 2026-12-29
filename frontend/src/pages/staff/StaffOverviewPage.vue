<template>
  <div class="space-y-6">
    <!-- Staff KPIs -->
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div class="card p-5 flex items-center justify-between">
        <div>
          <p class="text-xs font-semibold text-slate-500">Produk Dikelola Saya</p>
          <p class="text-2xl font-extrabold text-slate-900 mt-1">{{ summary.myProductCount }}</p>
        </div>
        <div class="w-12 h-12 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center">
          <Package class="w-6 h-6" />
        </div>
      </div>
      <div class="card p-5 flex items-center justify-between">
        <div>
          <p class="text-xs font-semibold text-slate-500">Total Produk Toko</p>
          <p class="text-2xl font-extrabold text-slate-900 mt-1">{{ summary.totalProducts }}</p>
        </div>
        <div class="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
          <Layers class="w-6 h-6" />
        </div>
      </div>
      <div class="card p-5 flex items-center justify-between">
        <div>
          <p class="text-xs font-semibold text-slate-500">Stok Menipis (≤10)</p>
          <p class="text-2xl font-extrabold text-amber-600 mt-1">{{ summary.lowStockCount }}</p>
        </div>
        <div class="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
          <AlertTriangle class="w-6 h-6" />
        </div>
      </div>
    </div>

    <!-- Active Permissions -->
    <div class="card p-5">
      <h3 class="text-sm font-bold text-slate-900 mb-2.5">Izin Akses Anda</h3>
      <div class="flex flex-wrap gap-2">
        <span
          v-for="perm in summary.permissions"
          :key="perm"
          class="px-3 py-1 rounded-full bg-brand-50 text-brand-700 border border-brand-200 text-xs font-semibold"
        >
          {{ STAFF_PERMISSION_LABELS[perm] || perm }}
        </span>
        <span v-if="!summary.permissions?.length" class="text-xs text-slate-400">
          Hubungi admin untuk mengatur izin pengelolaan.
        </span>
      </div>
    </div>

    <!-- Low Stock Table -->
    <div class="card p-6">
      <div class="flex items-center justify-between mb-4">
        <h3 class="text-base font-extrabold text-slate-900">Peringatan Stok Menipis</h3>
        <router-link to="/staff/products" class="text-xs font-bold text-brand-600 hover:underline">Kelola Stok</router-link>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead class="text-slate-400 border-b border-slate-100">
            <tr>
              <th class="pb-3">Produk</th>
              <th class="pb-3">Kategori</th>
              <th class="pb-3">Stok</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="p in lowStockProducts" :key="p._id">
              <td class="py-3 font-bold text-slate-800">{{ p.name }}</td>
              <td class="py-3 text-slate-500">{{ p.category?.name }}</td>
              <td class="py-3">
                <span class="px-2 py-0.5 rounded bg-rose-50 text-rose-700 font-bold">{{ p.stock }} pcs</span>
              </td>
            </tr>
            <tr v-if="lowStockProducts.length === 0">
              <td colspan="3" class="py-6 text-center text-slate-400">Semua stok produk dalam kondisi aman.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { Package, Layers, AlertTriangle } from 'lucide-vue-next'
import api from '@/services/api'
import { STAFF_PERMISSION_LABELS } from '@/composables/useFormat'

const summary = ref({ myProductCount: 0, totalProducts: 0, lowStockCount: 0, permissions: [] })
const lowStockProducts = ref([])

onMounted(async () => {
  const { data } = await api.get('/admin/staff/dashboard')
  summary.value = data.data.summary
  lowStockProducts.value = data.data.lowStockProducts || []
})
</script>
