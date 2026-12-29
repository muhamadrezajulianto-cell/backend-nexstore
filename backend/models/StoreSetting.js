import mongoose from 'mongoose'

const storeSettingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      unique: true,
      default: 'default',
    },
    storeName: {
      type: String,
      default: 'NEXORA STORE',
      trim: true,
    },
    tagline: {
      type: String,
      default: 'Belanja Online Modern, Cepat & Terpercaya',
    },
    contactEmail: {
      type: String,
      default: 'support@nexorastore.id',
    },
    contactPhone: {
      type: String,
      default: '+62 21 5000 8899',
    },
    address: {
      type: String,
      default: 'Jl. Jend. Sudirman Kav. 52-53, Jakarta Selatan',
    },
    defaultShippingCost: {
      type: Number,
      default: 15000,
    },
    freeShippingThreshold: {
      type: Number,
      default: 250000,
    },
    bankAccount: {
      bankName: { type: String, default: 'BCA' },
      accountNumber: { type: String, default: '1234567890' },
      accountHolder: { type: String, default: 'PT Nexora Store Indonesia' },
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
)

export default mongoose.model('StoreSetting', storeSettingSchema)
