import mongoose from 'mongoose'

const bannerSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Judul banner wajib diisi'],
      trim: true,
      maxlength: 120,
    },
    subtitle: {
      type: String,
      default: '',
      maxlength: 240,
    },
    ctaText: {
      type: String,
      default: 'Belanja Sekarang',
    },
    ctaLink: {
      type: String,
      default: '/products',
    },
    badgeText: {
      type: String,
      default: '',
    },
    image: {
      url: { type: String, required: [true, 'Gambar banner wajib diisi'] },
      publicId: { type: String, default: '' },
    },
    position: {
      type: String,
      enum: ['HERO', 'PROMO_STRIP', 'SIDE'],
      default: 'HERO',
    },
    order: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
)

export default mongoose.model('Banner', bannerSchema)
