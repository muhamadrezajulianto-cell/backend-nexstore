import ExcelJS from 'exceljs'
import User from '../models/User.js'
import Product from '../models/Product.js'
import Category from '../models/Category.js'
import Order from '../models/Order.js'
import Payment from '../models/Payment.js'
import StoreSetting from '../models/StoreSetting.js'
import { AppError, asyncHandler } from '../utils/AppError.js'
import { sanitizeText, escapeRegex } from '../utils/helpers.js'
import {
  buildDatePeriodFilter,
  EXCEL_THIN_BORDER,
  EXCEL_CURRENCY_FMT,
} from '../utils/reportFilter.js'
import {
  ROLES,
  ORDER_STATUS,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS,
  DEFAULT_STAFF_PERMISSIONS,
  STAFF_PERMISSIONS,
} from '../config/constants.js'

const buildOverviewPeriod = (query = {}) => {
  const period = String(query.period || 'all').toLowerCase()
  const rawOffset = Number(query.offset || 0)
  const offset = Number.isFinite(rawOffset) ? Math.min(0, Math.trunc(rawOffset)) : 0
  const now = new Date()
  const pad = (n) => String(n).padStart(2, '0')

  let startDate = null
  let endDate = null
  let chartTitle = 'Grafik Penjualan Keseluruhan (Per Bulan)'
  let periodLabel = 'Semua Waktu'
  let dateFormat = '%Y-%m'
  let fileTag = `keseluruhan-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`

  if (period === 'daily') {
    const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset)
    startDate = new Date(target.getFullYear(), target.getMonth(), target.getDate(), 0, 0, 0, 0)
    endDate = new Date(target.getFullYear(), target.getMonth(), target.getDate(), 23, 59, 59, 999)
    periodLabel = startDate.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })
    chartTitle = offset === 0
      ? 'Grafik Penjualan Hari Ini (Per Jam)'
      : `Grafik Penjualan ${periodLabel} (Per Jam)`
    dateFormat = '%H:00'
    fileTag = `harian-${target.getFullYear()}-${pad(target.getMonth() + 1)}-${pad(target.getDate())}`
  } else if (period === 'weekly') {
    const endTarget = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset * 7)
    startDate = new Date(endTarget.getFullYear(), endTarget.getMonth(), endTarget.getDate() - 6, 0, 0, 0, 0)
    endDate = new Date(endTarget.getFullYear(), endTarget.getMonth(), endTarget.getDate(), 23, 59, 59, 999)
    periodLabel = `${startDate.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })} – ${endDate.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}`
    chartTitle = offset === 0
      ? 'Grafik Penjualan 7 Hari Terakhir'
      : `Grafik Penjualan Minggu (${periodLabel})`
    dateFormat = '%Y-%m-%d'
    const sTag = `${startDate.getFullYear()}${pad(startDate.getMonth() + 1)}${pad(startDate.getDate())}`
    const eTag = `${endDate.getFullYear()}${pad(endDate.getMonth() + 1)}${pad(endDate.getDate())}`
    fileTag = `mingguan-${sTag}-${eTag}`
  } else if (period === 'monthly') {
    const target = new Date(now.getFullYear(), now.getMonth() + offset, 1)
    startDate = new Date(target.getFullYear(), target.getMonth(), 1, 0, 0, 0, 0)
    endDate = new Date(target.getFullYear(), target.getMonth() + 1, 0, 23, 59, 59, 999)
    periodLabel = target.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })
    chartTitle = `Grafik Penjualan Bulan ${periodLabel}`
    dateFormat = '%Y-%m-%d'
    fileTag = `bulanan-${target.getFullYear()}-${pad(target.getMonth() + 1)}`
  } else if (period === 'yearly') {
    const targetYear = now.getFullYear() + offset
    startDate = new Date(targetYear, 0, 1, 0, 0, 0, 0)
    endDate = new Date(targetYear, 11, 31, 23, 59, 59, 999)
    periodLabel = `Tahun ${targetYear}`
    chartTitle = `Grafik Penjualan ${periodLabel} (Per Bulan)`
    dateFormat = '%Y-%m'
    fileTag = `tahunan-${targetYear}`
  }

  const dateFilter = startDate && endDate ? { createdAt: { $gte: startDate, $lte: endDate } } : {}
  return { period, offset, startDate, endDate, chartTitle, periodLabel, dateFormat, fileTag, dateFilter }
}

