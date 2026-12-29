import { Router } from 'express'
import { body } from 'express-validator'
import * as revCtrl from '../controllers/reviewController.js'
import { protect, authorize } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { ROLES } from '../config/constants.js'

const router = Router()

router.get('/product/:productId', revCtrl.getProductReviews)

router.use(protect)

router.get('/order/:orderId', revCtrl.getOrderReviews)

router.post(
  '/',
  [
    body('productId').isMongoId().withMessage('ID produk tidak valid.'),
    body('orderId').isMongoId().withMessage('ID pesanan wajib disertakan.'),
    body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating harus antara 1 sampai 5.'),
    body('comment').trim().isLength({ min: 3, max: 1000 }).withMessage('Ulasan minimal 3 karakter.'),
  ],
  validate,
  revCtrl.createReview
)

router.get('/admin/all', authorize(ROLES.ADMIN), revCtrl.getAllReviews)
router.patch('/:id/visibility', authorize(ROLES.ADMIN), revCtrl.toggleReviewVisibility)
router.delete('/:id', authorize(ROLES.ADMIN), revCtrl.deleteReview)

export default router
