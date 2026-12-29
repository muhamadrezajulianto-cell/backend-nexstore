import { Router } from 'express'
import { handleFonnteWebhook } from '../controllers/whatsappWebhookController.js'

const router = Router()

router.post('/whatsapp', handleFonnteWebhook)

export default router
