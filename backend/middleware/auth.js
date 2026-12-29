import User from '../models/User.js'
import { verifyAccessToken } from '../utils/jwt.js'
import { AppError, asyncHandler } from '../utils/AppError.js'
import { ROLES } from '../config/constants.js'

export const protect = asyncHandler(async (req, res, next) => {
  let token = null

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1]
  } else if (req.cookies && req.cookies.nexora_token) {
    token = req.cookies.nexora_token
  }

  if (!token) {
    return next(new AppError('Silakan login terlebih dahulu untuk mengakses fitur ini.', 401))
  }

  let decoded
  try {
    decoded = verifyAccessToken(token)
  } catch {
    return next(new AppError('Sesi login tidak valid atau telah berakhir. Silakan login kembali.', 401))
  }

  const user = await User.findById(decoded.id)
  if (!user) {
    return next(new AppError('Akun tidak ditemukan.', 401))
  }
  if (!user.isActive) {
    return next(new AppError('Akun Anda telah dinonaktifkan. Hubungi administrator.', 403))
  }

  req.user = user
  next()
})

export const optionalAuth = async (req, res, next) => {
  try {
    let token = null
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1]
    }
    if (token) {
      const decoded = verifyAccessToken(token)
      const user = await User.findById(decoded.id)
      if (user && user.isActive) {
        req.user = user
      }
    }
  } catch {
    // Ignore invalid optional token
  }
  next()
}

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Tidak terautentikasi.', 401))
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError('Anda tidak memiliki izin untuk mengakses resource ini.', 403))
    }
    next()
  }
}

export const requirePermission = (...requiredPermissions) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Tidak terautentikasi.', 401))
    }
    // ADMIN always has full permissions
    if (req.user.role === ROLES.ADMIN) {
      return next()
    }
    if (req.user.role !== ROLES.STAFF) {
      return next(new AppError('Akses ditolak.', 403))
    }
    const userPerms = req.user.permissions || []
    const hasAll = requiredPermissions.every((perm) => userPerms.includes(perm))
    if (!hasAll) {
      return next(
        new AppError(
          `Staff tidak memiliki izin yang diperlukan (${requiredPermissions.join(', ')}).`,
          403
        )
      )
    }
    next()
  }
}
