<template>
  <div class="container-app py-6 space-y-6">
    <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900">Profil Pengguna</h1>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <!-- Profile Form -->
      <div class="lg:col-span-5">
        <div class="card p-6 space-y-5">
          <div class="flex items-center gap-4">
            <div class="w-16 h-16 rounded-2xl bg-brand-100 text-brand-700 font-extrabold text-xl flex items-center justify-center overflow-hidden">
              <img v-if="authStore.user?.avatar?.url" :src="authStore.user.avatar.url" class="w-full h-full object-cover" />
              <span v-else>{{ (authStore.user?.name || 'U').slice(0, 2).toUpperCase() }}</span>
            </div>
            <div>
              <h2 class="text-base font-extrabold text-slate-900">{{ authStore.user?.name }}</h2>
              <p class="text-xs text-slate-500">{{ authStore.user?.email }}</p>
              <div class="flex items-center gap-1.5 mt-1.5">
                <span class="px-2 py-0.5 rounded bg-brand-50 text-brand-700 text-[10px] font-bold">{{ authStore.user?.role }}</span>
                <span v-if="authStore.user?.isEmailVerified" class="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold">Terverifikasi</span>
              </div>
            </div>
          </div>

          <form @submit.prevent="updateProfile" class="space-y-4">
            <div>
              <label class="label-field">Nama Lengkap</label>
              <input v-model="profileForm.name" required class="input-field" />
            </div>
            <div>
              <label class="label-field">Email (tidak dapat diubah)</label>
              <input :value="authStore.user?.email" disabled class="input-field" />
            </div>
            <div>
              <label class="label-field">Nomor Telepon</label>
              <input v-model="profileForm.phone" placeholder="0812xxxxxxxx" class="input-field" />
            </div>
            <div>
              <label class="label-field">Foto Profil (opsional)</label>
              <input type="file" accept="image/*" @change="onAvatarChange" class="text-xs text-slate-500 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-brand-50 file:text-brand-700 file:font-semibold" />
            </div>
            <button type="submit" :disabled="savingProfile" class="btn-primary w-full">
              {{ savingProfile ? 'Menyimpan...' : 'Simpan Profil' }}
            </button>
          </form>
        </div>
      </div>

      <!-- Address Book & Notifications -->
      <div class="lg:col-span-7 space-y-6">
        <div class="card p-6">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-base font-extrabold text-slate-900">Buku Alamat</h3>
            <button @click="showAddrForm = !showAddrForm" class="btn-outline-brand !py-1.5 !px-3 text-xs">
              {{ showAddrForm ? 'Batal' : '+ Tambah Alamat' }}
            </button>
          </div>

          <form v-if="showAddrForm" @submit.prevent="addAddress" class="mb-5 p-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="label-field">Label</label>
              <input v-model="addrForm.label" required class="input-field" />
            </div>
            <div>
              <label class="label-field">Nama Penerima</label>
              <input v-model="addrForm.recipientName" required class="input-field" />
            </div>
            <div>
              <label class="label-field">Telepon</label>
              <input v-model="addrForm.phone" required class="input-field" />
            </div>
            <div>
              <label class="label-field">Kode Pos</label>
              <input v-model="addrForm.postalCode" required class="input-field" />
            </div>
            <div class="sm:col-span-2">
              <label class="label-field">Alamat Lengkap</label>
              <textarea v-model="addrForm.street" required rows="2" class="input-field"></textarea>
            </div>
            <div>
              <label class="label-field">Kota / Kab.</label>
              <input v-model="addrForm.city" required class="input-field" />
            </div>
            <div>
              <label class="label-field">Provinsi</label>
              <input v-model="addrForm.province" required class="input-field" />
            </div>
            <label class="sm:col-span-2 flex items-center gap-2 text-xs text-slate-700">
              <input v-model="addrForm.isDefault" type="checkbox" class="rounded border-slate-300 text-brand-500" />
              Jadikan alamat utama
            </label>
            <div class="sm:col-span-2 flex justify-end">
              <button type="submit" class="btn-primary !py-2">Simpan Alamat</button>
            </div>
          </form>

          <div v-if="addresses.length > 0" class="space-y-3">
            <div v-for="addr in addresses" :key="addr._id" class="p-4 rounded-xl border border-slate-200 flex items-start justify-between gap-4">
              <div>
                <div class="flex items-center gap-2 mb-1">
                  <span class="text-xs font-bold text-slate-900">{{ addr.label }}</span>
                  <span v-if="addr.isDefault" class="text-[10px] font-bold px-2 py-0.5 rounded bg-brand-50 text-brand-700">Utama</span>
                </div>
                <p class="text-sm font-semibold text-slate-800">{{ addr.recipientName }} • {{ addr.phone }}</p>
                <p class="text-xs text-slate-500 mt-0.5">{{ addr.street }}, {{ addr.city }}, {{ addr.province }} {{ addr.postalCode }}</p>
              </div>
              <button @click="removeAddress(addr._id)" class="text-xs text-rose-600 hover:underline shrink-0">Hapus</button>
            </div>
          </div>
          <p v-else class="text-sm text-slate-500">Belum ada alamat tersimpan.</p>
        </div>

        <!-- Notifications -->
        <div class="card p-6">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-base font-extrabold text-slate-900">Notifikasi Terbaru</h3>
            <button v-if="unreadCount > 0" @click="markAllRead" class="text-xs font-bold text-brand-600 hover:underline">
              Tandai semua dibaca
            </button>
          </div>
          <div v-if="notifications.length > 0" class="divide-y divide-slate-100">
            <div v-for="n in notifications" :key="n._id" class="py-3 flex items-start justify-between gap-3">
              <div>
                <p class="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <span v-if="!n.isRead" class="w-2 h-2 rounded-full bg-brand-500"></span>
                  {{ n.title }}
                </p>
                <p class="text-xs text-slate-500 mt-0.5">{{ n.message }}</p>
              </div>
              <span class="text-[11px] text-slate-400 shrink-0">{{ formatDate(n.createdAt) }}</span>
            </div>
          </div>
          <p v-else class="text-sm text-slate-500">Belum ada notifikasi.</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import api from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { formatDate, getApiError } from '@/composables/useFormat'

