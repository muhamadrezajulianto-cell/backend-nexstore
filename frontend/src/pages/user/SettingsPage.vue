<template>
  <div class="container-app py-6 max-w-3xl">
    <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 mb-6">Pengaturan Akun</h1>

    <div class="space-y-6">
      <!-- Security: Change Password -->
      <div class="card p-6">
        <h2 class="text-base font-extrabold text-slate-900 mb-1">Ubah Password</h2>
        <p class="text-xs text-slate-500 mb-5">Pastikan akun Anda selalu menggunakan password yang kuat dan unik.</p>

        <form @submit.prevent="changePassword" class="space-y-4 max-w-md">
          <div>
            <label class="label-field">Password Saat Ini</label>
            <input v-model="form.currentPassword" type="password" required class="input-field" />
          </div>
          <div>
            <label class="label-field">Password Baru</label>
            <input v-model="form.newPassword" type="password" required minlength="8" class="input-field" />
          </div>
          <div>
            <label class="label-field">Konfirmasi Password Baru</label>
            <input v-model="form.confirmPassword" type="password" required minlength="8" class="input-field" />
          </div>
          <button type="submit" :disabled="loading" class="btn-primary">
            {{ loading ? 'Menyimpan...' : 'Perbarui Password' }}
          </button>
        </form>
      </div>

      <!-- Account info -->
      <div class="card p-6 space-y-3 text-sm">
        <h2 class="text-base font-extrabold text-slate-900 mb-2">Informasi Keamanan Akun</h2>
        <div class="flex items-center justify-between py-2 border-b border-slate-100">
          <span class="text-slate-500">Status Verifikasi Email</span>
          <span class="font-bold" :class="authStore.user?.isEmailVerified ? 'text-emerald-600' : 'text-amber-600'">
            {{ authStore.user?.isEmailVerified ? 'Terverifikasi' : 'Belum Terverifikasi' }}
          </span>
        </div>
        <div class="flex items-center justify-between py-2 border-b border-slate-100">
          <span class="text-slate-500">Peran Akun</span>
          <span class="font-bold text-slate-900">{{ authStore.user?.role }}</span>
        </div>
        <div class="flex items-center justify-between py-2">
          <span class="text-slate-500">Login Terakhir</span>
          <span class="font-medium text-slate-700">{{ formatDate(authStore.user?.lastLoginAt, true) }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import api from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { formatDate, getApiError } from '@/composables/useFormat'

const authStore = useAuthStore()
const toast = useToastStore()
const loading = ref(false)

const form = reactive({
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
})

const changePassword = async () => {
  if (form.newPassword !== form.confirmPassword) {
    toast.error('Konfirmasi password baru tidak cocok.')
    return
  }
  loading.value = true
  try {
    const { data } = await api.put('/users/change-password', {
      currentPassword: form.currentPassword,
      newPassword: form.newPassword,
    })
    toast.success(data.message)
    form.currentPassword = ''
    form.newPassword = ''
    form.confirmPassword = ''
  } catch (err) {
    toast.error(getApiError(err))
  } finally {
    loading.value = false
  }
}
</script>
