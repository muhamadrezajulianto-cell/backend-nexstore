<template>
  <div class="container-app py-6">
    <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 mb-6">Keranjang Belanja</h1>

    <div v-if="cartStore.loading" class="card p-6 space-y-4">
      <div class="h-20 skeleton w-full" v-for="n in 3" :key="n"></div>
    </div>

    <div v-else-if="cartStore.items.length > 0" class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <!-- Items -->
      <div class="lg:col-span-8 space-y-3">
        <div
          v-for="item in cartStore.items"
          :key="item.product._id"
          class="card p-4 flex gap-4 items-center"
        >
          <router-link :to="`/products/${item.product.slug}`" class="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden bg-slate-100 shrink-0">
            <img :src="resolveImageUrl(item.product.images?.[0]?.url)" class="w-full h-full object-cover" />
          </router-link>

          <div class="flex-1 min-w-0">
            <router-link :to="`/products/${item.product.slug}`" class="text-sm font-bold text-slate-900 hover:text-brand-600 line-clamp-2">
              {{ item.product.name }}
            </router-link>
            <p class="text-sm font-extrabold text-brand-600 mt-1">{{ formatRupiah(item.unitPrice) }}</p>
            <p v-if="item.outOfStock" class="text-xs font-semibold text-rose-600 mt-1">Stok habis</p>
            <p v-else-if="item.exceedsStock" class="text-xs font-semibold text-amber-600 mt-1">
              Stok tersisa {{ item.product.stock }} pcs
            </p>

            <div class="mt-3 flex items-center justify-between gap-3">
              <div class="inline-flex items-center rounded-lg border border-slate-200">
                <button @click="changeQty(item.product._id, item.quantity - 1)" class="w-8 h-8 flex items-center justify-center hover:bg-slate-50">
                  <Minus class="w-3.5 h-3.5" />
                </button>
                <span class="w-9 text-center text-xs font-bold">{{ item.quantity }}</span>
                <button @click="changeQty(item.product._id, item.quantity + 1)" class="w-8 h-8 flex items-center justify-center hover:bg-slate-50">
                  <Plus class="w-3.5 h-3.5" />
                </button>
              </div>
              <button @click="remove(item.product._id)" class="text-slate-400 hover:text-rose-600 p-1.5" title="Hapus">
                <Trash2 class="w-4 h-4" />
              </button>
            </div>
          </div>

          <div class="hidden sm:block text-right shrink-0">
            <p class="text-xs text-slate-400">Subtotal</p>
            <p class="text-sm font-extrabold text-slate-900">{{ formatRupiah(item.subtotal) }}</p>
          </div>
        </div>
      </div>

      <!-- Summary -->
      <div class="lg:col-span-4">
        <div class="card p-6 sticky top-32 space-y-4">
          <h3 class="text-base font-extrabold text-slate-900">Ringkasan Belanja</h3>
          <div class="space-y-2 text-sm text-slate-600 border-b border-slate-100 pb-4">
            <div class="flex justify-between">
              <span>Total Item</span>
              <span class="font-semibold text-slate-900">{{ cartStore.totalItems }} pcs</span>
            </div>
            <div class="flex justify-between">
              <span>Subtotal Produk</span>
              <span class="font-semibold text-slate-900">{{ formatRupiah(cartStore.subtotal) }}</span>
            </div>
          </div>
          <div class="flex justify-between items-baseline">
            <span class="text-sm font-bold text-slate-900">Total Sementara</span>
            <span class="text-xl font-extrabold text-brand-600">{{ formatRupiah(cartStore.subtotal) }}</span>
          </div>
          <p class="text-[11px] text-slate-400">Ongkos kirim dihitung pada halaman checkout.</p>
          <router-link to="/checkout" class="btn-primary w-full !py-3">
            Lanjut ke Checkout
          </router-link>
        </div>
      </div>
    </div>

    <EmptyState
      v-else
      :icon="ShoppingCart"
      title="Keranjang belanja masih kosong"
      description="Yuk temukan berbagai produk menarik dan tambahkan ke keranjang Anda."
    >
      <template #action>
        <router-link to="/products" class="btn-primary">Mulai Belanja</router-link>
      </template>
    </EmptyState>
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import { ShoppingCart, Minus, Plus, Trash2 } from 'lucide-vue-next'
import { useCartStore } from '@/stores/cart'
import { useToastStore } from '@/stores/toast'
import { formatRupiah, resolveImageUrl, getApiError } from '@/composables/useFormat'
import EmptyState from '@/components/common/EmptyState.vue'

const cartStore = useCartStore()
const toast = useToastStore()

onMounted(() => cartStore.fetchCart())

const changeQty = async (productId, newQty) => {
  try {
    await cartStore.updateItem(productId, newQty)
  } catch (err) {
    toast.error(getApiError(err))
  }
}

const remove = async (productId) => {
  try {
    await cartStore.removeItem(productId)
    toast.success('Produk dihapus dari keranjang.')
  } catch (err) {
    toast.error(getApiError(err))
  }
}
</script>
