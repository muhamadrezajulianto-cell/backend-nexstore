export const buildDatePeriodFilter = (query = {}) => {
  const period = String(query.period || 'all').toLowerCase()
  const dateFilter = {}
  let label = 'Semua Waktu'
  let fileTag = 'semua'

  if (period === 'daily' && query.date) {
    const start = new Date(`${query.date}T00:00:00.000`)
    const end = new Date(`${query.date}T23:59:59.999`)
    dateFilter.createdAt = { $gte: start, $lte: end }
    label = `Harian — ${start.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    })}`
    fileTag = `harian-${query.date}`
  } else if (period === 'monthly' && query.month) {
    const [y, m] = String(query.month).split('-').map(Number)
    if (y && m) {
      const start = new Date(y, m - 1, 1, 0, 0, 0, 0)
      const end = new Date(y, m, 0, 23, 59, 59, 999)
      dateFilter.createdAt = { $gte: start, $lte: end }
      label = `Bulanan — ${start.toLocaleDateString('id-ID', {
        month: 'long',
        year: 'numeric',
      })}`
      fileTag = `bulanan-${query.month}`
    }
  } else if (period === 'yearly' && query.year) {
    const y = Number(query.year)
    if (y) {
      const start = new Date(y, 0, 1, 0, 0, 0, 0)
      const end = new Date(y, 11, 31, 23, 59, 59, 999)
      dateFilter.createdAt = { $gte: start, $lte: end }
      label = `Tahunan — ${y}`
      fileTag = `tahunan-${y}`
    }
  } else if (period === 'custom' || query.startDate || query.endDate) {
    dateFilter.createdAt = {}
    if (query.startDate) {
      dateFilter.createdAt.$gte = new Date(`${query.startDate}T00:00:00.000`)
    }
    if (query.endDate) {
      dateFilter.createdAt.$lte = new Date(`${query.endDate}T23:59:59.999`)
    }
    const s = query.startDate || 'Awal'
    const e = query.endDate || 'Sekarang'
    label = `Rentang — ${s} s/d ${e}`
    fileTag = `rentang-${s}-sd-${e}`
  }

  return { dateFilter, period, label, fileTag }
}

export const EXCEL_THIN_BORDER = {
  top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
  left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
  bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
  right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
}

export const EXCEL_CURRENCY_FMT = '"Rp "#,##0'
