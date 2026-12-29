import slugify from 'slugify'
import Product from '../models/Product.js'
import Category from '../models/Category.js'
import Review from '../models/Review.js'
import { AppError, asyncHandler } from '../utils/AppError.js'
import { sanitizeText, escapeRegex } from '../utils/helpers.js'
import { uploadImageFile, deleteImageFile } from '../services/uploadService.js'
import { ROLES } from '../config/constants.js'

export const getProducts = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page || 1))
  const limit = Math.min(48, Math.max(1, Number(req.query.limit || 12)))
  const skip = (page - 1) * limit

  const filter = {}

  // Public sees only active products unless admin/staff requests all
  const canSeeInactive =
    req.user && [ROLES.ADMIN, ROLES.STAFF].includes(req.user.role) && req.query.includeInactive === 'true'
  if (!canSeeInactive) {
    filter.isActive = true
  }

  if (req.query.mine === 'true' && req.user) {
    filter.createdBy = req.user._id
  }

  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search.trim()), 'i')
    filter.$or = [{ name: rx }, { description: rx }, { tags: rx }]
  }

  if (req.query.category) {
    const cat = await Category.findOne({
      $or: [
        { slug: req.query.category },
        ...(req.query.category.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: req.query.category }] : []),
      ],
    })
    if (cat) {
      filter.category = cat._id
    } else {
      return res.json({
        success: true,
        data: { products: [], pagination: { page, limit, total: 0, totalPages: 0 } },
      })
    }
  }

  if (req.query.minPrice || req.query.maxPrice) {
    filter.price = {}
    if (req.query.minPrice) filter.price.$gte = Number(req.query.minPrice)
    if (req.query.maxPrice) filter.price.$lte = Number(req.query.maxPrice)
  }

  if (req.query.featured === 'true') {
    filter.isFeatured = true
  }

  if (req.query.discounted === 'true') {
    filter.discountPrice = { $ne: null, $gt: 0 }
  }

  let sort = { createdAt: -1 }
  switch (req.query.sort) {
    case 'price_asc':
      sort = { price: 1 }
      break
    case 'price_desc':
      sort = { price: -1 }
      break
    case 'bestseller':
      sort = { soldCount: -1, rating: -1 }
      break
    case 'rating':
      sort = { rating: -1, reviewCount: -1 }
      break
    case 'newest':
    default:
      sort = { createdAt: -1 }
      break
  }

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug icon')
      .populate('createdBy', 'name role')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Product.countDocuments(filter),
  ])

  res.json({
    success: true,
    data: {
      products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
  })
})

export const getProductBySlug = asyncHandler(async (req, res, next) => {
  const param = req.params.slugOrId
  const query = param.match(/^[0-9a-fA-F]{24}$/) ? { _id: param } : { slug: param }
  const product = await Product.findOne(query)
    .populate('category', 'name slug')
    .populate('createdBy', 'name role')

  if (!product) {
    return next(new AppError('Produk tidak ditemukan.', 404))
  }

  const reviews = await Review.find({ product: product._id, isVisible: true })
    .populate('user', 'name avatar')
    .sort({ createdAt: -1 })
    .limit(50)

  const related = await Product.find({
    category: product.category._id,
    _id: { $ne: product._id },
    isActive: true,
  })
    .populate('category', 'name slug')
    .limit(6)

  res.json({
    success: true,
    data: { product, reviews, related },
  })
})

export const createProduct = asyncHandler(async (req, res, next) => {
  const name = sanitizeText(req.body.name)
  const category = await Category.findById(req.body.category)
  if (!category) {
    return next(new AppError('Kategori tidak ditemukan.', 400))
  }

  const images = []
  if (req.files && req.files.length > 0) {
    for (const file of req.files) {
      const uploaded = await uploadImageFile(file, 'nexora-store/products')
      if (uploaded) images.push({ ...uploaded, alt: name })
    }
  }
  if (req.body.imageUrls) {
    const urls = Array.isArray(req.body.imageUrls)
      ? req.body.imageUrls
      : String(req.body.imageUrls)
          .split(',')
          .map((u) => u.trim())
          .filter(Boolean)
    for (const url of urls) {
      images.push({ url, publicId: '', alt: name })
    }
  }

  const discountRaw = req.body.discountPrice
  const discountPrice =
    discountRaw !== undefined && discountRaw !== '' && Number(discountRaw) > 0
      ? Number(discountRaw)
      : null

  const tags = req.body.tags
    ? String(req.body.tags)
        .split(',')
        .map((t) => sanitizeText(t))
        .filter(Boolean)
    : []

  const suffix = Math.random().toString(36).substring(2, 7)
  const product = await Product.create({
    name,
    slug: `${slugify(name, { lower: true, strict: true })}-${suffix}`,
    sku: sanitizeText(req.body.sku || ''),
    description: sanitizeText(req.body.description),
    price: Number(req.body.price),
    discountPrice,
    stock: Number(req.body.stock),
    category: category._id,
    weight: Number(req.body.weight || 500),
    tags,
    images,
    isActive: req.body.isActive !== undefined ? req.body.isActive !== 'false' && req.body.isActive !== false : true,
    isFeatured: req.body.isFeatured === 'true' || req.body.isFeatured === true,
    createdBy: req.user._id,
  })

  await product.populate('category', 'name slug')

  res.status(201).json({
    success: true,
    message: 'Produk berhasil ditambahkan.',
    data: { product },
  })
})

