import express from 'express'
import dotenv from 'dotenv'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import cookieParser from 'cookie-parser'
import rateLimit from 'express-rate-limit'
import path from 'path'
import { fileURLToPath } from 'url'

import { connectDB } from './config/db.js'
import { configureCloudinary } from './config/cloudinary.js'
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js'

import authRoutes from './routes/authRoutes.js'
import userRoutes from './routes/userRoutes.js'
import categoryRoutes from './routes/categoryRoutes.js'
import productRoutes from './routes/productRoutes.js'
import cartRoutes from './routes/cartRoutes.js'
import orderRoutes from './routes/orderRoutes.js'
import paymentRoutes from './routes/paymentRoutes.js'
import reviewRoutes from './routes/reviewRoutes.js'
import bannerRoutes from './routes/bannerRoutes.js'
import adminRoutes from './routes/adminRoutes.js'
import webhookRoutes from './routes/webhookRoutes.js'

dotenv.config()

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = express()

// Trust proxy for Render / reverse proxies (required for rate-limit & secure cookies)
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1)
}

// Security Headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
)

// CORS
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim().replace(/\/$/, ''))

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true)
      } else {
        callback(new Error(`CORS policy blocked origin: ${origin}`))
      }
    },
    credentials: true,
    exposedHeaders: ['Content-Disposition'],
  })
)

// General Rate Limit
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Terlalu banyak permintaan. Silakan coba lagi nanti.' },
})
app.use('/api', apiLimiter)

// Body & Cookie Parsing
app.use(express.json({ limit: '2mb' }))
app.use(express.urlencoded({ extended: true, limit: '2mb' }))
app.use(cookieParser())

if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'))
}

// Static uploads folder (fallback when Cloudinary is not configured)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')))

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    service: 'NEXORA STORE API',
    status: 'OK',
    paymentMode: (process.env.PAYMENT_MODE || 'DEMO').toUpperCase(),
    timestamp: new Date().toISOString(),
  })
})

// API Routes
app.use('/api/auth', authRoutes)
app.use('/api/users', userRoutes)
app.use('/api/categories', categoryRoutes)
app.use('/api/products', productRoutes)
app.use('/api/cart', cartRoutes)
app.use('/api/orders', orderRoutes)
app.use('/api/payments', paymentRoutes)
app.use('/api/reviews', reviewRoutes)
app.use('/api/banners', bannerRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/webhooks', webhookRoutes)

// Error Handling
app.use(notFoundHandler)
app.use(errorHandler)

const PORT = Number(process.env.PORT || 5000)

const startServer = async () => {
  if (!process.env.JWT_SECRET) {
    console.warn('[WARN] JWT_SECRET not set in .env! Using temporary dev secret is unsafe for production.')
  }
  configureCloudinary()
  await connectDB()
  app.listen(PORT, () => {
    console.log(`[NEXORA STORE API] Server running on http://localhost:${PORT}`)
    console.log(`[NEXORA STORE API] Payment Mode: ${(process.env.PAYMENT_MODE || 'DEMO').toUpperCase()}`)
  })
}

startServer()
