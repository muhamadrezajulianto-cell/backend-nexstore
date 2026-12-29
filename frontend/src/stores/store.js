import { defineStore } from 'pinia'
import { ref } from 'vue'
import api from '@/services/api'

export const useStorefrontStore = defineStore('storefront', () => {
  const categories = ref([])
  const settings = ref({
    storeName: import.meta.env.VITE_STORE_NAME || 'NEXORA STORE',
    tagline: 'Belanja Online Modern, Cepat & Terpercaya',
    contactEmail: 'support@nexorastore.id',
    contactPhone: '+62 21 5000 8899',
    address: 'Jakarta Selatan, Indonesia',
    defaultShippingCost: 15000,
    freeShippingThreshold: 250000,
  })

  const fetchCategories = async () => {
    try {
      const { data } = await api.get('/categories')
      categories.value = data.data.categories || []
    } catch {
      // ignore
    }
  }

  const fetchSettings = async () => {
    try {
      const { data } = await api.get('/admin/settings/public')
      if (data.data?.setting) {
        settings.value = data.data.setting
      }
    } catch {
      // keep defaults
    }
  }

  return { categories, settings, fetchCategories, fetchSettings }
})
