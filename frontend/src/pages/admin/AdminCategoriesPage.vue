<template>
  <div class="space-y-5">
    <div class="card p-4 flex items-center justify-between">
      <h2 class="text-sm font-bold text-slate-800">Daftar Kategori ({{ categories.length }})</h2>
      <button v-if="authStore.hasPermission('categories:manage')" @click="openModal()" class="btn-primary !py-2">
        <Plus class="w-4 h-4" /> Tambah Kategori
      </button>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div v-for="cat in categories" :key="cat._id" class="card p-5 flex flex-col justify-between gap-4">
        <div class="flex items-start gap-3">
          <div class="w-11 h-11 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
            <CategoryIcon :name="cat.icon" />
          </div>
          <div class="min-w-0">
            <h3 class="text-sm font-bold text-slate-900 truncate">{{ cat.name }}</h3>
            <p class="text-[11px] text-slate-400">{{ cat.productCount || 0 }} produk • Order {{ cat.order }}</p>
            <p class="text-xs text-slate-500 line-clamp-2 mt-1">{{ cat.description }}</p>
          </div>
        </div>
        <div v-if="authStore.hasPermission('categories:manage')" class="flex justify-end gap-2 pt-3 border-t border-slate-100">
          <button @click="openModal(cat)" class="text-xs font-semibold text-slate-600 hover:text-brand-600">Edit</button>
          <button @click="removeCategory(cat)" class="text-xs font-semibold text-rose-600 hover:underline">Hapus</button>
        </div>
      </div>
    </div>

    <teleport to="body">
      <div v-if="modalOpen" class="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-slate-900/50">
        <div class="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-6">
          <h3 class="text-lg font-extrabold text-slate-900 mb-4">{{ editingId ? 'Edit Kategori' : 'Tambah Kategori' }}</h3>
          <form @submit.prevent="save" class="space-y-3.5">
            <div>
              <label class="label-field">Nama Kategori</label>
              <input v-model="form.name" required class="input-field" />
            </div>
            <div>
              <label class="label-field">Ikon (Lucide name)</label>
              <input v-model="form.icon" placeholder="Smartphone / Shirt / Laptop" class="input-field" />
            </div>
            <div>
              <label class="label-field">Urutan</label>
              <input v-model.number="form.order" type="number" class="input-field" />
            </div>
            <div>
              <label class="label-field">Deskripsi</label>
              <textarea v-model="form.description" rows="2" class="input-field"></textarea>
            </div>
            <label class="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input v-model="form.isActive" type="checkbox" class="rounded text-brand-500" /> Aktif
            </label>
            <div class="flex justify-end gap-2 pt-2">
              <button type="button" @click="modalOpen = false" class="btn-secondary">Batal</button>
              <button type="submit" class="btn-primary">Simpan</button>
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
import { useAuthStore } from '@/stores/auth'
import { useStorefrontStore } from '@/stores/store'
import { useToastStore } from '@/stores/toast'
import { getApiError } from '@/composables/useFormat'
import CategoryIcon from '@/components/common/CategoryIcon.vue'

defineProps({ staffMode: Boolean })

const authStore = useAuthStore()
const storefront = useStorefrontStore()
const toast = useToastStore()

const categories = ref([])
const modalOpen = ref(false)
const editingId = ref(null)
const form = reactive({ name: '', icon: 'Package', order: 0, description: '', isActive: true })

const fetchCategories = async () => {
  const { data } = await api.get('/categories?all=true')
  categories.value = data.data.categories || []
}

const openModal = (cat = null) => {
  if (cat) {
    editingId.value = cat._id
    Object.assign(form, { name: cat.name, icon: cat.icon || 'Package', order: cat.order || 0, description: cat.description || '', isActive: cat.isActive })
  } else {
    editingId.value = null
    Object.assign(form, { name: '', icon: 'Package', order: 0, description: '', isActive: true })
  }
  modalOpen.value = true
}

const save = async () => {
  try {
    if (editingId.value) {
      await api.put(`/categories/${editingId.value}`, form)
      toast.success('Kategori diperbarui.')
    } else {
      await api.post('/categories', form)
      toast.success('Kategori ditambahkan.')
    }
    modalOpen.value = false
    await Promise.all([fetchCategories(), storefront.fetchCategories()])
  } catch (err) {
    toast.error(getApiError(err))
  }
}

const removeCategory = async (cat) => {
  try {
    await api.delete(`/categories/${cat._id}`)
    toast.success('Kategori dihapus.')
    await Promise.all([fetchCategories(), storefront.fetchCategories()])
  } catch (err) {
    toast.error(getApiError(err))
  }
}

onMounted(fetchCategories)
</script>
