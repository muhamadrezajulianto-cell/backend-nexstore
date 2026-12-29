<template>
  <router-view />
  <ToastContainer />
</template>

<script setup>
import { onMounted } from 'vue'
import ToastContainer from '@/components/common/ToastContainer.vue'
import { useAuthStore } from '@/stores/auth'
import { useCartStore } from '@/stores/cart'
import { useWishlistStore } from '@/stores/wishlist'
import { useStorefrontStore } from '@/stores/store'

const authStore = useAuthStore()
const cartStore = useCartStore()
const wishlistStore = useWishlistStore()
const storefront = useStorefrontStore()

onMounted(async () => {
  storefront.fetchCategories()
  storefront.fetchSettings()
  const user = await authStore.fetchMe()
  if (user) {
    cartStore.fetchCart()
    wishlistStore.fetchWishlist()
  }
})
</script>
