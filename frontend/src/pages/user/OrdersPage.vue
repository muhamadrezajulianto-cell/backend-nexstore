<template>
  <div class="container-app py-6">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
      <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900">Riwayat Pesanan</h1>
      <select v-model="statusFilter" @change="fetchOrders" class="input-field !w-auto !py-2 text-xs sm:text-sm">
        <option value="">Semua Status</option>
        <option value="WAITING_PAYMENT">Menunggu Pembayaran</option>
        <option value="PROCESSING">Diproses</option>
        <option value="PACKED">Dikemas</option>
        <option value="SHIPPED">Dikirim</option>
        <option value="COMPLETED">Selesai</option>
        <option value="CANCELLED">Dibatalkan</option>
      </select>
    </div>

    <div v-if="loading" class="space-y-4">
      <div v-for="n in 3" :key="n" class="card p-5 h-32 skeleton"></div>
    </div>

    <div v-else-if="orders.length > 0" class="space-y-4">
      <div v-for="order in orders" :key="order._id" class="card p-5 hover:border-brand-200 transition-colors">
        <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div class="flex items-center gap-3">
            <span class="text-sm font-extrabold text-slate-900">{{ order.orderNumber }}</span>
            <span class="text-xs text-slate-400">{{ formatDate(order.createdAt, true) }}</span>
          </div>
          <span
            class="text-[11px] font-bold px-2.5 py-1 rounded-full border"
            :class="ORDER_STATUS_META[order.status]?.cls || 'bg-slate-100 text-slate-700'"
          >
            {{ ORDER_STATUS_META[order.status]?.label || order.status }}
          </span>
        </div>

        <div class="py-4 flex items-center gap-4">
          <img
            :src="resolveImageUrl(order.items?.[0]?.image)"
            class="w-16 h-16 rounded-xl object-cover bg-slate-100 shrink-0"
          />
          <div class="flex-1 min-w-0">
            <p class="text-sm font-bold text-slate-900 line-clamp-1">{{ order.items?.[0]?.name }}</p>
            <p class="text-xs text-slate-500 mt-0.5">
              {{ order.items?.[0]?.quantity }} x {{ formatRupiah(order.items?.[0]?.price) }}
              <span v-if="order.items.length > 1"> • +{{ order.items.length - 1 }} produk lainnya</span>
            </p>
          </div>
          <div class="text-right shrink-0">
            <p class="text-[11px] text-slate-400">Total Belanja</p>
            <p class="text-base font-extrabold text-brand-600">{{ formatRupiah(order.totalAmount) }}</p>
          </div>
        </div>

        <div class="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-end gap-2">
          <router-link :to="`/track/${order.orderNumber}`" class="btn-secondary !py-2 !px-4 text-xs">
            Lacak Pesanan
          </router-link>
          <router-link
            v-if="order.status === 'COMPLETED'"
            :to="`/orders/${order._id}`"
            class="btn-primary !py-2 !px-4 text-xs"
          >
            Beri Ulasan
          </router-link>
          <router-link :to="`/orders/${order._id}`" class="btn-outline-brand !py-2 !px-4 text-xs">
            Lihat Detail
          </router-link>
        </div>
      </div>
    </div>

    <EmptyState
      v-else
      :icon="Package"
      title="Belum ada pesanan"
      description="Pesanan yang Anda buat akan muncul di sini beserta status pengirimannya."
    >
      <template #action>
        <router-link to="/products" class="btn-primary">Mulai Belanja</router-link>
      </template>
    </EmptyState>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { Package } from 'lucide-vue-next'
import api from '@/services/api'
import { formatRupiah, formatDate, resolveImageUrl, ORDER_STATUS_META } from '@/composables/useFormat'
import EmptyState from '@/components/common/EmptyState.vue'

const loading = ref(true)
const orders = ref([])
const statusFilter = ref('')

const fetchOrders = async () => {
  loading.value = true
  try {
    const params = statusFilter.value ? { status: statusFilter.value } : {}
    const { data } = await api.get('/orders/my', { params })
    orders.value = data.data.orders || []
  } finally {
    loading.value = false
  }
}

onMounted(fetchOrders)
</script>
