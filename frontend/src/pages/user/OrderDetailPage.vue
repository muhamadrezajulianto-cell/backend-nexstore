<template>
  <div class="container-app py-6">
    <router-link to="/orders" class="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-600 mb-4">
      <ArrowLeft class="w-4 h-4" /> Kembali ke Riwayat Pesanan
    </router-link>

    <div v-if="loading" class="card p-8 h-64 skeleton"></div>

    <div v-else-if="order" class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div class="lg:col-span-8 space-y-5">
        <!-- Header Card -->
        <div class="card p-6">
          <div class="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div>
              <div class="flex items-center gap-2">
                <h1 class="text-xl font-extrabold text-slate-900">{{ order.orderNumber }}</h1>
              </div>
              <p class="text-xs text-slate-500 mt-1">Dibuat pada {{ formatDate(order.createdAt, true) }}</p>
            </div>
            <div class="flex items-center gap-2">
              <router-link
                :to="`/track/${order.orderNumber}`"
                class="btn-outline-brand !py-1.5 !px-3 text-xs"
              >
                <Truck class="w-3.5 h-3.5" /> Lacak Pesanan
              </router-link>
              <span
                class="text-xs font-bold px-3 py-1.5 rounded-full border"
                :class="ORDER_STATUS_META[order.status]?.cls"
              >
                {{ ORDER_STATUS_META[order.status]?.label || order.status }}
              </span>
            </div>
          </div>

          <div v-if="order.trackingNumber" class="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex items-center justify-between">
            <span class="text-slate-600">Kurir: <strong>{{ order.shippingCourier }}</strong></span>
            <span class="text-slate-600">No. Resi: <strong class="text-brand-600">{{ order.trackingNumber }}</strong></span>
          </div>

          <!-- Status History -->
          <div class="mt-6">
            <h3 class="text-sm font-bold text-slate-900 mb-3">Riwayat Status Pesanan</h3>
            <ol class="relative border-l-2 border-slate-200 ml-2 space-y-4">
              <li v-for="(h, idx) in order.statusHistory" :key="idx" class="pl-5 relative">
                <span
                  class="absolute -left-[7px] top-1 w-3 h-3 rounded-full border-2 border-white"
                  :class="idx === order.statusHistory.length - 1 ? 'bg-brand-500 ring-2 ring-brand-200' : 'bg-slate-400'"
                ></span>
                <p class="text-xs font-bold text-slate-800">{{ ORDER_STATUS_META[h.status]?.label || h.status }}</p>
                <p class="text-xs text-slate-500">{{ h.note }}</p>
                <button
                  v-if="idx === order.statusHistory.length - 1 && order.deliveryProof?.url"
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
        </div>

        <!-- Products -->
        <div class="card p-6">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-sm font-bold text-slate-900">Produk yang Dipesan</h3>
            <span v-if="order.status === 'COMPLETED'" class="text-[11px] font-semibold text-brand-600">
              Pesanan selesai • Anda dapat memberi ulasan
            </span>
          </div>
          <div class="divide-y divide-slate-100">
            <div v-for="item in order.items" :key="item.product" class="py-4 first:pt-0 last:pb-0 space-y-3">
              <div class="flex items-center gap-4">
                <img :src="resolveImageUrl(item.image)" class="w-16 h-16 rounded-xl object-cover bg-slate-100 shrink-0" />
                <div class="flex-1 min-w-0">
                  <router-link :to="`/products/${item.slug}`" class="text-sm font-bold text-slate-900 hover:text-brand-600 line-clamp-1">
                    {{ item.name }}
                  </router-link>
                  <p class="text-xs text-slate-500 mt-0.5">{{ item.quantity }} x {{ formatRupiah(item.price) }}</p>
                </div>
                <p class="text-sm font-extrabold text-slate-900 shrink-0">{{ formatRupiah(item.subtotal) }}</p>
              </div>

              <!-- Inline Rating & Review for Completed Order -->
              <div v-if="order.status === 'COMPLETED'" class="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5">
                <div v-if="reviewedMap[item.product] && activeReviewId !== item.product" class="flex items-start justify-between gap-3">
                  <div>
                    <div class="flex items-center gap-1.5 mb-1">
                      <span class="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                        Sudah Diulas
                      </span>
                      <div class="flex items-center gap-0.5">
                        <Star
                          v-for="n in 5"
                          :key="n"
                          class="w-3.5 h-3.5"
                          :class="n <= reviewedMap[item.product].rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'"
                        />
                      </div>
                    </div>
                    <p class="text-xs text-slate-600">{{ reviewedMap[item.product].comment }}</p>
                  </div>
                  <button
                    type="button"
                    @click="openReviewForm(item.product, reviewedMap[item.product])"
                    class="text-xs font-semibold text-brand-600 hover:underline shrink-0"
                  >
                    Ubah
                  </button>
                </div>

                <form v-else-if="activeReviewId === item.product" @submit.prevent="submitReview(item.product)" class="space-y-3">
                  <div class="flex items-center justify-between">
                    <span class="text-xs font-bold text-slate-800">Beri Rating Produk</span>
                    <button type="button" @click="activeReviewId = null" class="text-xs text-slate-400 hover:text-slate-600">
                      Batal
                    </button>
                  </div>
                  <div class="flex items-center gap-1">
                    <button
                      v-for="n in 5"
                      :key="n"
                      type="button"
                      @click="reviewForm.rating = n"
                      class="p-0.5"
                      :aria-label="`Beri rating ${n} bintang`"
                    >
                      <Star
                        class="w-6 h-6 transition-colors"
                        :class="n <= reviewForm.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300 hover:text-amber-300'"
                      />
                    </button>
                    <span class="ml-2 text-xs font-bold text-slate-700">{{ reviewForm.rating }} / 5</span>
                  </div>
                  <textarea
                    v-model="reviewForm.comment"
                    rows="2"
                    required
                    minlength="3"
                    placeholder="Tulis pengalaman Anda dengan produk ini..."
                    class="input-field !py-2 text-xs"
                  ></textarea>
                  <div class="flex justify-end">
                    <button type="submit" :disabled="submittingReview" class="btn-primary !py-2 !px-4 text-xs">
                      {{ submittingReview ? 'Menyimpan...' : 'Kirim Ulasan' }}
                    </button>
                  </div>
                </form>

                <div v-else class="flex items-center justify-between gap-3">
                  <div class="flex items-center gap-2 min-w-0">
                    <span class="text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full shrink-0">
                      Belum Diulas
                    </span>
                    <p class="text-xs text-slate-600 truncate">Bagikan penilaian Anda untuk produk ini.</p>
                  </div>
                  <button
                    type="button"
                    @click="openReviewForm(item.product)"
                    class="btn-primary !py-1.5 !px-3.5 text-xs shrink-0"
                  >
                    <Star class="w-3.5 h-3.5" /> Beri Ulasan
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Shipping Address -->
        <div class="card p-6">
          <h3 class="text-sm font-bold text-slate-900 mb-2">Alamat Pengiriman</h3>
          <p class="text-sm font-bold text-slate-800">{{ order.shippingAddress.recipientName }} ({{ order.shippingAddress.phone }})</p>
          <p class="text-xs text-slate-600 mt-1">
            {{ order.shippingAddress.street }}, {{ order.shippingAddress.city }}, {{ order.shippingAddress.province }} {{ order.shippingAddress.postalCode }}
          </p>
          <p v-if="order.note" class="text-xs text-slate-500 mt-3 pt-3 border-t border-slate-100">
            Catatan: {{ order.note }}
          </p>
        </div>
      </div>

      <!-- Payment Card -->
      <div class="lg:col-span-4 space-y-4">
        <div class="card p-6 space-y-4">
          <div class="flex items-center justify-between">
            <h3 class="text-base font-extrabold text-slate-900">Pembayaran</h3>
            <span
              class="text-[11px] font-bold px-2.5 py-0.5 rounded-full border"
              :class="PAYMENT_STATUS_META[order.payment?.status]?.cls || 'bg-slate-100 text-slate-700'"
            >
              {{ PAYMENT_STATUS_META[order.payment?.status]?.label || order.payment?.status }}
            </span>
          </div>

          <div class="space-y-2 text-sm text-slate-600 border-b border-slate-100 pb-4">
            <div class="flex justify-between">
              <span>Metode</span>
              <span class="font-bold text-slate-900">
                {{ order.paymentMethod === 'BANK_TRANSFER' ? 'Transfer Bank' : order.paymentMethod === 'COD' ? 'COD (Bayar di Tempat)' : 'QRIS' }}
              </span>
            </div>
            <div class="flex justify-between">
              <span>Subtotal</span>
              <span>{{ formatRupiah(order.subtotal) }}</span>
            </div>
            <div class="flex justify-between">
              <span>Ongkir ({{ order.shippingCourier }})</span>
              <span>{{ order.shippingCost === 0 ? 'GRATIS' : formatRupiah(order.shippingCost) }}</span>
            </div>
          </div>
          <div class="flex justify-between items-baseline">
            <span class="text-sm font-bold text-slate-900">Total Bayar</span>
            <span class="text-xl font-extrabold text-brand-600">{{ formatRupiah(order.totalAmount) }}</span>
          </div>

          <!-- Instructions -->
          <div v-if="order.payment?.status === 'WAITING_FOR_PAYMENT'" class="p-4 rounded-xl bg-orange-50 border border-orange-200 text-xs space-y-2">
            <p class="font-bold text-brand-800">Instruksi Pembayaran</p>
            <template v-if="order.paymentMethod === 'BANK_TRANSFER'">
              <p>Bank: <strong>{{ order.payment.paymentInstructions?.bankName }}</strong></p>
              <p>No. Rekening: <strong class="text-sm tracking-wider">{{ order.payment.paymentInstructions?.accountNumber }}</strong></p>
              <p>Atas Nama: <strong>{{ order.payment.paymentInstructions?.accountHolder }}</strong></p>
            </template>
            <template v-else-if="order.paymentMethod === 'COD'">
              <p class="text-slate-700 leading-relaxed">
                Siapkan uang tunai sebesar <strong>{{ formatRupiah(order.totalAmount) }}</strong> untuk dibayarkan langsung kepada kurir saat pesanan diterima.
              </p>
            </template>
            <template v-else>
              <p>Kode Referensi QRIS:</p>
              <p class="font-mono text-[11px] bg-white p-2 rounded border border-orange-200 break-all">
                {{ order.payment.paymentInstructions?.qrString }}
              </p>
            </template>
          </div>

          <!-- Confirm Payment Button (for Bank Transfer / QRIS) -->
          <div v-if="order.paymentMethod !== 'COD' && order.payment?.status === 'WAITING_FOR_PAYMENT'">
            <button @click="simulateDemoPay" :disabled="acting" class="btn-primary w-full !py-2.5">
              {{ acting ? 'Memproses...' : 'Konfirmasi Pembayaran' }}
            </button>
          </div>

          <button
            v-if="order.status === 'SHIPPED'"
            @click="confirmReceived"
            :disabled="acting"
            class="btn-primary w-full !py-2.5"
          >
            Pesanan Diterima
          </button>

          <button
            v-if="order.status === 'WAITING_PAYMENT'"
            @click="cancelOrder"
            :disabled="acting"
            class="btn-secondary w-full !py-2.5 text-rose-600 hover:bg-rose-50 hover:border-rose-200"
          >
            Batalkan Pesanan
          </button>
        </div>
      </div>
    </div>

    <EmptyState v-else title="Pesanan tidak ditemukan" description="Periksa kembali tautan pesanan Anda." />

    <!-- Proof Lightbox Modal -->
    <teleport to="body">
      <div
        v-if="showProofModal && order?.deliveryProof?.url"
        @click.self="showProofModal = false"
        class="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-slate-900/75 backdrop-blur-[2px]"
      >
        <div class="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden">
          <div class="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 class="text-sm font-extrabold text-slate-900">Bukti Pengiriman</h3>
              <p class="text-[11px] text-slate-400">{{ order.orderNumber }}</p>
            </div>
            <button @click="showProofModal = false" class="text-slate-400 hover:text-slate-700">
              <X class="w-5 h-5" />
            </button>
          </div>
          <div class="bg-slate-950 flex items-center justify-center">
            <img :src="resolveImageUrl(order.deliveryProof.url)" alt="Bukti Pengiriman" class="max-h-[70vh] w-full object-contain" />
          </div>
          <div v-if="order.deliveryProof.note || order.deliveryProof.uploadedAt" class="px-5 py-3 text-xs text-slate-600 bg-slate-50">
            <p v-if="order.deliveryProof.note" class="font-medium text-slate-800">{{ order.deliveryProof.note }}</p>
            <p v-if="order.deliveryProof.uploadedAt" class="text-[11px] text-slate-400 mt-0.5">
              Diunggah pada {{ formatDate(order.deliveryProof.uploadedAt, true) }}
            </p>
          </div>
        </div>
      </div>
    </teleport>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowLeft, Star, Truck, Image as ImageIcon, X } from 'lucide-vue-next'
