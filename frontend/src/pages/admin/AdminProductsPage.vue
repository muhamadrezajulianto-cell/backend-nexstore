<template>
  <div class="space-y-5">
    <!-- Toolbar -->
    <div class="card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div class="flex flex-1 flex-wrap gap-2">
        <input v-model="search" @keyup.enter="fetchProducts(1)" type="search" placeholder="Cari produk..." class="input-field max-w-xs !py-2" />
        <select v-model="categoryFilter" @change="fetchProducts(1)" class="input-field !w-auto !py-2">
          <option value="">Semua Kategori</option>
          <option v-for="c in categories" :key="c._id" :value="c._id">{{ c.name }}</option>
        </select>
        <label v-if="staffMode" class="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 px-2">
          <input v-model="onlyMine" @change="fetchProducts(1)" type="checkbox" class="rounded text-brand-500" />
          Produk Saya
        </label>
        <button @click="fetchProducts(1)" class="btn-secondary !py-2 !px-3.5 text-xs">Cari</button>
      </div>
      <button
        v-if="authStore.hasPermission('products:create')"
        @click="openModal()"
        class="btn-primary !py-2"
      >
        <Plus class="w-4 h-4" /> Tambah Produk
      </button>
    </div>

    <!-- Table -->
    <div class="card overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead class="bg-slate-50 text-slate-500 border-b border-slate-200">
            <tr>
              <th class="px-4 py-3 font-semibold">Produk</th>
              <th class="px-4 py-3 font-semibold">Kategori</th>
              <th class="px-4 py-3 font-semibold">Harga</th>
              <th class="px-4 py-3 font-semibold">Stok</th>
              <th class="px-4 py-3 font-semibold">Status</th>
              <th class="px-4 py-3 font-semibold text-right">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="p in products" :key="p._id" class="hover:bg-slate-50/80">
              <td class="px-4 py-3">
                <div class="flex items-center gap-3">
                  <img :src="resolveImageUrl(p.images?.[0]?.url)" class="w-11 h-11 rounded-lg object-cover bg-slate-100 shrink-0" />
                  <div class="min-w-0">
                    <p class="font-bold text-slate-900 line-clamp-1 max-w-[240px]">{{ p.name }}</p>
                    <p class="text-[11px] text-slate-400">Terjual {{ p.soldCount || 0 }} • ⭐ {{ (p.rating || 0).toFixed(1) }}</p>
                  </div>
                </div>
              </td>
              <td class="px-4 py-3 text-slate-600">{{ p.category?.name }}</td>
              <td class="px-4 py-3">
                <p class="font-bold text-brand-600">{{ formatRupiah(p.discountPrice || p.price) }}</p>
                <p v-if="p.discountPrice" class="text-[11px] text-slate-400 line-through">{{ formatRupiah(p.price) }}</p>
              </td>
              <td class="px-4 py-3">
                <span class="font-bold" :class="p.stock <= 10 ? 'text-rose-600' : 'text-slate-800'">{{ p.stock }}</span>
              </td>
              <td class="px-4 py-3">
                <span
                  class="px-2 py-0.5 rounded-full text-[10px] font-bold"
                  :class="p.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'"
                >
                  {{ p.isActive ? 'Aktif' : 'Nonaktif' }}
                </span>
              </td>
              <td class="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                <button
                  v-if="authStore.hasPermission('products:stock')"
                  @click="openStockModal(p)"
                  class="px-2.5 py-1.5 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-700 font-semibold"
                >
                  Stok
                </button>
                <button
                  v-if="authStore.hasPermission('products:edit')"
                  @click="openModal(p)"
                  class="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
                >
                  Edit
                </button>
                <button
                  v-if="authStore.hasPermission('products:delete')"
                  @click="deleteTarget = p"
                  class="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 font-semibold"
                >
                  Hapus
                </button>
              </td>
            </tr>
            <tr v-if="!loading && products.length === 0">
              <td colspan="6" class="py-10 text-center text-slate-400">Belum ada produk.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Pagination -->
    <div v-if="pagination.totalPages > 1" class="flex justify-center gap-1.5">
      <button
        v-for="n in pagination.totalPages"
        :key="n"
        @click="fetchProducts(n)"
        class="w-8 h-8 rounded-lg text-xs font-bold"
        :class="n === pagination.page ? 'bg-brand-500 text-white' : 'bg-white border border-slate-200 text-slate-600'"
      >
        {{ n }}
      </button>
    </div>

    <!-- Add/Edit Modal -->
    <teleport to="body">
      <div v-if="modalOpen" class="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-slate-900/50 overflow-y-auto">
        <div class="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full p-6 my-8 max-h-[90vh] overflow-y-auto">
          <div class="flex items-center justify-between mb-5">
            <h3 class="text-lg font-extrabold text-slate-900">{{ editingId ? 'Edit Produk' : 'Tambah Produk Baru' }}</h3>
            <button @click="modalOpen = false" class="text-slate-400 hover:text-slate-700"><X class="w-5 h-5" /></button>
          </div>

          <form @submit.prevent="saveProduct" class="space-y-4">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div class="sm:col-span-2">
                <label class="label-field">Nama Produk</label>
                <input v-model="form.name" required class="input-field" />
              </div>
              <div>
                <label class="label-field">Kategori</label>
                <select v-model="form.category" required class="input-field">
                  <option value="" disabled>Pilih kategori</option>
                  <option v-for="c in categories" :key="c._id" :value="c._id">{{ c.name }}</option>
                </select>
              </div>
              <div>
                <label class="label-field">SKU (opsional)</label>
                <input v-model="form.sku" class="input-field" />
              </div>
              <div>
                <label class="label-field">Harga Normal (Rp)</label>
                <input v-model.number="form.price" type="number" min="0" required class="input-field" />
              </div>
              <div>
                <label class="label-field">Harga Diskon (Rp, opsional)</label>
                <input v-model="form.discountPrice" type="number" min="0" class="input-field" />
              </div>
              <div>
                <label class="label-field">Stok</label>
                <input v-model.number="form.stock" type="number" min="0" required class="input-field" />
              </div>
              <div>
                <label class="label-field">Berat (gram)</label>
                <input v-model.number="form.weight" type="number" min="0" class="input-field" />
              </div>
              <div class="sm:col-span-2">
                <label class="label-field">Deskripsi</label>
                <textarea v-model="form.description" required rows="3" class="input-field"></textarea>
              </div>
              <div v-if="editingId && existingImages.length > 0" class="sm:col-span-2">
                <label class="label-field">Foto Produk Saat Ini</label>
                <div class="flex flex-wrap gap-2.5">
                  <div v-for="(img, idx) in existingImages" :key="img.url + idx" class="relative w-16 h-16 rounded-xl overflow-hidden border border-slate-200 group">
                    <img :src="resolveImageUrl(img.url)" class="w-full h-full object-cover" />
                    <button
                      type="button"
                      @click="existingImages.splice(idx, 1)"
                      class="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center opacity-90 hover:opacity-100"
                      title="Hapus foto ini"
                    >
                      ×
                    </button>
                  </div>
                </div>
              </div>
              <div class="sm:col-span-2">
                <label class="label-field">Upload Foto Produk (maks. 6 gambar)</label>
                <input type="file" multiple accept="image/*" @change="onFilesChange" class="text-xs text-slate-500 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-brand-50 file:text-brand-700 file:font-semibold" />
              </div>
              <div class="sm:col-span-2">
                <label class="label-field">Atau URL Gambar (pisahkan dengan koma)</label>
                <input v-model="form.imageUrls" placeholder="https://..." class="input-field" />
              </div>
              <div class="flex items-center gap-5 sm:col-span-2">
                <label class="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <input v-model="form.isActive" type="checkbox" class="rounded text-brand-500" /> Produk Aktif
                </label>
                <label class="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <input v-model="form.isFeatured" type="checkbox" class="rounded text-brand-500" /> Produk Unggulan
                </label>
              </div>
            </div>

            <div class="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button type="button" @click="modalOpen = false" class="btn-secondary">Batal</button>
              <button type="submit" :disabled="saving" class="btn-primary">
                {{ saving ? 'Menyimpan...' : (editingId ? 'Simpan Perubahan' : 'Tambah Produk') }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </teleport>

    <ConfirmModal
      :open="Boolean(deleteTarget)"
      danger
      title="Hapus Produk"
      :message="`Yakin ingin menghapus '${deleteTarget?.name}'?`"
      confirm-text="Hapus"
      @cancel="deleteTarget = null"
      @confirm="confirmDelete"
    />

    <!-- Quick Stock Modal -->
    <teleport to="body">
      <div v-if="stockTarget" class="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-slate-900/50">
        <div class="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-sm w-full p-6 space-y-4">
          <h3 class="text-base font-extrabold text-slate-900">Perbarui Stok Produk</h3>
          <p class="text-xs text-slate-500">{{ stockTarget.name }}</p>
          <form @submit.prevent="saveStock" class="space-y-4">
            <div>
              <label class="label-field">Jumlah Stok Baru</label>
              <input v-model.number="stockValue" type="number" min="0" required class="input-field" />
            </div>
            <div class="flex justify-end gap-2">
              <button type="button" @click="stockTarget = null" class="btn-secondary !py-2">Batal</button>
              <button type="submit" :disabled="savingStock" class="btn-primary !py-2">
                {{ savingStock ? 'Menyimpan...' : 'Simpan Stok' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </teleport>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { Plus, X } from 'lucide-vue-next'
import api from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { formatRupiah, resolveImageUrl, getApiError } from '@/composables/useFormat'
import ConfirmModal from '@/components/common/ConfirmModal.vue'

const props = defineProps({ staffMode: Boolean })

const authStore = useAuthStore()
const toast = useToastStore()

const loading = ref(true)
const products = ref([])
const categories = ref([])
const search = ref('')
const categoryFilter = ref('')
const onlyMine = ref(false)
const pagination = reactive({ page: 1, limit: 15, total: 0, totalPages: 1 })

const modalOpen = ref(false)
const saving = ref(false)
const editingId = ref(null)
const existingImages = ref([])
const files = ref([])
const deleteTarget = ref(null)
const stockTarget = ref(null)
const stockValue = ref(0)
const savingStock = ref(false)

const form = reactive({
  name: '',
  category: '',
  sku: '',
  price: 0,
  discountPrice: '',
  stock: 10,
  weight: 500,
  description: '',
  imageUrls: '',
  isActive: true,
  isFeatured: false,
})

const fetchProducts = async (page = 1) => {
  loading.value = true
  try {
    const params = { page, limit: pagination.limit, includeInactive: 'true' }
    if (search.value) params.search = search.value
    if (categoryFilter.value) params.category = categoryFilter.value
    if (props.staffMode && onlyMine.value) params.mine = 'true'
    const { data } = await api.get('/products', { params })
    products.value = data.data.products || []
    Object.assign(pagination, data.data.pagination)
  } finally {
    loading.value = false
  }
}

const fetchCategories = async () => {
  const { data } = await api.get('/categories?all=true')
  categories.value = data.data.categories || []
}

const openModal = (p = null) => {
  files.value = []
  if (p) {
    editingId.value = p._id
    existingImages.value = (p.images || []).map((i) => ({ url: i.url, publicId: i.publicId || '' }))
    Object.assign(form, {
      name: p.name,
      category: p.category?._id || '',
      sku: p.sku || '',
      price: p.price,
      discountPrice: p.discountPrice || '',
      stock: p.stock,
      weight: p.weight || 500,
      description: p.description,
      imageUrls: '',
      isActive: p.isActive,
      isFeatured: p.isFeatured,
    })
  } else {
    editingId.value = null
    existingImages.value = []
    Object.assign(form, {
      name: '',
      category: categories.value[0]?._id || '',
      sku: '',
      price: 0,
      discountPrice: '',
      stock: 10,
      weight: 500,
      description: '',
      imageUrls: '',
      isActive: true,
      isFeatured: false,
    })
  }
  modalOpen.value = true
}

const onFilesChange = (e) => {
  files.value = Array.from(e.target.files || [])
}

const saveProduct = async () => {
  saving.value = true
  try {
    const fd = new FormData()
    Object.entries(form).forEach(([k, v]) => {
      if (k === 'discountPrice') {
        fd.append(k, v === null || v === undefined ? '' : String(v))
      } else if (v !== '' && v !== null && v !== undefined) {
        fd.append(k, String(v))
      }
    })
    if (editingId.value) {
      fd.append('existingImages', JSON.stringify(existingImages.value))
    }
    files.value.forEach((f) => fd.append('images', f))

    if (editingId.value) {
      await api.put(`/products/${editingId.value}`, fd)
      toast.success('Produk berhasil diperbarui.')
    } else {
      await api.post('/products', fd)
      toast.success('Produk berhasil ditambahkan.')
    }
    modalOpen.value = false
    await fetchProducts(pagination.page)
  } catch (err) {
    toast.error(getApiError(err))
  } finally {
    saving.value = false
  }
}

const openStockModal = (p) => {
  stockTarget.value = p
  stockValue.value = p.stock
}

const saveStock = async () => {
  savingStock.value = true
  try {
    await api.patch(`/products/${stockTarget.value._id}/stock`, { stock: stockValue.value })
    toast.success('Stok produk diperbarui.')
    stockTarget.value = null
    await fetchProducts(pagination.page)
  } catch (err) {
    toast.error(getApiError(err))
  } finally {
    savingStock.value = false
  }
}

const confirmDelete = async () => {
  try {
    await api.delete(`/products/${deleteTarget.value._id}`)
    toast.success('Produk dihapus.')
    deleteTarget.value = null
    await fetchProducts(pagination.page)
  } catch (err) {
    toast.error(getApiError(err))
  }
}

onMounted(async () => {
  await Promise.all([fetchCategories(), fetchProducts(1)])
})
</script>
