import { Router } from 'express'
import { body } from 'express-validator'
import * as prodCtrl from '../controllers/productController.js'
import { protect, optionalAuth, authorize, requirePermission } from '../middleware/auth.js'
import { upload } from '../middleware/upload.js'
import { validate } from '../middleware/validate.js'
import { ROLES, STAFF_PERMISSIONS } from '../config/constants.js'

const router = Router()

router.get('/', optionalAuth, prodCtrl.getProducts)
router.get('/:slugOrId', optionalAuth, prodCtrl.getProductBySlug)

router.post(
  '/',
  protect,
  authorize(ROLES.ADMIN, ROLES.STAFF),
  requirePermission(STAFF_PERMISSIONS.CREATE_PRODUCT),
  upload.array('images', 6),
  [
    body('name').trim().isLength({ min: 3, max: 160 }).withMessage('Nama produk minimal 3 karakter.'),
    body('description').trim().isLength({ min: 5 }).withMessage('Deskripsi produk wajib diisi.'),
    body('price').isFloat({ min: 0 }).withMessage('Harga produk harus angka >= 0.'),
    body('stock').isInt({ min: 0 }).withMessage('Stok produk harus angka >= 0.'),
    body('category').isMongoId().withMessage('Kategori tidak valid.'),
  ],
  validate,
  prodCtrl.createProduct
)

router.put(
  '/:id',
  protect,
  authorize(ROLES.ADMIN, ROLES.STAFF),
  requirePermission(STAFF_PERMISSIONS.EDIT_PRODUCT),
  upload.array('images', 6),
  prodCtrl.updateProduct
)

router.patch(
  '/:id/stock',
  protect,
  authorize(ROLES.ADMIN, ROLES.STAFF),
  requirePermission(STAFF_PERMISSIONS.MANAGE_STOCK),
  prodCtrl.updateStock
)

router.delete(
  '/:id',
  protect,
  authorize(ROLES.ADMIN, ROLES.STAFF),
  requirePermission(STAFF_PERMISSIONS.DELETE_PRODUCT),
  prodCtrl.deleteProduct
)

export default router
