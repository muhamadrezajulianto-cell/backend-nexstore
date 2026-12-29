import { Router } from 'express'
import { body } from 'express-validator'
import * as catCtrl from '../controllers/categoryController.js'
import { protect, authorize, requirePermission } from '../middleware/auth.js'
import { upload } from '../middleware/upload.js'
import { validate } from '../middleware/validate.js'
import { ROLES, STAFF_PERMISSIONS } from '../config/constants.js'

const router = Router()

router.get('/', catCtrl.getCategories)
router.get('/:slug', catCtrl.getCategoryBySlug)

router.post(
  '/',
  protect,
  authorize(ROLES.ADMIN, ROLES.STAFF),
  requirePermission(STAFF_PERMISSIONS.MANAGE_CATEGORIES),
  upload.single('image'),
  [body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Nama kategori minimal 2 karakter.')],
  validate,
  catCtrl.createCategory
)

router.put(
  '/:id',
  protect,
  authorize(ROLES.ADMIN, ROLES.STAFF),
  requirePermission(STAFF_PERMISSIONS.MANAGE_CATEGORIES),
  upload.single('image'),
  catCtrl.updateCategory
)

router.delete(
  '/:id',
  protect,
  authorize(ROLES.ADMIN, ROLES.STAFF),
  requirePermission(STAFF_PERMISSIONS.MANAGE_CATEGORIES),
  catCtrl.deleteCategory
)

export default router
