<template>
  <div class="space-y-6">
    <!-- Top Header: Period Switcher & Export All -->
    <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      <div class="flex flex-wrap items-center gap-2.5">
        <div class="inline-flex rounded-xl bg-white border border-slate-200 p-1 shadow-card">
          <button
            v-for="tab in periodTabs"
            :key="tab.value"
            @click="selectPeriod(tab.value)"
            class="px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all"
            :class="period === tab.value ? 'bg-brand-500 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'"
          >
            {{ tab.label }}
          </button>
        </div>

        <!-- Previous / Next Period Navigator -->
        <div
          v-if="period !== 'all'"
          class="inline-flex items-center gap-1 rounded-xl bg-white border border-slate-200 p-1 shadow-card"
        >
          <button
            type="button"
            @click="shiftOffset(-1)"
            class="w-7 h-7 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-600 transition-colors"
            title="Periode sebelumnya"
          >
            <ChevronLeft class="w-4 h-4" />
          </button>
          <span class="px-2.5 text-xs font-bold text-slate-800 whitespace-nowrap">
            {{ periodLabel }}
          </span>
          <button
            type="button"
            :disabled="offset >= 0"
            @click="shiftOffset(1)"
            class="w-7 h-7 rounded-lg hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center text-slate-600 transition-colors"
            title="Periode berikutnya"
          >
            <ChevronRight class="w-4 h-4" />
          </button>
          <button
            v-if="offset < 0"
            type="button"
            @click="resetOffset"
            class="ml-1 px-2 py-1 rounded-lg bg-brand-50 text-brand-700 text-[11px] font-bold hover:bg-brand-100 transition-colors"
          >
            Terbaru
          </button>
        </div>
        <span v-else class="text-xs font-medium text-slate-500 pl-1">
          Periode: <strong class="text-slate-800">{{ periodLabel }}</strong>
        </span>
      </div>

      <!-- Split Download Dropdown -->
      <div class="relative" ref="exportMenuRef">
        <div class="inline-flex rounded-xl overflow-hidden shadow-sm">
          <button
            @click="downloadExcel(period === 'all' ? 'all' : 'current')"
            :disabled="exporting"
            class="inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 px-4 py-2 text-xs sm:text-sm font-bold text-white transition-colors"
          >
            <Loader2 v-if="exporting" class="w-4 h-4 animate-spin" />
            <Download v-else class="w-4 h-4" />
            <span>{{ exporting ? 'Menyiapkan Excel...' : (period === 'all' ? 'Download Semua Rekap' : `Download (${periodLabel})`) }}</span>
          </button>
          <button
            type="button"
            :disabled="exporting"
            @click="exportMenuOpen = !exportMenuOpen"
            class="bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 px-2.5 text-white border-l border-emerald-500/40 transition-colors"
            title="Pilih jenis unduhan Excel"
          >
            <ChevronDown class="w-4 h-4" />
          </button>
        </div>

        <transition
          enter-active-class="transition duration-150 ease-out"
          enter-from-class="opacity-0 translate-y-1 scale-95"
          enter-to-class="opacity-100 translate-y-0 scale-100"
          leave-active-class="transition duration-100 ease-in"
          leave-from-class="opacity-100 scale-100"
          leave-to-class="opacity-0 scale-95"
        >
          <div
            v-if="exportMenuOpen"
            class="absolute right-0 mt-2 w-72 rounded-2xl bg-white border border-slate-200 shadow-xl py-2 z-40"
          >
            <button
              v-if="period !== 'all'"
              @click="exportMenuOpen = false; downloadExcel('current')"
              class="w-full text-left px-4 py-2.5 hover:bg-emerald-50 transition-colors flex items-start gap-2.5"
            >
              <Calendar class="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p class="text-xs font-bold text-slate-900">Sesuai Periode Dipilih</p>
                <p class="text-[11px] text-slate-500">{{ periodLabel }}</p>
              </div>
            </button>
            <button
              @click="exportMenuOpen = false; downloadExcel('all')"
              class="w-full text-left px-4 py-2.5 hover:bg-emerald-50 transition-colors flex items-start gap-2.5"
            >
              <FileSpreadsheet class="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p class="text-xs font-bold text-slate-900">Semua Rekap Keseluruhan</p>
                <p class="text-[11px] text-slate-500">Semua waktu (5 sheet lengkap)</p>
              </div>
            </button>
          </div>
        </transition>
      </div>
    </div>

    <!-- KPI Cards -->
    <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <div v-for="card in kpiCards" :key="card.label" class="card p-5 flex items-center justify-between">
        <div>
          <p class="text-xs font-semibold text-slate-500">{{ card.label }}</p>
          <p class="text-2xl font-extrabold text-slate-900 mt-1">{{ card.value }}</p>
          <p v-if="card.sub" class="text-[11px] text-slate-400 mt-0.5">{{ card.sub }}</p>
        </div>
        <div class="w-12 h-12 rounded-2xl flex items-center justify-center" :class="card.bg">
          <component :is="card.icon" class="w-6 h-6" :class="card.color" />
        </div>
      </div>
    </div>

    <!-- Chart & Top Products -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div class="lg:col-span-8 card p-6">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-base font-extrabold text-slate-900">{{ chartTitle }}</h3>
          <span v-if="loading" class="text-xs text-brand-600 font-semibold">Memuat...</span>
        </div>
        <div v-if="chartData.labels.length > 0" class="h-72">
          <Bar :data="chartData" :options="chartOptions" />
        </div>
        <div v-else class="h-64 flex items-center justify-center text-sm text-slate-400">
          Belum ada data penjualan pada periode {{ periodLabel }}.
        </div>
      </div>

      <div class="lg:col-span-4 card p-6">
        <h3 class="text-base font-extrabold text-slate-900 mb-4">Produk Terlaris</h3>
        <div v-if="topProducts.length > 0" class="space-y-3.5">
          <div v-for="p in topProducts" :key="p._id" class="flex items-center gap-3">
            <img :src="resolveImageUrl(p.images?.[0]?.url)" class="w-12 h-12 rounded-xl object-cover bg-slate-100 shrink-0" />
            <div class="flex-1 min-w-0">
              <p class="text-xs font-bold text-slate-800 line-clamp-1">{{ p.name }}</p>
              <p class="text-[11px] text-slate-500">{{ p.soldCount || 0 }} terjual • Stok {{ p.stock }}</p>
            </div>
            <span class="text-xs font-extrabold text-brand-600 shrink-0">{{ formatRupiah(p.discountPrice || p.price) }}</span>
          </div>
        </div>
        <p v-else class="text-sm text-slate-400">Belum ada data produk.</p>
      </div>
    </div>

    <!-- Payment Stats & Recent Orders -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div class="lg:col-span-4 card p-6">
        <h3 class="text-base font-extrabold text-slate-900 mb-4">Statistik Transaksi</h3>
        <div v-if="paymentStats.length > 0" class="space-y-3">
          <div v-for="s in paymentStats" :key="s._id" class="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
            <div>
              <p class="text-xs font-bold text-slate-800">{{ PAYMENT_STATUS_META[s._id]?.label || s._id }}</p>
              <p class="text-[11px] text-slate-500">{{ s.count }} transaksi</p>
            </div>
            <span class="text-xs font-extrabold text-slate-900">{{ formatRupiah(s.amount) }}</span>
          </div>
        </div>
        <p v-else class="text-sm text-slate-400">Belum ada transaksi pada periode ini.</p>
      </div>

      <div class="lg:col-span-8 card p-6">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-base font-extrabold text-slate-900">Pesanan Terbaru</h3>
          <router-link to="/admin/orders" class="text-xs font-bold text-brand-600 hover:underline">Lihat semua</router-link>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead class="text-slate-400 border-b border-slate-100">
              <tr>
                <th class="pb-3 font-semibold">No. Pesanan</th>
                <th class="pb-3 font-semibold">Pembeli</th>
                <th class="pb-3 font-semibold">Total</th>
                <th class="pb-3 font-semibold">Status</th>
                <th class="pb-3 font-semibold">Tanggal</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="o in recentOrders" :key="o._id" class="hover:bg-slate-50">
                <td class="py-3 font-bold text-slate-900">{{ o.orderNumber }}</td>
                <td class="py-3 text-slate-600">{{ o.user?.name || '-' }}</td>
                <td class="py-3 font-bold text-brand-600">{{ formatRupiah(o.totalAmount) }}</td>
                <td class="py-3">
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-bold border" :class="ORDER_STATUS_META[o.status]?.cls">
                    {{ ORDER_STATUS_META[o.status]?.label || o.status }}
                  </span>
                </td>
                <td class="py-3 text-slate-500">{{ formatDate(o.createdAt) }}</td>
              </tr>
              <tr v-if="recentOrders.length === 0">
                <td colspan="5" class="py-8 text-center text-slate-400">Belum ada pesanan pada periode ini.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { Bar } from 'vue-chartjs'
