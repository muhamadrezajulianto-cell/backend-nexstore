<template>
  <div class="container-app py-8 max-w-4xl">
    <!-- Hero Search -->
    <div class="card p-6 sm:p-8 text-center mb-6">
      <div class="w-12 h-12 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center mx-auto mb-3">
        <Truck class="w-6 h-6" />
      </div>
      <h1 class="text-2xl font-extrabold text-slate-900">Lacak Pesanan</h1>
      <p class="text-sm text-slate-500 mt-1 max-w-md mx-auto">
        Masukkan nomor pesanan Anda (contoh: <strong class="text-slate-700">NXR-261230-49AF17</strong>) untuk melihat status pengiriman secara realtime.
      </p>

      <form @submit.prevent="handleSearch" class="mt-5 flex flex-col sm:flex-row gap-2.5 max-w-lg mx-auto">
        <input
          v-model="orderCode"
          type="text"
          required
          placeholder="Masukkan nomor pesanan (NXR-...)"
          class="input-field uppercase tracking-wide font-semibold"
        />
        <button type="submit" :disabled="loading" class="btn-primary shrink-0 !px-6">
          <Loader2 v-if="loading" class="w-4 h-4 animate-spin" />
          <Search v-else class="w-4 h-4" />
          <span>{{ loading ? 'Mencari...' : 'Lacak' }}</span>
        </button>
      </form>
    </div>

    <!-- Error state -->
    <div v-if="errorMsg" class="card p-6 text-center border-rose-200 bg-rose-50/60">
      <p class="text-sm font-bold text-rose-700">{{ errorMsg }}</p>
      <p class="text-xs text-rose-500 mt-1">Pastikan nomor pesanan ditulis lengkap dan benar.</p>
    </div>

    <!-- Tracking Result -->
    <div v-else-if="tracking" class="space-y-5">
      <!-- Status Overview & Stepper -->
      <div class="card p-6">
        <div class="flex flex-wrap items-start justify-between gap-3 pb-5 border-b border-slate-100">
          <div>
            <p class="text-xs text-slate-400 font-medium">Nomor Pesanan</p>
            <h2 class="text-xl font-extrabold text-slate-900 tracking-tight">{{ tracking.orderNumber }}</h2>
            <p class="text-xs text-slate-500 mt-0.5">
              Dipesan pada {{ formatDate(tracking.createdAt, true) }} • Tujuan: <strong class="text-slate-700">{{ tracking.destinationCity }}, {{ tracking.destinationProvince }}</strong>
            </p>
          </div>
          <span
            class="text-xs font-bold px-3 py-1.5 rounded-full border"
            :class="ORDER_STATUS_META[tracking.status]?.cls || 'bg-slate-100 text-slate-700'"
          >
            {{ ORDER_STATUS_META[tracking.status]?.label || tracking.status }}
          </span>
        </div>

        <!-- Cancelled Notice -->
        <div v-if="tracking.status === 'CANCELLED'" class="mt-5 p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-3">
          <XCircle class="w-5 h-5 text-rose-600 shrink-0" />
          <p class="text-sm font-semibold text-rose-700">Pesanan ini telah dibatalkan.</p>
        </div>

        <!-- 5-Step Progress Stepper -->
        <div v-else class="mt-6">
          <div class="grid grid-cols-5 gap-2 relative">
            <div
              v-for="(step, idx) in steps"
              :key="step.status"
              class="flex flex-col items-center text-center relative"
            >
              <!-- Connector line -->
              <div
                v-if="idx < steps.length - 1"
                class="hidden sm:block absolute top-4 left-1/2 w-full h-0.5 -z-0"
                :class="idx < currentStepIndex ? 'bg-brand-500' : 'bg-slate-200'"
              ></div>

              <div
                class="relative z-10 w-8 h-8 rounded-full flex items-center justify-center border-2 transition-colors"
                :class="idx <= currentStepIndex
                  ? 'bg-brand-500 border-brand-500 text-white'
                  : 'bg-white border-slate-200 text-slate-400'"
              >
                <component :is="step.icon" class="w-4 h-4" />
              </div>
              <span
                class="mt-2 text-[10px] sm:text-xs font-bold leading-tight"
                :class="idx <= currentStepIndex ? 'text-brand-600' : 'text-slate-400'"
              >
                {{ step.label }}
              </span>
            </div>
          </div>
        </div>

        <!-- Courier & Tracking Number -->
        <div class="mt-6 p-4 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div>
            <span class="text-slate-500 block">Kurir Pengiriman</span>
            <span class="text-sm font-bold text-slate-900">{{ tracking.shippingCourier || '-' }}</span>
          </div>
          <div class="flex items-center gap-2">
            <div class="text-right">
              <span class="text-slate-500 block">Nomor Resi</span>
              <span class="text-sm font-extrabold" :class="tracking.trackingNumber ? 'text-brand-600' : 'text-slate-400'">
                {{ tracking.trackingNumber || 'Belum tersedia' }}
              </span>
            </div>
            <button
              v-if="tracking.trackingNumber"
              type="button"
              @click="copyResi"
              class="btn-secondary !py-1.5 !px-3 text-xs"
            >
              <Copy class="w-3.5 h-3.5" /> Salin
            </button>
          </div>
        </div>
      </div>

      <!-- Timeline History -->
      <div class="card p-6">
        <h3 class="text-sm font-extrabold text-slate-900 mb-4">Riwayat Perjalanan Pesanan</h3>
        <ol class="relative border-l-2 border-slate-200 ml-2 space-y-4">
          <li v-for="(h, idx) in reversedHistory" :key="idx" class="pl-5 relative">
            <span
              class="absolute -left-[7px] top-1 w-3 h-3 rounded-full border-2 border-white"
              :class="idx === 0 ? 'bg-brand-500 ring-2 ring-brand-200' : 'bg-slate-400'"
            ></span>
            <p class="text-xs font-bold" :class="idx === 0 ? 'text-emerald-700' : 'text-slate-900'">
              {{ ORDER_STATUS_META[h.status]?.label || h.status }}
            </p>
            <p class="text-xs text-slate-600 mt-0.5">{{ h.note }}</p>
            <button
              v-if="idx === 0 && tracking.deliveryProof?.url"
              type="button"
              @click="showProofModal = true"
              class="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-sky-600 hover:text-sky-700 hover:underline"
            >
              <ImageIcon class="w-3.5 h-3.5" /> Lihat Bukti Pengiriman
            </button>
            <p class="text-[11px] text-slate-400 mt-0.5">{{ formatDate(h.updatedAt, true) }}</p>
          </li>
        </ol>
      </div>

      <!-- Ordered Items Summary -->
      <div class="card p-6">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-sm font-extrabold text-slate-900">Ringkasan Produk</h3>
          <span class="text-xs font-bold text-slate-500">
            {{ tracking.paymentMethod === 'BANK_TRANSFER' ? 'Transfer Bank' : tracking.paymentMethod === 'COD' ? 'COD (Bayar di Tempat)' : 'QRIS' }}
          </span>
        </div>
        <div class="divide-y divide-slate-100">
          <div v-for="(item, idx) in tracking.items" :key="idx" class="py-3 first:pt-0 last:pb-0 flex items-center gap-3.5">
            <img :src="resolveImageUrl(item.image)" class="w-14 h-14 rounded-xl object-cover bg-slate-100 shrink-0" />
            <div class="flex-1 min-w-0">
              <p class="text-sm font-bold text-slate-900 line-clamp-1">{{ item.name }}</p>
              <p class="text-xs text-slate-500">{{ item.quantity }} x {{ formatRupiah(item.price) }}</p>
            </div>
            <p class="text-sm font-extrabold text-slate-900 shrink-0">{{ formatRupiah(item.subtotal) }}</p>
          </div>
        </div>
        <div class="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
          <span class="text-sm font-bold text-slate-700">Total Pembayaran</span>
          <span class="text-lg font-extrabold text-brand-600">{{ formatRupiah(tracking.totalAmount) }}</span>
        </div>
      </div>
    </div>
    <!-- Proof Lightbox Modal -->
    <teleport to="body">
      <div
        v-if="showProofModal && tracking?.deliveryProof?.url"
        @click.self="showProofModal = false"
        class="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-slate-900/75 backdrop-blur-[2px]"
      >
        <div class="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden">
          <div class="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 class="text-sm font-extrabold text-slate-900">Bukti Pengiriman</h3>
              <p class="text-[11px] text-slate-400">{{ tracking.orderNumber }}</p>
            </div>
            <button @click="showProofModal = false" class="text-slate-400 hover:text-slate-700">
              <X class="w-5 h-5" />
            </button>
          </div>
          <div class="bg-slate-950 flex items-center justify-center">
            <img
              :src="resolveImageUrl(tracking.deliveryProof.url)"
              alt="Bukti Pengiriman"
              class="max-h-[70vh] w-full object-contain"
            />
          </div>
          <div v-if="tracking.deliveryProof.note || tracking.deliveryProof.uploadedAt" class="px-5 py-3 text-xs text-slate-600 bg-slate-50">
            <p v-if="tracking.deliveryProof.note" class="font-medium text-slate-800">{{ tracking.deliveryProof.note }}</p>
            <p v-if="tracking.deliveryProof.uploadedAt" class="text-[11px] text-slate-400 mt-0.5">
              Diunggah pada {{ formatDate(tracking.deliveryProof.uploadedAt, true) }}
            </p>
          </div>
        </div>
      </div>
    </teleport>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  Truck,
  Search,
  Loader2,
  Clock,
  RefreshCcw,
  Package,
  CheckCircle2,
  XCircle,
  Copy,
  Image as ImageIcon,
  X,
} from 'lucide-vue-next'
import api from '@/services/api'
import { useToastStore } from '@/stores/toast'
import { formatRupiah, formatDate, resolveImageUrl, ORDER_STATUS_META, getApiError } from '@/composables/useFormat'

