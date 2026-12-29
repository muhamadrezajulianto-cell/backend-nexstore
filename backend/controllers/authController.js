import User from '../models/User.js'
import { AppError, asyncHandler } from '../utils/AppError.js'
import { generateAccessToken } from '../utils/jwt.js'
import { generateNumericOtp, generateSecureToken, hashToken, sanitizeText } from '../utils/helpers.js'
import { sendOtpEmail, sendPasswordResetEmail, isEmailServiceReady } from '../services/emailService.js'
import { createNotification } from '../services/notificationService.js'
import { ROLES } from '../config/constants.js'

const getOtpConfig = () => ({
  expiresMinutes: Number(process.env.OTP_EXPIRES_MINUTES || 5),
  cooldownSeconds: Number(process.env.OTP_RESEND_COOLDOWN_SECONDS || 60),
  maxAttempts: Number(process.env.OTP_MAX_ATTEMPTS || 5),
})

const setAuthCookie = (res, token) => {
  res.cookie('nexora_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  })
}

export const register = asyncHandler(async (req, res, next) => {
  const name = sanitizeText(req.body.name)
  const email = String(req.body.email || '').trim().toLowerCase()
  const password = String(req.body.password || '')

  const existing = await User.findOne({ email })
  if (existing) {
    if (existing.isEmailVerified) {
      return next(new AppError('Email sudah terdaftar. Silakan login.', 409))
    }
    return next(
      new AppError(
        'Email sudah terdaftar namun belum diverifikasi. Silakan verifikasi OTP atau kirim ulang OTP.',
        409
      )
    )
  }

  const { expiresMinutes } = getOtpConfig()
  const otp = generateNumericOtp(6)
  const otpHash = hashToken(otp)
  const otpExpiresAt = new Date(Date.now() + expiresMinutes * 60 * 1000)

  // Always force USER role on public registration
  const user = await User.create({
    name,
    email,
    password,
    role: ROLES.USER,
    permissions: [],
    isEmailVerified: false,
    otpHash,
    otpExpiresAt,
    otpAttempts: 0,
    otpLastSentAt: new Date(),
  })

  let emailSent = false
  let emailWarning = null

  if (isEmailServiceReady()) {
    try {
      await sendOtpEmail({ to: user.email, name: user.name, otp, expiresMinutes })
      emailSent = true
    } catch (err) {
      console.error('[Email] OTP send error:', err.message)
      emailWarning = 'Gagal mengirim email OTP. Pastikan konfigurasi SMTP Gmail valid lalu gunakan tombol Kirim Ulang OTP.'
    }
  } else {
    emailWarning = 'SMTP Gmail belum dikonfigurasi pada server (.env). OTP telah dibuat dan di-hash di database, namun email belum dapat dikirim.'
  }

  await createNotification({
    user: user._id,
    title: 'Selamat Datang di NEXORA STORE!',
    message: 'Verifikasi email Anda untuk menikmati pengalaman belanja lengkap.',
    type: 'ACCOUNT',
    link: '/profile',
  })

  res.status(201).json({
    success: true,
    message: emailSent
      ? `Pendaftaran berhasil! Kode OTP 6 digit telah dikirim ke ${user.email}.`
      : emailWarning,
    data: {
      email: user.email,
      emailSent,
      expiresInMinutes: expiresMinutes,
      cooldownSeconds: getOtpConfig().cooldownSeconds,
    },
  })
})

export const verifyOtp = asyncHandler(async (req, res, next) => {
  const email = String(req.body.email || '').trim().toLowerCase()
  const otp = String(req.body.otp || '').trim()

  if (!/^\d{6}$/.test(otp)) {
    return next(new AppError('Kode OTP harus berupa 6 digit angka.', 400))
  }

  const user = await User.findOne({ email }).select('+otpHash +otpExpiresAt +otpAttempts')
  if (!user) {
    return next(new AppError('Akun dengan email tersebut tidak ditemukan.', 404))
  }

  if (user.isEmailVerified) {
    return next(new AppError('Email Anda sudah terverifikasi. Silakan login.', 400))
  }

  const { maxAttempts } = getOtpConfig()

  if (!user.otpHash || !user.otpExpiresAt) {
    return next(new AppError('Kode OTP tidak ditemukan. Silakan kirim ulang OTP.', 400))
  }

  if (user.otpAttempts >= maxAttempts) {
    return next(
      new AppError(
        `Terlalu banyak percobaan OTP yang salah (maks. ${maxAttempts} kali). Silakan kirim ulang kode OTP baru.`,
        429
      )
    )
  }

  if (new Date() > new Date(user.otpExpiresAt)) {
    return next(new AppError('Kode OTP telah kedaluwarsa. Silakan kirim ulang kode OTP baru.', 400))
  }

  const candidateHash = hashToken(otp)
  if (candidateHash !== user.otpHash) {
    user.otpAttempts += 1
    await user.save({ validateBeforeSave: false })
    const remaining = Math.max(0, maxAttempts - user.otpAttempts)
    return next(
      new AppError(
        remaining > 0
          ? `Kode OTP salah. Sisa percobaan: ${remaining} kali.`
          : 'Kode OTP salah. Batas percobaan habis, silakan kirim ulang OTP baru.',
        400
      )
    )
  }

  user.isEmailVerified = true
  user.otpHash = null
  user.otpExpiresAt = null
  user.otpAttempts = 0
  user.lastLoginAt = new Date()
  await user.save({ validateBeforeSave: false })

  const token = generateAccessToken(user)
  setAuthCookie(res, token)

  res.json({
    success: true,
    message: 'Email berhasil diverifikasi! Selamat datang di NEXORA STORE.',
    data: {
      token,
      user: user.toSafeObject(),
    },
  })
})

export const resendOtp = asyncHandler(async (req, res, next) => {
  const email = String(req.body.email || '').trim().toLowerCase()
  const { expiresMinutes, cooldownSeconds } = getOtpConfig()

  const user = await User.findOne({ email }).select('+otpLastSentAt')
  if (!user) {
    return next(new AppError('Akun dengan email tersebut tidak ditemukan.', 404))
  }
  if (user.isEmailVerified) {
    return next(new AppError('Email Anda sudah terverifikasi. Silakan login.', 400))
  }

  if (user.otpLastSentAt) {
    const elapsedSec = Math.floor((Date.now() - new Date(user.otpLastSentAt).getTime()) / 1000)
    if (elapsedSec < cooldownSeconds) {
      const wait = cooldownSeconds - elapsedSec
      return next(
        new AppError(`Harap tunggu ${wait} detik sebelum mengirim ulang kode OTP.`, 429)
      )
    }
  }

  if (!isEmailServiceReady()) {
    return next(
      new AppError(
        'Konfigurasi SMTP Gmail belum diatur pada server (.env). Hubungi administrator.',
        503
      )
    )
  }

  const otp = generateNumericOtp(6)
  user.otpHash = hashToken(otp)
  user.otpExpiresAt = new Date(Date.now() + expiresMinutes * 60 * 1000)
  user.otpAttempts = 0
  user.otpLastSentAt = new Date()
  await user.save({ validateBeforeSave: false })

  await sendOtpEmail({ to: user.email, name: user.name, otp, expiresMinutes })

  res.json({
    success: true,
    message: `Kode OTP baru telah dikirim ke ${user.email}.`,
    data: {
      expiresInMinutes: expiresMinutes,
      cooldownSeconds,
    },
  })
})

export const login = asyncHandler(async (req, res, next) => {
  const email = String(req.body.email || '').trim().toLowerCase()
  const password = String(req.body.password || '')

  const user = await User.findOne({ email }).select('+password')
  if (!user || !(await user.comparePassword(password))) {
    return next(new AppError('Email atau password salah.', 401))
  }

  if (!user.isActive) {
    return next(new AppError('Akun Anda telah dinonaktifkan. Hubungi administrator.', 403))
  }

  if (!user.isEmailVerified) {
    return res.status(403).json({
      success: false,
      code: 'EMAIL_NOT_VERIFIED',
      message: 'Email Anda belum diverifikasi. Silakan masukkan kode OTP yang dikirim ke email Anda.',
      data: { email: user.email },
    })
  }

  user.lastLoginAt = new Date()
  await user.save({ validateBeforeSave: false })

  const token = generateAccessToken(user)
  setAuthCookie(res, token)

  res.json({
    success: true,
    message: 'Login berhasil.',
    data: {
      token,
      user: user.toSafeObject(),
    },
  })
})

export const logout = asyncHandler(async (req, res) => {
  res.clearCookie('nexora_token', {
    httpOnly: true,
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    secure: process.env.NODE_ENV === 'production',
  })
  res.json({
    success: true,
    message: 'Logout berhasil.',
  })
})

export const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: {
      user: req.user.toSafeObject(),
    },
  })
})

