<template>
  <div class="min-h-screen bg-[#f6f6f7] flex flex-col justify-center py-10 px-4">
    <div class="max-w-md w-full mx-auto">
      <div class="text-center mb-7">
        <router-link to="/" class="inline-flex items-center gap-2.5">
          <div class="w-10 h-10 rounded-xl bg-brand-500 flex items-center justify-center text-white shadow-sm">
            <ShoppingBag class="w-5 h-5" />
          </div>
          <span class="text-xl font-extrabold text-slate-900">NEXORA<span class="text-brand-500"> STORE</span></span>
        </router-link>
        <h1 class="mt-5 text-2xl font-extrabold text-slate-900">Masuk ke Akun Anda</h1>
        <p class="mt-1 text-sm text-slate-500">Nikmati pengalaman belanja cepat dan aman.</p>
      </div>

      <div class="card p-6 sm:p-8">
        <form @submit.prevent="handleLogin" class="space-y-4">
          <div>
            <label class="label-field">Email</label>
            <input
              v-model="form.email"
              type="email"
              required
              autocomplete="email"
              placeholder="nama@email.com"
              class="input-field"
            />
          </div>

          <div>
            <div class="flex items-center justify-between mb-1.5">
              <label class="label-field !mb-0">Password</label>
              <router-link to="/forgot-password" class="text-xs font-semibold text-brand-600 hover:underline">
                Lupa password?
              </router-link>
            </div>
            <div class="relative">
              <input
                v-model="form.password"
                :type="showPass ? 'text' : 'password'"
                required
                autocomplete="current-password"
                placeholder="Masukkan password"
                class="input-field pr-11"
              />
              <button
                type="button"
                @click="showPass = !showPass"
                class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <EyeOff v-if="showPass" class="w-4 h-4" />
                <Eye v-else class="w-4 h-4" />
              </button>
            </div>
          </div>

          <button type="submit" :disabled="authStore.loading" class="btn-primary w-full !py-3 mt-2">
            <Loader2 v-if="authStore.loading" class="w-4 h-4 animate-spin" />
            <span>{{ authStore.loading ? 'Memproses...' : 'Masuk Sekarang' }}</span>
          </button>
        </form>

        <p class="mt-6 text-center text-sm text-slate-500">
          Belum punya akun?
          <router-link to="/register" class="font-bold text-brand-600 hover:underline">Daftar di sini</router-link>
        </p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ShoppingBag, Eye, EyeOff, Loader2 } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'
import { useCartStore } from '@/stores/cart'
import { useWishlistStore } from '@/stores/wishlist'
import { useToastStore } from '@/stores/toast'
import { getApiError } from '@/composables/useFormat'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const cartStore = useCartStore()
const wishlistStore = useWishlistStore()
const toast = useToastStore()

const showPass = ref(false)
const form = reactive({ email: '', password: '' })

const handleLogin = async () => {
  try {
    const res = await authStore.login(form)
    toast.success(`Selamat datang kembali, ${res.data.user.name}!`)
    await Promise.all([cartStore.fetchCart(), wishlistStore.fetchWishlist()])
    const redirect = route.query.redirect
    if (redirect) {
      router.push(String(redirect))
    } else if (res.data.user.role === 'ADMIN') {
      router.push('/admin')
    } else if (res.data.user.role === 'STAFF') {
      router.push('/staff')
    } else {
      router.push('/')
    }
  } catch (err) {
    if (err.response?.data?.code === 'EMAIL_NOT_VERIFIED') {
      toast.warning(err.response.data.message)
      router.push({ name: 'verify-otp', query: { email: form.email } })
      return
    }
    toast.error(getApiError(err))
  }
}
</script>
