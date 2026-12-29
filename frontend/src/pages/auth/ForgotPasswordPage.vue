<template>
  <div class="min-h-screen bg-[#f6f6f7] flex flex-col justify-center py-10 px-4">
    <div class="max-w-md w-full mx-auto">
      <div class="text-center mb-7">
        <div class="w-14 h-14 rounded-2xl bg-brand-100 text-brand-600 flex items-center justify-center mx-auto mb-4">
          <KeyRound class="w-7 h-7" />
        </div>
        <h1 class="text-2xl font-extrabold text-slate-900">Lupa Password?</h1>
        <p class="mt-1.5 text-sm text-slate-500">
          Masukkan email terdaftar Anda, kami akan mengirimkan tautan untuk mereset password.
        </p>
      </div>

      <div class="card p-6 sm:p-8">
        <div v-if="sent" class="text-center py-4 space-y-4">
          <CheckCircle2 class="w-12 h-12 text-emerald-500 mx-auto" />
          <div>
            <h3 class="font-bold text-slate-900 mb-1">Periksa Email Anda</h3>
            <p class="text-sm text-slate-500">
              Jika email <strong>{{ email }}</strong> terdaftar di sistem, tautan reset password telah dikirimkan.
            </p>
          </div>
          <p class="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5 text-left">
            Tidak ada di Kotak Masuk? Cek folder <strong>Spam</strong>, <strong>Promosi</strong>, atau <strong>Semua Email</strong>. Pastikan juga email yang Anda masukkan sudah terdaftar.
          </p>
          <div class="space-y-2 pt-1">
            <router-link to="/login" class="btn-primary w-full">Kembali ke Login</router-link>
            <button type="button" @click="sent = false" class="btn-secondary w-full text-xs">
              Kirim Ulang / Gunakan Email Lain
            </button>
          </div>
        </div>

        <form v-else @submit.prevent="handleSubmit" class="space-y-4">
          <div>
            <label class="label-field">Alamat Email</label>
            <input v-model="email" type="email" required placeholder="nama@email.com" class="input-field" />
          </div>
          <button type="submit" :disabled="loading" class="btn-primary w-full !py-3">
            <Loader2 v-if="loading" class="w-4 h-4 animate-spin" />
            <span>{{ loading ? 'Mengirim...' : 'Kirim Tautan Reset Password' }}</span>
          </button>
          <p class="text-center text-sm text-slate-500 pt-2">
            <router-link to="/login" class="hover:text-brand-600 font-semibold">← Kembali ke Login</router-link>
          </p>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { KeyRound, CheckCircle2, Loader2 } from 'lucide-vue-next'
import api from '@/services/api'
import { useToastStore } from '@/stores/toast'
import { getApiError } from '@/composables/useFormat'

const toast = useToastStore()
const email = ref('')
const loading = ref(false)
const sent = ref(false)

const handleSubmit = async () => {
  loading.value = true
  try {
    const { data } = await api.post('/auth/forgot-password', { email: email.value })
    toast.success(data.message)
    sent.value = true
  } catch (err) {
    toast.error(getApiError(err))
  } finally {
    loading.value = false
  }
}
</script>
