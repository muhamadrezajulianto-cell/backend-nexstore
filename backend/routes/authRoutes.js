import { Router } from 'express'
import { body } from 'express-validator'
import rateLimit from 'express-rate-limit'
import * as authCtrl from '../controllers/authController.js'
import { protect } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'

const router = Router()

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  message: { success: false, message: 'Terlalu banyak percobaan. Silakan coba lagi nanti.' },
})

const otpLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 15,
  message: { success: false, message: 'Terlalu banyak percobaan OTP. Silakan tunggu beberapa menit.' },
})

router.post(
  '/register',
  authLimiter,
  [
    body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Nama minimal 2 karakter.'),
    body('email').isEmail().withMessage('Format email tidak valid.'),
    body('password')
      .isLength({ min: 8 })
      .withMessage('Password minimal 8 karakter.'),
  ],
  validate,
  authCtrl.register
)

router.post(
  '/verify-otp',
  otpLimiter,
  [
    body('email').isEmail().withMessage('Email tidak valid.'),
    body('otp').matches(/^\d{6}$/).withMessage('Kode OTP harus 6 digit angka.'),
  ],
  validate,
  authCtrl.verifyOtp
)

router.post(
  '/resend-otp',
  otpLimiter,
  [body('email').isEmail().withMessage('Email tidak valid.')],
  validate,
  authCtrl.resendOtp
)

router.post(
  '/login',
  authLimiter,
  [
    body('email').isEmail().withMessage('Email tidak valid.'),
    body('password').notEmpty().withMessage('Password wajib diisi.'),
  ],
  validate,
  authCtrl.login
)

router.post('/logout', authCtrl.logout)
router.get('/me', protect, authCtrl.getMe)

router.post(
  '/forgot-password',
  authLimiter,
  [body('email').isEmail().withMessage('Format email tidak valid.')],
  validate,
  authCtrl.forgotPassword
)

router.post(
  '/reset-password',
  authLimiter,
  [
    body('token').notEmpty().withMessage('Token wajib diisi.'),
    body('password').isLength({ min: 8 }).withMessage('Password baru minimal 8 karakter.'),
  ],
  validate,
  authCtrl.resetPassword
)

export default router
