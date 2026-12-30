import ExcelJS from 'exceljs'
import Order from '../models/Order.js'
import Payment from '../models/Payment.js'
import Cart from '../models/Cart.js'
import Product from '../models/Product.js'
import Address from '../models/Address.js'
import StoreSetting from '../models/StoreSetting.js'
import { AppError, asyncHandler } from '../utils/AppError.js'
import { generateOrderNumber, sanitizeText } from '../utils/helpers.js'
import {
  buildDatePeriodFilter,
  EXCEL_THIN_BORDER,
  EXCEL_CURRENCY_FMT,
} from '../utils/reportFilter.js'
import {
  validateOrderTransition,
  getSkippedStatuses,
  DEFAULT_PROOF_NOTE,
} from '../utils/orderStatus.js'
import { createNotification } from '../services/notificationService.js'
import { notifyAdminNewOrder } from '../services/whatsappService.js'
import { uploadImageFile, deleteImageFile } from '../services/uploadService.js'
import {
  ORDER_STATUS,
  ORDER_STATUS_LABELS,
  PAYMENT_METHODS,
  PAYMENT_STATUS,
  ROLES,
} from '../config/constants.js'

const getStoreSettings = async () => {
  let setting = await StoreSetting.findOne({ key: 'default' })
  if (!setting) {
    setting = await StoreSetting.create({ key: 'default' })
  }
  return setting
}

