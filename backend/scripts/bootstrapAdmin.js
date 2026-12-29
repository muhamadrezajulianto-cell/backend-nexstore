import dotenv from 'dotenv'
import mongoose from 'mongoose'
import User from '../models/User.js'
import StoreSetting from '../models/StoreSetting.js'
import { ROLES } from '../config/constants.js'

dotenv.config()

const bootstrapAdmin = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/nexora_store'
  const adminName = process.env.ADMIN_NAME || 'Super Admin'
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@nexorastore.id').trim().toLowerCase()
  const adminPassword = process.env.ADMIN_PASSWORD

  if (!adminPassword || adminPassword.length < 8) {
    console.error('[Bootstrap] ADMIN_PASSWORD wajib diatur di file .env (minimal 8 karakter).')
    process.exit(1)
  }

  await mongoose.connect(uri)
  console.log('[Bootstrap] Connected to MongoDB')

  const existing = await User.findOne({ email: adminEmail })
  if (existing) {
    if (existing.role !== ROLES.ADMIN) {
      existing.role = ROLES.ADMIN
      existing.isEmailVerified = true
      existing.isActive = true
      await existing.save({ validateBeforeSave: false })
      console.log(`[Bootstrap] Existing user ${adminEmail} upgraded to ADMIN.`)
    } else {
      console.log(`[Bootstrap] Admin ${adminEmail} already exists. No changes made.`)
    }
  } else {
    await User.create({
      name: adminName,
      email: adminEmail,
      password: adminPassword,
      role: ROLES.ADMIN,
      isEmailVerified: true,
      isActive: true,
    })
    console.log(`[Bootstrap] Initial ADMIN created: ${adminEmail}`)
  }

  const setting = await StoreSetting.findOne({ key: 'default' })
  if (!setting) {
    await StoreSetting.create({ key: 'default' })
    console.log('[Bootstrap] Default StoreSetting initialized.')
  }

  await mongoose.disconnect()
  console.log('[Bootstrap] Done.')
}

bootstrapAdmin().catch((err) => {
  console.error('[Bootstrap] Error:', err.message)
  process.exit(1)
})
