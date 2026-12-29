import { Router } from 'express'
import { body } from 'express-validator'
import * as bannerCtrl from '../controllers/bannerController.js'
import { protect, authorize } from '../middleware/auth.js'
import { upload } from '../middleware/upload.js'
import { validate } from '../middleware/validate.js'
import { ROLES } from '../config/constants.js'

const router = Router()

router.get('/', bannerCtrl.getBanners)

router.use(protect, authorize(ROLES.ADMIN))

router.post(
  '/',
  upload.single('image'),
  [body('title').trim().notEmpty().withMessage('Judul banner wajib diisi.')],
  validate,
  bannerCtrl.createBanner
)
router.put('/:id', upload.single('image'), bannerCtrl.updateBanner)
router.delete('/:id', bannerCtrl.deleteBanner)

export default router
