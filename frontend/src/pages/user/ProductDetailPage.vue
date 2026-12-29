<template>
  <div class="container-app py-6">
    <!-- Loading -->
    <div v-if="loading" class="card p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div class="lg:col-span-5 aspect-square skeleton rounded-2xl"></div>
      <div class="lg:col-span-7 space-y-4">
        <div class="h-6 skeleton w-3/4"></div>
        <div class="h-8 skeleton w-1/3"></div>
        <div class="h-24 skeleton w-full"></div>
        <div class="h-12 skeleton w-1/2"></div>
      </div>
    </div>

    <div v-else-if="product" class="space-y-8">
      <!-- Breadcrumb -->
      <nav class="text-xs text-slate-500 flex items-center gap-1.5 flex-wrap">
        <router-link to="/" class="hover:text-brand-600">Beranda</router-link>
        <ChevronRight class="w-3.5 h-3.5" />
        <router-link :to="`/category/${product.category?.slug}`" class="hover:text-brand-600">
          {{ product.category?.name }}
        </router-link>
        <ChevronRight class="w-3.5 h-3.5" />
        <span class="text-slate-800 font-medium truncate max-w-xs">{{ product.name }}</span>
      </nav>

      <!-- Main card -->
      <div class="card p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <!-- Gallery -->
        <div class="lg:col-span-5 space-y-3">
          <div class="aspect-square rounded-2xl overflow-hidden bg-slate-100 border border-slate-200/70">
            <img :src="resolveImageUrl(activeImage)" :alt="product.name" class="w-full h-full object-cover" />
          </div>
          <div v-if="product.images?.length > 1" class="grid grid-cols-5 gap-2">
            <button
              v-for="(img, idx) in product.images"
              :key="idx"
              @click="activeImage = img.url"
              class="aspect-square rounded-xl overflow-hidden border-2 transition-colors"
              :class="activeImage === img.url ? 'border-brand-500' : 'border-transparent hover:border-slate-300'"
            >
              <img :src="resolveImageUrl(img.url)" class="w-full h-full object-cover" />
            </button>
          </div>
        </div>

        <!-- Details -->
        <div class="lg:col-span-7 flex flex-col">
          <div class="flex items-start justify-between gap-4">
            <div>
              <span class="inline-block rounded-lg bg-brand-50 text-brand-700 text-[11px] font-bold px-2.5 py-1 mb-2.5">
                {{ product.category?.name }}
              </span>
              <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 leading-snug">
                {{ product.name }}
              </h1>
            </div>
            <button
              @click="handleWishlist"
              class="w-10 h-10 rounded-xl border border-slate-200 flex items-center justify-center shrink-0 hover:bg-rose-50 hover:border-rose-200 transition-colors"
              :title="inWishlist ? 'Hapus dari Wishlist' : 'Simpan ke Wishlist'"
            >
              <Heart class="w-5 h-5" :class="inWishlist ? 'fill-rose-500 text-rose-500' : 'text-slate-500'" />
            </button>
          </div>

          <!-- Stats -->
          <div class="flex items-center gap-4 mt-3 text-sm text-slate-600 flex-wrap">
            <span class="flex items-center gap-1 font-bold text-slate-800">
              <Star class="w-4 h-4 fill-amber-400 text-amber-400" />
              {{ (product.rating || 0).toFixed(1) }}
              <span class="font-normal text-slate-500">({{ product.reviewCount || 0 }} ulasan)</span>
            </span>
            <span class="text-slate-300">|</span>
            <span><strong class="text-slate-800">{{ product.soldCount || 0 }}</strong> Terjual</span>
            <span class="text-slate-300">|</span>
            <span :class="product.stock > 0 ? 'text-emerald-600 font-semibold' : 'text-rose-600 font-semibold'">
              {{ product.stock > 0 ? `Stok tersedia: ${product.stock}` : 'Stok habis' }}
            </span>
          </div>

          <!-- Price box -->
          <div class="mt-5 p-4 rounded-2xl bg-orange-50/70 border border-orange-100">
            <div class="flex items-baseline gap-3 flex-wrap">
              <span class="text-2xl sm:text-3xl font-extrabold text-brand-600">
                {{ formatRupiah(effectivePrice) }}
              </span>
              <span v-if="discount > 0" class="text-base text-slate-400 line-through">
                {{ formatRupiah(product.price) }}
              </span>
              <span v-if="discount > 0" class="rounded-lg bg-brand-500 text-white text-xs font-bold px-2 py-0.5">
                Hemat {{ discount }}%
              </span>
            </div>
          </div>

          <!-- Quantity -->
          <div class="mt-6 flex items-center gap-4">
            <span class="text-sm font-semibold text-slate-700">Jumlah</span>
            <div class="inline-flex items-center rounded-xl border border-slate-200 bg-white">
              <button
                @click="qty = Math.max(1, qty - 1)"
                class="w-10 h-10 flex items-center justify-center text-slate-600 hover:bg-slate-50 rounded-l-xl"
              >
                <Minus class="w-4 h-4" />
              </button>
              <input
                v-model.number="qty"
                type="number"
                min="1"
                :max="product.stock"
                class="w-14 text-center text-sm font-bold text-slate-900 focus:outline-none"
              />
              <button
                @click="qty = Math.min(product.stock, qty + 1)"
                class="w-10 h-10 flex items-center justify-center text-slate-600 hover:bg-slate-50 rounded-r-xl"
              >
                <Plus class="w-4 h-4" />
              </button>
            </div>
          </div>

          <!-- CTA buttons -->
          <div class="mt-6 flex flex-col sm:flex-row gap-3">
            <button
              :disabled="product.stock === 0 || adding"
              @click="addToCart(false)"
              class="btn-outline-brand flex-1 !py-3"
            >
              <ShoppingCart class="w-4 h-4" />
              {{ adding ? 'Menambahkan...' : 'Masukkan Keranjang' }}
            </button>
            <button
              :disabled="product.stock === 0 || adding"
              @click="addToCart(true)"
              class="btn-primary flex-1 !py-3"
            >
              Beli Sekarang
            </button>
          </div>

          <!-- Meta info -->
          <div class="mt-6 pt-5 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs text-slate-500">
            <div>
              <span class="block text-slate-400">Berat</span>
              <span class="font-semibold text-slate-800">{{ product.weight || 500 }} gram</span>
            </div>
            <div v-if="product.sku">
              <span class="block text-slate-400">SKU</span>
              <span class="font-semibold text-slate-800">{{ product.sku }}</span>
            </div>
            <div>
              <span class="block text-slate-400">Status</span>
              <span class="font-semibold text-emerald-600">Original & Terjamin</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Description -->
      <div class="card p-6 sm:p-8">
        <h2 class="text-lg font-extrabold text-slate-900 mb-3">Deskripsi Produk</h2>
        <p class="text-sm text-slate-600 leading-relaxed whitespace-pre-line">{{ product.description }}</p>
      </div>

      <!-- Reviews -->
      <div class="card p-6 sm:p-8 space-y-6">
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-extrabold text-slate-900">Ulasan Pembeli ({{ reviews.length }})</h2>
          <div class="flex items-center gap-1.5 text-sm font-bold text-slate-800">
            <Star class="w-5 h-5 fill-amber-400 text-amber-400" />
            <span>{{ (product.rating || 0).toFixed(1) }} / 5.0</span>
          </div>
        </div>

        <p class="text-xs text-slate-500 bg-slate-50 border border-slate-200/70 rounded-xl px-3.5 py-2.5">
          Ulasan hanya dapat diberikan oleh pembeli melalui halaman <strong>Pesanan Saya</strong> setelah pesanan berstatus <strong>Selesai</strong>.
        </p>

        <div v-if="reviews.length > 0" class="divide-y divide-slate-100">
          <div v-for="rev in reviews" :key="rev._id" class="py-4 first:pt-0">
            <div class="flex items-center justify-between mb-1.5">
              <div class="flex items-center gap-2.5">
                <div class="w-8 h-8 rounded-full bg-brand-100 text-brand-700 font-bold text-xs flex items-center justify-center">
                  {{ (rev.user?.name || 'U').slice(0, 2).toUpperCase() }}
                </div>
                <div>
                  <p class="text-sm font-bold text-slate-800">{{ rev.user?.name || 'Pengguna' }}</p>
                  <div class="flex items-center gap-0.5">
                    <Star
                      v-for="n in 5"
                      :key="n"
                      class="w-3 h-3"
                      :class="n <= rev.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'"
                    />
                  </div>
                </div>
              </div>
              <span class="text-xs text-slate-400">{{ formatDate(rev.createdAt) }}</span>
            </div>
            <p class="text-sm text-slate-600 ml-10">{{ rev.comment }}</p>
          </div>
        </div>
        <p v-else class="text-sm text-slate-500">Belum ada ulasan untuk produk ini.</p>
      </div>

      <!-- Related products -->
      <section v-if="related.length > 0">
        <h2 class="text-lg sm:text-xl font-extrabold text-slate-900 mb-4">Produk Terkait</h2>
        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          <ProductCard v-for="p in related" :key="p._id" :product="p" />
        </div>
      </section>
    </div>

    <EmptyState v-else title="Produk tidak ditemukan" description="Produk mungkin sudah dihapus atau tautan tidak valid.">
      <template #action>
        <router-link to="/products" class="btn-primary">Lihat Semua Produk</router-link>
      </template>
    </EmptyState>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ChevronRight, Heart, Star, Minus, Plus, ShoppingCart } from 'lucide-vue-next'
