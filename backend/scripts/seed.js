import dotenv from 'dotenv'
import mongoose from 'mongoose'
import slugify from 'slugify'
import Category from '../models/Category.js'
import Product from '../models/Product.js'
import Banner from '../models/Banner.js'
import StoreSetting from '../models/StoreSetting.js'

dotenv.config()

const seedCategories = [
  { name: 'Elektronik', icon: 'Smartphone', description: 'Gadget, smartphone, audio, dan aksesori teknologi terbaru.', order: 1 },
  { name: 'Fashion Pria', icon: 'Shirt', description: 'Kemeja, jaket, celana, dan gaya kasual pria masa kini.', order: 2 },
  { name: 'Fashion Wanita', icon: 'Sparkles', description: 'Dress, blus, tas, dan outfit wanita stylish.', order: 3 },
  { name: 'Sepatu & Sneakers', icon: 'Footprints', description: 'Sneakers, sepatu olahraga, dan alas kaki harian.', order: 4 },
  { name: 'Rumah & Gaya Hidup', icon: 'Home', description: 'Peralatan rumah tangga modern dan dekorasi estetik.', order: 5 },
  { name: 'Kesehatan & Kecantikan', icon: 'Heart', description: 'Skincare, perawatan tubuh, dan suplemen harian.', order: 6 },
  { name: 'Komputer & Laptop', icon: 'Laptop', description: 'Laptop, monitor, keyboard mekanikal, dan periferal.', order: 7 },
  { name: 'Olahraga & Outdoor', icon: 'Dumbbell', description: 'Perlengkapan fitness, lari, dan aktivitas luar ruang.', order: 8 },
]

