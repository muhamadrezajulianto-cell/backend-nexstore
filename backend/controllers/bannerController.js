import Banner from '../models/Banner.js'
import { AppError, asyncHandler } from '../utils/AppError.js'
import { sanitizeText } from '../utils/helpers.js'
import { uploadImageFile, deleteImageFile } from '../services/uploadService.js'

export const getBanners = asyncHandler(async (req, res) => {
  const filter = req.query.all === 'true' ? {} : { isActive: true }
  if (req.query.position) filter.position = req.query.position
  const banners = await Banner.find(filter).sort({ order: 1, createdAt: -1 })
  res.json({ success: true, data: { banners } })
})

export const createBanner = asyncHandler(async (req, res, next) => {
  let image = null
  if (req.file) {
    image = await uploadImageFile(req.file, 'nexora-store/banners')
  } else if (req.body.imageUrl) {
    image = { url: req.body.imageUrl.trim(), publicId: '' }
  }
  if (!image) {
    return next(new AppError('Gambar banner wajib diunggah atau isi URL gambar.', 400))
  }

  const banner = await Banner.create({
    title: sanitizeText(req.body.title),
    subtitle: sanitizeText(req.body.subtitle || ''),
    ctaText: sanitizeText(req.body.ctaText || 'Belanja Sekarang'),
    ctaLink: String(req.body.ctaLink || '/products').trim(),
    badgeText: sanitizeText(req.body.badgeText || ''),
    position: req.body.position || 'HERO',
    order: Number(req.body.order || 0),
    isActive: req.body.isActive !== undefined ? req.body.isActive !== 'false' && req.body.isActive !== false : true,
    image,
    createdBy: req.user._id,
  })

  res.status(201).json({
    success: true,
    message: 'Banner berhasil ditambahkan.',
    data: { banner },
  })
})

export const updateBanner = asyncHandler(async (req, res, next) => {
  const banner = await Banner.findById(req.params.id)
  if (!banner) return next(new AppError('Banner tidak ditemukan.', 404))

  if (req.body.title) banner.title = sanitizeText(req.body.title)
  if (req.body.subtitle !== undefined) banner.subtitle = sanitizeText(req.body.subtitle)
  if (req.body.ctaText !== undefined) banner.ctaText = sanitizeText(req.body.ctaText)
  if (req.body.ctaLink !== undefined) banner.ctaLink = String(req.body.ctaLink).trim()
  if (req.body.badgeText !== undefined) banner.badgeText = sanitizeText(req.body.badgeText)
  if (req.body.position) banner.position = req.body.position
  if (req.body.order !== undefined) banner.order = Number(req.body.order)
  if (req.body.isActive !== undefined) {
    banner.isActive = req.body.isActive !== 'false' && req.body.isActive !== false
  }

  if (req.file) {
    if (banner.image?.publicId) await deleteImageFile(banner.image.publicId)
    banner.image = await uploadImageFile(req.file, 'nexora-store/banners')
  } else if (req.body.imageUrl) {
    banner.image = { url: req.body.imageUrl.trim(), publicId: '' }
  }

  await banner.save()
  res.json({ success: true, message: 'Banner berhasil diperbarui.', data: { banner } })
})

export const deleteBanner = asyncHandler(async (req, res, next) => {
  const banner = await Banner.findByIdAndDelete(req.params.id)
  if (!banner) return next(new AppError('Banner tidak ditemukan.', 404))
  if (banner.image?.publicId) await deleteImageFile(banner.image.publicId)
  res.json({ success: true, message: 'Banner berhasil dihapus.' })
})
