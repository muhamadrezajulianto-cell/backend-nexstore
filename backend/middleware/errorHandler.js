import { AppError } from '../utils/AppError.js'

export const notFoundHandler = (req, res, next) => {
  next(new AppError(`Endpoint tidak ditemukan: ${req.method} ${req.originalUrl}`, 404))
}

export const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500
  let message = err.message || 'Terjadi kesalahan pada server.'
  let errors = err.errors || null

  // Mongoose duplicate key
  if (err.code === 11000) {
    statusCode = 409
    const field = Object.keys(err.keyValue || {})[0] || 'data'
    message = `Nilai untuk ${field} sudah digunakan.`
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    statusCode = 400
    errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }))
    message = errors[0]?.message || 'Validasi data gagal.'
  }

  // Mongoose cast error (invalid ObjectId)
  if (err.name === 'CastError') {
    statusCode = 400
    message = `ID tidak valid untuk field ${err.path}.`
  }

  // Multer errors
  if (err.name === 'MulterError') {
    statusCode = 400
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'Ukuran gambar terlalu besar. Maksimal 5MB per file.'
    } else if (err.code === 'LIMIT_FILE_COUNT') {
      message = 'Maksimal 6 gambar yang dapat diunggah sekaligus.'
    } else {
      message = `Upload error: ${err.message}`
    }
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401
    message = 'Token tidak valid.'
  }
  if (err.name === 'TokenExpiredError') {
    statusCode = 401
    message = 'Sesi login telah berakhir.'
  }

  if (process.env.NODE_ENV !== 'production' && statusCode >= 500) {
    console.error('[ServerError]', err)
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors ? { errors } : {}),
    ...(process.env.NODE_ENV !== 'production' && statusCode >= 500 ? { stack: err.stack } : {}),
  })
}
