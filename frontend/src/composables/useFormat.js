export const BRAND_NAME = import.meta.env.VITE_STORE_NAME || 'NEXORA STORE'
export const PAYMENT_MODE = (import.meta.env.VITE_PAYMENT_MODE || 'DEMO').toUpperCase()

export const formatRupiah = (amount) => {
  const num = Number(amount || 0)
  return 'Rp ' + num.toLocaleString('id-ID')
}

export const formatDate = (dateStr, withTime = false) => {
  if (!dateStr) return '-'
  const opts = {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }
  return new Date(dateStr).toLocaleDateString('id-ID', opts)
}

export const getEffectivePrice = (product) => {
  if (!product) return 0
  if (product.discountPrice && product.discountPrice > 0 && product.discountPrice < product.price) {
    return product.discountPrice
  }
  return product.price
}

export const getDiscountPercent = (product) => {
  if (!product) return 0
  if (product.discountPrice && product.discountPrice > 0 && product.discountPrice < product.price) {
    return Math.round(((product.price - product.discountPrice) / product.price) * 100)
  }
  return 0
}

export const resolveImageUrl = (url) => {
  if (!url) return 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80'
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url
  }
  const apiUrl = import.meta.env.VITE_API_URL || ''
  if (apiUrl.startsWith('http')) {
    const origin = apiUrl.replace(/\/api\/?$/, '').replace(/\/$/, '')
    return `${origin}${url.startsWith('/') ? '' : '/'}${url}`
  }
  return url
}

export const ORDER_STATUS_META = {
  WAITING_PAYMENT: { label: 'Menunggu Pembayaran', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  PROCESSING: { label: 'Diproses', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  PACKED: { label: 'Dikemas', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  SHIPPED: { label: 'Dikirim', cls: 'bg-purple-50 text-purple-700 border-purple-200' },
  COMPLETED: { label: 'Selesai', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  CANCELLED: { label: 'Dibatalkan', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
}

export const PAYMENT_STATUS_META = {
  PENDING: { label: 'Pending', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
  WAITING_FOR_PAYMENT: { label: 'Menunggu Bayar', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  PAID: { label: 'Paid', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  FAILED: { label: 'Failed', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
  EXPIRED: { label: 'Expired', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
  REFUNDED: { label: 'Refunded', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
}

export const getApiError = (err, fallback = 'Terjadi kesalahan. Silakan coba lagi.') => {
  return err?.response?.data?.message || err?.message || fallback
}

export const STAFF_PERMISSION_LABELS = {
  'products:create': 'Tambah Produk',
  'products:edit': 'Edit Produk',
  'products:delete': 'Hapus Produk',
  'products:stock': 'Kelola Stok',
  'categories:manage': 'Kelola Kategori',
  'products:view_own': 'Lihat Produk Sendiri',
}