import api from '@/services/api'
import { useToastStore } from '@/stores/toast'
import {
  formatRupiah,
  formatDate,
  resolveImageUrl,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
  getApiError,
} from '@/composables/useFormat'
import EmptyState from '@/components/common/EmptyState.vue'

const route = useRoute()
const toast = useToastStore()
const loading = ref(true)
const order = ref(null)
const acting = ref(false)
const showProofModal = ref(false)
const reviewedMap = reactive({})
const activeReviewId = ref(null)
const submittingReview = ref(false)
const reviewForm = reactive({ rating: 5, comment: '' })

const loadExistingReviews = async () => {
  // Reset map so switching orders never leaks previous order reviews
  Object.keys(reviewedMap).forEach((k) => delete reviewedMap[k])
  if (!order.value || order.value.status !== 'COMPLETED') return
  try {
    const { data } = await api.get(`/reviews/order/${order.value._id}`)
    for (const r of data.data.reviews || []) {
      const pid = typeof r.product === 'object' ? r.product._id : r.product
      reviewedMap[pid] = { rating: r.rating, comment: r.comment }
    }
  } catch {
    // ignore review lookup error
  }
}

const openReviewForm = (productId, existing = null) => {
  activeReviewId.value = productId
  reviewForm.rating = existing?.rating || 5
  reviewForm.comment = existing?.comment || ''
}

