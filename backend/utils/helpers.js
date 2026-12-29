import crypto from 'crypto'

export const generateNumericOtp = (length = 6) => {
  let otp = ''
  for (let i = 0; i < length; i++) {
    otp += crypto.randomInt(0, 10).toString()
  }
  return otp
}

export const generateSecureToken = (bytes = 32) => {
  return crypto.randomBytes(bytes).toString('hex')
}

export const hashToken = (value) => {
  return crypto.createHash('sha256').update(String(value)).digest('hex')
}

export const sanitizeText = (str) => {
  if (typeof str !== 'string') return str
  return str.replace(/[<>]/g, '').trim()
}

export const generateOrderNumber = () => {
  const now = new Date()
  const y = now.getFullYear().toString().slice(-2)
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase()
  return `NXR-${y}${m}${d}-${rand}`
}

export const escapeRegex = (text = '') => {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
