import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import api from '@/services/api'

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null)
  const token = ref(localStorage.getItem('nexora_token') || null)
  const initialized = ref(false)
  const loading = ref(false)

  const isAuthenticated = computed(() => Boolean(user.value && token.value))
  const isAdmin = computed(() => user.value?.role === 'ADMIN')
  const isStaff = computed(() => user.value?.role === 'STAFF')
  const isUser = computed(() => user.value?.role === 'USER')

  const hasPermission = (perm) => {
    if (!user.value) return false
    if (user.value.role === 'ADMIN') return true
    if (user.value.role !== 'STAFF') return false
    return (user.value.permissions || []).includes(perm)
  }

  const setSession = (newToken, newUser) => {
    token.value = newToken
    user.value = newUser
    if (newToken) {
      localStorage.setItem('nexora_token', newToken)
    } else {
      localStorage.removeItem('nexora_token')
    }
  }

  const fetchMe = async () => {
    if (!token.value) {
      initialized.value = true
      return null
    }
    try {
      const { data } = await api.get('/auth/me')
      user.value = data.data.user
      return user.value
    } catch {
      setSession(null, null)
      return null
    } finally {
      initialized.value = true
    }
  }

  const login = async (credentials) => {
    loading.value = true
    try {
      const { data } = await api.post('/auth/login', credentials)
      setSession(data.data.token, data.data.user)
      return data
    } finally {
      loading.value = false
    }
  }

  const register = async (payload) => {
    loading.value = true
    try {
      const { data } = await api.post('/auth/register', payload)
      return data
    } finally {
      loading.value = false
    }
  }

  const verifyOtp = async (payload) => {
    loading.value = true
    try {
      const { data } = await api.post('/auth/verify-otp', payload)
      setSession(data.data.token, data.data.user)
      return data
    } finally {
      loading.value = false
    }
  }

  const resendOtp = async (email) => {
    const { data } = await api.post('/auth/resend-otp', { email })
    return data
  }

  const logout = async () => {
    try {
      await api.post('/auth/logout')
    } catch {
      // ignore network error during logout
    } finally {
      setSession(null, null)
    }
  }

  return {
    user,
    token,
    initialized,
    loading,
    isAuthenticated,
    isAdmin,
    isStaff,
    isUser,
    hasPermission,
    setSession,
    fetchMe,
    login,
    register,
    verifyOtp,
    resendOtp,
    logout,
  }
})
