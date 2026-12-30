import Order from '../models/Order.js'
import Payment from '../models/Payment.js'
import Product from '../models/Product.js'
import { ORDER_STATUS, ORDER_STATUS_LABELS, PAYMENT_STATUS } from '../config/constants.js'
import { createNotification } from '../services/notificationService.js'
import { sendWhatsAppMessage, normalizeWaNumber } from '../services/whatsappService.js'
import { uploadImageFromUrl, deleteImageFile } from '../services/uploadService.js'
import {
  validateOrderTransition,
  getSkippedStatuses,
  DEFAULT_PROOF_NOTE,
} from '../utils/orderStatus.js'

const COMMAND_STATUS_MAP = {
  '/proses': ORDER_STATUS.PROCESSING,
  '/process': ORDER_STATUS.PROCESSING,
  '/dikemas': ORDER_STATUS.PACKED,
  '/kemas': ORDER_STATUS.PACKED,
  '/dikirim': ORDER_STATUS.SHIPPED,
  '/kirim': ORDER_STATUS.SHIPPED,
  '/selesai': ORDER_STATUS.COMPLETED,
  '/batal': ORDER_STATUS.CANCELLED,
  '/batalkan': ORDER_STATUS.CANCELLED,
}

const HELP_TEXT = [
  `╔══════════════════════════╗`,
  `   *BOT ADMIN NEXORA STORE*`,
  `╚══════════════════════════╝`,
  ``,
  `*📋 DAFTAR & REKAP PESANAN*`,
  `1. */list* — Ringkasan semua (dipisah rapi)`,
  `2. */belum* — Pesanan belum diproses`,
  `3. */aktif* — Pesanan masih berjalan`,
  `4. */riwayat* — Pesanan sudah selesai`,
  `5. */cek [NO_ORDER]* — Detail 1 pesanan`,
  ``,
  `*⚙️ UPDATE STATUS PESANAN*`,
  `6. */proses [NO_ORDER]* — Diproses`,
  `7. */dikemas [NO_ORDER]* — Dikemas`,
  `8. */kirim [NO_ORDER] [NO_RESI]* — Dikirim`,
  `9. */selesai [NO_ORDER]* — Selesai`,
  `10. */batal [NO_ORDER] [ALASAN]* — Batal & retur stok`,
  `11. */lunas [NO_ORDER]* — Tandai PAID`,
  `12. */foto [NO_ORDER] [CATATAN]* — Bukti foto`,
  ``,
  `_Tips: Kosongkan NO_ORDER untuk otomatis memilih pesanan terbaru._`,
].join('\n')

const shortPaymentLabel = (method) => {
  if (method === 'BANK_TRANSFER') return 'Transfer'
  if (method === 'COD') return 'COD'
  return method || '-'
}

const formatOrderLine = (o, idx) => {
  const buyer = o.user?.name || o.shippingAddress?.recipientName || 'Pembeli'
  const total = 'Rp ' + Number(o.totalAmount || 0).toLocaleString('id-ID')
  const status = ORDER_STATUS_LABELS[o.status] || o.status
  const dateStr = new Date(o.createdAt).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })
  return [
    `${idx + 1}. *${o.orderNumber}*`,
    `   ${buyer} • ${total} • ${shortPaymentLabel(o.paymentMethod)}`,
    `   Status: *${status}* (${dateStr})`,
  ].join('\n')
}

const findTargetOrder = async (orderNumber) => {
  if (orderNumber) {
    return Order.findOne({ orderNumber: orderNumber.toUpperCase() }).populate('payment')
  }
  // Fallback to most recent order
  return Order.findOne().sort({ createdAt: -1 }).populate('payment')
}

