import Notification from '../models/Notification.js'

export const createNotification = async ({ user, title, message, type = 'SYSTEM', link = '' }) => {
  try {
    return await Notification.create({ user, title, message, type, link })
  } catch (err) {
    console.warn('[Notification] Failed to create:', err.message)
    return null
  }
}