import api from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import { useCartStore } from '@/stores/cart'
import { useWishlistStore } from '@/stores/wishlist'
import { useToastStore } from '@/stores/toast'
import {
  formatRupiah,
  formatDate,
  getEffectivePrice,
  getDiscountPercent,
  resolveImageUrl,
  getApiError,
} from '@/composables/useFormat'
import ProductCard from '@/components/product/ProductCard.vue'
import EmptyState from '@/components/common/EmptyState.vue'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const cartStore = useCartStore()
const wishlistStore = useWishlistStore()
const toast = useToastStore()

const loading = ref(true)
const product = ref(null)
const reviews = ref([])
const related = ref([])
const activeImage = ref('')
const qty = ref(1)
const adding = ref(false)

const effectivePrice = computed(() => getEffectivePrice(product.value))
const discount = computed(() => getDiscountPercent(product.value))
const inWishlist = computed(() => product.value && wishlistStore.isInWishlist(product.value._id))

const loadProduct = async () => {
  loading.value = true
  try {
    const { data } = await api.get(`/products/${route.params.slug}`)
    product.value = data.data.product
    reviews.value = data.data.reviews || []
    related.value = data.data.related || []
    activeImage.value = product.value.images?.[0]?.url || ''
    qty.value = 1
  } catch {
    product.value = null
  } finally {
    loading.value = false
  }
}

watch(() => route.params.slug, loadProduct, { immediate: true })

const addToCart = async (goCheckout = false) => {
  if (!authStore.isAuthenticated) {
    toast.info('Silakan login terlebih dahulu.')
    router.push({ name: 'login', query: { redirect: route.fullPath } })
    return
  }
  adding.value = true
  try {
    await cartStore.addItem(product.value._id, qty.value)
    toast.success('Produk berhasil ditambahkan ke keranjang!')
    if (goCheckout) router.push('/checkout')
  } catch (err) {
    toast.error(getApiError(err))
  } finally {
    adding.value = false
  }
}

const handleWishlist = async () => {
  if (!authStore.isAuthenticated) {
    toast.info('Silakan login untuk menyimpan wishlist.')
    router.push({ name: 'login', query: { redirect: route.fullPath } })
    return
  }
  try {
    const res = await wishlistStore.toggle(product.value._id)
    toast.success(res.message)
  } catch (err) {
    toast.error(getApiError(err))
  }
}
</script>
