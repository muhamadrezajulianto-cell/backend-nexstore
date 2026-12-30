<template>
  <div class="space-y-5">
    <!-- Filter & Export Card -->
    <div class="card p-5 space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-base font-extrabold text-slate-900">Filter Data Pesanan</h2>
          <p class="text-xs text-slate-500 mt-0.5">
            Periode aktif: <strong class="text-brand-600">{{ periodLabel }}</strong> • {{ orders.length }} pesanan ditampilkan
          </p>
        </div>

        <button
          @click="downloadExcel"
          :disabled="exporting"
          class="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm transition-colors"
        >
          <Loader2 v-if="exporting" class="w-4 h-4 animate-spin" />
          <Download v-else class="w-4 h-4" />
          <span>{{ exporting ? 'Menyiapkan Excel...' : 'Download Excel (.xlsx)' }}</span>
        </button>
      </div>

      <div class="flex flex-wrap items-end gap-3 pt-2 border-t border-slate-100">
        <div>
          <label class="label-field">Cari No. Pesanan</label>
          <input v-model="search" @keyup.enter="fetchOrders" placeholder="NXR-..." class="input-field !py-2 w-44" />
        </div>

        <div>
          <label class="label-field">Status Pesanan</label>
          <select v-model="statusFilter" @change="fetchOrders" class="input-field !w-auto !py-2">
            <option value="">Semua Status</option>
            <option v-for="(meta, key) in ORDER_STATUS_META" :key="key" :value="key">{{ meta.label }}</option>
          </select>
        </div>

        <div>
          <label class="label-field">Jenis Periode</label>
          <select v-model="period" @change="fetchOrders" class="input-field !py-2 !w-auto min-w-[150px]">
            <option value="all">Semua Waktu</option>
            <option value="daily">Per Hari</option>
            <option value="monthly">Per Bulan</option>
            <option value="yearly">Per Tahun</option>
            <option value="custom">Rentang Tanggal</option>
          </select>
        </div>

        <div v-if="period === 'daily'">
          <label class="label-field">Pilih Tanggal</label>
          <input v-model="selectedDate" type="date" class="input-field !py-2" />
        </div>

        <div v-if="period === 'monthly'">
          <label class="label-field">Pilih Bulan</label>
          <input v-model="selectedMonth" type="month" class="input-field !py-2" />
        </div>

        <div v-if="period === 'yearly'">
          <label class="label-field">Pilih Tahun</label>
          <select v-model="selectedYear" class="input-field !py-2 !w-auto min-w-[110px]">
            <option v-for="y in yearOptions" :key="y" :value="y">{{ y }}</option>
          </select>
        </div>

        <template v-if="period === 'custom'">
          <div>
            <label class="label-field">Dari Tanggal</label>
            <input v-model="startDate" type="date" class="input-field !py-2" />
          </div>
          <div>
            <label class="label-field">Sampai Tanggal</label>
            <input v-model="endDate" type="date" class="input-field !py-2" />
          </div>
        </template>

        <button @click="fetchOrders" class="btn-primary !py-2">Filter</button>
      </div>
    </div>

    <div class="card overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead class="bg-slate-50 text-slate-500 border-b border-slate-200">
            <tr>
              <th class="px-4 py-3">No. Pesanan</th>
              <th class="px-4 py-3">Pembeli</th>
              <th class="px-4 py-3">Total</th>
              <th class="px-4 py-3">Pembayaran</th>
              <th class="px-4 py-3">Status Pesanan</th>
              <th class="px-4 py-3">Tanggal</th>
              <th class="px-4 py-3 text-right">Ubah Status</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="o in orders" :key="o._id" class="hover:bg-slate-50">
              <td class="px-4 py-3 font-bold text-slate-900">
                {{ o.orderNumber }}
              </td>
              <td class="px-4 py-3">
                <p class="font-semibold text-slate-800">{{ o.user?.name }}</p>
                <p class="text-[11px] text-slate-400">{{ o.user?.email }}</p>
              </td>
              <td class="px-4 py-3 font-bold text-brand-600">{{ formatRupiah(o.totalAmount) }}</td>
              <td class="px-4 py-3">
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold border" :class="PAYMENT_STATUS_META[o.payment?.status]?.cls">
                  {{ PAYMENT_STATUS_META[o.payment?.status]?.label || '-' }}
                </span>
              </td>
              <td class="px-4 py-3">
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold border" :class="ORDER_STATUS_META[o.status]?.cls">
                  {{ ORDER_STATUS_META[o.status]?.label || o.status }}
                </span>
              </td>
              <td class="px-4 py-3 text-slate-500">{{ formatDate(o.createdAt, true) }}</td>
              <td class="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                <button
                  @click="openProofModal(o)"
                  class="px-2.5 py-1.5 rounded-lg bg-sky-50 text-sky-700 font-semibold hover:bg-sky-100"
                  :title="o.deliveryProof?.url ? 'Lihat / ganti bukti pengiriman' : 'Upload bukti pengiriman'"
                >
                  {{ o.deliveryProof?.url ? 'Bukti ✓' : 'Bukti' }}
                </button>
                <span
                  v-if="o.status === 'COMPLETED' || o.status === 'CANCELLED'"
                  class="text-[11px] font-semibold text-slate-400 pl-1"
                >
                  Final
                </span>
                <button
                  v-else
                  @click="openEdit(o)"
                  class="px-3 py-1.5 rounded-lg bg-brand-50 text-brand-700 font-semibold hover:bg-brand-100"
                >
                  Kelola
                </button>
              </td>
            </tr>
            <tr v-if="orders.length === 0">
              <td colspan="7" class="py-10 text-center text-slate-400">Belum ada pesanan pada periode ini.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <teleport to="body">
      <div v-if="activeOrder" class="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-slate-900/50">
        <div class="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4">
          <h3 class="text-lg font-extrabold text-slate-900">Kelola Pesanan {{ activeOrder.orderNumber }}</h3>
          <form @submit.prevent="updateStatus" class="space-y-3.5">
            <div>
              <label class="label-field">Status Pesanan</label>
              <select v-model="editForm.status" class="input-field">
                <option v-for="(meta, key) in ORDER_STATUS_META" :key="key" :value="key">{{ meta.label }}</option>
              </select>
            </div>
            <div>
              <label class="label-field">Nomor Resi (opsional)</label>
              <input v-model="editForm.trackingNumber" placeholder="JNE / SiCepat / dll." class="input-field" />
            </div>
            <div>
              <label class="label-field">Catatan Riwayat Status</label>
              <textarea v-model="editForm.note" rows="2" class="input-field"></textarea>
            </div>
            <div class="flex justify-end gap-2 pt-2">
              <button type="button" @click="activeOrder = null" class="btn-secondary">Batal</button>
              <button type="submit" class="btn-primary">Simpan Status</button>
            </div>
          </form>
        </div>
      </div>
    </teleport>
    <teleport to="body">
      <div v-if="proofOrder" class="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-slate-900/50">
        <div class="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4">
          <h3 class="text-lg font-extrabold text-slate-900">Bukti Pengiriman — {{ proofOrder.orderNumber }}</h3>

          <div v-if="proofOrder.deliveryProof?.url" class="rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
            <img :src="resolveImageUrl(proofOrder.deliveryProof.url)" class="w-full max-h-60 object-contain" />
            <p v-if="proofOrder.deliveryProof.note" class="px-3 py-2 text-xs text-slate-600 border-t border-slate-200">
              {{ proofOrder.deliveryProof.note }}
            </p>
          </div>

          <form @submit.prevent="uploadProof" class="space-y-3.5">
            <div>
              <label class="label-field">{{ proofOrder.deliveryProof?.url ? 'Ganti Foto Bukti Pengiriman' : 'Upload Foto Bukti Pengiriman' }}</label>
              <input
                type="file"
                accept="image/*"
                required
                @change="(e) => proofFile = e.target.files?.[0] || null"
                class="text-xs text-slate-500 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-brand-50 file:text-brand-700 file:font-semibold"
              />
            </div>
            <div>
              <label class="label-field">Catatan (opsional)</label>
              <input v-model="proofNote" placeholder="Otomatis: Diterima Oleh Yang Bersangkutan" class="input-field" />
            </div>
            <div class="flex justify-end gap-2 pt-2">
              <button type="button" @click="proofOrder = null" class="btn-secondary">Tutup</button>
              <button type="submit" :disabled="uploadingProof || !proofFile" class="btn-primary">
                {{ uploadingProof ? 'Mengunggah...' : 'Simpan Bukti' }}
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
import { Download, Loader2 } from 'lucide-vue-next'
import api from '@/services/api'
import { useToastStore } from '@/stores/toast'
import { formatRupiah, formatDate, resolveImageUrl, ORDER_STATUS_META, PAYMENT_STATUS_META, getApiError } from '@/composables/useFormat'