export const createOrder = asyncHandler(async (req, res, next) => {
  const { addressId, paymentMethod, note = '', shippingCourier = 'NEXORA Reguler' } = req.body

  if (!Object.values(PAYMENT_METHODS).includes(paymentMethod)) {
    return next(new AppError('Metode pembayaran tidak valid.', 400))
  }

  const address = await Address.findOne({ _id: addressId, user: req.user._id })
  if (!address) {
    return next(new AppError('Alamat pengiriman tidak ditemukan.', 404))
  }

  const cart = await Cart.findOne({ user: req.user._id }).populate('items.product')
  if (!cart || cart.items.length === 0) {
    return next(new AppError('Keranjang belanja Anda kosong.', 400))
  }

  // Re-verify stock & calculate prices strictly on the backend
  const orderItems = []
  let subtotal = 0

  for (const item of cart.items) {
    const product = await Product.findById(item.product._id)
    if (!product || !product.isActive) {
      return next(new AppError(`Produk "${item.product?.name || 'Produk'}" sudah tidak tersedia.`, 400))
    }
    if (product.stock < item.quantity) {
      return next(
        new AppError(
          `Stok untuk "${product.name}" tidak mencukupi. Tersisa ${product.stock} pcs.`,
          400
        )
      )
    }

    const unitPrice =
      product.discountPrice && product.discountPrice > 0 && product.discountPrice < product.price
        ? product.discountPrice
        : product.price
    const lineSubtotal = unitPrice * item.quantity
    subtotal += lineSubtotal

    orderItems.push({
      product: product._id,
      name: product.name,
      slug: product.slug,
      image: product.images?.[0]?.url || '',
      price: unitPrice,
      quantity: item.quantity,
      subtotal: lineSubtotal,
    })
  }

  // Atomically decrement stock for each item
  const decremented = []
  try {
    for (const item of orderItems) {
      const updated = await Product.findOneAndUpdate(
        { _id: item.product, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity, soldCount: item.quantity } },
        { new: true }
      )
      if (!updated) {
        throw new AppError(`Stok untuk "${item.name}" baru saja habis. Silakan perbarui keranjang.`, 409)
      }
      decremented.push(item)
    }
  } catch (err) {
    // Rollback any already-decremented items
    for (const item of decremented) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stock: item.quantity, soldCount: -item.quantity },
      })
    }
    return next(err)
  }

  const setting = await getStoreSettings()
  const baseShipping =
    shippingCourier === 'NEXORA Express'
      ? Math.round(setting.defaultShippingCost * 1.8)
      : setting.defaultShippingCost
  const shippingCost = subtotal >= setting.freeShippingThreshold ? 0 : baseShipping
  const totalAmount = subtotal + shippingCost

  const isCod = paymentMethod === PAYMENT_METHODS.COD
  const isDemoMode = (process.env.PAYMENT_MODE || 'DEMO').toUpperCase() === 'DEMO'
  const orderNumber = generateOrderNumber()
  const initialStatus = isCod ? ORDER_STATUS.PROCESSING : ORDER_STATUS.WAITING_PAYMENT
  const initialNote = isCod
    ? 'Pesanan berhasil dibuat dengan metode COD (Bayar di Tempat). Sedang diproses.'
    : 'Pesanan berhasil dibuat. Menunggu pembayaran.'

  const order = await Order.create({
    orderNumber,
    user: req.user._id,
    items: orderItems,
    shippingAddress: {
      label: address.label,
      recipientName: address.recipientName,
      phone: address.phone,
      street: address.street,
      city: address.city,
      province: address.province,
      postalCode: address.postalCode,
    },
    shippingCourier: sanitizeText(shippingCourier),
    shippingCost,
    subtotal,
    totalAmount,
    paymentMethod,
    status: initialStatus,
    statusHistory: [
      {
        status: initialStatus,
        note: initialNote,
        updatedBy: req.user._id,
      },
    ],
    note: sanitizeText(note),
    isDemoOrder: isDemoMode,
  })

  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000)
  const payment = await Payment.create({
    order: order._id,
    user: req.user._id,
    orderNumber: order.orderNumber,
    method: paymentMethod,
    provider: isCod ? 'COD' : (isDemoMode ? 'MANUAL_CONFIRM' : 'GATEWAY'),
    isDemo: isDemoMode,
    amount: totalAmount,
    status: PAYMENT_STATUS.WAITING_FOR_PAYMENT,
    externalReference: orderNumber,
    paymentInstructions: {
      bankName: paymentMethod === PAYMENT_METHODS.BANK_TRANSFER
        ? setting.bankAccount.bankName
        : isCod
          ? 'Bayar di Tempat (COD)'
          : 'QRIS',
      accountNumber:
        paymentMethod === PAYMENT_METHODS.BANK_TRANSFER ? setting.bankAccount.accountNumber : '',
      accountHolder:
        paymentMethod === PAYMENT_METHODS.BANK_TRANSFER ? setting.bankAccount.accountHolder : 'NEXORA STORE',
      qrString:
        paymentMethod === PAYMENT_METHODS.QRIS
          ? `NEXORA-QRIS|${orderNumber}|${totalAmount}`
          : '',
      expiresAt,
    },
    note: isCod
      ? 'Pembayaran tunai saat pesanan diterima (COD).'
      : 'Menunggu konfirmasi pembayaran.',
  })

  order.payment = payment._id
  await order.save()

  // Clear user cart
  cart.items = []
  await cart.save()

  await createNotification({
    user: req.user._id,
    title: `Pesanan ${orderNumber} Dibuat`,
    message: isCod
      ? `Total Rp ${totalAmount.toLocaleString('id-ID')}. Pembayaran dilakukan saat pesanan tiba (COD).`
      : `Total Rp ${totalAmount.toLocaleString('id-ID')}. Segera selesaikan pembayaran sebelum 24 jam.`,
    type: 'ORDER',
    link: `/orders/${order._id}`,
  })

  // Send WhatsApp notification to admin (non-blocking)
  notifyAdminNewOrder(order, req.user)

  await order.populate('payment')

  res.status(201).json({
    success: true,
    message: 'Pesanan berhasil dibuat.',
    data: { order },
  })
})

