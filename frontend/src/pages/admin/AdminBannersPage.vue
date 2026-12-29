<template>
  <div class="space-y-5">
    <div class="card p-4 flex items-center justify-between">
      <h2 class="text-sm font-bold text-slate-900">Banner Promosi ({{ banners.length }})</h2>
      <button @click="openModal()" class="btn-primary !py-2">
        <Plus class="w-4 h-4" /> Tambah Banner
      </button>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div v-for="b in banners" :key="b._id" class="card overflow-hidden">
        <img :src="resolveImageUrl(b.image?.url)" class="w-full h-44 object-cover bg-slate-100" />
        <div class="p-4 space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-[10px] font-bold px-2 py-0.5 rounded bg-brand-50 text-brand-700">{{ b.position }}</span>
            <span class="text-[10px] font-bold px-2 py-0.5 rounded-full" :class="b.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'">
              {{ b.isActive ? 'Aktif' : 'Nonaktif' }}
            </span>
          </div>
          <h3 class="font-bold text-slate-900 text-sm">{{ b.title }}</h3>
          <p class="text-xs text-slate-500 line-clamp-2">{{ b.subtitle }}</p>
          <div class="flex justify-end gap-3 pt-2 border-t border-slate-100">
            <button @click="openModal(b)" class="text-xs font-semibold text-slate-700 hover:text-brand-600">Edit</button>
            <button @click="removeBanner(b._id)" class="text-xs font-semibold text-rose-600 hover:underline">Hapus</button>
          </div>
        </div>
      </div>
    </div>

    <teleport to="body">
      <div v-if="modalOpen" class="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-slate-900/50">
        <div class="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6">
          <h3 class="text-lg font-extrabold text-slate-900 mb-4">{{ editingId ? 'Edit Banner' : 'Tambah Banner' }}</h3>
          <form @submit.prevent="save" class="space-y-3">
            <div>
              <label class="label-field">Judul Banner</label>
              <input v-model="form.title" required class="input-field" />
            </div>
            <div>
              <label class="label-field">Subtitle</label>
              <input v-model="form.subtitle" class="input-field" />
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="label-field">Teks Badge</label>
                <input v-model="form.badgeText" placeholder="PROMO" class="input-field" />
              </div>
              <div>
                <label class="label-field">Teks Tombol</label>
                <input v-model="form.ctaText" class="input-field" />
              </div>
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="label-field">Link Tujuan</label>
                <input v-model="form.ctaLink" placeholder="/products" class="input-field" />
              </div>
              <div>
                <label class="label-field">Urutan</label>
                <input v-model.number="form.order" type="number" class="input-field" />
              </div>
            </div>
            <div>
              <label class="label-field">Upload Gambar</label>
              <input type="file" accept="image/*" @change="(e) => imageFile = e.target.files?.[0] || null" class="text-xs text-slate-500" />
            </div>
            <div>
              <label class="label-field">Atau URL Gambar</label>
              <input v-model="form.imageUrl" placeholder="https://..." class="input-field" />
            </div>
            <label class="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input v-model="form.isActive" type="checkbox" class="rounded text-brand-500" /> Aktif
            </label>
            <div class="flex justify-end gap-2 pt-3">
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
import { useToastStore } from '@/stores/toast'
import { resolveImageUrl, getApiError } from '@/composables/useFormat'

const toast = useToastStore()
const banners = ref([])
const modalOpen = ref(false)
const editingId = ref(null)
const imageFile = ref(null)
const form = reactive({ title: '', subtitle: '', badgeText: '', ctaText: 'Belanja Sekarang', ctaLink: '/products', order: 0, imageUrl: '', isActive: true })

const fetchBanners = async () => {
  const { data } = await api.get('/banners?all=true')
  banners.value = data.data.banners || []
}

const openModal = (b = null) => {
  imageFile.value = null
  if (b) {
    editingId.value = b._id
    Object.assign(form, { title: b.title, subtitle: b.subtitle || '', badgeText: b.badgeText || '', ctaText: b.ctaText || 'Belanja Sekarang', ctaLink: b.ctaLink || '/products', order: b.order || 0, imageUrl: b.image?.url || '', isActive: b.isActive })
  } else {
    editingId.value = null
    Object.assign(form, { title: '', subtitle: '', badgeText: '', ctaText: 'Belanja Sekarang', ctaLink: '/products', order: 0, imageUrl: '', isActive: true })
  }
  modalOpen.value = true
}

const save = async () => {
  try {
    const fd = new FormData()
    Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)))
    if (imageFile.value) fd.append('image', imageFile.value)

    if (editingId.value) await api.put(`/banners/${editingId.value}`, fd)
    else await api.post('/banners', fd)

    toast.success('Banner berhasil disimpan.')
    modalOpen.value = false
    await fetchBanners()
  } catch (err) {
    toast.error(getApiError(err))
  }
}

const removeBanner = async (id) => {
  try {
    await api.delete(`/banners/${id}`)
    toast.success('Banner dihapus.')
    await fetchBanners()
  } catch (err) {
    toast.error(getApiError(err))
  }
}

onMounted(fetchBanners)
</script>
