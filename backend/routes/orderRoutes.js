import { Router } from 'express'
import { body } from 'express-validator'
import * as orderCtrl from '../controllers/orderController.js'
import { protect, authorize } from '../middleware/auth.js'
import { upload } from '../middleware/upload.js'
import { validate } from '../middleware/validate.js'
import { ROLES } from '../config/constants.js'

const router = Router()

// Public order tracking endpoint (privacy-safe)
router.get('/track/:orderNumber', orderCtrl.trackOrderByNumber)

router.use(protect)

router.post(
  '/',
  [
    body('addressId').isMongoId().withMessage('Pilih alamat pengiriman terlebih dahulu.'),
    body('paymentMethod').isIn(['BANK_TRANSFER', 'QRIS', 'COD']).withMessage('Metode pembayaran tidak valid.'),
  ],
  validate,
  orderCtrl.createOrder
)

router.get('/my', orderCtrl.getMyOrders)
router.get('/admin/all', authorize(ROLES.ADMIN), orderCtrl.getAllOrders)
router.get('/admin/export', authorize(ROLES.ADMIN), orderCtrl.exportOrdersExcel)
router.get('/:id', orderCtrl.getOrderById)
router.post('/:id/cancel', orderCtrl.cancelOrder)
router.post('/:id/complete', orderCtrl.confirmOrderReceived)
router.patch('/:id/status', authorize(ROLES.ADMIN), orderCtrl.updateOrderStatus)
router.post('/:id/proof', authorize(ROLES.ADMIN), upload.single('image'), orderCtrl.uploadDeliveryProof)

export default router