export const exportOverviewExcel = asyncHandler(async (req, res) => {
  const { period, periodLabel, fileTag, dateFilter } = buildOverviewPeriod(req.query)

  const [
    setting,
    orders,
    payments,
    products,
    users,
    totalCategories,
  ] = await Promise.all([
    StoreSetting.findOne({ key: 'default' }),
    Order.find(dateFilter).populate('user', 'name email').populate('payment', 'status isDemo method').sort({ createdAt: 1 }),
    Payment.find(dateFilter).populate('user', 'name email').populate('order', 'orderNumber status').sort({ createdAt: 1 }),
    Product.find().populate('category', 'name').sort({ soldCount: -1, name: 1 }),
    User.find().sort({ createdAt: 1 }),
    Category.countDocuments(),
  ])

  const storeName = setting?.storeName || 'NEXORA STORE'
  const isAll = period === 'all'
  const nonCancelled = orders.filter((o) => o.status !== ORDER_STATUS.CANCELLED)
  const totalRevenue = nonCancelled.reduce((s, o) => s + (o.totalAmount || 0), 0)
  const totalShipping = nonCancelled.reduce((s, o) => s + (o.shippingCost || 0), 0)
  const userCount = users.filter((u) => u.role === ROLES.USER).length
  const staffCount = users.filter((u) => u.role === ROLES.STAFF).length

  const wb = new ExcelJS.Workbook()
  wb.creator = storeName
  wb.created = new Date()

  // ===== SHEET 1: RINGKASAN OVERVIEW =====
  const wsSum = wb.addWorksheet('Ringkasan Overview')
  wsSum.columns = [{ width: 32 }, { width: 24 }, { width: 28 }]

  wsSum.mergeCells('A1:C1')
  const t0 = wsSum.getCell('A1')
  t0.value = isAll
    ? `${storeName.toUpperCase()} — REKAP KESELURUHAN TOKO`
    : `${storeName.toUpperCase()} — REKAP OVERVIEW (${periodLabel.toUpperCase()})`
  t0.font = { name: 'Calibri', size: 15, bold: true, color: { argb: 'FFFFFFFF' } }
  t0.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEA580C' } }
  t0.alignment = { vertical: 'middle', horizontal: 'center' }
  wsSum.getRow(1).height = 36

  wsSum.mergeCells('A2:C2')
  const s0 = wsSum.getCell('A2')
  s0.value = `Periode: ${periodLabel}   |   Dicetak: ${new Date().toLocaleString('id-ID')}`
  s0.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF475569' } }
  s0.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF7ED' } }
  s0.alignment = { vertical: 'middle', horizontal: 'center' }
  wsSum.getRow(2).height = 22

  wsSum.addRow([])

  const kpiH = wsSum.addRow(['INDIKATOR', 'NILAI', 'KETERANGAN'])
  kpiH.height = 24
  kpiH.eachCell((c) => {
    c.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } }
    c.border = EXCEL_THIN_BORDER
    c.alignment = { vertical: 'middle', horizontal: 'left' }
  })

  const scopeNote = isAll ? 'Pesanan non-batal (semua waktu)' : `Periode ${periodLabel} (non-batal)`
  const kpis = [
    ['Total Pendapatan', totalRevenue, EXCEL_CURRENCY_FMT, scopeNote],
    ['Total Ongkos Kirim', totalShipping, EXCEL_CURRENCY_FMT, scopeNote],
    ['Total Pesanan', orders.length, '#,##0', `${nonCancelled.length} aktif/selesai (${periodLabel})`],
    ['Total Transaksi Pembayaran', payments.length, '#,##0', `Status semua (${periodLabel})`],
    ['Total Produk', products.length, '#,##0', 'Keseluruhan katalog'],
    ['Total Kategori', totalCategories, '#,##0', 'Keseluruhan kategori'],
    ['Total Pengguna (USER)', userCount, '#,##0', 'Total akun pembeli'],
    ['Total Staff', staffCount, '#,##0', 'Total pengelola produk'],
  ]
  kpis.forEach(([label, val, fmt, note], idx) => {
    const r = wsSum.addRow([label, val, note])
    r.height = 22
    r.getCell(1).font = { bold: true, color: { argb: 'FF1E293B' } }
    r.getCell(2).numFmt = fmt
    r.getCell(2).font = { bold: true, color: { argb: idx === 0 ? 'FFEA580C' : 'FF0F172A' } }
    r.getCell(2).alignment = { horizontal: 'right' }
    r.getCell(3).font = { color: { argb: 'FF64748B' }, size: 10 }
    r.eachCell((c) => {
      c.border = EXCEL_THIN_BORDER
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: idx % 2 === 0 ? 'FFFFFFFF' : 'FFF8FAFC' } }
    })
  })

  // ===== SHEET 2: PESANAN =====
  const wsO = wb.addWorksheet('Data Pesanan', { views: [{ state: 'frozen', ySplit: 1 }] })
  wsO.columns = [
    { width: 6 }, { width: 22 }, { width: 20 }, { width: 22 },
    { width: 18 }, { width: 18 }, { width: 16 }, { width: 20 }, { width: 18 },
  ]
  const oHead = wsO.addRow(['No', 'No. Pesanan', 'Tanggal', 'Pembeli', 'Subtotal', 'Total Bayar', 'Metode', 'Status Pesanan', 'Status Bayar'])
  oHead.height = 24
  oHead.eachCell((c) => {
    c.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEA580C' } }
    c.border = EXCEL_THIN_BORDER
    c.alignment = { vertical: 'middle', horizontal: 'center' }
  })
  orders.forEach((o, i) => {
    const r = wsO.addRow([
      i + 1,
      o.orderNumber,
      new Date(o.createdAt).toLocaleString('id-ID'),
      o.user?.name || '-',
      o.subtotal || 0,
      o.totalAmount || 0,
      o.paymentMethod === 'BANK_TRANSFER' ? 'Transfer Bank' : o.paymentMethod,
      ORDER_STATUS_LABELS[o.status] || o.status,
      o.payment?.status || '-',
    ])
    r.getCell(5).numFmt = EXCEL_CURRENCY_FMT
    r.getCell(6).numFmt = EXCEL_CURRENCY_FMT
    r.eachCell((c) => { c.border = EXCEL_THIN_BORDER })
  })

  // ===== SHEET 3: TRANSAKSI =====
  const wsT = wb.addWorksheet('Data Transaksi', { views: [{ state: 'frozen', ySplit: 1 }] })
  wsT.columns = [
    { width: 6 }, { width: 22 }, { width: 20 }, { width: 22 },
    { width: 16 }, { width: 18 }, { width: 18 }, { width: 10 },
  ]
  const tHead = wsT.addRow(['No', 'No. Pesanan', 'Tanggal', 'Pengguna', 'Metode', 'Jumlah', 'Status', 'Mode'])
  tHead.height = 24
  tHead.eachCell((c) => {
    c.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } }
    c.border = EXCEL_THIN_BORDER
    c.alignment = { vertical: 'middle', horizontal: 'center' }
  })
  payments.forEach((p, i) => {
    const r = wsT.addRow([
      i + 1,
      p.orderNumber,
      new Date(p.createdAt).toLocaleString('id-ID'),
      p.user?.name || '-',
      p.method === 'BANK_TRANSFER' ? 'Transfer Bank' : p.method,
      p.amount || 0,
      p.status,
      p.isDemo ? 'DEMO' : 'LIVE',
    ])
    r.getCell(6).numFmt = EXCEL_CURRENCY_FMT
    r.eachCell((c) => { c.border = EXCEL_THIN_BORDER })
  })

  // ===== SHEET 4: PRODUK =====
  const wsP = wb.addWorksheet('Katalog Produk', { views: [{ state: 'frozen', ySplit: 1 }] })
  wsP.columns = [
    { width: 6 }, { width: 34 }, { width: 22 }, { width: 16 },
    { width: 16 }, { width: 10 }, { width: 10 }, { width: 10 }, { width: 12 },
  ]
  const pHead = wsP.addRow(['No', 'Nama Produk', 'Kategori', 'Harga Normal', 'Harga Diskon', 'Stok', 'Terjual', 'Rating', 'Status'])
  pHead.height = 24
  pHead.eachCell((c) => {
    c.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEA580C' } }
    c.border = EXCEL_THIN_BORDER
    c.alignment = { vertical: 'middle', horizontal: 'center' }
  })
  products.forEach((p, i) => {
    const r = wsP.addRow([
      i + 1,
      p.name,
      p.category?.name || '-',
      p.price || 0,
      p.discountPrice || 0,
      p.stock || 0,
      p.soldCount || 0,
      p.rating || 0,
      p.isActive ? 'Aktif' : 'Nonaktif',
    ])
    r.getCell(4).numFmt = EXCEL_CURRENCY_FMT
    r.getCell(5).numFmt = EXCEL_CURRENCY_FMT
    r.eachCell((c) => { c.border = EXCEL_THIN_BORDER })
  })

  // ===== SHEET 5: PENGGUNA =====
  const wsU = wb.addWorksheet('Data Pengguna', { views: [{ state: 'frozen', ySplit: 1 }] })
  wsU.columns = [{ width: 6 }, { width: 24 }, { width: 28 }, { width: 12 }, { width: 14 }, { width: 14 }, { width: 20 }]
  const uHead = wsU.addRow(['No', 'Nama', 'Email', 'Role', 'Terverifikasi', 'Status', 'Tanggal Daftar'])
  uHead.height = 24
  uHead.eachCell((c) => {
    c.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } }
    c.border = EXCEL_THIN_BORDER
    c.alignment = { vertical: 'middle', horizontal: 'center' }
  })
  users.forEach((u, i) => {
    const r = wsU.addRow([
      i + 1,
      u.name,
      u.email,
      u.role,
      u.isEmailVerified ? 'Ya' : 'Belum',
      u.isActive ? 'Aktif' : 'Nonaktif',
      new Date(u.createdAt).toLocaleString('id-ID'),
    ])
    r.eachCell((c) => { c.border = EXCEL_THIN_BORDER })
  })

  const filename = `rekap-nexora-${fileTag}.xlsx`
  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  )
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`)
  await wb.xlsx.write(res)
  res.end()
})

export const getDashboardStats = asyncHandler(async (req, res) => {
  const { period, chartTitle, periodLabel, dateFormat, dateFilter } = buildOverviewPeriod(req.query)
  const revenueMatch = { status: { $ne: ORDER_STATUS.CANCELLED }, ...dateFilter }

  const [
    totalProducts,
    totalCategories,
    totalUsers,
    totalOrders,
    revenueAgg,
    paymentStats,
    orderStatusStats,
    topProducts,
    recentOrders,
    salesSeriesAgg,
  ] = await Promise.all([
    Product.countDocuments(),
    Category.countDocuments(),
    User.countDocuments({ role: ROLES.USER }),
    Order.countDocuments(dateFilter),
    Order.aggregate([
      { $match: revenueMatch },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]),
    Payment.aggregate([
      { $match: dateFilter },
      { $group: { _id: '$status', count: { $sum: 1 }, amount: { $sum: '$amount' } } },
    ]),
    Order.aggregate([
      { $match: dateFilter },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Product.find()
      .sort({ soldCount: -1, rating: -1 })
      .limit(5)
      .select('name slug price discountPrice soldCount stock images rating'),
    Order.find(dateFilter)
      .sort({ createdAt: -1 })
      .limit(8)
      .populate('user', 'name email')
      .populate('payment', 'status isDemo method'),
    Order.aggregate([
      { $match: revenueMatch },
      {
        $group: {
          _id: {
            $dateToString: {
              format: dateFormat,
              date: '$createdAt',
              timezone: 'Asia/Jakarta',
            },
          },
          revenue: { $sum: '$totalAmount' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ])

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
  const formatBucketLabel = (key) => {
    if (period === 'daily') return key
    if (period === 'weekly' || period === 'monthly') {
      const [, m, d] = key.split('-').map(Number)
      return `${String(d).padStart(2, '0')} ${monthNames[(m || 1) - 1]}`
    }
    const [y, m] = key.split('-').map(Number)
    return `${monthNames[(m || 1) - 1]} ${y}`
  }

  const salesSeries = salesSeriesAgg.map((item) => ({
    label: formatBucketLabel(item._id),
    revenue: item.revenue,
    orders: item.orders,
  }))

  const totalRevenue = revenueAgg[0]?.total || 0

  res.json({
    success: true,
    data: {
      period,
      periodLabel,
      chartTitle,
      summary: {
        totalRevenue,
        totalOrders,
        totalProducts,
        totalUsers,
        totalCategories,
      },
      paymentStats,
      orderStatusStats,
      topProducts,
      recentOrders,
      salesSeries,
    },
  })
})

export const getStaffDashboard = asyncHandler(async (req, res) => {
  const myFilter = { createdBy: req.user._id }
  const [myProductCount, totalProducts, lowStockProducts, myProducts] = await Promise.all([
    Product.countDocuments(myFilter),
    Product.countDocuments(),
    Product.find({ stock: { $lte: 10 } })
      .populate('category', 'name')
      .sort({ stock: 1 })
      .limit(8),
    Product.find(myFilter)
      .populate('category', 'name')
      .sort({ updatedAt: -1 })
      .limit(10),
  ])

  res.json({
    success: true,
    data: {
      summary: {
        myProductCount,
        totalProducts,
        lowStockCount: lowStockProducts.length,
        permissions: req.user.permissions || [],
      },
      lowStockProducts,
      myProducts,
    },
  })
})

// User Management
export const getUsers = asyncHandler(async (req, res) => {
  const filter = {}
  if (req.query.role && Object.values(ROLES).includes(req.query.role)) {
    filter.role = req.query.role
  }
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search.trim()), 'i')
    filter.$or = [{ name: rx }, { email: rx }]
  }

  const users = await User.find(filter).sort({ createdAt: -1 })
  res.json({
    success: true,
    data: { users: users.map((u) => u.toSafeObject()) },
  })
})

export const updateUserStatus = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id)
  if (!user) return next(new AppError('Pengguna tidak ditemukan.', 404))
  if (user._id.toString() === req.user._id.toString()) {
    return next(new AppError('Anda tidak dapat menonaktifkan akun Anda sendiri.', 400))
  }
  user.isActive = Boolean(req.body.isActive)
  await user.save({ validateBeforeSave: false })
  res.json({
    success: true,
    message: user.isActive ? 'Akun berhasil diaktifkan.' : 'Akun berhasil dinonaktifkan.',
    data: { user: user.toSafeObject() },
  })
})

export const createStaffAccount = asyncHandler(async (req, res, next) => {
  const name = sanitizeText(req.body.name)
  const email = String(req.body.email || '').trim().toLowerCase()
  const password = String(req.body.password || '')
  const allowedPerms = Object.values(STAFF_PERMISSIONS)
  const permissions = Array.isArray(req.body.permissions)
    ? req.body.permissions.filter((p) => allowedPerms.includes(p))
    : DEFAULT_STAFF_PERMISSIONS

  const existing = await User.findOne({ email })
  if (existing) {
    return next(new AppError('Email sudah digunakan.', 409))
  }

  const staff = await User.create({
    name,
    email,
    password,
    role: ROLES.STAFF,
    permissions,
    isEmailVerified: true,
    isActive: true,
  })

  res.status(201).json({
    success: true,
    message: 'Akun Staff berhasil dibuat.',
    data: { user: staff.toSafeObject() },
  })
})

export const updateStaffPermissions = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id)
  if (!user) return next(new AppError('Staff tidak ditemukan.', 404))
  if (user.role !== ROLES.STAFF) {
    return next(new AppError('Hanya akun STAFF yang dapat diatur izinnya.', 400))
  }

  const allowedPerms = Object.values(STAFF_PERMISSIONS)
  user.permissions = Array.isArray(req.body.permissions)
    ? req.body.permissions.filter((p) => allowedPerms.includes(p))
    : []
  await user.save({ validateBeforeSave: false })

  res.json({
    success: true,
    message: 'Izin staff berhasil diperbarui.',
    data: { user: user.toSafeObject() },
  })
})

export const deleteUser = asyncHandler(async (req, res, next) => {
  if (req.params.id === req.user._id.toString()) {
    return next(new AppError('Anda tidak dapat menghapus akun sendiri.', 400))
  }
  const user = await User.findByIdAndDelete(req.params.id)
  if (!user) return next(new AppError('Pengguna tidak ditemukan.', 404))
  res.json({ success: true, message: 'Pengguna berhasil dihapus.' })
})

// Transactions
export const getTransactions = asyncHandler(async (req, res) => {
  const { dateFilter, label } = buildDatePeriodFilter(req.query)
  const filter = { ...dateFilter }
  if (req.query.status && Object.values(PAYMENT_STATUS).includes(req.query.status)) {
    filter.status = req.query.status
  }
  const payments = await Payment.find(filter)
    .populate('user', 'name email')
    .populate('order', 'orderNumber status totalAmount')
    .sort({ createdAt: -1 })
    .limit(200)

  res.json({ success: true, data: { payments, periodLabel: label } })
})

// Export Transactions as formatted Excel (.xlsx)
export const exportTransactionsExcel = asyncHandler(async (req, res) => {
  const { dateFilter, label, fileTag } = buildDatePeriodFilter(req.query)
  const filter = { ...dateFilter }
  if (req.query.status && Object.values(PAYMENT_STATUS).includes(req.query.status)) {
    filter.status = req.query.status
  }

  const [setting, payments] = await Promise.all([
    StoreSetting.findOne({ key: 'default' }),
    Payment.find(filter)
      .populate('user', 'name email')
      .populate('order', 'orderNumber status totalAmount')
      .sort({ createdAt: 1 }),
  ])

  const storeName = setting?.storeName || 'NEXORA STORE'
  const wb = new ExcelJS.Workbook()
  wb.creator = storeName
  wb.created = new Date()

  const ws = wb.addWorksheet('Data Transaksi', {
    views: [{ state: 'frozen', ySplit: 4 }],
  })
  ws.columns = [
    { width: 6 },   // No
    { width: 22 },  // No. Pesanan
    { width: 24 },  // Referensi Eksternal
    { width: 20 },  // Tanggal Dibuat
    { width: 20 },  // Tanggal Bayar
    { width: 20 },  // Pembeli
    { width: 26 },  // Email
    { width: 16 },  // Metode
    { width: 18 },  // Jumlah
    { width: 18 },  // Status Bayar
    { width: 22 },  // Status Pesanan
    { width: 10 },  // Mode
    { width: 28 },  // Catatan
  ]

  ws.mergeCells('A1:M1')
  const t1 = ws.getCell('A1')
  t1.value = `${storeName.toUpperCase()} — DATA TRANSAKSI & PEMBAYARAN`
  t1.font = { name: 'Calibri', size: 15, bold: true, color: { argb: 'FFFFFFFF' } }
  t1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEA580C' } }
  t1.alignment = { vertical: 'middle', horizontal: 'center' }
  ws.getRow(1).height = 34

  ws.mergeCells('A2:M2')
  const s1 = ws.getCell('A2')
  const statusInfo = req.query.status ? ` | Status: ${req.query.status}` : ''
  s1.value = `Periode: ${label}${statusInfo}   |   Total: ${payments.length} transaksi   |   Dicetak: ${new Date().toLocaleString('id-ID')}`
  s1.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF475569' } }
  s1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF7ED' } }
  s1.alignment = { vertical: 'middle', horizontal: 'center' }
  ws.getRow(2).height = 20

  ws.addRow([])

  const headers = [
    'No',
    'No. Pesanan',
    'Referensi',
    'Tanggal Transaksi',
    'Tanggal Dibayar',
    'Nama Pembeli',
    'Email Pembeli',
    'Metode Bayar',
    'Jumlah (Rp)',
    'Status Bayar',
    'Status Pesanan',
    'Mode',
    'Catatan',
  ]
  const hRow = ws.addRow(headers)
  hRow.height = 26
  hRow.eachCell((c) => {
    c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } }
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } }
    c.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }
    c.border = EXCEL_THIN_BORDER
  })
  ws.autoFilter = 'A4:M4'

  const firstRow = 5
  payments.forEach((p, idx) => {
    const methodLabel = p.method === 'BANK_TRANSFER' ? 'Transfer Bank' : p.method
    const r = ws.addRow([
      idx + 1,
      p.orderNumber,
      p.externalReference || '-',
      new Date(p.createdAt).toLocaleString('id-ID'),
      p.paidAt ? new Date(p.paidAt).toLocaleString('id-ID') : '-',
      p.user?.name || '-',
      p.user?.email || '-',
      methodLabel,
      p.amount || 0,
      p.status,
      ORDER_STATUS_LABELS[p.order?.status] || p.order?.status || '-',
      p.isDemo ? 'DEMO' : 'LIVE',
      p.note || '-',
    ])
    r.height = 21
    const bg = idx % 2 === 0 ? 'FFFFFFFF' : 'FFFFF7ED'
    r.eachCell((c, col) => {
      c.font = { name: 'Calibri', size: 10, color: { argb: 'FF1E293B' } }
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } }
      c.border = EXCEL_THIN_BORDER
      c.alignment = {
        vertical: 'middle',
        horizontal: [1, 8, 10, 11, 12].includes(col) ? 'center' : col === 9 ? 'right' : 'left',
      }
    })
    r.getCell(9).numFmt = EXCEL_CURRENCY_FMT
    r.getCell(9).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFEA580C' } }
  })

  if (payments.length > 0) {
    const lastRow = firstRow + payments.length - 1
    const tot = ws.addRow([
      '',
      'TOTAL',
      '',
      '',
      '',
      '',
      '',
      '',
      { formula: `SUM(I${firstRow}:I${lastRow})` },
      '',
      '',
      '',
      '',
    ])
    tot.height = 26
    tot.eachCell((c, col) => {
      c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } }
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFEDD5' } }
      c.border = {
        top: { style: 'medium', color: { argb: 'FFEA580C' } },
        bottom: { style: 'double', color: { argb: 'FFEA580C' } },
        left: EXCEL_THIN_BORDER.left,
        right: EXCEL_THIN_BORDER.right,
      }
      c.alignment = { vertical: 'middle', horizontal: col === 9 ? 'right' : 'left' }
    })
    tot.getCell(9).numFmt = EXCEL_CURRENCY_FMT
  }

  const filename = `data-transaksi-${fileTag}.xlsx`
  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  )
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`)
  await wb.xlsx.write(res)
  res.end()
})

