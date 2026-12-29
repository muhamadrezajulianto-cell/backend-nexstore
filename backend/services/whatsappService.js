const isWhatsAppConfigured = () => {
  return Boolean(process.env.FONNTE_TOKEN && process.env.ADMIN_WA_NUMBER)
}

export const normalizeWaNumber = (raw = '') => {
  const base = String(raw).split('@')[0].split(':')[0]
  let num = base.replace(/[^\d]/g, '')
  if (num.startsWith('0')) {
    num = '62' + num.slice(1)
  }
  return num
}

export const sendWhatsAppMessage = async ({ to, message }) => {
  if (!process.env.FONNTE_TOKEN) {
    return { skipped: true, reason: 'FONNTE_TOKEN belum dikonfigurasi' }
  }
  const target = normalizeWaNumber(to || process.env.ADMIN_WA_NUMBER)
  if (!target) {
    return { skipped: true, reason: 'Nomor WhatsApp tujuan kosong' }
  }

  const form = new URLSearchParams()
  form.append('target', target)
  form.append('message', message)
  form.append('countryCode', '62')

  const res = await fetch('https://api.fonnte.com/send', {
    method: 'POST',
    headers: {
      Authorization: process.env.FONNTE_TOKEN,
    },
    body: form,
    signal: AbortSignal.timeout(10000),
  })

  const data = await res.json().catch(() => ({}))
  if (!res.ok || data.status === false) {
    throw new Error(data.reason || data.message || `Fonnte API error (${res.status})`)
  }
  return data
}

export const notifyAdminNewOrder = async (order, buyer = null) => {
  if (!isWhatsAppConfigured()) return

  try {
    const itemLines = (order.items || [])
      .map(
        (item, idx) =>
          `${idx + 1}. ${item.name} (${item.quantity}x) - Rp ${Number(item.subtotal || 0).toLocaleString('id-ID')}`
      )
      .join('\n')

    const methodLabel =
      order.paymentMethod === 'BANK_TRANSFER'
        ? 'Transfer Bank'
        : order.paymentMethod === 'COD'
          ? 'COD (Bayar di Tempat)'
          : 'QRIS'

    const addr = order.shippingAddress || {}
    const buyerName = buyer?.name || addr.recipientName || 'Pembeli'

    const message = [
      `*PESANAN BARU — NEXORA STORE*`,
      `No. Pesanan: *${order.orderNumber}*`,
      `Pembeli: ${buyerName}`,
      `Penerima: ${addr.recipientName || '-'} (${addr.phone || '-'})`,
      `Alamat: ${addr.street || ''}, ${addr.city || ''}, ${addr.province || ''} ${addr.postalCode || ''}`.trim(),
      ``,
      `*Detail Produk:*`,
      itemLines,
      ``,
      `Kurir: ${order.shippingCourier || '-'}`,
      `Metode Bayar: *${methodLabel}*`,
      `Ongkir: ${order.shippingCost === 0 ? 'GRATIS' : 'Rp ' + Number(order.shippingCost).toLocaleString('id-ID')}`,
      `*Total: Rp ${Number(order.totalAmount || 0).toLocaleString('id-ID')}*`,
      order.note ? `\nCatatan: ${order.note}` : '',
      ``,
      `_Balas cepat:_`,
      `/proses ${order.orderNumber}`,
      `/dikemas ${order.orderNumber}`,
      `/kirim ${order.orderNumber} [RESI]`,
      `/selesai ${order.orderNumber}`,
      `/batal ${order.orderNumber}`,
    ]
      .filter((line) => line !== undefined)
      .join('\n')

    await sendWhatsAppMessage({
      to: process.env.ADMIN_WA_NUMBER,
      message,
    })
    console.log(`[WhatsApp] Notifikasi pesanan ${order.orderNumber} terkirim.`)
  } catch (err) {
    console.warn(`[WhatsApp] Gagal kirim notif pesanan ${order.orderNumber}:`, err.message)
  }
}
