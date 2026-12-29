<template>
  <div class="space-y-5">
    <div class="card p-4 flex flex-wrap items-center gap-3">
      <input v-model="search" @keyup.enter="fetchUsers" placeholder="Cari nama atau email..." class="input-field max-w-xs !py-2" />
      <select v-model="roleFilter" @change="fetchUsers" class="input-field !w-auto !py-2">
        <option value="">Semua Role</option>
        <option value="USER">USER</option>
        <option value="STAFF">STAFF</option>
        <option value="ADMIN">ADMIN</option>
      </select>
      <button @click="fetchUsers" class="btn-secondary !py-2 text-xs">Cari</button>
    </div>

    <div class="card overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead class="bg-slate-50 text-slate-500 border-b border-slate-200">
            <tr>
              <th class="px-4 py-3">Pengguna</th>
              <th class="px-4 py-3">Role</th>
              <th class="px-4 py-3">Verifikasi</th>
              <th class="px-4 py-3">Status</th>
              <th class="px-4 py-3">Bergabung</th>
              <th class="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="u in users" :key="u.id">
              <td class="px-4 py-3">
                <p class="font-bold text-slate-900">{{ u.name }}</p>
                <p class="text-[11px] text-slate-400">{{ u.email }}</p>
              </td>
              <td class="px-4 py-3">
                <span class="px-2 py-0.5 rounded bg-brand-50 text-brand-700 font-bold text-[10px]">{{ u.role }}</span>
              </td>
              <td class="px-4 py-3">
                <span :class="u.isEmailVerified ? 'text-emerald-600 font-semibold' : 'text-amber-600 font-semibold'">
                  {{ u.isEmailVerified ? 'Terverifikasi' : 'Belum' }}
                </span>
              </td>
              <td class="px-4 py-3">
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold" :class="u.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'">
                  {{ u.isActive ? 'Aktif' : 'Nonaktif' }}
                </span>
              </td>
              <td class="px-4 py-3 text-slate-500">{{ formatDate(u.createdAt) }}</td>
              <td class="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                <button
                  v-if="u.id !== authStore.user?.id"
                  @click="toggleActive(u)"
                  class="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold"
                  :class="u.isActive ? 'bg-amber-50 text-amber-700 hover:bg-amber-100' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'"
                >
                  {{ u.isActive ? 'Nonaktifkan' : 'Aktifkan' }}
                </button>
                <button
                  v-if="u.id !== authStore.user?.id"
                  @click="deleteTarget = u"
                  class="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-rose-50 text-rose-600 hover:bg-rose-100"
                >
                  Hapus
                </button>
              </td>
            </tr>
            <tr v-if="users.length === 0">
              <td colspan="6" class="py-10 text-center text-slate-400">Tidak ada pengguna ditemukan.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <ConfirmModal
      :open="Boolean(deleteTarget)"
      danger
      title="Hapus Pengguna"
      :message="`Yakin ingin menghapus akun '${deleteTarget?.email}'? Tindakan ini tidak dapat dibatalkan.`"
      confirm-text="Hapus Akun"
      @cancel="deleteTarget = null"
      @confirm="confirmDelete"
    />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import api from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { formatDate, getApiError } from '@/composables/useFormat'
import ConfirmModal from '@/components/common/ConfirmModal.vue'

const authStore = useAuthStore()
const toast = useToastStore()
const users = ref([])
const search = ref('')
const roleFilter = ref('')
const deleteTarget = ref(null)

const fetchUsers = async () => {
  const params = {}
  if (search.value) params.search = search.value
  if (roleFilter.value) params.role = roleFilter.value
  const { data } = await api.get('/admin/users', { params })
  users.value = data.data.users || []
}

const toggleActive = async (u) => {
  try {
    await api.patch(`/admin/users/${u.id}/status`, { isActive: !u.isActive })
    toast.success('Status akun diperbarui.')
    await fetchUsers()
  } catch (err) {
    toast.error(getApiError(err))
  }
}

const confirmDelete = async () => {
  try {
    await api.delete(`/admin/users/${deleteTarget.value.id}`)
    toast.success('Akun pengguna berhasil dihapus.')
    deleteTarget.value = null
    await fetchUsers()
  } catch (err) {
    toast.error(getApiError(err))
  }
}

onMounted(fetchUsers)
</script>
