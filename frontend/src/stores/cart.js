import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import api from '@/services/api'

export const useCartStore = defineStore('cart', () => {
  const items = ref([])
  const subtotal = ref(0)
  const totalItems = ref(0)
  const loading = ref(false)

  const count = computed(() => totalItems.value)

  const applyCart = (cart) => {
    items.value = cart?.items || []
    subtotal.value = cart?.subtotal || 0
    totalItems.value = cart?.totalItems || 0
  }

  const fetchCart = async () => {
    loading.value = true
    try {
      const { data } = await api.get('/cart')
      applyCart(data.data.cart)
    } catch {
      applyCart(null)
    } finally {
      loading.value = false
    }
  }

  const addItem = async (productId, quantity = 1) => {
    const { data } = await api.post('/cart/items', { productId, quantity })
    applyCart(data.data.cart)
    return data
  }

  const updateItem = async (productId, quantity) => {
    const { data } = await api.put(`/cart/items/${productId}`, { quantity })
    applyCart(data.data.cart)
    return data
  }

  const removeItem = async (productId) => {
    const { data } = await api.delete(`/cart/items/${productId}`)
    applyCart(data.data.cart)
    return data
  }

  const clear = async () => {
    const { data } = await api.delete('/cart')
    applyCart(data.data.cart)
  }

  const resetLocal = () => {
    applyCart(null)
  }

  return {
    items,
    subtotal,
    totalItems,
    count,
    loading,
    fetchCart,
    addItem,
    updateItem,
    removeItem,
    clear,
    resetLocal,
  }
})