const seedProducts = [
  {
    name: 'Headphone Wireless ANC Pro Studio X1',
    categoryName: 'Elektronik',
    price: 1299000,
    discountPrice: 899000,
    stock: 42,
    soldCount: 0,
    rating: 0,
    reviewCount: 0,
    isFeatured: true,
    description: 'Headphone over-ear dengan Active Noise Cancellation hingga 40dB, baterai tahan 50 jam, driver 40mm Hi-Res Audio, dan bantalan memory foam super nyaman untuk kerja maupun perjalanan jauh.',
    tags: ['headphone', 'wireless', 'anc', 'audio'],
    images: [{ url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80', alt: 'Headphone Wireless ANC Pro' }],
  },
  {
    name: 'Smartwatch Series 7 AMOLED Titanium',
    categoryName: 'Elektronik',
    price: 1850000,
    discountPrice: 1399000,
    stock: 28,
    soldCount: 0,
    rating: 0,
    reviewCount: 0,
    isFeatured: true,
    description: 'Smartwatch premium dengan layar AMOLED 1.9 inci selalu aktif, GPS dual-band, pemantauan detak jantung & SpO2 24/7, serta ketahanan air 5ATM.',
    tags: ['smartwatch', 'amoled', 'wearable'],
    images: [{ url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80', alt: 'Smartwatch AMOLED' }],
  },
  {
    name: 'Mechanical Keyboard 75% Gasket Hot-Swap RGB',
    categoryName: 'Komputer & Laptop',
    price: 950000,
    discountPrice: 749000,
    stock: 35,
    soldCount: 0,
    rating: 0,
    reviewCount: 0,
    isFeatured: true,
    description: 'Keyboard mekanikal compact 75% dengan struktur gasket-mount, tri-mode connectivity (Bluetooth 5.1, 2.4GHz, USB-C), switch linear pre-lubed, dan keycaps PBT double-shot.',
    tags: ['keyboard', 'mechanical', 'gaming', 'setup'],
    images: [{ url: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=900&q=80', alt: 'Mechanical Keyboard' }],
  },
  {
    name: 'Sneakers Running AeroStride Orange Edition',
    categoryName: 'Sepatu & Sneakers',
    price: 899000,
    discountPrice: 629000,
    stock: 54,
    soldCount: 0,
    rating: 0,
    reviewCount: 0,
    isFeatured: true,
    description: 'Sepatu lari ringan dengan midsole EVA responsif, upper knit breathable, dan outsole karet anti-slip untuk kenyamanan maksimal di setiap langkah.',
    tags: ['sneakers', 'sepatu', 'running', 'olahraga'],
    images: [{ url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80', alt: 'Sneakers Running' }],
  },
  {
    name: 'Jaket Bomber Minimalis Water-Repellent',
    categoryName: 'Fashion Pria',
    price: 499000,
    discountPrice: 349000,
    stock: 60,
    soldCount: 0,
    rating: 0,
    reviewCount: 0,
    isFeatured: false,
    description: 'Jaket bomber berbahan parasut taslan premium tahan percikan air, furing lembut, potongan regular fit modern cocok untuk cuaca tropis maupun berkendara.',
    tags: ['jaket', 'pria', 'fashion', 'outerwear'],
    images: [{ url: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=900&q=80', alt: 'Jaket Bomber Pria' }],
  },
  {
    name: 'Tas Tote Kulit Sintetis Premium Urban',
    categoryName: 'Fashion Wanita',
    price: 425000,
    discountPrice: 299000,
    stock: 48,
    soldCount: 0,
    rating: 0,
    reviewCount: 0,
    isFeatured: true,
    description: 'Tas tote elegan berkapasitas besar (muat laptop 14 inci) dengan material kulit sintetis tahan gores, kompartemen resleting rapi, dan jahitan presisi.',
    tags: ['tas', 'wanita', 'tote', 'fashion'],
    images: [{ url: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=900&q=80', alt: 'Tas Tote Wanita' }],
  },
  {
    name: 'Lampu Meja LED Arsitek Dimmable Modern',
    categoryName: 'Rumah & Gaya Hidup',
    price: 389000,
    discountPrice: 269000,
    stock: 70,
    soldCount: 0,
    rating: 0,
    reviewCount: 0,
    isFeatured: false,
    description: 'Lampu meja minimalis dengan 3 mode temperatur warna (warm, natural, cool), pengaturan kecerahan sentuh, dan lengan fleksibel hemat energi.',
    tags: ['lampu', 'meja', 'rumah', 'minimalis'],
    images: [{ url: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=80', alt: 'Lampu Meja LED' }],
  },
  {
    name: 'Serum Vitamin C Glow Barrier 30ml',
    categoryName: 'Kesehatan & Kecantikan',
    price: 185000,
    discountPrice: 129000,
    stock: 120,
    soldCount: 0,
    rating: 0,
    reviewCount: 0,
    isFeatured: true,
    description: 'Serum pencerah wajah dengan 10% Ethyl Ascorbic Acid, Niacinamide, dan Hyaluronic Acid untuk kulit tampak lebih cerah, lembap, dan sehat alami.',
    tags: ['serum', 'skincare', 'kecantikan', 'vitamin c'],
    images: [{ url: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=900&q=80', alt: 'Serum Vitamin C' }],
  },
  {
    name: 'Kamera Mirrorless Compact 24MP 4K Kit',
    categoryName: 'Elektronik',
    price: 8999000,
    discountPrice: 7899000,
    stock: 12,
    soldCount: 0,
    rating: 0,
    reviewCount: 0,
    isFeatured: false,
    description: 'Kamera mirrorless ringan untuk konten kreator dengan sensor APS-C 24MP, perekaman video 4K60fps, layar lipat sentuh, dan autofokus mata cepat.',
    tags: ['kamera', 'mirrorless', 'fotografi'],
    images: [{ url: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=900&q=80', alt: 'Kamera Mirrorless' }],
  },
  {
    name: 'Tumbler Insulated Stainless 750ml Matte',
    categoryName: 'Olahraga & Outdoor',
    price: 219000,
    discountPrice: 159000,
    stock: 95,
    soldCount: 0,
    rating: 0,
    reviewCount: 0,
    isFeatured: false,
    description: 'Botol minum vacuum insulated food-grade stainless steel 304 yang mampu menjaga air dingin hingga 24 jam dan panas hingga 12 jam.',
    tags: ['tumbler', 'botol', 'outdoor', 'olahraga'],
    images: [{ url: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=900&q=80', alt: 'Tumbler Stainless' }],
  },
  {
    name: 'Stand Laptop Aluminium Ergonomis Foldable',
    categoryName: 'Komputer & Laptop',
    price: 249000,
    discountPrice: 179000,
    stock: 80,
    soldCount: 0,
    rating: 0,
    reviewCount: 0,
    isFeatured: false,
    description: 'Penyangga laptop aluminium kokoh dengan 6 tingkat kemiringan ergonomis, bantalan silikon anti-selip, dan desain terbuka untuk sirkulasi udara optimal.',
    tags: ['laptop', 'stand', 'ergonomis', 'aksesori'],
    images: [{ url: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=900&q=80', alt: 'Stand Laptop' }],
  },
  {
    name: 'Kursi Kerja Minimalis Cushion Breathable',
    categoryName: 'Rumah & Gaya Hidup',
    price: 1599000,
    discountPrice: 1249000,
    stock: 18,
    soldCount: 0,
    rating: 0,
    reviewCount: 0,
    isFeatured: false,
    description: 'Kursi kerja estetik dengan sandaran ergonomis, busa density tinggi, dan rangka kokoh untuk kenyamanan bekerja dari rumah seharian.',
    tags: ['kursi', 'furniture', 'wfh', 'rumah'],
    images: [{ url: 'https://images.unsplash.com/photo-1580480055273-228ff5388ef8?auto=format&fit=crop&w=900&q=80', alt: 'Kursi Kerja' }],
  },
]

const seedBanners = [
  {
    title: 'Upgrade Gaya Hidup Modern Anda',
    subtitle: 'Diskon spesial hingga 45% untuk produk pilihan elektronik, fashion, dan perlengkapan rumah.',
    badgeText: 'PROMO SPESIAL',
    ctaText: 'Belanja Sekarang',
    ctaLink: '/products?discounted=true',
    image: { url: 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&w=1400&q=80' },
    position: 'HERO',
    order: 1,
    isActive: true,
  },
  {
    title: 'Koleksi Gadget & Setup Produktif',
    subtitle: 'Temukan headphone ANC, smartwatch AMOLED, hingga keyboard mekanikal dengan garansi resmi.',
    badgeText: 'TERLARIS MINGGU INI',
    ctaText: 'Lihat Elektronik',
    ctaLink: '/category/elektronik',
    image: { url: 'https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=1400&q=80' },
    position: 'HERO',
    order: 2,
    isActive: true,
  },
]

const runSeed = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/nexora_store'
  await mongoose.connect(uri)
  console.log('[Seed] Connected to MongoDB')

  const catMap = {}
  for (const c of seedCategories) {
    const slug = slugify(c.name, { lower: true, strict: true })
    const doc = await Category.findOneAndUpdate(
      { slug },
      { ...c, slug, isActive: true },
      { upsert: true, new: true }
    )
    catMap[c.name] = doc._id
  }
  console.log(`[Seed] Upserted ${seedCategories.length} categories`)

  for (const p of seedProducts) {
    const { categoryName, ...rest } = p
    const slug = slugify(p.name, { lower: true, strict: true })
    await Product.findOneAndUpdate(
      { slug },
      {
        ...rest,
        slug,
        category: catMap[categoryName],
        isActive: true,
      },
      { upsert: true, new: true }
    )
  }
  console.log(`[Seed] Upserted ${seedProducts.length} products`)

  const existingBanners = await Banner.countDocuments()
  if (existingBanners === 0) {
    await Banner.insertMany(seedBanners)
    console.log(`[Seed] Inserted ${seedBanners.length} banners`)
  }

  await StoreSetting.findOneAndUpdate(
    { key: 'default' },
    { key: 'default' },
    { upsert: true, new: true }
  )

  await mongoose.disconnect()
  console.log('[Seed] Completed successfully.')
}

runSeed().catch((err) => {
  console.error('[Seed] Error:', err.message)
  process.exit(1)
})