export const forgotPassword = asyncHandler(async (req, res, next) => {
  const email = String(req.body.email || '').trim().toLowerCase()
  const user = await User.findOne({ email })

  // Return generic message to prevent email enumeration
  if (!user) {
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[ForgotPassword] User tidak ditemukan untuk email: ${email}`)
    }
    return res.json({
      success: true,
      message: 'Jika email terdaftar, tautan reset password telah dikirim ke kotak masuk Anda.',
    })
  }

  if (!isEmailServiceReady()) {
    return next(
      new AppError(
        'Konfigurasi SMTP Gmail belum diatur pada server (.env). Fitur reset password email membutuhkan SMTP aktif.',
        503
      )
    )
  }

  const rawToken = generateSecureToken(32)
  user.resetPasswordTokenHash = hashToken(rawToken)
  user.resetPasswordExpiresAt = new Date(Date.now() + 30 * 60 * 1000) // 30 minutes
  await user.save({ validateBeforeSave: false })

  const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0].trim().replace(/\/$/, '')
  const resetUrl = `${clientUrl}/reset-password?token=${rawToken}&email=${encodeURIComponent(user.email)}`

  try {
    const info = await sendPasswordResetEmail({ to: user.email, name: user.name, resetUrl })
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[ForgotPassword] Email reset password terkirim ke ${user.email} (messageId: ${info.messageId})`)
      console.log(`[ForgotPassword] Link reset (dev): ${resetUrl}`)
    }
  } catch (err) {
    console.error(`[ForgotPassword] Gagal mengirim email ke ${user.email}:`, err.message)
    return next(
      new AppError(
        'Gagal mengirim email reset password. Periksa konfigurasi SMTP_USER dan SMTP_PASS (Gmail App Password) di file .env.',
        502
      )
    )
  }

  res.json({
    success: true,
    message: 'Jika email terdaftar, tautan reset password telah dikirim ke kotak masuk Anda.',
  })
})

export const resetPassword = asyncHandler(async (req, res, next) => {
  const token = String(req.body.token || '').trim()
  const email = String(req.body.email || '').trim().toLowerCase()
  const password = String(req.body.password || '')

  if (!token) {
    return next(new AppError('Token reset password tidak valid.', 400))
  }

  const tokenHash = hashToken(token)
  const query = {
    resetPasswordTokenHash: tokenHash,
    resetPasswordExpiresAt: { $gt: new Date() },
  }
  if (email) query.email = email

  const user = await User.findOne(query).select('+resetPasswordTokenHash +resetPasswordExpiresAt')
  if (!user) {
    return next(new AppError('Tautan reset password tidak valid atau sudah kedaluwarsa.', 400))
  }

  user.password = password
  user.resetPasswordTokenHash = null
  user.resetPasswordExpiresAt = null
  await user.save()

  res.json({
    success: true,
    message: 'Password berhasil diperbarui. Silakan login menggunakan password baru Anda.',
  })
})
