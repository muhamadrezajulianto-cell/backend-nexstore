import { Router } from 'express'
import * as payCtrl from '../controllers/paymentController.js'
import { protect, authorize } from '../middleware/auth.js'
import { ROLES } from '../config/constants.js'

const router = Router()

// Future real payment gateway webhook (no JWT auth; verified by signature)
router.post('/webhook', payCtrl.paymentWebhook)

router.use(protect)

router.get('/order/:orderId', payCtrl.getPaymentByOrder)
router.post('/order/:orderId/demo-confirm', payCtrl.simulateDemoPayment)
router.patch('/:id/status', authorize(ROLES.ADMIN), payCtrl.adminUpdatePaymentStatus)

export default router
