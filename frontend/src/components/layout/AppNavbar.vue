<template>
  <header class="sticky top-0 z-50 bg-white border-b border-slate-200/80 shadow-navbar">
    <!-- Top utility bar -->
    <div class="bg-brand-600 text-white text-[11px] hidden sm:block">
      <div class="container-app h-7 flex items-center justify-between">
        <div class="flex items-center gap-4">
          <span class="font-medium">Gratis ongkir untuk belanja min. {{ formatRupiah(storefront.settings.freeShippingThreshold) }}</span>
          <span class="text-brand-200">|</span>
          <router-link to="/products?discounted=true" class="hover:underline">Promo Spesial Hari Ini</router-link>
        </div>
        <div class="flex items-center gap-4">
          <router-link to="/track" class="font-semibold hover:underline flex items-center gap-1">
            <Truck class="w-3 h-3" /> Lacak Pesanan
          </router-link>
          <router-link v-if="authStore.isAdmin" to="/admin" class="font-semibold hover:underline flex items-center gap-1">
            <LayoutDashboard class="w-3 h-3" /> Dashboard Admin
          </router-link>
          <router-link v-if="authStore.isStaff" to="/staff" class="font-semibold hover:underline flex items-center gap-1">
            <LayoutDashboard class="w-3 h-3" /> Dashboard Staff
          </router-link>
          <span class="text-brand-100">{{ storefront.settings.contactEmail }}</span>
        </div>
      </div>
    </div>

    <!-- Main navbar -->
    <div class="container-app h-16 flex items-center gap-3 sm:gap-6">
      <!-- Brand -->
      <router-link to="/" class="flex items-center gap-2.5 shrink-0">
        <div class="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-brand-600 flex items-center justify-center text-white shadow-sm">
          <ShoppingBag class="w-5 h-5" />
        </div>
        <div class="hidden sm:block leading-none">
          <span class="block text-base font-extrabold tracking-tight text-slate-900">
            {{ brandParts.first }}<span class="text-brand-500">{{ brandParts.rest }}</span>
          </span>
          <span class="block text-[10px] font-medium text-slate-400 tracking-wider uppercase">Marketplace</span>
        </div>
      </router-link>

      <!-- Wide search bar -->
      <form @submit.prevent="submitSearch" class="flex-1 max-w-2xl relative">
        <input
          v-model="searchQuery"
          type="search"
          placeholder="Cari produk, kategori, atau merek favorit..."
          class="w-full h-10 sm:h-11 rounded-xl border border-slate-200 bg-slate-50 pl-4 pr-12 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/15 transition-all"
        />
        <button
          type="submit"
          class="absolute right-1.5 top-1/2 -translate-y-1/2 h-8 w-9 rounded-lg bg-brand-500 hover:bg-brand-600 text-white flex items-center justify-center transition-colors"
          aria-label="Cari produk"
        >
          <Search class="w-4 h-4" />
        </button>
      </form>

      <!-- Actions -->
      <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <router-link
          to="/wishlist"
          class="relative w-10 h-10 rounded-xl hover:bg-slate-100 flex items-center justify-center text-slate-600 hover:text-brand-600 transition-colors"
          title="Wishlist"
        >
          <Heart class="w-5 h-5" />
          <span
            v-if="authStore.isAuthenticated && wishlistStore.products.length > 0"
            class="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500"
          ></span>
        </router-link>

        <router-link
          to="/cart"
          class="relative w-10 h-10 rounded-xl hover:bg-slate-100 flex items-center justify-center text-slate-600 hover:text-brand-600 transition-colors"
          title="Keranjang Belanja"
        >
          <ShoppingCart class="w-5 h-5" />
          <span
            v-if="authStore.isAuthenticated && cartStore.count > 0"
            class="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-brand-500 text-white text-[10px] font-bold flex items-center justify-center border-2 border-white"
          >
            {{ cartStore.count > 99 ? '99+' : cartStore.count }}
          </span>
        </router-link>

        <div class="w-px h-6 bg-slate-200 mx-1 hidden sm:block"></div>

        <!-- Authenticated Dropdown -->
        <div v-if="authStore.isAuthenticated" class="relative" ref="menuRef">
          <button
            @click="menuOpen = !menuOpen"
            class="flex items-center gap-2 rounded-xl hover:bg-slate-100 px-2 py-1.5 transition-colors"
          >
            <div class="w-8 h-8 rounded-lg bg-brand-100 text-brand-700 font-bold text-xs flex items-center justify-center overflow-hidden">
              <img v-if="authStore.user?.avatar?.url" :src="authStore.user.avatar.url" class="w-full h-full object-cover" />
              <span v-else>{{ initials }}</span>
            </div>
            <span class="hidden md:block text-sm font-semibold text-slate-800 max-w-[110px] truncate">
              {{ authStore.user?.name }}
            </span>
            <ChevronDown class="w-4 h-4 text-slate-400 hidden md:block" />
          </button>

          <transition
            enter-active-class="transition duration-150 ease-out"
            enter-from-class="opacity-0 translate-y-1 scale-95"
            enter-to-class="opacity-100 translate-y-0 scale-100"
            leave-active-class="transition duration-100 ease-in"
            leave-from-class="opacity-100 scale-100"
            leave-to-class="opacity-0 scale-95"
          >
            <div
              v-if="menuOpen"
              @click="menuOpen = false"
              class="absolute right-0 mt-2 w-56 rounded-2xl bg-white border border-slate-200 shadow-xl py-2 z-50"
            >
              <div class="px-4 py-2 border-b border-slate-100 mb-1">
                <p class="text-sm font-bold text-slate-900 truncate">{{ authStore.user?.name }}</p>
                <p class="text-xs text-slate-500 truncate">{{ authStore.user?.email }}</p>
                <span class="inline-block mt-1.5 px-2 py-0.5 rounded-md bg-brand-50 text-brand-700 text-[10px] font-bold">
                  {{ authStore.user?.role }}
                </span>
              </div>

              <router-link v-if="authStore.isAdmin" to="/admin" class="menu-item text-brand-600 font-semibold">
                <LayoutDashboard class="w-4 h-4" /> Admin Dashboard
              </router-link>
              <router-link v-if="authStore.isStaff" to="/staff" class="menu-item text-brand-600 font-semibold">
                <LayoutDashboard class="w-4 h-4" /> Staff Dashboard
              </router-link>

              <router-link to="/orders" class="menu-item">
                <Package class="w-4 h-4" /> Pesanan Saya
              </router-link>
              <router-link to="/track" class="menu-item">
                <Truck class="w-4 h-4" /> Lacak Pesanan
              </router-link>
              <router-link to="/wishlist" class="menu-item">
                <Heart class="w-4 h-4" /> Wishlist
              </router-link>
              <router-link to="/profile" class="menu-item">
                <User class="w-4 h-4" /> Profil Saya
              </router-link>
              <router-link to="/settings" class="menu-item">
                <Settings class="w-4 h-4" /> Pengaturan Akun
              </router-link>

              <div class="border-t border-slate-100 mt-1 pt-1">
                <button @click="handleLogout" class="menu-item w-full text-rose-600 hover:bg-rose-50">
                  <LogOut class="w-4 h-4" /> Keluar
                </button>
              </div>
            </div>
          </transition>
        </div>

        <!-- Guest Buttons -->
        <div v-else class="flex items-center gap-2">
          <router-link to="/login" class="btn-secondary !py-2 !px-3.5 text-xs sm:text-sm hidden sm:inline-flex">
            Masuk
          </router-link>
          <router-link to="/register" class="btn-primary !py-2 !px-3.5 text-xs sm:text-sm">
            Daftar
          </router-link>
        </div>
      </div>
    </div>

    <!-- Compact category strip -->
    <div class="border-t border-slate-100 bg-white hidden md:block">
      <div class="container-app h-10 flex items-center gap-5 overflow-x-auto text-xs font-medium text-slate-600">
        <router-link to="/products" class="shrink-0 hover:text-brand-600 transition-colors" active-class="text-brand-600 font-bold">
          Semua Produk
        </router-link>
        <router-link
          v-for="cat in storefront.categories.slice(0, 8)"
          :key="cat._id"
          :to="`/category/${cat.slug}`"
          class="shrink-0 hover:text-brand-600 transition-colors"
          active-class="text-brand-600 font-bold"
        >
          {{ cat.name }}
        </router-link>
      </div>
    </div>
  </header>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import {
  ShoppingBag,
  Search,
  Heart,
  ShoppingCart,
  ChevronDown,
  LayoutDashboard,
  Package,
  Truck,
  User,
  Settings,
  LogOut,
} from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'
import { useCartStore } from '@/stores/cart'
import { useWishlistStore } from '@/stores/wishlist'
import { useStorefrontStore } from '@/stores/store'
import { useToastStore } from '@/stores/toast'
import { formatRupiah } from '@/composables/useFormat'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const cartStore = useCartStore()
const wishlistStore = useWishlistStore()
const storefront = useStorefrontStore()
const toast = useToastStore()

