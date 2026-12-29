<template>
  <div class="space-y-5">
    <!-- Filter & Export Card -->
    <div class="card p-5 space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-base font-extrabold text-slate-900">Filter Data Transaksi</h2>
          <p class="text-xs text-slate-500 mt-0.5">
            Periode aktif: <strong class="text-brand-600">{{ periodLabel }}</strong> • Total {{ payments.length }} transaksi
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
          <label class="label-field">Status Pembayaran</label>
          <select v-model="statusFilter" @change="fetchTransactions" class="input-field !w-auto !py-2">
            <option value="">Semua Status</option>
            <option v-for="(meta, key) in PAYMENT_STATUS_META" :key="key" :value="key">{{ meta.label }}</option>
          </select>
        </div>

        <div>
          <label class="label-field">Jenis Periode</label>
          <select v-model="period" @change="fetchTransactions" class="input-field !py-2 !w-auto min-w-[150px]">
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

        <button @click="fetchTransactions" class="btn-primary !py-2">Filter</button>
      </div>
    </div>

    <div class="card overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead class="bg-slate-50 text-slate-500 border-b border-slate-200">
            <tr>
              <th class="px-4 py-3">Order</th>
              <th class="px-4 py-3">Pengguna</th>
              <th class="px-4 py-3">Metode</th>
              <th class="px-4 py-3">Jumlah</th>
              <th class="px-4 py-3">Mode</th>
              <th class="px-4 py-3">Status</th>
              <th class="px-4 py-3">Tanggal</th>
              <th class="px-4 py-3 text-right">Ubah</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="p in payments" :key="p._id" class="hover:bg-slate-50">
              <td class="px-4 py-3 font-bold text-slate-900">{{ p.orderNumber }}</td>
              <td class="px-4 py-3 text-slate-600">{{ p.user?.name || '-' }}</td>
              <td class="px-4 py-3">{{ p.method === 'BANK_TRANSFER' ? 'Transfer Bank' : p.method }}</td>
              <td class="px-4 py-3 font-bold text-brand-600">{{ formatRupiah(p.amount) }}</td>
              <td class="px-4 py-3">
                <span class="px-2 py-0.5 rounded text-[10px] font-bold" :class="p.isDemo ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'">
                  {{ p.isDemo ? 'DEMO' : 'LIVE' }}
                </span>
              </td>
              <td class="px-4 py-3">
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold border" :class="PAYMENT_STATUS_META[p.status]?.cls">
                  {{ PAYMENT_STATUS_META[p.status]?.label || p.status }}
                </span>
              </td>
              <td class="px-4 py-3 text-slate-500">{{ formatDate(p.createdAt, true) }}</td>
              <td class="px-4 py-3 text-right">
                <select
                  :value="p.status"
                  @change="updateStatus(p._id, $event.target.value)"
                  class="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold"
                >
                  <option v-for="(meta, key) in PAYMENT_STATUS_META" :key="key" :value="key">{{ meta.label }}</option>
                </select>
              </td>
            </tr>
            <tr v-if="payments.length === 0">
              <td colspan="8" class="py-10 text-center text-slate-400">Belum ada transaksi pada periode ini.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { Download, Loader2 } from 'lucide-vue-next'
import api from '@/services/api'
import { useToastStore } from '@/stores/toast'
import { formatRupiah, formatDate, PAYMENT_STATUS_META, getApiError } from '@/composables/useFormat'

const toast = useToastStore()
const now = new Date()
const pad = (n) => String(n).padStart(2, '0')
const currentYear = now.getFullYear()

const payments = ref([])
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

const buildParams = () => {
  const params = { period: period.value }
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

const fetchTransactions = async () => {
  try {
    const { data } = await api.get('/admin/transactions', { params: buildParams() })
    payments.value = data.data.payments || []
    periodLabel.value = data.data.periodLabel || 'Semua Waktu'
  } catch (err) {
    toast.error(getApiError(err))
  }
}

const downloadExcel = async () => {
  exporting.value = true
  try {
    const response = await api.get('/admin/transactions/export', {
      params: buildParams(),
      responseType: 'blob',
    })
    const disposition = response.headers['content-disposition'] || ''
    let filename = `data-transaksi-${period.value}.xlsx`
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
    toast.error(getApiError(err, 'Gagal mengunduh data transaksi.'))
  } finally {
    exporting.value = false
  }
}

const updateStatus = async (id, status) => {
  try {
    await api.patch(`/payments/${id}/status`, { status })
    toast.success('Status transaksi diperbarui.')
    await fetchTransactions()
  } catch (err) {
    toast.error(getApiError(err))
  }
}

onMounted(fetchTransactions)
</script>
