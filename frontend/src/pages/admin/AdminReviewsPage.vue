<template>
  <div class="card overflow-hidden">
    <div class="p-4 border-b border-slate-100">
      <h2 class="text-sm font-bold text-slate-900">Semua Ulasan Produk ({{ reviews.length }})</h2>
    </div>
    <div class="divide-y divide-slate-100">
      <div v-for="r in reviews" :key="r._id" class="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="space-y-1">
          <div class="flex items-center gap-2 text-xs">
            <span class="font-bold text-slate-900">{{ r.user?.name }}</span>
            <span class="text-slate-400">•</span>
            <span class="font-semibold text-brand-600">{{ r.product?.name }}</span>
            <span class="text-amber-500 font-bold">★ {{ r.rating }}</span>
          </div>
          <p class="text-sm text-slate-600">{{ r.comment }}</p>
          <p class="text-[11px] text-slate-400">{{ formatDate(r.createdAt, true) }}</p>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <button @click="toggleVis(r)" class="btn-secondary !py-1.5 !px-3 text-xs">
            {{ r.isVisible ? 'Sembunyikan' : 'Tampilkan' }}
          </button>
          <button @click="remove(r._id)" class="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-600 text-xs font-semibold hover:bg-rose-100">
            Hapus
          </button>
        </div>
      </div>
      <div v-if="reviews.length === 0" class="py-10 text-center text-sm text-slate-400">
        Belum ada ulasan produk.
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import api from '@/services/api'
import { useToastStore } from '@/stores/toast'
import { formatDate, getApiError } from '@/composables/useFormat'

const toast = useToastStore()
const reviews = ref([])

const fetchReviews = async () => {
  const { data } = await api.get('/reviews/admin/all')
  reviews.value = data.data.reviews || []
}

const toggleVis = async (r) => {
  try {
    const { data } = await api.patch(`/reviews/${r._id}/visibility`)
    r.isVisible = data.data.review.isVisible
    toast.success(data.message)
  } catch (err) {
    toast.error(getApiError(err))
  }
}

const remove = async (id) => {
  try {
    await api.delete(`/reviews/${id}`)
    toast.success('Ulasan dihapus.')
    await fetchReviews()
  } catch (err) {
    toast.error(getApiError(err))
  }
}

onMounted(fetchReviews)
</script>
