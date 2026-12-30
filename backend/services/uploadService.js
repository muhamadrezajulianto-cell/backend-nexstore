import fs from 'fs'
import path from 'path'
import cloudinary, { isCloudinaryConfigured } from '../config/cloudinary.js'

export const uploadImageFile = async (file, folder = 'nexora-store/products') => {
  if (!file) return null

  if (isCloudinaryConfigured()) {
    try {
      const result = await cloudinary.uploader.upload(file.path, {
        folder,
        resource_type: 'image',
        transformation: [{ quality: 'auto', fetch_format: 'auto' }],
      })
      // Remove local temp file after successful upload
      if (fs.existsSync(file.path)) {
        fs.unlinkSync(file.path)
      }
      return {
        url: result.secure_url,
        publicId: result.public_id,
      }
    } catch (err) {
      if (fs.existsSync(file.path)) {
        fs.unlinkSync(file.path)
      }
      throw err
    }
  }

  // Fallback to local uploads folder (served via /uploads)
  const filename = path.basename(file.path)
  return {
    url: `/uploads/${filename}`,
    publicId: `local:${filename}`,
  }
}

export const uploadImageFromUrl = async (imageUrl, folder = 'nexora-store/proofs') => {
  if (!imageUrl) return null

  if (isCloudinaryConfigured()) {
    const result = await cloudinary.uploader.upload(imageUrl, {
      folder,
      resource_type: 'image',
      transformation: [{ quality: 'auto', fetch_format: 'auto' }],
    })
    return {
      url: result.secure_url,
      publicId: result.public_id,
    }
  }

  return {
    url: imageUrl,
    publicId: '',
  }
}

export const deleteImageFile = async (publicId) => {
  if (!publicId) return
  if (publicId.startsWith('local:')) {
    const filename = publicId.replace('local:', '')
    const filePath = path.join(process.cwd(), 'uploads', filename)
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath)
    }
    return
  }
  if (isCloudinaryConfigured()) {
    try {
      await cloudinary.uploader.destroy(publicId)
    } catch (err) {
      console.warn('[Cloudinary] Delete failed:', err.message)
    }
  }
}
