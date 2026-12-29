import slugify from 'slugify'
import Category from '../models/Category.js'
import Product from '../models/Product.js'
import { AppError, asyncHandler } from '../utils/AppError.js'
import { sanitizeText } from '../utils/helpers.js'
import { uploadImageFile, deleteImageFile } from '../services/uploadService.js'

export const getCategories = asyncHandler(async (req, res) => {
  const includeInactive = req.query.all === 'true'
  const filter = includeInactive ? {} : { isActive: true }
  const categories = await Category.find(filter).sort({ order: 1, name: 1 })

  // Attach product counts
  const counts = await Product.aggregate([
    { $match: { isActive: true } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ])
  const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]))

  const data = categories.map((cat) => ({
    ...cat.toObject(),
    productCount: countMap.get(cat._id.toString()) || 0,
  }))

  res.json({ success: true, data: { categories: data } })
})

export const getCategoryBySlug = asyncHandler(async (req, res, next) => {
  const category = await Category.findOne({ slug: req.params.slug })
  if (!category) {
    return next(new AppError('Kategori tidak ditemukan.', 404))
  }
  res.json({ success: true, data: { category } })
})

export const createCategory = asyncHandler(async (req, res) => {
  const name = sanitizeText(req.body.name)
  const slug = slugify(name, { lower: true, strict: true })
  const payload = {
    name,
    slug,
    description: sanitizeText(req.body.description || ''),
    icon: sanitizeText(req.body.icon || 'Package'),
    order: Number(req.body.order || 0),
    isActive: req.body.isActive !== undefined ? req.body.isActive !== 'false' && req.body.isActive !== false : true,
    createdBy: req.user._id,
  }

  if (req.file) {
    payload.image = await uploadImageFile(req.file, 'nexora-store/categories')
  } else if (req.body.imageUrl) {
    payload.image = { url: req.body.imageUrl.trim(), publicId: '' }
  }

  const category = await Category.create(payload)
  res.status(201).json({
    success: true,
    message: 'Kategori berhasil ditambahkan.',
    data: { category },
  })
})

export const updateCategory = asyncHandler(async (req, res, next) => {
  const category = await Category.findById(req.params.id)
  if (!category) {
    return next(new AppError('Kategori tidak ditemukan.', 404))
  }

  if (req.body.name) {
    category.name = sanitizeText(req.body.name)
    category.slug = slugify(category.name, { lower: true, strict: true })
  }
  if (req.body.description !== undefined) category.description = sanitizeText(req.body.description)
  if (req.body.icon !== undefined) category.icon = sanitizeText(req.body.icon)
  if (req.body.order !== undefined) category.order = Number(req.body.order)
  if (req.body.isActive !== undefined) {
    category.isActive = req.body.isActive !== 'false' && req.body.isActive !== false
  }

  if (req.file) {
    if (category.image?.publicId) await deleteImageFile(category.image.publicId)
    category.image = await uploadImageFile(req.file, 'nexora-store/categories')
  } else if (req.body.imageUrl) {
    category.image = { url: req.body.imageUrl.trim(), publicId: '' }
  }

  await category.save()
  res.json({
    success: true,
    message: 'Kategori berhasil diperbarui.',
    data: { category },
  })
})

export const deleteCategory = asyncHandler(async (req, res, next) => {
  const productCount = await Product.countDocuments({ category: req.params.id })
  if (productCount > 0) {
    return next(
      new AppError(
        `Kategori tidak dapat dihapus karena masih digunakan oleh ${productCount} produk.`,
        400
      )
    )
  }

  const category = await Category.findByIdAndDelete(req.params.id)
  if (!category) {
    return next(new AppError('Kategori tidak ditemukan.', 404))
  }
  if (category.image?.publicId) await deleteImageFile(category.image.publicId)

  res.json({ success: true, message: 'Kategori berhasil dihapus.' })
})
