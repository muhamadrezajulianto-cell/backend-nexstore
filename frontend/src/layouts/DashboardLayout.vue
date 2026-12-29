<template>
  <div class="min-h-screen bg-[#f4f5f7] flex">
    <!-- Mobile backdrop -->
    <div
      v-if="sidebarOpen"
      @click="sidebarOpen = false"
      class="fixed inset-0 bg-slate-900/40 z-40 lg:hidden"
    ></div>

    <!-- Sidebar -->
    <aside
      class="fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 lg:translate-x-0"
      :class="sidebarOpen ? 'translate-x-0' : '-translate-x-full'"
    >
      <div class="h-16 px-5 border-b border-slate-100 flex items-center justify-between shrink-0">
        <router-link :to="basePath" class="flex items-center gap-2.5">
          <div class="w-8 h-8 rounded-xl bg-brand-500 flex items-center justify-center text-white">
            <ShoppingBag class="w-4 h-4" />
          </div>
          <div class="leading-none">
            <span class="block text-sm font-extrabold text-slate-900">NEXORA</span>
            <span class="block text-[10px] font-bold text-brand-600 uppercase tracking-wider">
              {{ mode === 'admin' ? 'Admin Panel' : 'Staff Panel' }}
            </span>
          </div>
        </router-link>
        <button @click="sidebarOpen = false" class="lg:hidden text-slate-400 hover:text-slate-700">
          <X class="w-5 h-5" />
        </button>
      </div>

      <nav class="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <router-link
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          :exact="item.exact"
          @click="sidebarOpen = false"
          class="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          exact-active-class="!bg-brand-50 !text-brand-700 font-semibold"
          :active-class="item.exact ? '' : '!bg-brand-50 !text-brand-700 font-semibold'"
        >
          <component :is="item.icon" class="w-[18px] h-[18px] shrink-0" />
          <span>{{ item.label }}</span>
        </router-link>
      </nav>

      <div class="p-3 border-t border-slate-100 space-y-1">
        <router-link
          to="/"
          class="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors"
        >
          <ExternalLink class="w-4 h-4" /> Lihat Toko
        </router-link>
        <button
          @click="handleLogout"
          class="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-rose-600 hover:bg-rose-50 transition-colors"
        >
          <LogOut class="w-4 h-4" /> Keluar
        </button>
      </div>
    </aside>

    <!-- Main area -->
    <div class="flex-1 flex flex-col min-w-0">
      <header class="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between">
        <div class="flex items-center gap-3">
          <button
            @click="sidebarOpen = true"
            class="lg:hidden w-9 h-9 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-600"
          >
            <Menu class="w-5 h-5" />
          </button>
          <h1 class="text-base sm:text-lg font-bold text-slate-900 truncate">
            {{ route.meta.title || 'Dashboard' }}
          </h1>
        </div>
        <div class="flex items-center gap-3">
          <div class="text-right hidden sm:block">
            <p class="text-sm font-semibold text-slate-800 leading-tight">{{ authStore.user?.name }}</p>
            <p class="text-[11px] font-medium text-brand-600">{{ authStore.user?.role }}</p>
          </div>
          <div class="w-9 h-9 rounded-xl bg-brand-100 text-brand-700 font-bold text-xs flex items-center justify-center">
            {{ (authStore.user?.name || 'A').slice(0, 2).toUpperCase() }}
          </div>
        </div>
      </header>

      <main class="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
        <router-view />
      </main>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  ShoppingBag,
  LayoutDashboard,
  Package,
  Tags,
  ClipboardList,
  CreditCard,
  Users,
  ShieldCheck,
  MessageSquare,
  Image as ImageIcon,
  BarChart3,
  Settings,
  ExternalLink,
  LogOut,
  Menu,
  X,
} from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'

const props = defineProps({
  mode: { type: String, default: 'admin' }, // 'admin' | 'staff'
})

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const toast = useToastStore()
const sidebarOpen = ref(false)

const basePath = computed(() => (props.mode === 'admin' ? '/admin' : '/staff'))

const adminNav = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, exact: true },
  { to: '/admin/products', label: 'Produk', icon: Package },
  { to: '/admin/categories', label: 'Kategori', icon: Tags },
  { to: '/admin/orders', label: 'Pesanan', icon: ClipboardList },
  { to: '/admin/transactions', label: 'Transaksi', icon: CreditCard },
  { to: '/admin/users', label: 'Pengguna', icon: Users },
  { to: '/admin/staff', label: 'Staff', icon: ShieldCheck },
  { to: '/admin/reviews', label: 'Review', icon: MessageSquare },
  { to: '/admin/banners', label: 'Banner', icon: ImageIcon },
  { to: '/admin/reports', label: 'Laporan', icon: BarChart3 },
  { to: '/admin/settings', label: 'Pengaturan', icon: Settings },
]

const staffNav = [
  { to: '/staff', label: 'Dashboard Staff', icon: LayoutDashboard, exact: true },
  { to: '/staff/products', label: 'Kelola Produk', icon: Package },
  { to: '/staff/categories', label: 'Kategori', icon: Tags },
]

const navItems = computed(() => (props.mode === 'admin' ? adminNav : staffNav))

const handleLogout = async () => {
  await authStore.logout()
  toast.success('Anda telah keluar.')
  router.push('/login')
}
</script>