const route = useRoute()
const router = useRouter()
const toast = useToastStore()

const orderCode = ref(String(route.params.orderNumber || route.query.order || ''))
const loading = ref(false)
const tracking = ref(null)
const errorMsg = ref('')
const showProofModal = ref(false)

const steps = [
  { status: 'WAITING_PAYMENT', label: 'Menunggu Bayar', icon: Clock },
  { status: 'PROCESSING', label: 'Diproses', icon: RefreshCcw },
  { status: 'PACKED', label: 'Dikemas', icon: Package },
  { status: 'SHIPPED', label: 'Dikirim', icon: Truck },
  { status: 'COMPLETED', label: 'Selesai', icon: CheckCircle2 },
]

const currentStepIndex = computed(() => {
  if (!tracking.value) return -1
  return steps.findIndex((s) => s.status === tracking.value.status)
})

const reversedHistory = computed(() => {
  if (!tracking.value?.statusHistory) return []
  return [...tracking.value.statusHistory].reverse()
})

const fetchTracking = async (code) => {
  const clean = String(code || '').trim().toUpperCase()
  if (!clean) return
  loading.value = true
  errorMsg.value = ''
  tracking.value = null
  try {
    const { data } = await api.get(`/orders/track/${encodeURIComponent(clean)}`)
    tracking.value = data.data.tracking
  } catch (err) {
    errorMsg.value = getApiError(err, 'Pesanan tidak ditemukan.')
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  const clean = orderCode.value.trim().toUpperCase()
  if (!clean) return
  if (route.params.orderNumber !== clean) {
    router.push(`/track/${encodeURIComponent(clean)}`)
  } else {
    fetchTracking(clean)
  }
}

const copyResi = async () => {
  try {
    await navigator.clipboard.writeText(tracking.value.trackingNumber)
    toast.success('Nomor resi berhasil disalin!')
  } catch {
    toast.info(`Nomor resi: ${tracking.value.trackingNumber}`)
  }
}

watch(
  () => route.params.orderNumber || route.query.order,
  (val) => {
    if (val) {
      orderCode.value = String(val).toUpperCase()
      fetchTracking(orderCode.value)
    }
  }
)

onMounted(() => {
  if (orderCode.value) {
    fetchTracking(orderCode.value)
  }
})
</script>
