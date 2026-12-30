import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

import DefaultLayout from '@/layouts/DefaultLayout.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'

const routes = [
  {
    path: '/',
    component: DefaultLayout,
    children: [
      { path: '', name: 'home', component: () => import('@/pages/user/HomePage.vue'), meta: { title: 'Beranda' } },
      { path: 'products', name: 'products', component: () => import('@/pages/user/ProductsPage.vue'), meta: { title: 'Semua Produk' } },
      { path: 'products/:slug', name: 'product-detail', component: () => import('@/pages/user/ProductDetailPage.vue'), meta: { title: 'Detail Produk' } },
      { path: 'search', name: 'search', component: () => import('@/pages/user/ProductsPage.vue'), meta: { title: 'Pencarian Produk', isSearch: true } },
      { path: 'category/:slug', name: 'category', component: () => import('@/pages/user/ProductsPage.vue'), meta: { title: 'Kategori Produk', isCategory: true } },
      { path: 'cart', name: 'cart', component: () => import('@/pages/user/CartPage.vue'), meta: { title: 'Keranjang Belanja', requiresAuth: true } },
      { path: 'checkout', name: 'checkout', component: () => import('@/pages/user/CheckoutPage.vue'), meta: { title: 'Checkout', requiresAuth: true } },
      { path: 'orders', name: 'orders', component: () => import('@/pages/user/OrdersPage.vue'), meta: { title: 'Riwayat Pesanan', requiresAuth: true } },
      { path: 'orders/:id', name: 'order-detail', component: () => import('@/pages/user/OrderDetailPage.vue'), meta: { title: 'Detail Pesanan', requiresAuth: true } },
      { path: 'track', name: 'track-order', component: () => import('@/pages/user/TrackOrderPage.vue'), meta: { title: 'Lacak Pesanan' } },
      { path: 'track/:orderNumber', name: 'track-order-code', component: () => import('@/pages/user/TrackOrderPage.vue'), meta: { title: 'Lacak Pesanan' } },
      { path: 'wishlist', name: 'wishlist', component: () => import('@/pages/user/WishlistPage.vue'), meta: { title: 'Wishlist Saya', requiresAuth: true } },
      { path: 'profile', name: 'profile', component: () => import('@/pages/user/ProfilePage.vue'), meta: { title: 'Profil Pengguna', requiresAuth: true } },
      { path: 'settings', name: 'settings', component: () => import('@/pages/user/SettingsPage.vue'), meta: { title: 'Pengaturan Akun', requiresAuth: true } },
    ],
  },

  // Auth pages
  { path: '/login', name: 'login', component: () => import('@/pages/auth/LoginPage.vue'), meta: { title: 'Masuk', guestOnly: true } },
  { path: '/register', name: 'register', component: () => import('@/pages/auth/RegisterPage.vue'), meta: { title: 'Daftar', guestOnly: true } },
  { path: '/verify-otp', name: 'verify-otp', component: () => import('@/pages/auth/VerifyOtpPage.vue'), meta: { title: 'Verifikasi OTP' } },
  { path: '/forgot-password', name: 'forgot-password', component: () => import('@/pages/auth/ForgotPasswordPage.vue'), meta: { title: 'Lupa Password' } },
  { path: '/reset-password', name: 'reset-password', component: () => import('@/pages/auth/ResetPasswordPage.vue'), meta: { title: 'Reset Password' } },

  // Admin Dashboard
  {
    path: '/admin',
    component: DashboardLayout,
    props: { mode: 'admin' },
    meta: { requiresAuth: true, roles: ['ADMIN'] },
    children: [
      { path: '', name: 'admin-overview', component: () => import('@/pages/admin/AdminOverviewPage.vue'), meta: { title: 'Overview Dashboard' } },
      { path: 'products', name: 'admin-products', component: () => import('@/pages/admin/AdminProductsPage.vue'), meta: { title: 'Manajemen Produk' } },
      { path: 'categories', name: 'admin-categories', component: () => import('@/pages/admin/AdminCategoriesPage.vue'), meta: { title: 'Manajemen Kategori' } },
      { path: 'orders', name: 'admin-orders', component: () => import('@/pages/admin/AdminOrdersPage.vue'), meta: { title: 'Manajemen Pesanan' } },
      { path: 'transactions', name: 'admin-transactions', component: () => import('@/pages/admin/AdminTransactionsPage.vue'), meta: { title: 'Transaksi & Pembayaran' } },
      { path: 'users', name: 'admin-users', component: () => import('@/pages/admin/AdminUsersPage.vue'), meta: { title: 'Manajemen Pengguna' } },
      { path: 'staff', name: 'admin-staff', component: () => import('@/pages/admin/AdminStaffPage.vue'), meta: { title: 'Manajemen Staff' } },
      { path: 'reviews', name: 'admin-reviews', component: () => import('@/pages/admin/AdminReviewsPage.vue'), meta: { title: 'Moderasi Ulasan' } },
      { path: 'banners', name: 'admin-banners', component: () => import('@/pages/admin/AdminBannersPage.vue'), meta: { title: 'Manajemen Banner' } },
      { path: 'reports', name: 'admin-reports', component: () => import('@/pages/admin/AdminReportsPage.vue'), meta: { title: 'Laporan Penjualan' } },
      { path: 'settings', name: 'admin-settings', component: () => import('@/pages/admin/AdminSettingsPage.vue'), meta: { title: 'Pengaturan Toko' } },
    ],
  },

  // Staff Dashboard
  {
    path: '/staff',
    component: DashboardLayout,
    props: { mode: 'staff' },
    meta: { requiresAuth: true, roles: ['STAFF', 'ADMIN'] },
    children: [
      { path: '', name: 'staff-overview', component: () => import('@/pages/staff/StaffOverviewPage.vue'), meta: { title: 'Dashboard Staff' } },
      { path: 'products', name: 'staff-products', component: () => import('@/pages/admin/AdminProductsPage.vue'), props: { staffMode: true }, meta: { title: 'Kelola Produk' } },
      { path: 'categories', name: 'staff-categories', component: () => import('@/pages/admin/AdminCategoriesPage.vue'), props: { staffMode: true }, meta: { title: 'Kategori Produk' } },
    ],
  },

  // Fallback
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
})

router.beforeEach(async (to, from, next) => {
  const authStore = useAuthStore()
  if (!authStore.initialized) {
    await authStore.fetchMe()
  }

  document.title = to.meta.title
    ? `${to.meta.title} — NEXORA STORE`
    : 'NEXORA STORE'

  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    return next({ name: 'login', query: { redirect: to.fullPath } })
  }

  if (to.meta.roles && !to.meta.roles.includes(authStore.user?.role)) {
    if (authStore.user?.role === 'STAFF') return next('/staff')
    return next('/')
  }

  if (to.meta.guestOnly && authStore.isAuthenticated) {
    if (authStore.isAdmin) return next('/admin')
    if (authStore.isStaff) return next('/staff')
    return next('/')
  }

  next()
})

export default router