// Public: track order by orderNumber (privacy-safe fields only)
export const trackOrderByNumber = asyncHandler(async (req, res, next) => {
  const orderNumber = String(req.params.orderNumber || '').trim().toUpperCase()
  if (!orderNumber) {
    return next(new AppError('Nomor pesanan wajib diisi.', 400))
  }

  const order = await Order.findOne({ orderNumber })
    .populate('payment', 'status method paidAt')
    .select('orderNumber status statusHistory shippingCourier trackingNumber deliveryProof shippingAddress.city shippingAddress.province paymentMethod items totalAmount subtotal shippingCost createdAt updatedAt payment')

  if (!order) {
    return next(new AppError(`Pesanan dengan nomor "${orderNumber}" tidak ditemukan.`, 404))
  }

  res.json({
    success: true,
    data: {
      tracking: {
        orderNumber: order.orderNumber,
        status: order.status,
        statusHistory: (order.statusHistory || []).map((h) => ({
          status: h.status,
          note: h.note,
          updatedAt: h.updatedAt,
        })),
        shippingCourier: order.shippingCourier,
        trackingNumber: order.trackingNumber || '',
        deliveryProof: order.deliveryProof?.url
          ? {
              url: order.deliveryProof.url,
              note: order.deliveryProof.note || '',
              uploadedAt: order.deliveryProof.uploadedAt,
            }
          : null,
        destinationCity: order.shippingAddress?.city || '-',
        destinationProvince: order.shippingAddress?.province || '-',
        paymentMethod: order.paymentMethod,
        paymentStatus: order.payment?.status || '-',
        items: (order.items || []).map((i) => ({
          name: i.name,
          image: i.image,
          quantity: i.quantity,
          price: i.price,
          subtotal: i.subtotal,
        })),
        subtotal: order.subtotal,
        shippingCost: order.shippingCost,
        totalAmount: order.totalAmount,
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
      },
    },
  })
})

export const getMyOrders = asyncHandler(async (req, res) => {
  const filter = { user: req.user._id }
  if (req.query.status && Object.values(ORDER_STATUS).includes(req.query.status)) {
    filter.status = req.query.status
  }
  const orders = await Order.find(filter)
    .populate('payment')
    .sort({ createdAt: -1 })

  res.json({ success: true, data: { orders } })
})

export const getOrderById = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id)
    .populate('payment')
    .populate('user', 'name email phone')
    .populate('statusHistory.updatedBy', 'name role')

  if (!order) {
    return next(new AppError('Pesanan tidak ditemukan.', 404))
  }

  const isOwner = order.user._id.toString() === req.user._id.toString()
  if (!isOwner && req.user.role !== ROLES.ADMIN) {
    return next(new AppError('Anda tidak memiliki izin melihat pesanan ini.', 403))
  }

  res.json({ success: true, data: { order } })
})

export const cancelOrder = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id).populate('payment')
  if (!order) {
    return next(new AppError('Pesanan tidak ditemukan.', 404))
  }

  const isOwner = order.user.toString() === req.user._id.toString()
  if (!isOwner && req.user.role !== ROLES.ADMIN) {
    return next(new AppError('Akses ditolak.', 403))
  }

  if (order.status !== ORDER_STATUS.WAITING_PAYMENT) {
    return next(new AppError('Hanya pesanan yang belum dibayar yang dapat dibatalkan.', 400))
  }

  order.status = ORDER_STATUS.CANCELLED
  order.statusHistory.push({
    status: ORDER_STATUS.CANCELLED,
    note: sanitizeText(req.body.reason || 'Dibatalkan oleh pengguna.'),
    updatedBy: req.user._id,
  })
  await order.save()

  if (order.payment) {
    await Payment.findByIdAndUpdate(order.payment._id, {
      status: PAYMENT_STATUS.EXPIRED,
      note: 'Pesanan dibatalkan.',
    })
  }

  // Restore stock
  for (const item of order.items) {
    await Product.findByIdAndUpdate(item.product, {
      $inc: { stock: item.quantity, soldCount: -item.quantity },
    })
  }

  res.json({
    success: true,
    message: 'Pesanan berhasil dibatalkan dan stok dikembalikan.',
    data: { order },
  })
})

