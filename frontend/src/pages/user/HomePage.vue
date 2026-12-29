<template>
  <div class="container-app py-5 sm:py-7 space-y-10">
    <!-- Hero Banner Carousel -->
    <section class="relative rounded-3xl overflow-hidden bg-gradient-to-r from-brand-600 to-brand-500 shadow-card min-h-[260px] sm:min-h-[340px]">
      <div v-if="banners.length > 0" class="relative h-[260px] sm:h-[340px]">
        <img
          :src="resolveImageUrl(activeBanner.image?.url)"
          :alt="activeBanner.title"
          class="absolute inset-0 w-full h-full object-cover"
        />
        <div class="absolute inset-0 bg-gradient-to-r from-slate-900/80 via-slate-900/45 to-transparent"></div>
        <div class="relative z-10 h-full flex flex-col justify-center px-6 sm:px-12 max-w-2xl">
          <span
            v-if="activeBanner.badgeText"
            class="inline-flex w-fit items-center rounded-full bg-brand-500 px-3 py-1 text-[11px] font-bold text-white uppercase tracking-wider mb-3"
          >
            {{ activeBanner.badgeText }}
          </span>
          <h1 class="text-2xl sm:text-4xl font-extrabold text-white leading-tight tracking-tight">
            {{ activeBanner.title }}
          </h1>
          <p v-if="activeBanner.subtitle" class="mt-2.5 text-sm sm:text-base text-slate-200 line-clamp-2">
            {{ activeBanner.subtitle }}
          </p>
          <div class="mt-6">
            <router-link :to="activeBanner.ctaLink || '/products'" class="btn-primary !px-6 !py-3">
              {{ activeBanner.ctaText || 'Belanja Sekarang' }}
              <ArrowRight class="w-4 h-4" />
            </router-link>
          </div>
        </div>

        <!-- Dots -->
        <div v-if="banners.length > 1" class="absolute bottom-4 left-6 sm:left-12 z-10 flex items-center gap-2">
          <button
            v-for="(b, idx) in banners"
            :key="b._id"
            @click="bannerIdx = idx"
            class="h-2 rounded-full transition-all"
            :class="idx === bannerIdx ? 'w-7 bg-brand-500' : 'w-2 bg-white/50 hover:bg-white/80'"
            :aria-label="`Banner ${idx + 1}`"
          ></button>
        </div>
      </div>

      <!-- Fallback hero if no banners exist yet in DB -->
      <div v-else class="relative h-[260px] sm:h-[320px] flex flex-col justify-center px-6 sm:px-12 max-w-2xl">
        <span class="inline-flex w-fit items-center rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold text-white uppercase tracking-wider mb-3">
          Selamat Datang di {{ storefront.settings.storeName }}
        </span>
        <h1 class="text-2xl sm:text-4xl font-extrabold text-white leading-tight">
          Temukan Produk Berkualitas dengan Harga Terbaik
        </h1>
        <p class="mt-2.5 text-sm sm:text-base text-orange-100">
          Belanja mudah, cepat, dan aman dari berbagai kategori pilihan.
        </p>
        <div class="mt-6">
          <router-link to="/products" class="inline-flex items-center gap-2 rounded-xl bg-white text-brand-600 font-bold text-sm px-6 py-3 hover:bg-orange-50 transition-colors">
            Mulai Belanja <ArrowRight class="w-4 h-4" />
          </router-link>
        </div>
      </div>
    </section>

    <!-- Trust Highlights -->
    <section class="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      <div v-for="perk in perks" :key="perk.title" class="bg-white rounded-2xl border border-slate-200/70 p-4 flex items-center gap-3">
        <div class="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
          <component :is="perk.icon" class="w-5 h-5" />
        </div>
        <div class="min-w-0">
          <p class="text-xs sm:text-sm font-bold text-slate-900 truncate">{{ perk.title }}</p>
          <p class="text-[11px] text-slate-500 truncate">{{ perk.desc }}</p>
        </div>
      </div>
    </section>

    <!-- Categories -->
    <section>
      <div class="flex items-center justify-between mb-4">
        <h2 class="text-lg sm:text-xl font-extrabold text-slate-900">Kategori Pilihan</h2>
        <router-link to="/products" class="text-xs sm:text-sm font-semibold text-brand-600 hover:underline flex items-center gap-1">
          Lihat semua <ChevronRight class="w-4 h-4" />
        </router-link>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        <router-link
          v-for="cat in storefront.categories"
          :key="cat._id"
          :to="`/category/${cat.slug}`"
          class="group bg-white rounded-2xl border border-slate-200/70 p-4 flex flex-col items-center text-center hover:border-brand-300 hover:shadow-card-hover transition-all"
        >
          <div class="w-12 h-12 rounded-2xl bg-brand-50 text-brand-600 group-hover:bg-brand-500 group-hover:text-white flex items-center justify-center mb-2.5 transition-colors">
            <CategoryIcon :name="cat.icon" custom-class="w-6 h-6" />
          </div>
          <span class="text-xs font-semibold text-slate-800 line-clamp-2 leading-tight">{{ cat.name }}</span>
          <span class="text-[10px] text-slate-400 mt-1">{{ cat.productCount || 0 }} produk</span>
        </router-link>
      </div>
    </section>

    <!-- Best Sellers -->
    <section>
      <div class="flex items-center justify-between mb-4">
        <div class="flex items-center gap-2">
          <div class="w-1.5 h-6 rounded-full bg-brand-500"></div>
          <h2 class="text-lg sm:text-xl font-extrabold text-slate-900">Produk Terlaris</h2>
        </div>
        <router-link to="/products?sort=bestseller" class="text-xs sm:text-sm font-semibold text-brand-600 hover:underline flex items-center gap-1">
          Lihat semua <ChevronRight class="w-4 h-4" />
        </router-link>
      </div>

      <div v-if="loading" class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        <ProductCardSkeleton v-for="n in 6" :key="n" />
      </div>
      <div v-else-if="bestSellers.length > 0" class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        <ProductCard v-for="p in bestSellers" :key="p._id" :product="p" />
      </div>
      <EmptyState v-else title="Belum ada produk" description="Tambahkan produk melalui dashboard admin atau jalankan script seed." />
    </section>

    <!-- Newest Products -->
    <section v-if="loading || newest.length > 0">
      <div class="flex items-center justify-between mb-4">
        <div class="flex items-center gap-2">
          <div class="w-1.5 h-6 rounded-full bg-slate-900"></div>
          <h2 class="text-lg sm:text-xl font-extrabold text-slate-900">Produk Terbaru</h2>
        </div>
        <router-link to="/products?sort=newest" class="text-xs sm:text-sm font-semibold text-brand-600 hover:underline flex items-center gap-1">
          Lihat semua <ChevronRight class="w-4 h-4" />
        </router-link>
      </div>
      <div v-if="loading" class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        <ProductCardSkeleton v-for="n in 6" :key="n" />
      </div>
      <div v-else class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        <ProductCard v-for="p in newest" :key="p._id" :product="p" />
      </div>
    </section>

    <!-- Recommended Products -->
    <section v-if="loading || recommended.length > 0">
      <div class="flex items-center justify-between mb-4">
        <div class="flex items-center gap-2">
          <div class="w-1.5 h-6 rounded-full bg-brand-500"></div>
          <h2 class="text-lg sm:text-xl font-extrabold text-slate-900">Rekomendasi Untuk Anda</h2>
        </div>
        <router-link to="/products" class="text-xs sm:text-sm font-semibold text-brand-600 hover:underline flex items-center gap-1">
          Jelajahi katalog <ChevronRight class="w-4 h-4" />
        </router-link>
      </div>
      <div v-if="loading" class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        <ProductCardSkeleton v-for="n in 5" :key="n" />
      </div>
      <div v-else class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
        <ProductCard v-for="p in recommended" :key="p._id" :product="p" />
      </div>
      <div class="mt-8 text-center">
        <router-link to="/products" class="btn-outline-brand !px-8">
          Lihat Semua Produk
        </router-link>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { ArrowRight, ChevronRight, Truck, ShieldCheck, RefreshCcw, Headphones } from 'lucide-vue-next'