import {
  Chart as ChartJS,
  Title,
  Tooltip,
  Legend,
  BarElement,
  CategoryScale,
  LinearScale,
} from 'chart.js'
import {
  Banknote,
  ClipboardList,
  Package,
  Users,
  Download,
  Loader2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Calendar,
  FileSpreadsheet,
} from 'lucide-vue-next'
import api from '@/services/api'
import { useToastStore } from '@/stores/toast'
import { formatRupiah, formatDate, resolveImageUrl, ORDER_STATUS_META, PAYMENT_STATUS_META, getApiError } from '@/composables/useFormat'

ChartJS.register(Title, Tooltip, Legend, BarElement, CategoryScale, LinearScale)

const toast = useToastStore()
const loading = ref(false)
const exporting = ref(false)
const exportMenuOpen = ref(false)
const exportMenuRef = ref(null)

const periodTabs = [
  { label: 'Hari', value: 'daily' },
  { label: 'Minggu', value: 'weekly' },
  { label: 'Bulan', value: 'monthly' },
  { label: 'Tahun', value: 'yearly' },
  { label: 'Semua', value: 'all' },
]

const period = ref('all')
const offset = ref(0)
const periodLabel = ref('Semua Waktu')
const chartTitle = ref('Grafik Penjualan Keseluruhan (Per Bulan)')

