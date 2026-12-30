<template>
  <footer class="bg-white border-t border-slate-200 mt-16">
    <div class="container-app py-12">
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div>
          <div class="flex items-center gap-2.5 mb-3">
            <div class="w-9 h-9 rounded-xl bg-brand-500 flex items-center justify-center text-white">
              <ShoppingBag class="w-5 h-5" />
            </div>
            <span class="text-lg font-extrabold text-slate-900">{{ storefront.settings.storeName }}</span>
          </div>
          <p class="text-sm text-slate-500 leading-relaxed">
            {{ storefront.settings.tagline }}. Platform marketplace modern dengan jaminan kualitas, keamanan transaksi, dan layanan cepat.
          </p>
        </div>

        <div>
          <h4 class="text-sm font-bold text-slate-900 mb-3">Jelajahi</h4>
          <ul class="space-y-2 text-sm text-slate-500">
            <li><router-link to="/products" class="hover:text-brand-600">Semua Produk</router-link></li>
            <li><router-link to="/products?sort=bestseller" class="hover:text-brand-600">Produk Terlaris</router-link></li>
            <li><router-link to="/products?discounted=true" class="hover:text-brand-600">Promo Diskon</router-link></li>
            <li><router-link to="/products?sort=newest" class="hover:text-brand-600">Produk Terbaru</router-link></li>
          </ul>
        </div>

        <div>
          <h4 class="text-sm font-bold text-slate-900 mb-3">Akun & Bantuan</h4>
          <ul class="space-y-2 text-sm text-slate-500">
            <li><router-link to="/orders" class="hover:text-brand-600">Riwayat Pesanan</router-link></li>
            <li><router-link to="/track" class="hover:text-brand-600">Lacak Pesanan</router-link></li>
            <li><router-link to="/wishlist" class="hover:text-brand-600">Wishlist Saya</router-link></li>
            <li><router-link to="/profile" class="hover:text-brand-600">Profil Pengguna</router-link></li>
            <li><router-link to="/settings" class="hover:text-brand-600">Pengaturan Akun</router-link></li>
          </ul>
        </div>

        <div>
          <h4 class="text-sm font-bold text-slate-900 mb-3">Hubungi Kami</h4>
          <ul class="space-y-2.5 text-sm text-slate-500">
            <li class="flex items-start gap-2">
              <Mail class="w-4 h-4 text-brand-500 shrink-0 mt-0.5" />
              <span>{{ storefront.settings.contactEmail }}</span>
            </li>
            <li class="flex items-start gap-2">
              <Phone class="w-4 h-4 text-brand-500 shrink-0 mt-0.5" />
              <span>{{ storefront.settings.contactPhone }}</span>
            </li>
            <li class="flex items-start gap-2">
              <MapPin class="w-4 h-4 text-brand-500 shrink-0 mt-0.5" />
              <span>{{ storefront.settings.address }}</span>
            </li>
          </ul>
        </div>
      </div>

      <div class="mt-10 pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
        <p>© {{ new Date().getFullYear() }} {{ storefront.settings.storeName }}. Seluruh hak cipta dilindungi.</p>
        <div class="flex items-center gap-3">
          <span class="px-2.5 py-1 rounded-md bg-slate-100 text-slate-600 font-medium">Transfer Bank</span>
          <span class="px-2.5 py-1 rounded-md bg-slate-100 text-slate-600 font-medium">QRIS</span>
        </div>
      </div>
    </div>
  </footer>
</template>

<script setup>
import { ShoppingBag, Mail, Phone, MapPin } from 'lucide-vue-next'
import { useStorefrontStore } from '@/stores/store'

const storefront = useStorefrontStore()
</script>