export const updateProduct = asyncHandler(async (req, res, next) => {
  const product = await Product.findById(req.params.id)
  if (!product) {
    return next(new AppError('Produk tidak ditemukan.', 404))
  }

  if (req.body.name) product.name = sanitizeText(req.body.name)
  if (req.body.sku !== undefined) product.sku = sanitizeText(req.body.sku)
  if (req.body.description !== undefined) product.description = sanitizeText(req.body.description)
  if (req.body.price !== undefined) product.price = Number(req.body.price)
  if (req.body.discountPrice !== undefined) {
    const d = req.body.discountPrice
    product.discountPrice = d !== '' && d !== null && Number(d) > 0 ? Number(d) : null
  }
  if (req.body.stock !== undefined) product.stock = Number(req.body.stock)
  if (req.body.weight !== undefined) product.weight = Number(req.body.weight)
  if (req.body.category) {
    const cat = await Category.findById(req.body.category)
    if (!cat) return next(new AppError('Kategori tidak ditemukan.', 400))
    product.category = cat._id
  }
  if (req.body.isActive !== undefined) {
    product.isActive = req.body.isActive !== 'false' && req.body.isActive !== false
  }
  if (req.body.isFeatured !== undefined) {
    product.isFeatured = req.body.isFeatured === 'true' || req.body.isFeatured === true
  }
  if (req.body.tags !== undefined) {
    product.tags = Array.isArray(req.body.tags)
      ? req.body.tags.map(sanitizeText)
      : String(req.body.tags)
          .split(',')
          .map((t) => sanitizeText(t))
          .filter(Boolean)
  }

  // Handle keeping subset of existing images
  if (req.body.existingImages !== undefined) {
    let keep = []
    try {
      keep = typeof req.body.existingImages === 'string'
        ? JSON.parse(req.body.existingImages)
        : req.body.existingImages
    } catch {
      keep = product.images
    }
    const keepUrls = new Set(keep.map((i) => (typeof i === 'string' ? i : i.url)))
    for (const img of product.images) {
      if (!keepUrls.has(img.url) && img.publicId) {
        await deleteImageFile(img.publicId)
      }
    }
    product.images = product.images.filter((i) => keepUrls.has(i.url))
  }

  if (req.files && req.files.length > 0) {
    for (const file of req.files) {
      const uploaded = await uploadImageFile(file, 'nexora-store/products')
      if (uploaded) product.images.push({ ...uploaded, alt: product.name })
    }
  }

  if (req.body.imageUrls) {
    const urls = String(req.body.imageUrls)
      .split(',')
      .map((u) => u.trim())
      .filter(Boolean)
    for (const url of urls) {
      if (!product.images.some((i) => i.url === url)) {
        product.images.push({ url, publicId: '', alt: product.name })
      }
    }
  }

  await product.save()
  await product.populate('category', 'name slug')

  res.json({
    success: true,
    message: 'Produk berhasil diperbarui.',
    data: { product },
  })
})

export const updateStock = asyncHandler(async (req, res, next) => {
  const stock = Number(req.body.stock)
  if (Number.isNaN(stock) || stock < 0) {
    return next(new AppError('Stok harus berupa angka >= 0.', 400))
  }
  const product = await Product.findByIdAndUpdate(
    req.params.id,
    { stock },
    { new: true, runValidators: true }
  ).populate('category', 'name slug')
  if (!product) {
    return next(new AppError('Produk tidak ditemukan.', 404))
  }
  res.json({
    success: true,
    message: 'Stok produk berhasil diperbarui.',
    data: { product },
  })
})

export const deleteProduct = asyncHandler(async (req, res, next) => {
  const product = await Product.findById(req.params.id)
  if (!product) {
    return next(new AppError('Produk tidak ditemukan.', 404))
  }
  for (const img of product.images) {
    if (img.publicId) await deleteImageFile(img.publicId)
  }
  await product.deleteOne()
  res.json({ success: true, message: 'Produk berhasil dihapus.' })
})
