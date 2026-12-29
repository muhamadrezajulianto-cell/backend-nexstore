import { Router } from 'express'
import { body } from 'express-validator'
import * as adminCtrl from '../controllers/adminController.js'
import { protect, authorize } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { ROLES } from '../config/constants.js'

const router = Router()

// Public store settings (branding, shipping config)
router.get('/settings/public', adminCtrl.getStoreSettings)

router.use(protect)

// Staff dashboard endpoint
router.get('/staff/dashboard', authorize(ROLES.STAFF, ROLES.ADMIN), adminCtrl.getStaffDashboard)

// Admin-only endpoints
router.use(authorize(ROLES.ADMIN))

router.get('/dashboard', adminCtrl.getDashboardStats)
router.get('/overview/export', adminCtrl.exportOverviewExcel)
router.get('/users', adminCtrl.getUsers)
router.patch('/users/:id/status', adminCtrl.updateUserStatus)
router.delete('/users/:id', adminCtrl.deleteUser)

router.post(
  '/staff',
  [
    body('name').trim().isLength({ min: 2 }).withMessage('Nama minimal 2 karakter.'),
    body('email').isEmail().withMessage('Format email tidak valid.'),
    body('password').isLength({ min: 8 }).withMessage('Password minimal 8 karakter.'),
  ],
  validate,
  adminCtrl.createStaffAccount
)
router.patch('/staff/:id/permissions', adminCtrl.updateStaffPermissions)

router.get('/transactions', adminCtrl.getTransactions)
router.get('/transactions/export', adminCtrl.exportTransactionsExcel)
router.get('/reports/sales', adminCtrl.getSalesReport)
router.get('/reports/sales/export', adminCtrl.exportSalesReportExcel)

router.get('/settings', adminCtrl.getStoreSettings)
router.put('/settings', adminCtrl.updateStoreSettings)

export default router