const summary = ref({ totalRevenue: 0, totalOrders: 0, totalProducts: 0, totalUsers: 0 })
const topProducts = ref([])
const recentOrders = ref([])
const paymentStats = ref([])
const salesSeries = ref([])

const kpiCards = computed(() => [
  {
    label: 'Total Pendapatan',
    value: formatRupiah(summary.value.totalRevenue),
    sub: periodLabel.value,
    icon: Banknote,
    bg: 'bg-brand-50',
    color: 'text-brand-600',
  },
  {
    label: 'Total Pesanan',
    value: summary.value.totalOrders,
    sub: periodLabel.value,
    icon: ClipboardList,
    bg: 'bg-blue-50',
    color: 'text-blue-600',
  },
  {
    label: 'Total Produk',
    value: summary.value.totalProducts,
    sub: 'Keseluruhan katalog',
    icon: Package,
    bg: 'bg-emerald-50',
    color: 'text-emerald-600',
  },
  {
    label: 'Total Pengguna',
    value: summary.value.totalUsers,
    sub: 'Akun pembeli aktif',
    icon: Users,
    bg: 'bg-purple-50',
    color: 'text-purple-600',
  },
])

const chartData = computed(() => ({
  labels: salesSeries.value.map((s) => s.label),
  datasets: [
    {
      label: 'Pendapatan (Rp)',
      backgroundColor: '#f97316',
      hoverBackgroundColor: '#ea580c',
      borderRadius: 8,
      maxBarThickness: 56,
      data: salesSeries.value.map((s) => s.revenue),
    },
  ],
}))

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      callbacks: {
        label: (ctx) => `Pendapatan: Rp ${Number(ctx.raw || 0).toLocaleString('id-ID')}`,
      },
    },
  },
  scales: {
    y: {
      beginAtZero: true,
      ticks: { callback: (v) => 'Rp ' + Number(v).toLocaleString('id-ID') },
    },
  },
}

const fetchDashboard = async () => {
  loading.value = true
  try {
    const params = { period: period.value }
    if (period.value !== 'all') params.offset = offset.value
    const { data } = await api.get('/admin/dashboard', { params })
    summary.value = data.data.summary
    topProducts.value = data.data.topProducts || []
    recentOrders.value = data.data.recentOrders || []
    paymentStats.value = data.data.paymentStats || []
    salesSeries.value = data.data.salesSeries || []
    periodLabel.value = data.data.periodLabel || 'Semua Waktu'
    chartTitle.value = data.data.chartTitle || 'Grafik Penjualan'
  } catch (err) {
    toast.error(getApiError(err))
  } finally {
    loading.value = false
  }
}

const selectPeriod = (val) => {
  if (period.value === val && offset.value === 0) return
  period.value = val
  offset.value = 0
  fetchDashboard()
}

const shiftOffset = (delta) => {
  const next = offset.value + delta
  if (next > 0) return
  offset.value = next
  fetchDashboard()
}

const resetOffset = () => {
  offset.value = 0
  fetchDashboard()
}

const downloadExcel = async (mode = 'current') => {
  exporting.value = true
  try {
    const params = mode === 'all'
      ? { period: 'all' }
      : { period: period.value, ...(period.value !== 'all' ? { offset: offset.value } : {}) }
    const response = await api.get('/admin/overview/export', {
      params,
      responseType: 'blob',
    })
    const disposition = response.headers['content-disposition'] || ''
    let filename = 'rekap-nexora.xlsx'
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
    toast.error(getApiError(err, 'Gagal mengunduh file Excel.'))
  } finally {
    exporting.value = false
  }
}

const onClickOutsideExport = (e) => {
  if (exportMenuRef.value && !exportMenuRef.value.contains(e.target)) {
    exportMenuOpen.value = false
  }
}

onMounted(() => {
  fetchDashboard()
  document.addEventListener('click', onClickOutsideExport)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', onClickOutsideExport)
})
</script>
