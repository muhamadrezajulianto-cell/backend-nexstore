<template>
  <div class="space-y-6">
    <!-- Filter & Export Bar -->
    <div class="card p-5 space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-base font-extrabold text-slate-900">Filter Laporan Penjualan</h2>
          <p class="text-xs text-slate-500 mt-0.5">
            Periode aktif: <strong class="text-brand-600">{{ report.periodLabel || 'Semua Waktu' }}</strong>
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
          <label class="label-field">Jenis Periode</label>
          <select v-model="period" @change="fetchReport" class="input-field !py-2 !w-auto min-w-[160px]">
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
          <select v-model="selectedYear" class="input-field !py-2 !w-auto min-w-[120px]">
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

        <button @click="fetchReport" class="btn-primary !py-2">Tampilkan Laporan</button>
      </div>
    </div>

    <!-- KPI Cards -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="card p-5">
        <p class="text-xs text-slate-500">Total Pendapatan</p>
        <p class="text-xl font-extrabold text-brand-600 mt-1">{{ formatRupiah(report.summary.totalRevenue) }}</p>
      </div>
      <div class="card p-5">
        <p class="text-xs text-slate-500">Total Pesanan</p>
        <p class="text-xl font-extrabold text-slate-900 mt-1">{{ report.summary.totalOrders }}</p>
      </div>
      <div class="card p-5">
        <p class="text-xs text-slate-500">Rata-rata Pesanan</p>
        <p class="text-xl font-extrabold text-slate-900 mt-1">{{ formatRupiah(Math.round(report.summary.avgOrderValue || 0)) }}</p>
      </div>
      <div class="card p-5">
        <p class="text-xs text-slate-500">Total Ongkir</p>
        <p class="text-xl font-extrabold text-slate-900 mt-1">{{ formatRupiah(report.summary.totalShipping) }}</p>
      </div>
    </div>

    <!-- Table -->
    <div class="card overflow-hidden">
      <div class="p-4 border-b border-slate-100 flex items-center justify-between">
        <h3 class="text-sm font-bold text-slate-900">Rincian Transaksi</h3>
        <span class="text-xs text-slate-400">{{ report.orders.length }} transaksi ditampilkan</span>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead class="bg-slate-50 text-slate-500 border-b border-slate-200">
            <tr>
              <th class="px-4 py-3">No. Pesanan</th>
              <th class="px-4 py-3">Pembeli</th>
              <th class="px-4 py-3">Metode</th>
              <th class="px-4 py-3">Total</th>
              <th class="px-4 py-3">Status</th>
              <th class="px-4 py-3">Tanggal</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="o in report.orders" :key="o._id" class="hover:bg-slate-50">
              <td class="px-4 py-3 font-bold text-slate-900">
                {{ o.orderNumber }}
                <span v-if="o.isDemoOrder" class="ml-1 text-[9px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">DEMO</span>
              </td>
              <td class="px-4 py-3 text-slate-600">{{ o.user?.name || '-' }}</td>
              <td class="px-4 py-3">{{ o.paymentMethod === 'BANK_TRANSFER' ? 'Transfer Bank' : o.paymentMethod }}</td>
              <td class="px-4 py-3 font-bold text-brand-600">{{ formatRupiah(o.totalAmount) }}</td>
              <td class="px-4 py-3">
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold border" :class="ORDER_STATUS_META[o.status]?.cls">
                  {{ ORDER_STATUS_META[o.status]?.label || o.status }}
                </span>
              </td>
              <td class="px-4 py-3 text-slate-500">{{ formatDate(o.createdAt, true) }}</td>
            </tr>
            <tr v-if="report.orders.length === 0">
              <td colspan="6" class="py-8 text-center text-slate-400">Tidak ada data pada periode ini.</td>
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
import { formatRupiah, formatDate, ORDER_STATUS_META, getApiError } from '@/composables/useFormat'

const toast = useToastStore()
const now = new Date()
const pad = (n) => String(n).padStart(2, '0')
const currentYear = now.getFullYear()

const period = ref('monthly')
const selectedDate = ref(`${currentYear}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`)
const selectedMonth = ref(`${currentYear}-${pad(now.getMonth() + 1)}`)
const selectedYear = ref(currentYear)
const startDate = ref('')
const endDate = ref('')
const exporting = ref(false)

const yearOptions = Array.from({ length: 6 }, (_, i) => currentYear - i)

const report = ref({
  periodLabel: 'Bulanan',
  summary: { totalRevenue: 0, totalOrders: 0, avgOrderValue: 0, totalShipping: 0 },
  orders: [],
})

const buildParams = () => {
  const params = { period: period.value }
  if (period.value === 'daily' && selectedDate.value) {
    params.date = selectedDate.value
  } else if (period.value === 'monthly' && selectedMonth.value) {
    params.month = selectedMonth.value
  } else if (period.value === 'yearly' && selectedYear.value) {
    params.year = selectedYear.value
  } else if (period.value === 'custom') {
    if (startDate.value) params.startDate = startDate.value
    if (endDate.value) params.endDate = endDate.value
  }
  return params
}

const fetchReport = async () => {
  try {
    const { data } = await api.get('/admin/reports/sales', { params: buildParams() })
    report.value = data.data
  } catch (err) {
    toast.error(getApiError(err))
  }
}

const downloadExcel = async () => {
  exporting.value = true
  try {
    const params = buildParams()
    const response = await api.get('/admin/reports/sales/export', {
      params,
      responseType: 'blob',
    })

    // Read filename from header if available
    const disposition = response.headers['content-disposition'] || ''
    let filename = `laporan-penjualan-${period.value}.xlsx`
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
    toast.success(`Laporan Excel (${filename}) berhasil diunduh!`)
  } catch (err) {
    toast.error(getApiError(err, 'Gagal mengunduh laporan Excel.'))
  } finally {
    exporting.value = false
  }
}

onMounted(fetchReport)
</script>