export const confirmOrderReceived = asyncHandler(async (req, res, next) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id })
  if (!order) {
    return next(new AppError('Pesanan tidak ditemukan.', 404))
  }
  if (order.status !== ORDER_STATUS.SHIPPED) {
    return next(new AppError('Hanya pesanan berstatus Dikirim yang dapat diselesaikan.', 400))
  }
  order.status = ORDER_STATUS.COMPLETED
  order.statusHistory.push({
    status: ORDER_STATUS.COMPLETED,
    note: 'Pesanan dikonfirmasi diterima oleh pembeli.',
    updatedBy: req.user._id,
  })
  await order.save()

  res.json({
    success: true,
    message: 'Terima kasih! Pesanan telah selesai.',
    data: { order },
  })
})

// Admin: list all orders
export const getAllOrders = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page || 1))
  const limit = Math.min(100, Math.max(1, Number(req.query.limit || 50)))
  const { dateFilter, label } = buildDatePeriodFilter(req.query)
  const filter = { ...dateFilter }
  if (req.query.status && Object.values(ORDER_STATUS).includes(req.query.status)) {
    filter.status = req.query.status
  }
  if (req.query.search) {
    filter.orderNumber = { $regex: req.query.search.trim(), $options: 'i' }
  }

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('user', 'name email')
      .populate('payment')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Order.countDocuments(filter),
  ])

  res.json({
    success: true,
    data: {
      orders,
      periodLabel: label,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    },
  })
})

