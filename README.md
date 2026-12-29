# NEXORA STORE — Modern Full-Stack E-Commerce Marketplace

Website e-commerce full-stack modern yang terinspirasi dari pengalaman berbelanja marketplace besar dengan identitas desain **orange & putih** yang bersih, minimalis, dan profesional.

> **Nama brand mudah diganti**: ubah `VITE_STORE_NAME` di `frontend/.env` dan melalui halaman **Admin → Pengaturan Toko**.

## Teknologi

- **Frontend**: Vue 3, Vite, JavaScript, Tailwind CSS, Pinia, Vue Router, Lucide Vue Next, Chart.js (`vue-chartjs`), Axios
- **Backend**: Node.js, Express.js, MongoDB + Mongoose, JWT Authentication, Bcrypt, Nodemailer (Gmail SMTP OTP), Multer, Helmet, CORS, Express Rate Limit, Express Validator
- **Media Storage**: Cloudinary (otomatis fallback ke folder lokal `/uploads` jika kredensial Cloudinary belum diisi)

## Struktur Proyek

```text
ecommerce/
  backend/
    config/         # Koneksi MongoDB, Cloudinary, konstanta role/status
    controllers/    # Logika API (auth, user, product, category, cart, order, payment, review, banner, admin)
    middleware/     # JWT protect, RBAC authorize, permission check, upload, error handler
    models/         # 12 schema Mongoose (User, Product, Category, Cart, Order, Payment, Review, Address, Wishlist, Notification, Banner, StoreSetting)
    routes/         # Endpoint REST API terstruktur
    scripts/        # bootstrapAdmin.js & seed.js
    services/       # Nodemailer email OTP, Cloudinary upload, notification
    uploads/        # Fallback penyimpanan gambar lokal
    utils/          # AppError, JWT, helper OTP/hash/order number
    server.js
  frontend/
    src/
      assets/       # Tailwind CSS & design tokens
      components/   # Komponen reusable (Navbar, Footer, ProductCard, Skeleton, Toast, EmptyState, ConfirmModal)
      composables/  # Helper format Rupiah, tanggal, status badge
      layouts/      # DefaultLayout & DashboardLayout (Admin/Staff)
      pages/
        auth/       # Login, Register, Verify OTP, Forgot Password, Reset Password
        user/       # Home, Products, Detail, Cart, Checkout, Orders, OrderDetail, Wishlist, Profile, Settings
        admin/      # Overview, Products, Categories, Orders, Transactions, Users, Staff, Reviews, Banners, Reports, Settings
        staff/      # Staff Overview
      router/       # Route & proteksi role/permission
      services/     # Axios API client
      stores/       # Pinia (auth, cart, wishlist, storefront, toast)
```

## Cara Instalasi & Menjalankan

### 1. Persiapan Backend

```bash
cd ecommerce/backend
npm install
cp .env.example .env
```

Lengkapi variabel di `ecommerce/backend/.env`:
- `MONGODB_URI`: URI MongoDB lokal atau MongoDB Atlas.
- `JWT_SECRET`: string acak panjang dan aman.
- `SMTP_USER` & `SMTP_PASS`: akun Gmail dan **App Password** 16 karakter untuk pengiriman OTP 6 digit & reset password.
- `CLOUDINARY_*`: kredensial Cloudinary untuk upload foto produk & banner (opsional saat pengembangan lokal).
- `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`: akun Admin awal untuk bootstrap aman.

Jalankan bootstrap admin dan seed data produk:

```bash
npm run bootstrap-admin
npm run seed
```

Jalankan server backend:

```bash
npm run dev
```

API berjalan di `http://localhost:5000/api`.

### 2. Persiapan Frontend

```bash
cd ecommerce/frontend
npm install
cp .env.example .env
npm run dev
```

Frontend berjalan di `http://localhost:5173` (sudah dilengkapi proxy `/api` dan `/uploads` ke backend port 5000).

## Catatan Keamanan & Fitur Penting

1. **Authentication & OTP Nyata**:
   - Registrasi publik **selalu** menghasilkan role `USER`.
   - Password di-hash menggunakan `bcryptjs` (salt 12).
   - OTP 6 digit dibuat menggunakan `crypto.randomInt`, disimpan dalam bentuk hash SHA-256 (tidak pernah plaintext), berlaku 5 menit, memiliki cooldown kirim ulang, dan batas percobaan verifikasi.
   - Reset password menggunakan token aman yang di-hash di database.
2. **RBAC (Role-Based Access Control)**:
   - Seluruh permission (`USER`, `STAFF`, `ADMIN`) serta izin granular staff (`products:create`, `products:edit`, `products:delete`, `products:stock`, `categories:manage`) diperiksa langsung di backend.
   - Akun `ADMIN` awal dibuat via `npm run bootstrap-admin`, dan akun `STAFF` hanya dapat dibuat/diatur oleh `ADMIN`.
3. **Mode Pembayaran**:
   - Secara default `PAYMENT_MODE=DEMO`. Seluruh pembayaran simulasi diberi label **DEMO** dan tidak dianggap transaksi uang nyata.
   - Endpoint webhook `/api/payments/webhook` telah disiapkan untuk integrasi payment gateway produksi (Midtrans/Xendit).
