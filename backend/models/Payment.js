import mongoose from 'mongoose'
import { PAYMENT_METHODS, PAYMENT_STATUS } from '../config/constants.js'

const paymentSchema = new mongoose.Schema(
  {
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      unique: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    orderNumber: {
      type: String,
      required: true,
      index: true,
    },
    method: {
      type: String,
      enum: Object.values(PAYMENT_METHODS),
      required: true,
    },
    provider: {
      type: String,
      default: 'DEMO_MANUAL', // e.g., MIDTRANS, XENDIT, DEMO_MANUAL
    },
    isDemo: {
      type: Boolean,
      default: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: Object.values(PAYMENT_STATUS),
      default: PAYMENT_STATUS.WAITING_FOR_PAYMENT,
      index: true,
    },
    externalReference: {
      type: String,
      default: '',
    },
    paymentInstructions: {
      bankName: { type: String, default: '' },
      accountNumber: { type: String, default: '' },
      accountHolder: { type: String, default: '' },
      qrString: { type: String, default: '' },
      expiresAt: { type: Date, default: null },
    },
    paidAt: {
      type: Date,
      default: null,
    },
    gatewayPayload: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    note: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
)

export default mongoose.model('Payment', paymentSchema)
