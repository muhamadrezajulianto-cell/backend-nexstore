<template>
  <div class="container-app py-6">
    <!-- Header -->
    <div class="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
      <div>
        <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900">{{ pageTitle }}</h1>
        <p class="text-sm text-slate-500 mt-0.5">
          Menampilkan <strong class="text-slate-800">{{ pagination.total }}</strong> produk
          <span v-if="filters.search">untuk kata kunci "<strong class="text-brand-600">{{ filters.search }}</strong>"</span>
        </p>
      </div>

      <div class="flex items-center gap-2">
        <select v-model="filters.sort" @change="applyFilters(1)" class="input-field !w-auto !py-2 text-xs sm:text-sm">
          <option value="newest">Terbaru</option>
          <option value="bestseller">Terlaris</option>
          <option value="price_asc">Harga Terendah</option>
          <option value="price_desc">Harga Tertinggi</option>
          <option value="rating">Rating Tertinggi</option>
        </select>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <!-- Sidebar Filter -->
      <aside class="lg:col-span-3 space-y-4">
        <div class="card p-5 space-y-5 lg:sticky lg:top-32">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-bold text-slate-900 flex items-center gap-2">
              <SlidersHorizontal class="w-4 h-4 text-brand-500" /> Filter Produk
            </h3>
            <button @click="resetFilters" class="text-xs font-semibold text-brand-600 hover:underline">
              Reset
            </button>
          </div>

          <div>
            <label class="label-field">Kategori</label>
            <select v-model="filters.category" @change="applyFilters(1)" class="input-field !py-2">
              <option value="">Semua Kategori</option>
              <option v-for="cat in storefront.categories" :key="cat._id" :value="cat.slug">
                {{ cat.name }} ({{ cat.productCount || 0 }})
              </option>
            </select>
          </div>

          <div>
            <label class="label-field">Rentang Harga (Rp)</label>
            <div class="grid grid-cols-2 gap-2">
              <input v-model="filters.minPrice" type="number" min="0" placeholder="Min" class="input-field !py-2 !px-3 text-xs" />
              <input v-model="filters.maxPrice" type="number" min="0" placeholder="Max" class="input-field !py-2 !px-3 text-xs" />
            </div>
          </div>

          <label class="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
            <input v-model="filters.discounted" type="checkbox" class="rounded border-slate-300 text-brand-500 focus:ring-brand-500" />
            <span>Hanya produk diskon</span>
          </label>

          <button @click="applyFilters(1)" class="btn-primary w-full !py-2.5">
            Terapkan Filter
          </button>
        </div>
      </aside>

      <!-- Products Grid -->
      <div class="lg:col-span-9">
        <div v-if="loading" class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
          <ProductCardSkeleton v-for="n in 8" :key="n" />
        </div>

        <div v-else-if="products.length > 0">
          <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
            <ProductCard v-for="p in products" :key="p._id" :product="p" />
          </div>

          <!-- Pagination -->
          <div v-if="pagination.totalPages > 1" class="mt-8 flex items-center justify-center gap-1.5">
            <button
              :disabled="pagination.page <= 1"
              @click="applyFilters(pagination.page - 1)"
              class="btn-secondary !px-3 !py-2 text-xs"
            >
              Sebelumnya
            </button>
            <button
              v-for="p in pagination.totalPages"
              :key="p"
              @click="applyFilters(p)"
              class="w-9 h-9 rounded-xl text-xs font-bold transition-colors"
              :class="p === pagination.page ? 'bg-brand-500 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'"
            >
              {{ p }}
            </button>
            <button
              :disabled="pagination.page >= pagination.totalPages"
              @click="applyFilters(pagination.page + 1)"
              class="btn-secondary !px-3 !py-2 text-xs"
            >
              Berikutnya
            </button>
          </div>
        </div>

        <EmptyState
          v-else
          title="Produk tidak ditemukan"
          description="Coba ubah kata kunci pencarian atau sesuaikan filter kategori dan harga."
        >
          <template #action>
            <button @click="resetFilters" class="btn-primary">Tampilkan Semua Produk</button>
          </template>
        </EmptyState>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { SlidersHorizontal } from 'lucide-vue-next'
import api from '@/services/api'
import { useStorefrontStore } from '@/stores/store'
import ProductCard from '@/components/product/ProductCard.vue'
import ProductCardSkeleton from '@/components/product/ProductCardSkeleton.vue'
import EmptyState from '@/components/common/EmptyState.vue'

const route = useRoute()
const router = useRouter()
const storefront = useStorefrontStore()

const loading = ref(true)
const products = ref([])
const pagination = reactive({ page: 1, limit: 12, total: 0, totalPages: 1 })

const filters = reactive({
  search: '',
  category: '',
  minPrice: '',
  maxPrice: '',
  sort: 'newest',
  discounted: false,
})

const pageTitle = computed(() => {
  if (route.meta.isCategory && route.params.slug) {
    const found = storefront.categories.find((c) => c.slug === route.params.slug)
    return found ? `Kategori: ${found.name}` : 'Kategori Produk'
  }
  if (route.meta.isSearch || filters.search) return 'Hasil Pencarian'
  if (filters.discounted) return 'Promo & Diskon'
  return 'Semua Produk'
})

const syncFromRoute = () => {
  filters.search = route.query.q || route.query.search || ''
  filters.category = route.params.slug || route.query.category || ''
  filters.minPrice = route.query.minPrice || ''
  filters.maxPrice = route.query.maxPrice || ''
  filters.sort = route.query.sort || 'newest'
  filters.discounted = route.query.discounted === 'true'
  pagination.page = Number(route.query.page || 1)
}

const fetchProducts = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.page,
      limit: pagination.limit,
      sort: filters.sort,
    }
    if (filters.search) params.search = filters.search
    if (filters.category) params.category = filters.category
    if (filters.minPrice) params.minPrice = filters.minPrice
    if (filters.maxPrice) params.maxPrice = filters.maxPrice
    if (filters.discounted) params.discounted = 'true'

    const { data } = await api.get('/products', { params })
    products.value = data.data.products || []
    Object.assign(pagination, data.data.pagination)
  } finally {
    loading.value = false
  }
}

const applyFilters = (page = 1) => {
  const query = {}
  if (filters.search) query.q = filters.search
  if (filters.category) query.category = filters.category
  if (filters.minPrice) query.minPrice = filters.minPrice
  if (filters.maxPrice) query.maxPrice = filters.maxPrice
  if (filters.sort && filters.sort !== 'newest') query.sort = filters.sort
  if (filters.discounted) query.discounted = 'true'
  if (page > 1) query.page = page

  router.push({ name: 'products', query })
}

const resetFilters = () => {
  router.push({ name: 'products' })
}

watch(
  () => [route.fullPath],
  () => {
    syncFromRoute()
    fetchProducts()
  },
  { immediate: true }
)
</script>