const submitReview = async (productId) => {
  submittingReview.value = true
  try {
    const { data } = await api.post('/reviews', {
      productId,
      orderId: order.value._id,
      rating: reviewForm.rating,
      comment: reviewForm.comment,
    })
    reviewedMap[productId] = {
      rating: reviewForm.rating,
      comment: reviewForm.comment,
    }
    activeReviewId.value = null
    toast.success(data.message || 'Ulasan berhasil disimpan!')
  } catch (err) {
    toast.error(getApiError(err))
  } finally {
    submittingReview.value = false
  }
}

const fetchOrder = async () => {
  loading.value = true
  try {
    const { data } = await api.get(`/orders/${route.params.id}`)
    order.value = data.data.order
    await loadExistingReviews()
  } catch {
    order.value = null
  } finally {
    loading.value = false
  }
}

const simulateDemoPay = async () => {
  acting.value = true
  try {
    const { data } = await api.post(`/payments/order/${order.value._id}/demo-confirm`)
    toast.success(data.message, 5000)
    await fetchOrder()
  } catch (err) {
    toast.error(getApiError(err))
  } finally {
    acting.value = false
  }
}

const cancelOrder = async () => {
  acting.value = true
  try {
    const { data } = await api.post(`/orders/${order.value._id}/cancel`, { reason: 'Dibatalkan oleh pengguna.' })
    toast.success(data.message)
    await fetchOrder()
  } catch (err) {
    toast.error(getApiError(err))
  } finally {
    acting.value = false
  }
}

const confirmReceived = async () => {
  acting.value = true
  try {
    const { data } = await api.post(`/orders/${order.value._id}/complete`)
    toast.success(data.message)
    await fetchOrder()
  } catch (err) {
    toast.error(getApiError(err))
  } finally {
    acting.value = false
  }
}

onMounted(fetchOrder)
</script>