export const handleFonnteWebhook = async (req, res) => {
  // Always acknowledge Fonnte webhook promptly
  const senderRaw = req.body?.sender || req.body?.from || ''
  const messageRaw = String(req.body?.message || req.body?.caption || req.body?.text || '').trim()
  const incomingMediaUrl = req.body?.url || req.body?.media || req.body?.file || req.body?.image || ''

  console.log(
    `[WA Webhook] Incoming sender="${senderRaw}" message="${messageRaw}" hasMedia=${Boolean(incomingMediaUrl)} keys=${Object.keys(req.body || {}).join(',')}`
  )

  if (!messageRaw.startsWith('/')) {
    if (messageRaw.toLowerCase() === 'non-text message') {
      const adminWaCheck = normalizeWaNumber(process.env.ADMIN_WA_NUMBER || '')
      const senderWaCheck = normalizeWaNumber(senderRaw)
      if (adminWaCheck && senderWaCheck === adminWaCheck) {
        try {
          const clientUrl = (process.env.CLIENT_URL || 'https://nexstore-bice.vercel.app').split(',')[0].trim().replace(/\/$/, '')
          await sendWhatsAppMessage({
            to: senderWaCheck,
            message: `ℹ️ Paket Fonnte saat ini tidak meneruskan file gambar/caption ke server.\n\nSilakan upload foto bukti pengiriman lewat tombol *Bukti* di Panel Admin:\n${clientUrl}/admin/orders`,
          })
        } catch (err) {
          console.warn('[WA Webhook] Gagal kirim info non-text:', err.message)
        }
      }
    }
    return res.json({ success: true, ignored: true })
  }

  // Verify authorized admin WA number
  const adminWa = normalizeWaNumber(process.env.ADMIN_WA_NUMBER || '')
  const senderWa = normalizeWaNumber(senderRaw)

  if (!adminWa) {
    console.warn('[WA Webhook] ADMIN_WA_NUMBER belum diatur.')
    return res.json({ success: true, ignored: true })
  }

  if (senderWa !== adminWa) {
    console.warn(`[WA Webhook] Perintah diabaikan. senderWa="${senderWa}" !== adminWa="${adminWa}"`)
    return res.json({ success: true, ignored: true })
  }

  const parts = messageRaw.split(/\s+/)
  const cmd = parts[0].toLowerCase()
  const arg1 = parts[1] || ''
  const restArgs = parts.slice(2).join(' ').trim()

  const isOrderCode = /^NXR-[A-Z0-9-]+$/i.test(arg1)
  const orderNumber = isOrderCode ? arg1.toUpperCase() : ''
  const extraText = isOrderCode ? restArgs : parts.slice(1).join(' ').trim()

  const reply = async (text) => {
    try {
      await sendWhatsAppMessage({ to: senderWa, message: text })
    } catch (err) {
      console.warn('[WA Webhook] Gagal kirim balasan:', err.message)
    }
  }

  try {
    if (cmd === '/help' || cmd === '/menu') {
      await reply(HELP_TEXT)
      return res.json({ success: true })
    }

    // ===== NEATLY SEPARATED ORDER LIST COMMANDS =====
    if (['/list', '/pesanan', '/rekap'].includes(cmd)) {
      const [waitingOrders, inProgressOrders, completedOrders, totalCount] = await Promise.all([
        Order.find({ status: { $in: [ORDER_STATUS.WAITING_PAYMENT, ORDER_STATUS.PROCESSING] } })
          .populate('user', 'name')
          .sort({ createdAt: -1 })
          .limit(5),
        Order.find({ status: { $in: [ORDER_STATUS.PACKED, ORDER_STATUS.SHIPPED] } })
          .populate('user', 'name')
          .sort({ createdAt: -1 })
          .limit(5),
        Order.find({ status: ORDER_STATUS.COMPLETED })
          .populate('user', 'name')
          .sort({ createdAt: -1 })
          .limit(5),
        Order.countDocuments(),
      ])

      const [waitingTotal, inProgressTotal, completedTotal, cancelledTotal] = await Promise.all([
        Order.countDocuments({ status: { $in: [ORDER_STATUS.WAITING_PAYMENT, ORDER_STATUS.PROCESSING] } }),
        Order.countDocuments({ status: { $in: [ORDER_STATUS.PACKED, ORDER_STATUS.SHIPPED] } }),
        Order.countDocuments({ status: ORDER_STATUS.COMPLETED }),
        Order.countDocuments({ status: ORDER_STATUS.CANCELLED }),
      ])

      const sections = [
        `*REKAP PESANAN — NEXORA STORE*`,
        `Total: *${totalCount}* | Batal: *${cancelledTotal}*`,
        `━━━━━━━━━━━━━━━━━━━━`,
        ``,
        `⏳ *BELUM DIPROSES (${waitingTotal})*`,
        waitingOrders.length > 0
          ? waitingOrders.map(formatOrderLine).join('\n\n')
          : '_Tidak ada pesanan menunggu._',
        ``,
        `📦 *SEDANG DIKEMAS / DIKIRIM (${inProgressTotal})*`,
        inProgressOrders.length > 0
          ? inProgressOrders.map(formatOrderLine).join('\n\n')
          : '_Tidak ada pesanan yang sedang berjalan._',
        ``,
        `✅ *SUDAH SELESAI (${completedTotal})*`,
        completedOrders.length > 0
          ? completedOrders.map(formatOrderLine).join('\n\n')
          : '_Belum ada pesanan selesai._',
        ``,
        `━━━━━━━━━━━━━━━━━━━━`,
        `_Lihat lebih lengkap:_`,
        `*/belum*  •  */aktif*  •  */riwayat*`,
      ]
      await reply(sections.join('\n'))
      return res.json({ success: true })
    }

    if (['/belum', '/baru', '/pending'].includes(cmd)) {
      const filter = { status: { $in: [ORDER_STATUS.WAITING_PAYMENT, ORDER_STATUS.PROCESSING] } }
      const [orders, total] = await Promise.all([
        Order.find(filter).populate('user', 'name').sort({ createdAt: -1 }).limit(15),
        Order.countDocuments(filter),
      ])
      const lines = [
        `⏳ *PESANAN BELUM DIPROSES (${total})*`,
        `━━━━━━━━━━━━━━━━━━━━`,
        orders.length > 0 ? orders.map(formatOrderLine).join('\n\n') : '_Tidak ada pesanan menunggu saat ini._',
        ``,
        orders.length > 0 ? `_Ketik:_ */dikemas NXR-...* _atau_ */selesai NXR-...*` : '',
      ].filter((l) => l !== '')
      await reply(lines.join('\n'))
      return res.json({ success: true })
    }

    if (['/aktif', '/jalan', '/berjalan'].includes(cmd)) {
      const filter = {
        status: {
          $in: [
            ORDER_STATUS.WAITING_PAYMENT,
            ORDER_STATUS.PROCESSING,
            ORDER_STATUS.PACKED,
            ORDER_STATUS.SHIPPED,
          ],
        },
      }
      const [orders, total] = await Promise.all([
        Order.find(filter).populate('user', 'name').sort({ createdAt: -1 }).limit(15),
        Order.countDocuments(filter),
      ])
      const lines = [
        `📦 *PESANAN MASIH BERJALAN (${total})*`,
        `━━━━━━━━━━━━━━━━━━━━`,
        orders.length > 0 ? orders.map(formatOrderLine).join('\n\n') : '_Semua pesanan sudah selesai!_',
        ``,
        orders.length > 0 ? `_Ketik:_ */kirim NXR-... RESI* _atau_ */selesai NXR-...*` : '',
      ].filter((l) => l !== '')
      await reply(lines.join('\n'))
      return res.json({ success: true })
    }

    if (['/riwayat', '/arsip'].includes(cmd)) {
      const filter = { status: ORDER_STATUS.COMPLETED }
      const [orders, total] = await Promise.all([
        Order.find(filter).populate('user', 'name').sort({ createdAt: -1 }).limit(15),
        Order.countDocuments(filter),
      ])
      const lines = [
        `✅ *PESANAN SUDAH SELESAI (${total})*`,
        `━━━━━━━━━━━━━━━━━━━━`,
        orders.length > 0 ? orders.map(formatOrderLine).join('\n\n') : '_Belum ada pesanan yang selesai._',
        total > 15 ? `\n_Menampilkan 15 dari ${total} pesanan terbaru._` : '',
      ].filter(Boolean)
      await reply(lines.join('\n'))
      return res.json({ success: true })
    }

    const order = await findTargetOrder(orderNumber)
    if (!order) {
      await reply(`Pesanan ${orderNumber || 'terbaru'} tidak ditemukan.`)
      return res.json({ success: true })
    }

    if (cmd === '/foto' || cmd === '/bukti') {
      const mediaUrl = incomingMediaUrl
      if (!mediaUrl) {
        await reply(`⚠️ Lampirkan foto saat mengirim perintah */foto ${order.orderNumber}*.`)
        return res.json({ success: true, ignored: true })
      }
      if (order.deliveryProof?.publicId) {
        await deleteImageFile(order.deliveryProof.publicId)
      }
      let uploaded
      try {
        uploaded = await uploadImageFromUrl(mediaUrl, 'nexora-store/proofs')
      } catch (uploadErr) {
        console.error('[WA Webhook] Upload bukti gagal:', uploadErr.message)
        await reply(`⚠️ Gagal menyimpan foto bukti untuk *${order.orderNumber}*: ${uploadErr.message}`)
        return res.json({ success: false, message: uploadErr.message })
      }
      order.deliveryProof = {
        url: uploaded.url,
        publicId: uploaded.publicId || '',
        note: extraText || DEFAULT_PROOF_NOTE,
        uploadedAt: new Date(),
      }
      await order.save()

      await createNotification({
        user: order.user,
        title: `Bukti Pengiriman Tersedia (${order.orderNumber})`,
        message: 'Foto bukti pengiriman pesanan Anda telah tersedia.',
        type: 'ORDER',
        link: `/orders/${order._id}`,
      })

      await reply(`✅ Foto bukti pengiriman untuk pesanan *${order.orderNumber}* berhasil disimpan dan kini tampil di halaman Lacak Pesanan.`)
      return res.json({ success: true })
    }

    if (cmd === '/cek' || cmd === '/status') {
      const statusText = ORDER_STATUS_LABELS[order.status] || order.status
      const payText = order.payment?.status || '-'
      await reply(
        [
          `*Status Pesanan ${order.orderNumber}*`,
          `Status: *${statusText}*`,
          `Pembayaran: *${payText}*`,
          `Total: Rp ${Number(order.totalAmount || 0).toLocaleString('id-ID')}`,
          order.trackingNumber ? `Resi: ${order.trackingNumber}` : '',
        ]
          .filter(Boolean)
          .join('\n')
      )
      return res.json({ success: true })
    }

    if (cmd === '/lunas' || cmd === '/paid') {
      if (order.status === ORDER_STATUS.CANCELLED) {
        await reply(`⚠️ Pesanan *${order.orderNumber}* sudah dibatalkan dan tidak dapat ditandai lunas.`)
        return res.json({ success: true, ignored: true })
      }
      if (order.payment?.status === PAYMENT_STATUS.PAID) {
        await reply(`ℹ️ Pembayaran pesanan *${order.orderNumber}* sudah berstatus *PAID*.`)
        return res.json({ success: true, ignored: true })
      }
      if (order.payment) {
        await Payment.findByIdAndUpdate(order.payment._id, {
          status: PAYMENT_STATUS.PAID,
          paidAt: new Date(),
          note: 'Pembayaran dikonfirmasi admin via WhatsApp.',
        })
      }
      if (order.status === ORDER_STATUS.WAITING_PAYMENT) {
        order.status = ORDER_STATUS.PROCESSING
        order.statusHistory.push({
          status: ORDER_STATUS.PROCESSING,
          note: 'Pembayaran dikonfirmasi admin via WhatsApp. Pesanan mulai diproses.',
        })
        await order.save()
        await createNotification({
          user: order.user,
          title: `Pesanan ${order.orderNumber} — Diproses`,
          message: 'Pembayaran Anda telah dikonfirmasi. Pesanan kini sedang diproses.',
          type: 'PAYMENT',
          link: `/orders/${order._id}`,
        })
      }
      await reply(`✅ Pembayaran pesanan *${order.orderNumber}* ditandai *PAID* dan status pesanan *${ORDER_STATUS_LABELS[order.status]}*.`)
      return res.json({ success: true })
    }

    const targetStatus = COMMAND_STATUS_MAP[cmd]
    if (!targetStatus) {
      await reply(`Perintah "${cmd}" tidak dikenali.\n\n${HELP_TEXT}`)
      return res.json({ success: true })
    }

    const prevStatus = order.status
    const check = validateOrderTransition(prevStatus, targetStatus)
    if (!check.valid) {
      await reply(`⚠️ ${check.message}`)
      return res.json({ success: true, ignored: true, message: check.message })
    }

    order.status = targetStatus

    let note = `Status diperbarui menjadi ${ORDER_STATUS_LABELS[targetStatus]} oleh Admin via WhatsApp.`
    if (targetStatus === ORDER_STATUS.SHIPPED && extraText) {
      order.trackingNumber = extraText
      note = `Pesanan telah dikirim dengan nomor resi: ${extraText}`
    } else if (targetStatus === ORDER_STATUS.CANCELLED && extraText) {
      note = `Pesanan dibatalkan: ${extraText}`
    }

    // Auto-fill skipped intermediate steps so tracking timeline is always complete
    const skipped = getSkippedStatuses(prevStatus, targetStatus)
    for (const midStatus of skipped) {
      order.statusHistory.push({
        status: midStatus,
        note: `Pesanan telah melewati tahap ${ORDER_STATUS_LABELS[midStatus]}.`,
      })
    }

    order.statusHistory.push({
      status: targetStatus,
      note,
    })
    await order.save()

    // Restore stock when cancelled
    if (targetStatus === ORDER_STATUS.CANCELLED && prevStatus !== ORDER_STATUS.CANCELLED) {
      for (const item of order.items) {
        await Product.findByIdAndUpdate(item.product, {
          $inc: { stock: item.quantity, soldCount: -item.quantity },
        })
      }
      if (order.payment) {
        await Payment.findByIdAndUpdate(order.payment._id, {
          status: PAYMENT_STATUS.EXPIRED,
          note: 'Pesanan dibatalkan oleh admin via WhatsApp.',
        })
      }
    }

    await createNotification({
      user: order.user,
      title: `Pesanan ${order.orderNumber} — ${ORDER_STATUS_LABELS[targetStatus]}`,
      message: note,
      type: 'ORDER',
      link: `/orders/${order._id}`,
    })

    const extraReply =
      targetStatus === ORDER_STATUS.SHIPPED && order.trackingNumber
        ? `\nResi: *${order.trackingNumber}*`
        : ''
    await reply(
      `✅ Pesanan *${order.orderNumber}* berhasil diubah menjadi *${ORDER_STATUS_LABELS[targetStatus]}*.${extraReply}`
    )
    return res.json({ success: true })
  } catch (err) {
    console.error('[WA Webhook] Error:', err.message)
    return res.json({ success: false, message: err.message })
  }
}