const authStore = useAuthStore()
const toast = useToastStore()

const savingProfile = ref(false)
const avatarFile = ref(null)
const profileForm = reactive({
  name: authStore.user?.name || '',
  phone: authStore.user?.phone || '',
})

const addresses = ref([])
const showAddrForm = ref(false)
const addrForm = reactive({
  label: 'Rumah',
  recipientName: '',
  phone: '',
  street: '',
  city: '',
  province: '',
  postalCode: '',
  isDefault: false,
})

const notifications = ref([])
const unreadCount = ref(0)

const onAvatarChange = (e) => {
  avatarFile.value = e.target.files?.[0] || null
}

const updateProfile = async () => {
  savingProfile.value = true
  try {
    const fd = new FormData()
    fd.append('name', profileForm.name)
    fd.append('phone', profileForm.phone)
    if (avatarFile.value) fd.append('avatar', avatarFile.value)
    const { data } = await api.put('/users/profile', fd)
    authStore.user = data.data.user
    toast.success(data.message)
  } catch (err) {
    toast.error(getApiError(err))
  } finally {
    savingProfile.value = false
  }
}

const loadAddresses = async () => {
  const { data } = await api.get('/users/addresses')
  addresses.value = data.data.addresses || []
}

const addAddress = async () => {
  try {
    await api.post('/users/addresses', addrForm)
    toast.success('Alamat berhasil ditambahkan.')
    showAddrForm.value = false
    Object.assign(addrForm, { label: 'Rumah', recipientName: '', phone: '', street: '', city: '', province: '', postalCode: '', isDefault: false })
    await loadAddresses()
  } catch (err) {
    toast.error(getApiError(err))
  }
}

const removeAddress = async (id) => {
  try {
    await api.delete(`/users/addresses/${id}`)
    toast.success('Alamat dihapus.')
    await loadAddresses()
  } catch (err) {
    toast.error(getApiError(err))
  }
}

const loadNotifications = async () => {
  const { data } = await api.get('/users/notifications')
  notifications.value = data.data.notifications || []
  unreadCount.value = data.data.unreadCount || 0
}

const markAllRead = async () => {
  await api.put('/users/notifications/all/read')
  await loadNotifications()
}

onMounted(() => {
  loadAddresses()
  loadNotifications()
})
</script>
