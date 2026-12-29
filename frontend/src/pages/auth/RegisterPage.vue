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
        <h1 class="mt-5 text-2xl font-extrabold text-slate-900">Buat Akun Baru</h1>
        <p class="mt-1 text-sm text-slate-500">Daftar gratis dan mulai belanja produk terbaik.</p>
      </div>

      <div class="card p-6 sm:p-8">
        <form @submit.prevent="handleRegister" class="space-y-4">
          <div>
            <label class="label-field">Nama Lengkap</label>
            <input v-model="form.name" type="text" required minlength="2" placeholder="Nama lengkap Anda" class="input-field" />
          </div>

          <div>
            <label class="label-field">Email</label>
            <input v-model="form.email" type="email" required placeholder="nama@gmail.com" class="input-field" />
          </div>

          <div>
            <label class="label-field">Password</label>
            <input v-model="form.password" type="password" required minlength="8" placeholder="Minimal 8 karakter" class="input-field" />
          </div>

          <div>
            <label class="label-field">Konfirmasi Password</label>
            <input v-model="form.confirmPassword" type="password" required minlength="8" placeholder="Ulangi password" class="input-field" />
          </div>

          <button type="submit" :disabled="authStore.loading" class="btn-primary w-full !py-3 mt-2">
            <Loader2 v-if="authStore.loading" class="w-4 h-4 animate-spin" />
            <span>{{ authStore.loading ? 'Mendaftarkan...' : 'Daftar & Kirim OTP' }}</span>
          </button>
        </form>

        <p class="mt-4 text-[11px] text-center text-slate-400">
          Dengan mendaftar, kode verifikasi OTP 6 digit akan dikirimkan ke email Anda melalui Gmail SMTP.
        </p>

        <p class="mt-5 text-center text-sm text-slate-500">
          Sudah punya akun?
          <router-link to="/login" class="font-bold text-brand-600 hover:underline">Masuk di sini</router-link>
        </p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ShoppingBag, Loader2 } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { getApiError } from '@/composables/useFormat'

const router = useRouter()
const authStore = useAuthStore()
const toast = useToastStore()

const form = reactive({
  name: '',
  email: '',
  password: '',
  confirmPassword: '',
})

const handleRegister = async () => {
  if (form.password !== form.confirmPassword) {
    toast.error('Konfirmasi password tidak cocok.')
    return
  }
  try {
    const res = await authStore.register({
      name: form.name,
      email: form.email,
      password: form.password,
    })
    if (res.data?.emailSent) {
      toast.success(res.message)
    } else {
      toast.warning(res.message, 6000)
    }
    router.push({ name: 'verify-otp', query: { email: form.email } })
  } catch (err) {
    toast.error(getApiError(err))
  }
}
</script>