// Admin: export orders as formatted Excel (.xlsx)
export const exportOrdersExcel = asyncHandler(async (req, res) => {
  const { dateFilter, label, fileTag } = buildDatePeriodFilter(req.query)
  const filter = { ...dateFilter }
  if (req.query.status && Object.values(ORDER_STATUS).includes(req.query.status)) {
    filter.status = req.query.status
  }
  if (req.query.search) {
    filter.orderNumber = { $regex: req.query.search.trim(), $options: 'i' }
  }

  const [setting, orders] = await Promise.all([
    getStoreSettings(),
    Order.find(filter)
      .populate('user', 'name email')
      .populate('payment')
      .sort({ createdAt: 1 }),
  ])

  const storeName = setting?.storeName || 'NEXORA STORE'
  const wb = new ExcelJS.Workbook()
  wb.creator = storeName
  wb.created = new Date()

  const ws = wb.addWorksheet('Data Pesanan', {
    views: [{ state: 'frozen', ySplit: 4 }],
  })
  ws.columns = [
    { width: 6 },   // No
    { width: 22 },  // No. Pesanan
    { width: 20 },  // Tanggal
    { width: 20 },  // Pembeli
    { width: 26 },  // Email
    { width: 22 },  // Penerima / Telp
    { width: 18 },  // Kota/Prov
    { width: 10 },  // Jml Item
    { width: 18 },  // Subtotal
    { width: 15 },  // Ongkir
    { width: 18 },  // Total
    { width: 16 },  // Kurir
    { width: 18 },  // Resi
    { width: 16 },  // Metode Bayar
    { width: 18 },  // Status Bayar
    { width: 22 },  // Status Pesanan
    { width: 10 },  // Mode
  ]

  ws.mergeCells('A1:Q1')
  const t1 = ws.getCell('A1')
  t1.value = `${storeName.toUpperCase()} — DATA PESANAN`
  t1.font = { name: 'Calibri', size: 15, bold: true, color: { argb: 'FFFFFFFF' } }
  t1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEA580C' } }
  t1.alignment = { vertical: 'middle', horizontal: 'center' }
  ws.getRow(1).height = 34

  ws.mergeCells('A2:Q2')
  const s1 = ws.getCell('A2')
  const statusInfo = req.query.status ? ` | Status: ${ORDER_STATUS_LABELS[req.query.status] || req.query.status}` : ''
  s1.value = `Periode: ${label}${statusInfo}   |   Total: ${orders.length} pesanan   |   Dicetak: ${new Date().toLocaleString('id-ID')}`
  s1.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF475569' } }
  s1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF7ED' } }
  s1.alignment = { vertical: 'middle', horizontal: 'center' }
  ws.getRow(2).height = 20

  ws.addRow([])

  const headers = [
    'No',
    'No. Pesanan',
    'Tanggal & Waktu',
    'Nama Pembeli',
    'Email Pembeli',
    'Penerima',
    'Kota',
    'Jml Item',
    'Subtotal',
    'Ongkir',
    'Total Bayar',
    'Kurir',
    'No. Resi',
    'Metode Bayar',
    'Status Bayar',
    'Status Pesanan',
    'Mode',
  ]
  const hRow = ws.addRow(headers)
  hRow.height = 26
  hRow.eachCell((c) => {
    c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } }
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } }
    c.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }
    c.border = EXCEL_THIN_BORDER
  })
  ws.autoFilter = 'A4:Q4'

  const firstRow = 5
  orders.forEach((o, idx) => {
    const qtySum = (o.items || []).reduce((acc, i) => acc + (i.quantity || 0), 0)
    const methodLabel = o.paymentMethod === 'BANK_TRANSFER' ? 'Transfer Bank' : o.paymentMethod
    const r = ws.addRow([
      idx + 1,
      o.orderNumber,
      new Date(o.createdAt).toLocaleString('id-ID'),
      o.user?.name || '-',
      o.user?.email || '-',
      `${o.shippingAddress?.recipientName || '-'} (${o.shippingAddress?.phone || '-'})`,
      o.shippingAddress?.city || '-',
      qtySum,
      o.subtotal || 0,
      o.shippingCost || 0,
      o.totalAmount || 0,
      o.shippingCourier || '-',
      o.trackingNumber || '-',
      methodLabel,
      o.payment?.status || '-',
      ORDER_STATUS_LABELS[o.status] || o.status,
      o.isDemoOrder ? 'DEMO' : 'LIVE',
    ])
    r.height = 21
    const bg = idx % 2 === 0 ? 'FFFFFFFF' : 'FFFFF7ED'
    r.eachCell((c, col) => {
      c.font = { name: 'Calibri', size: 10, color: { argb: 'FF1E293B' } }
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } }
      c.border = EXCEL_THIN_BORDER
      c.alignment = {
        vertical: 'middle',
        horizontal: [1, 8, 12, 13, 14, 15, 16, 17].includes(col) ? 'center' : [9, 10, 11].includes(col) ? 'right' : 'left',
      }
    })
    r.getCell(9).numFmt = EXCEL_CURRENCY_FMT
    r.getCell(10).numFmt = EXCEL_CURRENCY_FMT
    r.getCell(11).numFmt = EXCEL_CURRENCY_FMT
    r.getCell(11).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFEA580C' } }
  })

  if (orders.length > 0) {
    const lastRow = firstRow + orders.length - 1
    const tot = ws.addRow([
      '',
      'TOTAL',
      '',
      '',
      '',
      '',
      '',
      { formula: `SUM(H${firstRow}:H${lastRow})` },
      { formula: `SUM(I${firstRow}:I${lastRow})` },
      { formula: `SUM(J${firstRow}:J${lastRow})` },
      { formula: `SUM(K${firstRow}:K${lastRow})` },
      '',
      '',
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
      c.alignment = {
        vertical: 'middle',
        horizontal: col === 8 ? 'center' : [9, 10, 11].includes(col) ? 'right' : 'left',
      }
    })
    tot.getCell(8).numFmt = '#,##0'
    tot.getCell(9).numFmt = EXCEL_CURRENCY_FMT
    tot.getCell(10).numFmt = EXCEL_CURRENCY_FMT
    tot.getCell(11).numFmt = EXCEL_CURRENCY_FMT
  }

  const filename = `data-pesanan-${fileTag}.xlsx`
  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  )
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`)
  await wb.xlsx.write(res)
  res.end()
})

// Admin: update order status
export const updateOrderStatus = asyncHandler(async (req, res, next) => {
  const { status, note = '', trackingNumber } = req.body
  if (!Object.values(ORDER_STATUS).includes(status)) {
    return next(new AppError('Status pesanan tidak valid.', 400))
  }

  const order = await Order.findById(req.params.id).populate('payment')
  if (!order) {
    return next(new AppError('Pesanan tidak ditemukan.', 404))
  }

  const prevStatus = order.status
  const isResiOnlyUpdate =
    status === prevStatus &&
    status === ORDER_STATUS.SHIPPED &&
    trackingNumber !== undefined &&
    trackingNumber.trim() !== order.trackingNumber

  if (!isResiOnlyUpdate) {
    const check = validateOrderTransition(prevStatus, status)
    if (!check.valid) {
      return next(new AppError(check.message, 400))
    }
  }

  if (isResiOnlyUpdate) {
    order.trackingNumber = sanitizeText(trackingNumber)
    await order.save()
    return res.json({
      success: true,
      message: 'Nomor resi berhasil diperbarui.',
      data: { order },
    })
  }

  order.status = status
  if (trackingNumber !== undefined) {
    order.trackingNumber = sanitizeText(trackingNumber)
  }

  // Auto-fill skipped intermediate steps so timeline stays complete
  const skipped = getSkippedStatuses(prevStatus, status)
  for (const midStatus of skipped) {
    order.statusHistory.push({
      status: midStatus,
      note: `Pesanan telah melewati tahap ${ORDER_STATUS_LABELS[midStatus]}.`,
      updatedBy: req.user._id,
    })
  }

  order.statusHistory.push({
    status,
    note: sanitizeText(note || `Status diubah menjadi ${ORDER_STATUS_LABELS[status]}.`),
    updatedBy: req.user._id,
  })
  await order.save()

  // Restore stock if admin cancels from waiting/processing
  if (status === ORDER_STATUS.CANCELLED && prevStatus !== ORDER_STATUS.CANCELLED) {
    for (const item of order.items) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stock: item.quantity, soldCount: -item.quantity },
      })
    }
  }

  await createNotification({
    user: order.user,
    title: `Pesanan ${order.orderNumber} — ${ORDER_STATUS_LABELS[status]}`,
    message: note || `Status pesanan Anda telah diperbarui menjadi ${ORDER_STATUS_LABELS[status]}.`,
    type: 'ORDER',
    link: `/orders/${order._id}`,
  })

  res.json({
    success: true,
    message: 'Status pesanan berhasil diperbarui.',
    data: { order },
  })
})

// Admin: upload or replace delivery proof photo
export const uploadDeliveryProof = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id)
  if (!order) {
    return next(new AppError('Pesanan tidak ditemukan.', 404))
  }

  if (!req.file) {
    return next(new AppError('Foto bukti pengiriman wajib dipilih.', 400))
  }

  if (order.deliveryProof?.publicId) {
    await deleteImageFile(order.deliveryProof.publicId)
  }

  const uploaded = await uploadImageFile(req.file, 'nexora-store/proofs')
  const proofNote = sanitizeText(req.body.note || '').trim() || DEFAULT_PROOF_NOTE
  order.deliveryProof = {
    url: uploaded.url,
    publicId: uploaded.publicId || '',
    note: proofNote,
    uploadedAt: new Date(),
  }
  await order.save()

  await createNotification({
    user: order.user,
    title: `Bukti Pengiriman Tersedia (${order.orderNumber})`,
    message: 'Admin telah mengunggah foto bukti pengiriman untuk pesanan Anda.',
    type: 'ORDER',
    link: `/orders/${order._id}`,
  })

  res.json({
    success: true,
    message: 'Bukti pengiriman berhasil diunggah.',
    data: { order },
  })
})
