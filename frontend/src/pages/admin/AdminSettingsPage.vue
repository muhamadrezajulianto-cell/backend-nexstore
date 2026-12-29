<template>
  <div class="max-w-3xl space-y-6">
    <form @submit.prevent="save" class="card p-6 space-y-5">
      <h2 class="text-base font-extrabold text-slate-900">Identitas & Pengaturan Toko</h2>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label class="label-field">Nama Toko</label>
          <input v-model="form.storeName" required class="input-field" />
        </div>
        <div>
          <label class="label-field">Email Kontak</label>
          <input v-model="form.contactEmail" type="email" class="input-field" />
        </div>
        <div class="sm:col-span-2">
          <label class="label-field">Tagline</label>
          <input v-model="form.tagline" class="input-field" />
        </div>
        <div>
          <label class="label-field">No. Telepon</label>
          <input v-model="form.contactPhone" class="input-field" />
        </div>
        <div>
          <label class="label-field">Alamat Toko</label>
          <input v-model="form.address" class="input-field" />
        </div>
        <div>
          <label class="label-field">Ongkir Reguler Default (Rp)</label>
          <input v-model.number="form.defaultShippingCost" type="number" min="0" class="input-field" />
        </div>
        <div>
          <label class="label-field">Minimal Gratis Ongkir (Rp)</label>
          <input v-model.number="form.freeShippingThreshold" type="number" min="0" class="input-field" />
        </div>
      </div>

      <div class="pt-4 border-t border-slate-100">
        <h3 class="text-sm font-bold text-slate-900 mb-3">Rekening Transfer Bank</h3>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label class="label-field">Nama Bank</label>
            <input v-model="form.bankAccount.bankName" class="input-field" />
          </div>
          <div>
            <label class="label-field">Nomor Rekening</label>
            <input v-model="form.bankAccount.accountNumber" class="input-field" />
          </div>
          <div>
            <label class="label-field">Atas Nama</label>
            <input v-model="form.bankAccount.accountHolder" class="input-field" />
          </div>
        </div>
      </div>

      <div class="flex justify-end pt-2">
        <button type="submit" :disabled="saving" class="btn-primary">
          {{ saving ? 'Menyimpan...' : 'Simpan Pengaturan' }}
        </button>
      </div>
    </form>
  </div>
</template>

<script setup>
import { reactive, ref, onMounted } from 'vue'
import api from '@/services/api'
import { useStorefrontStore } from '@/stores/store'
import { useToastStore } from '@/stores/toast'
import { getApiError } from '@/composables/useFormat'

const storefront = useStorefrontStore()
const toast = useToastStore()
const saving = ref(false)

const form = reactive({
  storeName: 'NEXORA STORE',
  tagline: '',
  contactEmail: '',
  contactPhone: '',
  address: '',
  defaultShippingCost: 15000,
  freeShippingThreshold: 250000,
  bankAccount: {
    bankName: 'BCA',
    accountNumber: '',
    accountHolder: '',
  },
})

onMounted(async () => {
  const { data } = await api.get('/admin/settings')
  const s = data.data.setting
  if (s) {
    Object.assign(form, {
      storeName: s.storeName || 'NEXORA STORE',
      tagline: s.tagline || '',
      contactEmail: s.contactEmail || '',
      contactPhone: s.contactPhone || '',
      address: s.address || '',
      defaultShippingCost: s.defaultShippingCost ?? 15000,
      freeShippingThreshold: s.freeShippingThreshold ?? 250000,
      bankAccount: {
        bankName: s.bankAccount?.bankName || 'BCA',
        accountNumber: s.bankAccount?.accountNumber || '',
        accountHolder: s.bankAccount?.accountHolder || '',
      },
    })
  }
})

const save = async () => {
  saving.value = true
  try {
    const { data } = await api.put('/admin/settings', form)
    storefront.settings = data.data.setting
    toast.success(data.message)
  } catch (err) {
    toast.error(getApiError(err))
  } finally {
    saving.value = false
  }
}
</script>
