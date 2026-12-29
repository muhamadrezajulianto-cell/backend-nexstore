import Cart from '../models/Cart.js'
import Product from '../models/Product.js'
import { AppError, asyncHandler } from '../utils/AppError.js'

const formatCart = async (cart) => {
  await cart.populate({
    path: 'items.product',
    select: 'name slug price discountPrice stock images isActive category',
    populate: { path: 'category', select: 'name slug' },
  })

  const validItems = cart.items.filter((item) => item.product && item.product.isActive)
  let subtotal = 0
  let totalItems = 0

  const formattedItems = validItems.map((item) => {
    const p = item.product
    const unitPrice =
      p.discountPrice && p.discountPrice > 0 && p.discountPrice < p.price
        ? p.discountPrice
        : p.price
    const qty = Math.min(item.quantity, Math.max(0, p.stock))
    const itemSubtotal = unitPrice * qty
    subtotal += itemSubtotal
    totalItems += qty
    return {
      product: p,
      quantity: item.quantity,
      unitPrice,
      subtotal: itemSubtotal,
      outOfStock: p.stock === 0,
      exceedsStock: item.quantity > p.stock,
    }
  })

  return {
    items: formattedItems,
    totalItems,
    subtotal,
  }
}

export const getCart = asyncHandler(async (req, res) => {
  let cart = await Cart.findOne({ user: req.user._id })
  if (!cart) {
    cart = await Cart.create({ user: req.user._id, items: [] })
  }
  const formatted = await formatCart(cart)
  res.json({ success: true, data: { cart: formatted } })
})

export const addToCart = asyncHandler(async (req, res, next) => {
  const { productId, quantity = 1 } = req.body
  const qty = Math.max(1, Number(quantity))

  const product = await Product.findById(productId)
  if (!product || !product.isActive) {
    return next(new AppError('Produk tidak ditemukan atau tidak tersedia.', 404))
  }
  if (product.stock <= 0) {
    return next(new AppError('Stok produk sedang habis.', 400))
  }

  let cart = await Cart.findOne({ user: req.user._id })
  if (!cart) {
    cart = await Cart.create({ user: req.user._id, items: [] })
  }

  const existing = cart.items.find((i) => i.product.toString() === productId)
  if (existing) {
    const newQty = existing.quantity + qty
    if (newQty > product.stock) {
      return next(new AppError(`Maksimal pembelian ${product.stock} pcs (stok tersedia).`, 400))
    }
    existing.quantity = newQty
  } else {
    if (qty > product.stock) {
      return next(new AppError(`Maksimal pembelian ${product.stock} pcs (stok tersedia).`, 400))
    }
    cart.items.push({ product: product._id, quantity: qty })
  }

  await cart.save()
  const formatted = await formatCart(cart)
  res.json({
    success: true,
    message: 'Produk berhasil ditambahkan ke keranjang.',
    data: { cart: formatted },
  })
})

export const updateCartItem = asyncHandler(async (req, res, next) => {
  const { productId } = req.params
  const qty = Number(req.body.quantity)

  const cart = await Cart.findOne({ user: req.user._id })
  if (!cart) {
    return next(new AppError('Keranjang tidak ditemukan.', 404))
  }

  const idx = cart.items.findIndex((i) => i.product.toString() === productId)
  if (idx === -1) {
    return next(new AppError('Produk tidak ada di keranjang.', 404))
  }

  if (qty <= 0) {
    cart.items.splice(idx, 1)
  } else {
    const product = await Product.findById(productId)
    if (!product || !product.isActive) {
      cart.items.splice(idx, 1)
    } else if (qty > product.stock) {
      return next(new AppError(`Stok tersedia hanya ${product.stock} pcs.`, 400))
    } else {
      cart.items[idx].quantity = qty
    }
  }

  await cart.save()
  const formatted = await formatCart(cart)
  res.json({
    success: true,
    message: 'Keranjang diperbarui.',
    data: { cart: formatted },
  })
})

export const removeFromCart = asyncHandler(async (req, res, next) => {
  const { productId } = req.params
  const cart = await Cart.findOne({ user: req.user._id })
  if (!cart) {
    return next(new AppError('Keranjang tidak ditemukan.', 404))
  }

  cart.items = cart.items.filter((i) => i.product.toString() !== productId)
  await cart.save()
  const formatted = await formatCart(cart)
  res.json({
    success: true,
    message: 'Produk dihapus dari keranjang.',
    data: { cart: formatted },
  })
})

export const clearCart = asyncHandler(async (req, res) => {
  await Cart.findOneAndUpdate({ user: req.user._id }, { items: [] })
  res.json({
    success: true,
    message: 'Keranjang dikosongkan.',
    data: { cart: { items: [], totalItems: 0, subtotal: 0 } },
  })
})