const searchQuery = ref(route.query.q || '')
const menuOpen = ref(false)
const menuRef = ref(null)

watch(() => route.query.q, (val) => {
  if (val !== undefined) searchQuery.value = val
})

const brandParts = computed(() => {
  const full = storefront.settings.storeName || 'NEXORA STORE'
  const idx = full.indexOf(' ')
  if (idx === -1) return { first: full, rest: '' }
  return { first: full.slice(0, idx), rest: full.slice(idx) }
})

const initials = computed(() => {
  const name = authStore.user?.name || 'U'
  return name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()
})

const submitSearch = () => {
  const q = searchQuery.value.trim()
  if (q) {
    router.push({ name: 'search', query: { q } })
  } else {
    router.push({ name: 'products' })
  }
}

const handleLogout = async () => {
  await authStore.logout()
  cartStore.resetLocal()
  wishlistStore.resetLocal()
  toast.success('Anda telah keluar.')
  router.push('/')
}

const onClickOutside = (e) => {
  if (menuRef.value && !menuRef.value.contains(e.target)) {
    menuOpen.value = false
  }
}

onMounted(() => document.addEventListener('click', onClickOutside))
onBeforeUnmount(() => document.removeEventListener('click', onClickOutside))
</script>

<style scoped>
.menu-item {
  @apply flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors;
}
</style>
