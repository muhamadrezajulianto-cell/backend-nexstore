<template>
  <div class="space-y-5">
    <div class="card p-4 flex items-center justify-between">
      <div>
        <h2 class="text-sm font-bold text-slate-900">Manajemen Akun Staff</h2>
        <p class="text-xs text-slate-500">Hanya Admin yang dapat membuat dan mengatur izin akses Staff.</p>
      </div>
      <button @click="modalOpen = true" class="btn-primary !py-2">
        <Plus class="w-4 h-4" /> Tambah Staff
      </button>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div v-for="s in staffList" :key="s.id" class="card p-5 space-y-4">
        <div class="flex items-start justify-between">
          <div>
            <h3 class="text-sm font-bold text-slate-900">{{ s.name }}</h3>
            <p class="text-xs text-slate-500">{{ s.email }}</p>
          </div>
          <span class="px-2 py-0.5 rounded bg-brand-50 text-brand-700 text-[10px] font-bold">STAFF</span>
        </div>

        <div class="space-y-2">
          <p class="text-[11px] font-bold text-slate-600 uppercase tracking-wider">Izin Akses</p>
          <div class="grid grid-cols-2 gap-2">
            <label v-for="(label, perm) in STAFF_PERMISSION_LABELS" :key="perm" class="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                :checked="(s.permissions || []).includes(perm)"
                @change="togglePerm(s, perm, $event.target.checked)"
                class="rounded text-brand-500"
              />
              {{ label }}
            </label>
          </div>
        </div>
      </div>

      <div v-if="staffList.length === 0" class="md:col-span-2 card p-10 text-center text-sm text-slate-400">
        Belum ada akun staff. Klik "Tambah Staff" untuk membuat akun pengelola produk.
      </div>
    </div>

    <teleport to="body">
      <div v-if="modalOpen" class="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-slate-900/50">
        <div class="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
          <h3 class="text-lg font-extrabold text-slate-900 mb-4">Buat Akun Staff Baru</h3>
          <form @submit.prevent="createStaff" class="space-y-3.5">
            <div>
              <label class="label-field">Nama Staff</label>
              <input v-model="form.name" required class="input-field" />
            </div>
            <div>
              <label class="label-field">Email</label>
              <input v-model="form.email" type="email" required class="input-field" />
            </div>
            <div>
              <label class="label-field">Password Awal (min. 8 karakter)</label>
              <input v-model="form.password" type="password" required minlength="8" class="input-field" />
            </div>
            <div class="space-y-1.5">
              <label class="label-field">Izin Awal</label>
              <label v-for="(label, perm) in STAFF_PERMISSION_LABELS" :key="perm" class="flex items-center gap-2 text-xs text-slate-700">
                <input type="checkbox" v-model="form.permissions" :value="perm" class="rounded text-brand-500" />
                {{ label }}
              </label>
            </div>
            <div class="flex justify-end gap-2 pt-3">
              <button type="button" @click="modalOpen = false" class="btn-secondary">Batal</button>
              <button type="submit" class="btn-primary">Buat Staff</button>
            </div>
          </form>
        </div>
      </div>
    </teleport>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { Plus } from 'lucide-vue-next'
import api from '@/services/api'
import { useToastStore } from '@/stores/toast'
import { STAFF_PERMISSION_LABELS, getApiError } from '@/composables/useFormat'

const toast = useToastStore()
const staffList = ref([])
const modalOpen = ref(false)
const form = reactive({
  name: '',
  email: '',
  password: '',
  permissions: ['products:create', 'products:edit', 'products:stock', 'products:view_own'],
})

const fetchStaff = async () => {
  const { data } = await api.get('/admin/users?role=STAFF')
  staffList.value = data.data.users || []
}

const createStaff = async () => {
  try {
    await api.post('/admin/staff', form)
    toast.success('Akun Staff berhasil dibuat.')
    modalOpen.value = false
    form.name = ''
    form.email = ''
    form.password = ''
    await fetchStaff()
  } catch (err) {
    toast.error(getApiError(err))
  }
}

const togglePerm = async (staff, perm, checked) => {
  const set = new Set(staff.permissions || [])
  if (checked) set.add(perm)
  else set.delete(perm)
  try {
    await api.patch(`/admin/staff/${staff.id}/permissions`, { permissions: Array.from(set) })
    staff.permissions = Array.from(set)
    toast.success('Izin staff diperbarui.')
  } catch (err) {
    toast.error(getApiError(err))
  }
}

onMounted(fetchStaff)
</script>
