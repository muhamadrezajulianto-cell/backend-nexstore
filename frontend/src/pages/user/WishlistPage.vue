<template>
  <div class="container-app py-6">
    <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 mb-6">Wishlist Saya</h1>

    <div v-if="wishlistStore.loading" class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
      <ProductCardSkeleton v-for="n in 5" :key="n" />
    </div>

    <div v-else-if="wishlistStore.products.length > 0" class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
      <ProductCard v-for="p in wishlistStore.products" :key="p._id" :product="p" />
    </div>

    <EmptyState
      v-else
      :icon="Heart"
      title="Wishlist Anda masih kosong"
      description="Simpan produk favorit Anda agar mudah ditemukan kembali nanti."
    >
      <template #action>
        <router-link to="/products" class="btn-primary">Jelajahi Produk</router-link>
      </template>
    </EmptyState>
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import { Heart } from 'lucide-vue-next'
import { useWishlistStore } from '@/stores/wishlist'
import ProductCard from '@/components/product/ProductCard.vue'
import ProductCardSkeleton from '@/components/product/ProductCardSkeleton.vue'
import EmptyState from '@/components/common/EmptyState.vue'

const wishlistStore = useWishlistStore()
onMounted(() => wishlistStore.fetchWishlist())
</script>