import api from '@/services/api'
import { useStorefrontStore } from '@/stores/store'
import { resolveImageUrl } from '@/composables/useFormat'
import ProductCard from '@/components/product/ProductCard.vue'
import ProductCardSkeleton from '@/components/product/ProductCardSkeleton.vue'
import CategoryIcon from '@/components/common/CategoryIcon.vue'
import EmptyState from '@/components/common/EmptyState.vue'

const storefront = useStorefrontStore()
const loading = ref(true)
const banners = ref([])
const bannerIdx = ref(0)
const bestSellers = ref([])
const newest = ref([])
const recommended = ref([])
let slideTimer = null

const activeBanner = computed(() => banners.value[bannerIdx.value] || {})

const perks = [
  { icon: Truck, title: 'Pengiriman Cepat', desc: 'Layanan ke seluruh Indonesia' },
  { icon: ShieldCheck, title: 'Transaksi Aman', desc: 'Proteksi akun & pembayaran' },
  { icon: RefreshCcw, title: 'Jaminan Produk', desc: 'Kualitas terkurasi & asli' },
  { icon: Headphones, title: 'Dukungan Responsif', desc: 'Siap membantu setiap hari' },
]

onMounted(async () => {
  try {
    const [bRes, bestRes, newRes, recRes] = await Promise.all([
      api.get('/banners?position=HERO'),
      api.get('/products?sort=bestseller&limit=6'),
      api.get('/products?sort=newest&limit=6'),
      api.get('/products?sort=rating&limit=12'),
    ])
    banners.value = bRes.data.data.banners || []
    bestSellers.value = bestRes.data.data.products || []
    newest.value = newRes.data.data.products || []
    recommended.value = recRes.data.data.products || []

    if (banners.value.length > 1) {
      slideTimer = setInterval(() => {
        bannerIdx.value = (bannerIdx.value + 1) % banners.value.length
      }, 6000)
    }
  } finally {
    loading.value = false
  }
})

onBeforeUnmount(() => {
  if (slideTimer) clearInterval(slideTimer)
})
</script>
