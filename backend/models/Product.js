import mongoose from 'mongoose'
import slugify from 'slugify'

const productImageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
    alt: { type: String, default: '' },
  },
  { _id: false }
)

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Nama produk wajib diisi'],
      trim: true,
      minlength: [3, 'Nama produk minimal 3 karakter'],
      maxlength: [160, 'Nama produk maksimal 160 karakter'],
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      index: true,
    },
    sku: {
      type: String,
      trim: true,
      default: '',
    },
    description: {
      type: String,
      required: [true, 'Deskripsi produk wajib diisi'],
      maxlength: [5000, 'Deskripsi maksimal 5000 karakter'],
    },
    price: {
      type: Number,
      required: [true, 'Harga produk wajib diisi'],
      min: [0, 'Harga tidak boleh negatif'],
    },
    discountPrice: {
      type: Number,
      default: null,
      min: [0, 'Harga diskon tidak boleh negatif'],
      validate: {
        validator: function (v) {
          if (v === null || v === undefined) return true
          return v < this.price
        },
        message: 'Harga diskon harus lebih rendah dari harga normal',
      },
    },
    stock: {
      type: Number,
      required: [true, 'Stok produk wajib diisi'],
      min: [0, 'Stok tidak boleh negatif'],
      default: 0,
    },
    soldCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Kategori wajib dipilih'],
      index: true,
    },
    images: {
      type: [productImageSchema],
      default: [],
    },
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    reviewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    weight: {
      type: Number,
      default: 500, // gram
    },
    tags: {
      type: [String],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
)

productSchema.virtual('effectivePrice').get(function () {
  return this.discountPrice && this.discountPrice > 0 && this.discountPrice < this.price
    ? this.discountPrice
    : this.price
})

productSchema.virtual('discountPercent').get(function () {
  if (this.discountPrice && this.discountPrice > 0 && this.discountPrice < this.price) {
    return Math.round(((this.price - this.discountPrice) / this.price) * 100)
  }
  return 0
})

productSchema.index({ name: 'text', description: 'text', tags: 'text' })
productSchema.index({ price: 1, soldCount: -1, createdAt: -1 })

productSchema.pre('validate', function (next) {
  if (this.name && !this.slug) {
    const suffix = Math.random().toString(36).substring(2, 7)
    this.slug = `${slugify(this.name, { lower: true, strict: true })}-${suffix}`
  }
  next()
})

export default mongoose.model('Product', productSchema)
