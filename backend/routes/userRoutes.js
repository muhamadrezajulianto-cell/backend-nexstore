import { Router } from 'express'
import { body } from 'express-validator'
import * as userCtrl from '../controllers/userController.js'
import { protect } from '../middleware/auth.js'
import { upload } from '../middleware/upload.js'
import { validate } from '../middleware/validate.js'

const router = Router()

router.use(protect)

router.put('/profile', upload.single('avatar'), userCtrl.updateProfile)
router.put(
  '/change-password',
  [
    body('currentPassword').notEmpty().withMessage('Password saat ini wajib diisi.'),
    body('newPassword').isLength({ min: 8 }).withMessage('Password baru minimal 8 karakter.'),
  ],
  validate,
  userCtrl.changePassword
)

// Addresses
router.get('/addresses', userCtrl.getAddresses)
router.post(
  '/addresses',
  [
    body('recipientName').trim().notEmpty().withMessage('Nama penerima wajib diisi.'),
    body('phone').trim().notEmpty().withMessage('Nomor telepon wajib diisi.'),
    body('street').trim().notEmpty().withMessage('Alamat lengkap wajib diisi.'),
    body('city').trim().notEmpty().withMessage('Kota wajib diisi.'),
    body('province').trim().notEmpty().withMessage('Provinsi wajib diisi.'),
    body('postalCode').trim().notEmpty().withMessage('Kode pos wajib diisi.'),
  ],
  validate,
  userCtrl.createAddress
)
router.put('/addresses/:id', userCtrl.updateAddress)
router.delete('/addresses/:id', userCtrl.deleteAddress)

// Wishlist
router.get('/wishlist', userCtrl.getWishlist)
router.post('/wishlist/toggle', [body('productId').isMongoId().withMessage('ID produk tidak valid.')], validate, userCtrl.toggleWishlist)

// Notifications
router.get('/notifications', userCtrl.getNotifications)
router.put('/notifications/:id/read', userCtrl.markNotificationsRead)

export default router