const toast = useToastStore()
const now = new Date()
const pad = (n) => String(n).padStart(2, '0')
const currentYear = now.getFullYear()

const orders = ref([])
const search = ref('')
const statusFilter = ref('')
const period = ref('all')
const selectedDate = ref(`${currentYear}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`)
const selectedMonth = ref(`${currentYear}-${pad(now.getMonth() + 1)}`)
const selectedYear = ref(currentYear)
const startDate = ref('')
const endDate = ref('')
const periodLabel = ref('Semua Waktu')
const exporting = ref(false)
const yearOptions = Array.from({ length: 6 }, (_, i) => currentYear - i)

const activeOrder = ref(null)
const editForm = reactive({ status: '', trackingNumber: '', note: '' })
const proofOrder = ref(null)
const proofFile = ref(null)
const proofNote = ref('')
const uploadingProof = ref(false)

const buildParams = () => {
  const params = { period: period.value }
  if (search.value) params.search = search.value
  if (statusFilter.value) params.status = statusFilter.value
  if (period.value === 'daily' && selectedDate.value) params.date = selectedDate.value
  else if (period.value === 'monthly' && selectedMonth.value) params.month = selectedMonth.value
  else if (period.value === 'yearly' && selectedYear.value) params.year = selectedYear.value
  else if (period.value === 'custom') {
    if (startDate.value) params.startDate = startDate.value
    if (endDate.value) params.endDate = endDate.value
  }
  return params
}

