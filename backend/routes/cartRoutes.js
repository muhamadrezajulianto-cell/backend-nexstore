import { Router } from 'express'
import { body } from 'express-validator'
import * as cartCtrl from '../controllers/cartController.js'
import { protect } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'

const router = Router()

router.use(protect)

router.get('/', cartCtrl.getCart)
router.post(
  '/items',
  [
    body('productId').isMongoId().withMessage('ID produk tidak valid.'),
    body('quantity').optional().isInt({ min: 1 }).withMessage('Jumlah minimal 1.'),
  ],
  validate,
  cartCtrl.addToCart
)
router.put('/items/:productId', cartCtrl.updateCartItem)
router.delete('/items/:productId', cartCtrl.removeFromCart)
router.delete('/', cartCtrl.clearCart)

export default router
