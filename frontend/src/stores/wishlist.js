import { defineStore } from 'pinia'
import { ref } from 'vue'
import api from '@/services/api'

export const useWishlistStore = defineStore('wishlist', () => {
  const products = ref([])
  const loading = ref(false)

  const fetchWishlist = async () => {
    loading.value = true
    try {
      const { data } = await api.get('/users/wishlist')
      products.value = data.data.products || []
    } catch {
      products.value = []
    } finally {
      loading.value = false
    }
  }

  const isInWishlist = (productId) => {
    return products.value.some((p) => (typeof p === 'string' ? p : p._id) === productId)
  }

  const toggle = async (productId) => {
    const { data } = await api.post('/users/wishlist/toggle', { productId })
    await fetchWishlist()
    return data
  }

  const resetLocal = () => {
    products.value = []
  }

  return { products, loading, fetchWishlist, isInWishlist, toggle, resetLocal }
})
