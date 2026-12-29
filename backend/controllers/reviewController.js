import Review from '../models/Review.js'
import Product from '../models/Product.js'
import Order from '../models/Order.js'
import { AppError, asyncHandler } from '../utils/AppError.js'
import { sanitizeText } from '../utils/helpers.js'
import { ORDER_STATUS, ROLES } from '../config/constants.js'

export const getProductReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ product: req.params.productId, isVisible: true })
    .populate('user', 'name avatar')
    .sort({ createdAt: -1 })
  res.json({ success: true, data: { reviews } })
})

export const getOrderReviews = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.orderId)
  if (!order) {
    return next(new AppError('Pesanan tidak ditemukan.', 404))
  }
  const isOwner = order.user.toString() === req.user._id.toString()
  if (!isOwner && req.user.role !== ROLES.ADMIN) {
    return next(new AppError('Akses ditolak.', 403))
  }

  const reviews = await Review.find({
    order: order._id,
    user: order.user,
  }).sort({ createdAt: -1 })

  res.json({ success: true, data: { reviews } })
})

export const createReview = asyncHandler(async (req, res, next) => {
  const { productId, orderId, rating, comment } = req.body
  const product = await Product.findById(productId)
  if (!product) {
    return next(new AppError('Produk tidak ditemukan.', 404))
  }

  const order = await Order.findOne({
    _id: orderId,
    user: req.user._id,
  })

  if (!order) {
    return next(new AppError('Pesanan tidak ditemukan atau bukan milik Anda.', 404))
  }

  if (order.status !== ORDER_STATUS.COMPLETED) {
    return next(
      new AppError('Ulasan hanya dapat diberikan setelah pesanan berstatus Selesai.', 400)
    )
  }

  const hasProduct = order.items.some((item) => item.product.toString() === productId)
  if (!hasProduct) {
    return next(new AppError('Produk tidak ditemukan dalam pesanan ini.', 400))
  }

  const existing = await Review.findOne({
    order: order._id,
    product: productId,
    user: req.user._id,
  })

  if (existing) {
    existing.rating = Number(rating)
    existing.comment = sanitizeText(comment)
    await existing.save()
    await Review.recalculateProductRating(productId)
    await existing.populate('user', 'name avatar')
    return res.json({
      success: true,
      message: 'Ulasan untuk pesanan ini berhasil diperbarui.',
      data: { review: existing },
    })
  }

  const review = await Review.create({
    product: productId,
    user: req.user._id,
    order: order._id,
    rating: Number(rating),
    comment: sanitizeText(comment),
  })

  await Review.recalculateProductRating(productId)
  await review.populate('user', 'name avatar')

  res.status(201).json({
    success: true,
    message: 'Terima kasih atas ulasan Anda!',
    data: { review },
  })
})

export const getAllReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find()
    .populate('product', 'name slug images')
    .populate('user', 'name email')
    .sort({ createdAt: -1 })
    .limit(100)
  res.json({ success: true, data: { reviews } })
})

export const toggleReviewVisibility = asyncHandler(async (req, res, next) => {
  const review = await Review.findById(req.params.id)
  if (!review) return next(new AppError('Ulasan tidak ditemukan.', 404))
  review.isVisible = !review.isVisible
  await review.save()
  await Review.recalculateProductRating(review.product)
  res.json({
    success: true,
    message: review.isVisible ? 'Ulasan ditampilkan.' : 'Ulasan disembunyikan.',
    data: { review },
  })
})

export const deleteReview = asyncHandler(async (req, res, next) => {
  const review = await Review.findByIdAndDelete(req.params.id)
  if (!review) return next(new AppError('Ulasan tidak ditemukan.', 404))
  await Review.recalculateProductRating(review.product)
  res.json({ success: true, message: 'Ulasan berhasil dihapus.' })
})