// Helper to build date filter & human-readable label for sales reports
const buildReportFilter = (query = {}) => {
  const period = String(query.period || 'all').toLowerCase()
  const match = { status: { $ne: ORDER_STATUS.CANCELLED } }
  let label = 'Semua Waktu'
  let fileTag = 'semua'

  if (period === 'daily' && query.date) {
    const start = new Date(`${query.date}T00:00:00.000`)
    const end = new Date(`${query.date}T23:59:59.999`)
    match.createdAt = { $gte: start, $lte: end }
    label = `Harian — ${start.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })}`
    fileTag = `harian-${query.date}`
  } else if (period === 'monthly' && query.month) {
    // format YYYY-MM
    const [y, m] = String(query.month).split('-').map(Number)
    if (y && m) {
      const start = new Date(y, m - 1, 1, 0, 0, 0, 0)
      const end = new Date(y, m, 0, 23, 59, 59, 999)
      match.createdAt = { $gte: start, $lte: end }
      label = `Bulanan — ${start.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}`
      fileTag = `bulanan-${query.month}`
    }
  } else if (period === 'yearly' && query.year) {
    const y = Number(query.year)
    if (y) {
      const start = new Date(y, 0, 1, 0, 0, 0, 0)
      const end = new Date(y, 11, 31, 23, 59, 59, 999)
      match.createdAt = { $gte: start, $lte: end }
      label = `Tahunan — ${y}`
      fileTag = `tahunan-${y}`
    }
  } else if (period === 'custom' || query.startDate || query.endDate) {
    match.createdAt = {}
    if (query.startDate) {
      match.createdAt.$gte = new Date(`${query.startDate}T00:00:00.000`)
    }
    if (query.endDate) {
      match.createdAt.$lte = new Date(`${query.endDate}T23:59:59.999`)
    }
    const s = query.startDate || 'Awal'
    const e = query.endDate || 'Sekarang'
    label = `Rentang — ${s} s/d ${e}`
    fileTag = `rentang-${s}-sd-${e}`
  }

  return { match, period, label, fileTag }
}