const fetchOrders = async () => {
  try {
    const { data } = await api.get('/orders/admin/all', { params: buildParams() })
    orders.value = data.data.orders || []
    periodLabel.value = data.data.periodLabel || 'Semua Waktu'
  } catch (err) {
    toast.error(getApiError(err))
  }
}

const downloadExcel = async () => {
  exporting.value = true
  try {
    const response = await api.get('/orders/admin/export', {
      params: buildParams(),
      responseType: 'blob',
    })
    const disposition = response.headers['content-disposition'] || ''
    let filename = `data-pesanan-${period.value}.xlsx`
    const match = disposition.match(/filename="?([^"]+)"?/)
    if (match?.[1]) filename = match[1]

    const blob = new Blob([response.data], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', filename)
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.URL.revokeObjectURL(url)
    toast.success(`File Excel (${filename}) berhasil diunduh!`)
  } catch (err) {
    toast.error(getApiError(err, 'Gagal mengunduh data pesanan.'))
  } finally {
    exporting.value = false
  }
}

const openEdit = (o) => {
  activeOrder.value = o
  editForm.status = o.status
  editForm.trackingNumber = o.trackingNumber || ''
  editForm.note = ''
}

const updateStatus = async () => {
  try {
    await api.patch(`/orders/${activeOrder.value._id}/status`, editForm)
    toast.success('Status pesanan diperbarui.')
    activeOrder.value = null
    await fetchOrders()
  } catch (err) {
    toast.error(getApiError(err))
  }
}

const openProofModal = (o) => {
  proofOrder.value = o
  proofFile.value = null
  proofNote.value = o.deliveryProof?.note || ''
}

const uploadProof = async () => {
  if (!proofFile.value) return
  uploadingProof.value = true
  try {
    const fd = new FormData()
    fd.append('image', proofFile.value)
    if (proofNote.value) fd.append('note', proofNote.value)
    const { data } = await api.post(`/orders/${proofOrder.value._id}/proof`, fd)
    toast.success(data.message || 'Bukti pengiriman berhasil diunggah!')
    proofOrder.value = null
    await fetchOrders()
  } catch (err) {
    toast.error(getApiError(err))
  } finally {
    uploadingProof.value = false
  }
}

onMounted(fetchOrders)
</script>
