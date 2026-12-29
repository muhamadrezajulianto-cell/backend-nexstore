import mongoose from 'mongoose'

const addressSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    label: {
      type: String,
      trim: true,
      default: 'Rumah',
    },
    recipientName: {
      type: String,
      required: [true, 'Nama penerima wajib diisi'],
      trim: true,
    },
    phone: {
      type: String,
      required: [true, 'Nomor telepon wajib diisi'],
      trim: true,
    },
    street: {
      type: String,
      required: [true, 'Alamat lengkap wajib diisi'],
      trim: true,
    },
    city: {
      type: String,
      required: [true, 'Kota/Kabupaten wajib diisi'],
      trim: true,
    },
    province: {
      type: String,
      required: [true, 'Provinsi wajib diisi'],
      trim: true,
    },
    postalCode: {
      type: String,
      required: [true, 'Kode pos wajib diisi'],
      trim: true,
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
)

export default mongoose.model('Address', addressSchema)
