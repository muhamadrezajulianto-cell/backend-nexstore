<template>
  <div class="group bg-white rounded-2xl border border-slate-200/70 overflow-hidden shadow-card hover:shadow-card-hover hover:border-brand-200 transition-all duration-200 flex flex-col">
    <router-link :to="`/products/${product.slug}`" class="relative block aspect-square overflow-hidden bg-slate-100">
      <img
        :src="imageUrl"
        :alt="product.name"
        loading="lazy"
        class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
      />
      <span
        v-if="discount > 0"
        class="absolute top-2.5 left-2.5 rounded-lg bg-brand-500 px-2 py-0.5 text-[11px] font-bold text-white shadow-sm"
      >
        -{{ discount }}%
      </span>
      <span
        v-if="product.stock === 0"
        class="absolute inset-0 bg-slate-900/50 flex items-center justify-center text-white text-xs font-bold uppercase tracking-wider"
      >
        Stok Habis
      </span>
      <button
        type="button"
        @click.prevent="handleWishlist"
        class="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center shadow-sm hover:bg-white transition-colors"
        :aria-label="inWishlist ? 'Hapus dari wishlist' : 'Tambah ke wishlist'"
      >
        <Heart
          class="w-4 h-4 transition-colors"
          :class="inWishlist ? 'fill-rose-500 text-rose-500' : 'text-slate-500 hover:text-rose-500'"
        />
      </button>
    </router-link>

    <div class="p-3.5 flex flex-col flex-1">
      <router-link
        :to="`/products/${product.slug}`"
        class="text-[13px] font-medium text-slate-800 line-clamp-2 leading-snug group-hover:text-brand-600 transition-colors min-h-[2.4rem]"
      >
        {{ product.name }}
      </router-link>

      <div class="mt-2 flex flex-col">
        <span class="text-[15px] font-extrabold text-brand-600">
          {{ formatRupiah(effectivePrice) }}
        </span>
        <span v-if="discount > 0" class="text-[11px] text-slate-400 line-through">
          {{ formatRupiah(product.price) }}
        </span>
      </div>

      <div class="mt-auto pt-2.5 flex items-center justify-between text-[11px] text-slate-500">
        <div class="flex items-center gap-1">
          <Star class="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
          <span class="font-semibold text-slate-700">{{ (product.rating || 0).toFixed(1) }}</span>
          <span class="text-slate-300">•</span>
          <span>{{ product.soldCount || 0 }} terjual</span>
        </div>
        <button
          type="button"
          :disabled="product.stock === 0 || adding"
          @click.prevent="handleAddToCart"
          class="w-7 h-7 rounded-lg bg-brand-50 text-brand-600 hover:bg-brand-500 hover:text-white flex items-center justify-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          title="Tambah ke keranjang"
        >
          <ShoppingCart class="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Heart, Star, ShoppingCart } from 'lucide-vue-next'
import { formatRupiah, getEffectivePrice, getDiscountPercent, resolveImageUrl, getApiError } from '@/composables/useFormat'
import { useAuthStore } from '@/stores/auth'
import { useCartStore } from '@/stores/cart'
import { useWishlistStore } from '@/stores/wishlist'
import { useToastStore } from '@/stores/toast'

const props = defineProps({
  product: { type: Object, required: true },
})

const router = useRouter()
const authStore = useAuthStore()
const cartStore = useCartStore()
const wishlistStore = useWishlistStore()
const toast = useToastStore()
const adding = ref(false)

const imageUrl = computed(() => resolveImageUrl(props.product.images?.[0]?.url))
const effectivePrice = computed(() => getEffectivePrice(props.product))
const discount = computed(() => getDiscountPercent(props.product))
const inWishlist = computed(() => wishlistStore.isInWishlist(props.product._id))

const handleWishlist = async () => {
  if (!authStore.isAuthenticated) {
    toast.info('Silakan login untuk menyimpan ke wishlist.')
    router.push({ name: 'login', query: { redirect: router.currentRoute.value.fullPath } })
    return
  }
  try {
    const res = await wishlistStore.toggle(props.product._id)
    toast.success(res.message)
  } catch (err) {
    toast.error(getApiError(err))
  }
}

const handleAddToCart = async () => {
  if (!authStore.isAuthenticated) {
    toast.info('Silakan login terlebih dahulu untuk berbelanja.')
    router.push({ name: 'login', query: { redirect: router.currentRoute.value.fullPath } })
    return
  }
  adding.value = true
  try {
    await cartStore.addItem(props.product._id, 1)
    toast.success('Ditambahkan ke keranjang!')
  } catch (err) {
    toast.error(getApiError(err))
  } finally {
    adding.value = false
  }
}
</script>
