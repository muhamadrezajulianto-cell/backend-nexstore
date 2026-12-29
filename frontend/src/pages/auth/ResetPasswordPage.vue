<template>
  <div class="min-h-screen bg-[#f6f6f7] flex flex-col justify-center py-10 px-4">
    <div class="max-w-md w-full mx-auto">
      <div class="text-center mb-7">
        <div class="w-14 h-14 rounded-2xl bg-brand-100 text-brand-600 flex items-center justify-center mx-auto mb-4">
          <Lock class="w-7 h-7" />
        </div>
        <h1 class="text-2xl font-extrabold text-slate-900">Atur Password Baru</h1>
        <p class="mt-1.5 text-sm text-slate-500">Buat password yang kuat minimal 8 karakter.</p>
      </div>

      <div class="card p-6 sm:p-8">
        <form @submit.prevent="handleReset" class="space-y-4">
          <div>
            <label class="label-field">Password Baru</label>
            <input v-model="password" type="password" required minlength="8" placeholder="Minimal 8 karakter" class="input-field" />
          </div>
          <div>
            <label class="label-field">Konfirmasi Password Baru</label>
            <input v-model="confirmPassword" type="password" required minlength="8" placeholder="Ulangi password baru" class="input-field" />
          </div>
          <button type="submit" :disabled="loading" class="btn-primary w-full !py-3">
            <Loader2 v-if="loading" class="w-4 h-4 animate-spin" />
            <span>{{ loading ? 'Menyimpan...' : 'Simpan Password Baru' }}</span>
          </button>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Lock, Loader2 } from 'lucide-vue-next'
import api from '@/services/api'
import { useToastStore } from '@/stores/toast'
import { getApiError } from '@/composables/useFormat'

const route = useRoute()
const router = useRouter()
const toast = useToastStore()

const password = ref('')
const confirmPassword = ref('')
const loading = ref(false)

const handleReset = async () => {
  if (password.value !== confirmPassword.value) {
    toast.error('Konfirmasi password tidak cocok.')
    return
  }
  const token = route.query.token
  const email = route.query.email
  if (!token) {
    toast.error('Token reset password tidak ditemukan pada tautan.')
    return
  }
  loading.value = true
  try {
    const { data } = await api.post('/auth/reset-password', {
      token,
      email,
      password: password.value,
    })
    toast.success(data.message)
    router.push('/login')
  } catch (err) {
    toast.error(getApiError(err))
  } finally {
    loading.value = false
  }
}
</script>
