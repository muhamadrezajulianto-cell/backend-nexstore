<template>
  <div class="min-h-screen bg-[#f6f6f7] flex flex-col justify-center py-10 px-4">
    <div class="max-w-md w-full mx-auto">
      <div class="text-center mb-7">
        <div class="w-14 h-14 rounded-2xl bg-brand-100 text-brand-600 flex items-center justify-center mx-auto mb-4">
          <MailCheck class="w-7 h-7" />
        </div>
        <h1 class="text-2xl font-extrabold text-slate-900">Verifikasi Email Anda</h1>
        <p class="mt-1.5 text-sm text-slate-500">
          Masukkan kode OTP 6 digit yang telah dikirim ke<br />
          <strong class="text-slate-800">{{ email || 'email Anda' }}</strong>
        </p>
      </div>

      <div class="card p-6 sm:p-8">
        <form @submit.prevent="handleVerify" class="space-y-5">
          <div>
            <label class="label-field">Email</label>
            <input v-model="email" type="email" required class="input-field" placeholder="email@gmail.com" />
          </div>

          <div>
            <label class="label-field text-center">Kode OTP (6 Digit)</label>
            <input
              v-model="otp"
              type="text"
              inputmode="numeric"
              maxlength="6"
              required
              placeholder="••••••"
              class="input-field text-center text-2xl font-extrabold tracking-[0.5em] py-3.5"
            />
            <p class="text-[11px] text-slate-400 text-center mt-2">
              Berlaku selama 5 menit • Maksimal 5 percobaan
            </p>
          </div>

          <button type="submit" :disabled="authStore.loading || otp.length !== 6" class="btn-primary w-full !py-3">
            <Loader2 v-if="authStore.loading" class="w-4 h-4 animate-spin" />
            <span>{{ authStore.loading ? 'Memverifikasi...' : 'Verifikasi OTP' }}</span>
          </button>
        </form>

        <div class="mt-6 pt-5 border-t border-slate-100 text-center">
          <p class="text-xs text-slate-500 mb-2">Tidak menerima kode OTP?</p>
          <button
            type="button"
            :disabled="cooldown > 0 || resending"
            @click="handleResend"
            class="text-sm font-bold text-brand-600 hover:underline disabled:text-slate-400 disabled:no-underline"
          >
            {{ cooldown > 0 ? `Kirim ulang dalam ${cooldown} detik` : (resending ? 'Mengirim...' : 'Kirim Ulang Kode OTP') }}
          </button>
        </div>

        <p class="mt-5 text-center text-xs text-slate-500">
          <router-link to="/login" class="hover:text-brand-600 font-semibold">← Kembali ke halaman Login</router-link>
        </p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { MailCheck, Loader2 } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'
import { useCartStore } from '@/stores/cart'
import { useWishlistStore } from '@/stores/wishlist'
import { useToastStore } from '@/stores/toast'
import { getApiError } from '@/composables/useFormat'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const cartStore = useCartStore()
const wishlistStore = useWishlistStore()
const toast = useToastStore()

const email = ref(String(route.query.email || ''))
const otp = ref('')
const cooldown = ref(60)
const resending = ref(false)
let timer = null

const startCooldown = (seconds = 60) => {
  cooldown.value = seconds
  if (timer) clearInterval(timer)
  timer = setInterval(() => {
    if (cooldown.value > 0) cooldown.value--
    else clearInterval(timer)
  }, 1000)
}

onMounted(() => {
  if (email.value) startCooldown(30)
})

onBeforeUnmount(() => {
  if (timer) clearInterval(timer)
})

const handleVerify = async () => {
  try {
    const res = await authStore.verifyOtp({ email: email.value, otp: otp.value.trim() })
    toast.success(res.message)
    await Promise.all([cartStore.fetchCart(), wishlistStore.fetchWishlist()])
    router.push('/')
  } catch (err) {
    toast.error(getApiError(err))
  }
}

const handleResend = async () => {
  if (!email.value) {
    toast.error('Masukkan alamat email Anda terlebih dahulu.')
    return
  }
  resending.value = true
  try {
    const res = await authStore.resendOtp(email.value)
    toast.success(res.message)
    startCooldown(res.data?.cooldownSeconds || 60)
  } catch (err) {
    toast.error(getApiError(err))
  } finally {
    resending.value = false
  }
}
</script>
