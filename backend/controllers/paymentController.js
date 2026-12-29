import Payment from '../models/Payment.js'
import Order from '../models/Order.js'
import { AppError, asyncHandler } from '../utils/AppError.js'
import { createNotification } from '../services/notificationService.js'
import { ORDER_STATUS, PAYMENT_STATUS, ROLES } from '../config/constants.js'

export const getPaymentByOrder = asyncHandler(async (req, res, next) => {
  const payment = await Payment.findOne({ order: req.params.orderId }).populate('order')
  if (!payment) {
    return next(new AppError('Data pembayaran tidak ditemukan.', 404))
  }
  if (payment.user.toString() !== req.user._id.toString() && req.user.role !== ROLES.ADMIN) {
    return next(new AppError('Akses ditolak.', 403))
  }
  res.json({ success: true, data: { payment } })
})

/**
 * DEMO Payment Confirmation endpoint.
 * Explicitly restricted to PAYMENT_MODE=DEMO and clearly marked as simulated.
 * In production with a real gateway (Midtrans/Xendit), payments MUST only be
 * marked PAID via a cryptographically verified webhook.
 */
export const simulateDemoPayment = asyncHandler(async (req, res, next) => {
  const mode = (process.env.PAYMENT_MODE || 'DEMO').toUpperCase()
  if (mode !== 'DEMO') {
    return next(
      new AppError(
        'Simulasi pembayaran dinonaktifkan karena server tidak berjalan pada mode DEMO.',
        403
      )
    )
  }

  const payment = await Payment.findOne({ order: req.params.orderId })
  if (!payment) {
    return next(new AppError('Data pembayaran tidak ditemukan.', 404))
  }

  if (payment.user.toString() !== req.user._id.toString() && req.user.role !== ROLES.ADMIN) {
    return next(new AppError('Akses ditolak.', 403))
  }

  if (payment.status === PAYMENT_STATUS.PAID) {
    return next(new AppError('Pembayaran sudah berstatus PAID.', 400))
  }

  payment.status = PAYMENT_STATUS.PAID
  payment.isDemo = true
  payment.provider = 'DEMO_SIMULATION'
  payment.paidAt = new Date()
  payment.note = 'SIMULASI DEMO — Bukan pembayaran nyata dari payment gateway.'
  await payment.save()

  const order = await Order.findById(payment.order)
  if (order && order.status === ORDER_STATUS.WAITING_PAYMENT) {
    order.status = ORDER_STATUS.PROCESSING
    order.isDemoOrder = true
    order.statusHistory.push({
      status: ORDER_STATUS.PROCESSING,
      note: 'Pembayaran DEMO terkonfirmasi (simulasi, bukan transaksi nyata).',
      updatedBy: req.user._id,
    })
    await order.save()

    await createNotification({
      user: order.user,
      title: `Pembayaran DEMO Diterima (${order.orderNumber})`,
      message: 'Transaksi simulasi DEMO dikonfirmasi. Pesanan kini berstatus Diproses.',
      type: 'PAYMENT',
      link: `/orders/${order._id}`,
    })
  }

  res.json({
    success: true,
    message: 'Simulasi pembayaran DEMO berhasil dikonfirmasi (bukan transaksi uang nyata).',
    data: { payment, order },
  })
})

/**
 * Webhook placeholder for real payment gateway (e.g., Midtrans/Xendit)
 */
export const paymentWebhook = asyncHandler(async (req, res, next) => {
  return next(
    new AppError(
      'Webhook payment gateway belum dikonfigurasi. Atur kredensial payment gateway untuk mode produksi.',
      501
    )
  )
})

// Admin: update payment status manually
export const adminUpdatePaymentStatus = asyncHandler(async (req, res, next) => {
  const { status, note = '' } = req.body
  if (!Object.values(PAYMENT_STATUS).includes(status)) {
    return next(new AppError('Status pembayaran tidak valid.', 400))
  }

  const payment = await Payment.findById(req.params.id)
  if (!payment) {
    return next(new AppError('Transaksi tidak ditemukan.', 404))
  }

  payment.status = status
  if (note) payment.note = note
  if (status === PAYMENT_STATUS.PAID && !payment.paidAt) {
    payment.paidAt = new Date()
  }
  await payment.save()

  if (status === PAYMENT_STATUS.PAID) {
    const order = await Order.findById(payment.order)
    if (order && order.status === ORDER_STATUS.WAITING_PAYMENT) {
      order.status = ORDER_STATUS.PROCESSING
      order.statusHistory.push({
        status: ORDER_STATUS.PROCESSING,
        note: 'Pembayaran diverifikasi oleh Admin.',
        updatedBy: req.user._id,
      })
      await order.save()
    }
  }

  res.json({
    success: true,
    message: 'Status transaksi berhasil diperbarui.',
    data: { payment },
  })
})
