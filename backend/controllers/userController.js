import User from '../models/User.js'
import Address from '../models/Address.js'
import Notification from '../models/Notification.js'
import Wishlist from '../models/Wishlist.js'
import { AppError, asyncHandler } from '../utils/AppError.js'
import { sanitizeText } from '../utils/helpers.js'
import { uploadImageFile, deleteImageFile } from '../services/uploadService.js'

export const updateProfile = asyncHandler(async (req, res) => {
  const updates = {}
  if (req.body.name) updates.name = sanitizeText(req.body.name)
  if (req.body.phone !== undefined) updates.phone = sanitizeText(req.body.phone)

  if (req.file) {
    if (req.user.avatar?.publicId) {
      await deleteImageFile(req.user.avatar.publicId)
    }
    updates.avatar = await uploadImageFile(req.file, 'nexora-store/avatars')
  }

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  })

  res.json({
    success: true,
    message: 'Profil berhasil diperbarui.',
    data: { user: user.toSafeObject() },
  })
})

export const changePassword = asyncHandler(async (req, res, next) => {
  const { currentPassword, newPassword } = req.body
  const user = await User.findById(req.user._id).select('+password')

  if (!(await user.comparePassword(currentPassword))) {
    return next(new AppError('Password saat ini tidak sesuai.', 400))
  }

  user.password = newPassword
  await user.save()

  res.json({
    success: true,
    message: 'Password berhasil diubah.',
  })
})

// Addresses
export const getAddresses = asyncHandler(async (req, res) => {
  const addresses = await Address.find({ user: req.user._id }).sort({ isDefault: -1, createdAt: -1 })
  res.json({ success: true, data: { addresses } })
})

export const createAddress = asyncHandler(async (req, res) => {
  const count = await Address.countDocuments({ user: req.user._id })
  const isDefault = count === 0 ? true : Boolean(req.body.isDefault)

  if (isDefault) {
    await Address.updateMany({ user: req.user._id }, { isDefault: false })
  }

  const address = await Address.create({
    user: req.user._id,
    label: sanitizeText(req.body.label || 'Rumah'),
    recipientName: sanitizeText(req.body.recipientName),
    phone: sanitizeText(req.body.phone),
    street: sanitizeText(req.body.street),
    city: sanitizeText(req.body.city),
    province: sanitizeText(req.body.province),
    postalCode: sanitizeText(req.body.postalCode),
    isDefault,
  })

  res.status(201).json({
    success: true,
    message: 'Alamat berhasil ditambahkan.',
    data: { address },
  })
})

export const updateAddress = asyncHandler(async (req, res, next) => {
  const address = await Address.findOne({ _id: req.params.id, user: req.user._id })
  if (!address) {
    return next(new AppError('Alamat tidak ditemukan.', 404))
  }

  if (req.body.isDefault) {
    await Address.updateMany({ user: req.user._id }, { isDefault: false })
  }

  const fields = ['label', 'recipientName', 'phone', 'street', 'city', 'province', 'postalCode']
  for (const field of fields) {
    if (req.body[field] !== undefined) {
      address[field] = sanitizeText(req.body[field])
    }
  }
  if (req.body.isDefault !== undefined) {
    address.isDefault = Boolean(req.body.isDefault)
  }

  await address.save()
  res.json({
    success: true,
    message: 'Alamat berhasil diperbarui.',
    data: { address },
  })
})

export const deleteAddress = asyncHandler(async (req, res, next) => {
  const address = await Address.findOneAndDelete({ _id: req.params.id, user: req.user._id })
  if (!address) {
    return next(new AppError('Alamat tidak ditemukan.', 404))
  }

  if (address.isDefault) {
    const another = await Address.findOne({ user: req.user._id }).sort({ createdAt: -1 })
    if (another) {
      another.isDefault = true
      await another.save()
    }
  }

  res.json({ success: true, message: 'Alamat berhasil dihapus.' })
})

// Wishlist
export const getWishlist = asyncHandler(async (req, res) => {
  const wishlist = await Wishlist.findOne({ user: req.user._id }).populate({
    path: 'products',
    populate: { path: 'category', select: 'name slug' },
  })
  res.json({
    success: true,
    data: { products: wishlist ? wishlist.products.filter((p) => p && p.isActive) : [] },
  })
})

export const toggleWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.body
  let wishlist = await Wishlist.findOne({ user: req.user._id })
  if (!wishlist) {
    wishlist = await Wishlist.create({ user: req.user._id, products: [productId] })
    return res.json({
      success: true,
      message: 'Produk ditambahkan ke wishlist.',
      data: { inWishlist: true, products: wishlist.products },
    })
  }

  const idx = wishlist.products.findIndex((p) => p.toString() === productId)
  let inWishlist = false
  if (idx >= 0) {
    wishlist.products.splice(idx, 1)
  } else {
    wishlist.products.push(productId)
    inWishlist = true
  }
  await wishlist.save()

  res.json({
    success: true,
    message: inWishlist ? 'Produk ditambahkan ke wishlist.' : 'Produk dihapus dari wishlist.',
    data: { inWishlist, products: wishlist.products },
  })
})

// Notifications
export const getNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(30)
  const unreadCount = await Notification.countDocuments({ user: req.user._id, isRead: false })
  res.json({
    success: true,
    data: { notifications, unreadCount },
  })
})

export const markNotificationsRead = asyncHandler(async (req, res) => {
  if (req.params.id && req.params.id !== 'all') {
    await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { isRead: true }
    )
  } else {
    await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true })
  }
  res.json({ success: true, message: 'Notifikasi ditandai sudah dibaca.' })
})