// Sales Report
export const getSalesReport = asyncHandler(async (req, res) => {
  const { match, period, label } = buildReportFilter(req.query)

  const [summaryAgg, dailyAgg, orders] = await Promise.all([
    Order.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$totalAmount' },
          totalOrders: { $sum: 1 },
          avgOrderValue: { $avg: '$totalAmount' },
          totalShipping: { $sum: '$shippingCost' },
        },
      },
    ]),
    Order.aggregate([
      { $match: match },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          revenue: { $sum: '$totalAmount' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Order.find(match)
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('user', 'name email')
      .populate('payment', 'status isDemo method')
      .select('orderNumber subtotal shippingCost totalAmount status paymentMethod isDemoOrder createdAt user items payment'),
  ])

  res.json({
    success: true,
    data: {
      period,
      periodLabel: label,
      summary: summaryAgg[0] || {
        totalRevenue: 0,
        totalOrders: 0,
        avgOrderValue: 0,
        totalShipping: 0,
      },
      daily: dailyAgg,
      orders,
    },
  })
})

// Export Sales Report as formatted Excel (.xlsx)
export const exportSalesReportExcel = asyncHandler(async (req, res) => {
  const { match, period, label, fileTag } = buildReportFilter(req.query)

  const [setting, orders, statusAgg, methodAgg, groupAgg] = await Promise.all([
    StoreSetting.findOne({ key: 'default' }),
    Order.find(match)
      .sort({ createdAt: 1 })
      .populate('user', 'name email')
      .populate('payment', 'status isDemo method'),
    Order.aggregate([
      { $match: match },
      { $group: { _id: '$status', count: { $sum: 1 }, revenue: { $sum: '$totalAmount' } } },
      { $sort: { revenue: -1 } },
    ]),
    Order.aggregate([
      { $match: match },
      { $group: { _id: '$paymentMethod', count: { $sum: 1 }, revenue: { $sum: '$totalAmount' } } },
      { $sort: { revenue: -1 } },
    ]),
    Order.aggregate([
      { $match: match },
      {
        $group: {
          _id: {
            $dateToString: {
              format: period === 'yearly' ? '%Y-%m' : '%Y-%m-%d',
              date: '$createdAt',
            },
          },
          orders: { $sum: 1 },
          subtotal: { $sum: '$subtotal' },
          shipping: { $sum: '$shippingCost' },
          revenue: { $sum: '$totalAmount' },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ])

  const storeName = setting?.storeName || 'NEXORA STORE'
  const totalRevenue = orders.reduce((s, o) => s + (o.totalAmount || 0), 0)
  const totalShipping = orders.reduce((s, o) => s + (o.shippingCost || 0), 0)
  const totalOrders = orders.length
  const avgOrder = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0

  const wb = new ExcelJS.Workbook()
  wb.creator = storeName
  wb.created = new Date()

  const thinBorder = {
    top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
    left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
    bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
    right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
  }
  const currencyFmt = '"Rp "#,##0'

  // ==================== SHEET 1: RINGKASAN ====================
  const wsSum = wb.addWorksheet('Ringkasan Laporan', {
    views: [{ showGridLines: true }],
  })
  wsSum.columns = [
    { width: 28 },
    { width: 20 },
    { width: 22 },
    { width: 22 },
    { width: 24 },
  ]

  // Brand Banner
  wsSum.mergeCells('A1:E1')
  const titleCell = wsSum.getCell('A1')
  titleCell.value = `${storeName.toUpperCase()} — LAPORAN PENJUALAN`
  titleCell.font = { name: 'Calibri', size: 16, bold: true, color: { argb: 'FFFFFFFF' } }
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEA580C' } }
  titleCell.alignment = { vertical: 'middle', horizontal: 'center' }
  wsSum.getRow(1).height = 36

  wsSum.mergeCells('A2:E2')
  const subCell = wsSum.getCell('A2')
  subCell.value = `Periode: ${label}   |   Dicetak: ${new Date().toLocaleString('id-ID')}`
  subCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF475569' } }
  subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF7ED' } }
  subCell.alignment = { vertical: 'middle', horizontal: 'center' }
  wsSum.getRow(2).height = 22

  wsSum.addRow([])

  // KPI Header
  const kpiHeader = wsSum.addRow(['RINGKASAN UTAMA', 'NILAI'])
  kpiHeader.eachCell((c) => {
    c.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 }
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } }
    c.alignment = { vertical: 'middle', horizontal: 'left' }
    c.border = thinBorder
  })
  kpiHeader.height = 24

  const kpiRows = [
    ['Total Pendapatan', totalRevenue, currencyFmt],
    ['Total Pesanan (Non-Batal)', totalOrders, '#,##0'],
    ['Rata-rata Nilai Pesanan', avgOrder, currencyFmt],
    ['Total Ongkos Kirim', totalShipping, currencyFmt],
  ]
  kpiRows.forEach(([k, v, fmt], idx) => {
    const r = wsSum.addRow([k, v])
    r.height = 22
    r.getCell(1).font = { bold: true, color: { argb: 'FF1E293B' } }
    r.getCell(2).numFmt = fmt
    r.getCell(2).font = { bold: true, color: { argb: idx === 0 ? 'FFEA580C' : 'FF0F172A' } }
    r.getCell(2).alignment = { horizontal: 'right' }
    r.eachCell((c) => {
      c.border = thinBorder
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: idx % 2 === 0 ? 'FFFFFFFF' : 'FFF8FAFC' } }
    })
  })

  wsSum.addRow([])

  // Breakdown by Status
  const stHead = wsSum.addRow(['STATUS PESANAN', 'JUMLAH ORDER', 'TOTAL PENDAPATAN'])
  stHead.height = 24
  stHead.eachCell((c) => {
    c.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 }
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEA580C' } }
    c.alignment = { vertical: 'middle', horizontal: 'center' }
    c.border = thinBorder
  })
  statusAgg.forEach((s, idx) => {
    const r = wsSum.addRow([ORDER_STATUS_LABELS[s._id] || s._id, s.count, s.revenue])
    r.getCell(2).numFmt = '#,##0'
    r.getCell(2).alignment = { horizontal: 'center' }
    r.getCell(3).numFmt = currencyFmt
    r.getCell(3).alignment = { horizontal: 'right' }
    r.eachCell((c) => {
      c.border = thinBorder
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: idx % 2 === 0 ? 'FFFFFFFF' : 'FFF8FAFC' } }
    })
  })

  wsSum.addRow([])

  // Breakdown by Payment Method
  const pmHead = wsSum.addRow(['METODE PEMBAYARAN', 'JUMLAH ORDER', 'TOTAL PENDAPATAN'])
  pmHead.height = 24
  pmHead.eachCell((c) => {
    c.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 }
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEA580C' } }
    c.alignment = { vertical: 'middle', horizontal: 'center' }
    c.border = thinBorder
  })
  methodAgg.forEach((m, idx) => {
    const labelPm = m._id === 'BANK_TRANSFER' ? 'Transfer Bank' : m._id === 'QRIS' ? 'QRIS' : m._id
    const r = wsSum.addRow([labelPm, m.count, m.revenue])
    r.getCell(2).numFmt = '#,##0'
    r.getCell(2).alignment = { horizontal: 'center' }
    r.getCell(3).numFmt = currencyFmt
    r.getCell(3).alignment = { horizontal: 'right' }
    r.eachCell((c) => {
      c.border = thinBorder
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: idx % 2 === 0 ? 'FFFFFFFF' : 'FFF8FAFC' } }
    })
  })

  wsSum.addRow([])

  // Period Recap Table
  const grpHead = wsSum.addRow([
    period === 'yearly' ? 'BULAN' : 'TANGGAL',
    'JUMLAH ORDER',
    'SUBTOTAL PRODUK',
    'ONGKIR',
    'TOTAL PENDAPATAN',
  ])
  grpHead.height = 24
  grpHead.eachCell((c) => {
    c.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 }
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } }
    c.alignment = { vertical: 'middle', horizontal: 'center' }
    c.border = thinBorder
  })
  groupAgg.forEach((g, idx) => {
    const r = wsSum.addRow([g._id, g.orders, g.subtotal, g.shipping, g.revenue])
    r.getCell(1).alignment = { horizontal: 'center' }
    r.getCell(2).numFmt = '#,##0'
    r.getCell(2).alignment = { horizontal: 'center' }
    r.getCell(3).numFmt = currencyFmt
    r.getCell(4).numFmt = currencyFmt
    r.getCell(5).numFmt = currencyFmt
    r.eachCell((c) => {
      c.border = thinBorder
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: idx % 2 === 0 ? 'FFFFFFFF' : 'FFFFF7ED' } }
    })
  })

  // ==================== SHEET 2: RINCIAN TRANSAKSI ====================
  const ws = wb.addWorksheet('Rincian Transaksi', {
    views: [{ state: 'frozen', ySplit: 4 }],
  })

  ws.columns = [
    { width: 6 },   // No
    { width: 22 },  // No. Pesanan
    { width: 20 },  // Tanggal
    { width: 22 },  // Pembeli
    { width: 26 },  // Email
    { width: 10 },  // Jml Item
    { width: 18 },  // Subtotal
    { width: 15 },  // Ongkir
    { width: 18 },  // Total
    { width: 16 },  // Metode
    { width: 22 },  // Status Pesanan
    { width: 18 },  // Status Bayar
    { width: 10 },  // Mode
  ]

  ws.mergeCells('A1:M1')
  const t2 = ws.getCell('A1')
  t2.value = `${storeName.toUpperCase()} — RINCIAN TRANSAKSI PENJUALAN`
  t2.font = { name: 'Calibri', size: 15, bold: true, color: { argb: 'FFFFFFFF' } }
  t2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEA580C' } }
  t2.alignment = { vertical: 'middle', horizontal: 'center' }
  ws.getRow(1).height = 34

  ws.mergeCells('A2:M2')
  const s2 = ws.getCell('A2')
  s2.value = `Periode: ${label}   |   Total Transaksi: ${totalOrders} pesanan`
  s2.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF475569' } }
  s2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF7ED' } }
  s2.alignment = { vertical: 'middle', horizontal: 'center' }
  ws.getRow(2).height = 20

  ws.addRow([])

  const headers = [
    'No',
    'No. Pesanan',
    'Tanggal & Waktu',
    'Nama Pembeli',
    'Email Pembeli',
    'Jml Item',
    'Subtotal',
    'Ongkir',
    'Total Bayar',
    'Metode Bayar',
    'Status Pesanan',
    'Status Bayar',
    'Mode',
  ]
  const hRow = ws.addRow(headers)
  hRow.height = 26
  hRow.eachCell((c) => {
    c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } }
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } }
    c.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }
    c.border = thinBorder
  })

  ws.autoFilter = 'A4:M4'

  const firstDataRow = 5
  orders.forEach((o, idx) => {
    const qtySum = (o.items || []).reduce((acc, i) => acc + (i.quantity || 0), 0)
    const methodLabel = o.paymentMethod === 'BANK_TRANSFER' ? 'Transfer Bank' : o.paymentMethod === 'QRIS' ? 'QRIS' : o.paymentMethod
    const row = ws.addRow([
      idx + 1,
      o.orderNumber,
      new Date(o.createdAt).toLocaleString('id-ID'),
      o.user?.name || '-',
      o.user?.email || '-',
      qtySum,
      o.subtotal || 0,
      o.shippingCost || 0,
      o.totalAmount || 0,
      methodLabel,
      ORDER_STATUS_LABELS[o.status] || o.status,
      o.payment?.status || '-',
      o.isDemoOrder ? 'DEMO' : 'LIVE',
    ])
    row.height = 21
    const bg = idx % 2 === 0 ? 'FFFFFFFF' : 'FFFFF7ED'
    row.eachCell((c, col) => {
      c.font = { name: 'Calibri', size: 10, color: { argb: 'FF1E293B' } }
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } }
      c.border = thinBorder
      c.alignment = {
        vertical: 'middle',
        horizontal: [1, 6, 10, 11, 12, 13].includes(col) ? 'center' : [7, 8, 9].includes(col) ? 'right' : 'left',
      }
    })
    row.getCell(7).numFmt = currencyFmt
    row.getCell(8).numFmt = currencyFmt
    row.getCell(9).numFmt = currencyFmt
    row.getCell(9).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFEA580C' } }
  })

  if (orders.length > 0) {
    const lastDataRow = firstDataRow + orders.length - 1
    const totRow = ws.addRow([
      '',
      'TOTAL',
      '',
      '',
      '',
      { formula: `SUM(F${firstDataRow}:F${lastDataRow})` },
      { formula: `SUM(G${firstDataRow}:G${lastDataRow})` },
      { formula: `SUM(H${firstDataRow}:H${lastDataRow})` },
      { formula: `SUM(I${firstDataRow}:I${lastDataRow})` },
      '',
      '',
      '',
      '',
    ])
    totRow.height = 26
    totRow.eachCell((c, col) => {
      c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } }
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFEDD5' } }
      c.border = {
        top: { style: 'medium', color: { argb: 'FFEA580C' } },
        bottom: { style: 'double', color: { argb: 'FFEA580C' } },
        left: thinBorder.left,
        right: thinBorder.right,
      }
      c.alignment = {
        vertical: 'middle',
        horizontal: col === 6 ? 'center' : [7, 8, 9].includes(col) ? 'right' : 'left',
      }
    })
    totRow.getCell(6).numFmt = '#,##0'
    totRow.getCell(7).numFmt = currencyFmt
    totRow.getCell(8).numFmt = currencyFmt
    totRow.getCell(9).numFmt = currencyFmt
  }

  const filename = `laporan-penjualan-${fileTag}.xlsx`
  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  )
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`)

  await wb.xlsx.write(res)
  res.end()
})

// Store Settings
export const getStoreSettings = asyncHandler(async (req, res) => {
  let setting = await StoreSetting.findOne({ key: 'default' })
  if (!setting) {
    setting = await StoreSetting.create({ key: 'default' })
  }
  res.json({ success: true, data: { setting } })
})

export const updateStoreSettings = asyncHandler(async (req, res) => {
  const updates = { updatedBy: req.user._id }
  if (req.body.storeName) updates.storeName = sanitizeText(req.body.storeName)
  if (req.body.tagline !== undefined) updates.tagline = sanitizeText(req.body.tagline)
  if (req.body.contactEmail !== undefined) updates.contactEmail = sanitizeText(req.body.contactEmail)
  if (req.body.contactPhone !== undefined) updates.contactPhone = sanitizeText(req.body.contactPhone)
  if (req.body.address !== undefined) updates.address = sanitizeText(req.body.address)
  if (req.body.defaultShippingCost !== undefined) {
    updates.defaultShippingCost = Math.max(0, Number(req.body.defaultShippingCost))
  }
  if (req.body.freeShippingThreshold !== undefined) {
    updates.freeShippingThreshold = Math.max(0, Number(req.body.freeShippingThreshold))
  }
  if (req.body.bankAccount) {
    updates.bankAccount = {
      bankName: sanitizeText(req.body.bankAccount.bankName || 'BCA'),
      accountNumber: sanitizeText(req.body.bankAccount.accountNumber || ''),
      accountHolder: sanitizeText(req.body.bankAccount.accountHolder || ''),
    }
  }

  const setting = await StoreSetting.findOneAndUpdate({ key: 'default' }, updates, {
    new: true,
    upsert: true,
    runValidators: true,
  })

  res.json({
    success: true,
    message: 'Pengaturan toko berhasil disimpan.',
    data: { setting },
  })
})
