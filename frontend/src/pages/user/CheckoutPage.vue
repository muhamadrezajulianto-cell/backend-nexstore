<template>
  <div class="container-app py-6">
    <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 mb-6">Checkout Pesanan</h1>

    <EmptyState
      v-if="!cartStore.loading && cartStore.items.length === 0"
      title="Tidak ada produk untuk di-checkout"
      description="Tambahkan produk ke keranjang terlebih dahulu."
    >
      <template #action>
        <router-link to="/products" class="btn-primary">Belanja Sekarang</router-link>
      </template>
    </EmptyState>

    <div v-else class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div class="lg:col-span-8 space-y-5">
        <!-- Address Section -->
        <div class="card p-6">
          <div class="flex items-center justify-between mb-4">
            <h2 class="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <MapPin class="w-4 h-4 text-brand-500" /> Alamat Pengiriman
            </h2>
            <button @click="showAddrForm = !showAddrForm" class="text-xs font-bold text-brand-600 hover:underline">
              {{ showAddrForm ? 'Tutup Form' : '+ Tambah Alamat' }}
            </button>
          </div>

          <form v-if="showAddrForm" @submit.prevent="saveAddress" class="mb-5 p-4 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="label-field">Label (Rumah / Kantor)</label>
              <input v-model="addrForm.label" required class="input-field" />
            </div>
            <div>
              <label class="label-field">Nama Penerima</label>
              <input v-model="addrForm.recipientName" required class="input-field" />
            </div>
            <div>
              <label class="label-field">No. Telepon</label>
              <input v-model="addrForm.phone" required class="input-field" />
            </div>
            <div>
              <label class="label-field">Kode Pos</label>
              <input v-model="addrForm.postalCode" required class="input-field" />
            </div>
            <div class="sm:col-span-2">
              <label class="label-field">Alamat Lengkap</label>
              <textarea v-model="addrForm.street" required rows="2" class="input-field"></textarea>
            </div>
            <div>
              <label class="label-field">Kota / Kabupaten</label>
              <input v-model="addrForm.city" required class="input-field" />
            </div>
            <div>
              <label class="label-field">Provinsi</label>
              <input v-model="addrForm.province" required class="input-field" />
            </div>
            <div class="sm:col-span-2 flex justify-end gap-2">
              <button type="submit" class="btn-primary !py-2">Simpan Alamat</button>
            </div>
          </form>

          <div v-if="addresses.length > 0" class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label
              v-for="addr in addresses"
              :key="addr._id"
              class="p-4 rounded-2xl border-2 cursor-pointer transition-colors"
              :class="selectedAddressId === addr._id ? 'border-brand-500 bg-brand-50/40' : 'border-slate-200 hover:border-slate-300'"
            >
              <input type="radio" class="sr-only" v-model="selectedAddressId" :value="addr._id" />
              <div class="flex items-center justify-between mb-1">
                <span class="text-xs font-bold text-brand-700 bg-brand-100 px-2 py-0.5 rounded-md">{{ addr.label }}</span>
                <span v-if="addr.isDefault" class="text-[10px] font-semibold text-slate-500">Utama</span>
              </div>
              <p class="text-sm font-bold text-slate-900">{{ addr.recipientName }}</p>
              <p class="text-xs text-slate-500">{{ addr.phone }}</p>
              <p class="text-xs text-slate-600 mt-1">{{ addr.street }}, {{ addr.city }}, {{ addr.province }} {{ addr.postalCode }}</p>
            </label>
          </div>
          <p v-else class="text-sm text-slate-500">Belum ada alamat tersimpan. Silakan tambah alamat di atas.</p>
        </div>

        <!-- Courier -->
        <div class="card p-6">
          <h2 class="text-base font-extrabold text-slate-900 flex items-center gap-2 mb-4">
            <Truck class="w-4 h-4 text-brand-500" /> Pilihan Pengiriman
          </h2>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label
              v-for="c in couriers"
              :key="c.name"
              class="p-4 rounded-2xl border-2 cursor-pointer flex items-center justify-between"
              :class="shippingCourier === c.name ? 'border-brand-500 bg-brand-50/40' : 'border-slate-200'"
            >
              <input type="radio" class="sr-only" v-model="shippingCourier" :value="c.name" />
              <div>
                <p class="text-sm font-bold text-slate-900">{{ c.name }}</p>
                <p class="text-xs text-slate-500">{{ c.eta }}</p>
              </div>
              <span class="text-sm font-bold text-brand-600">{{ isFreeShipping ? 'GRATIS' : formatRupiah(c.cost) }}</span>
            </label>
          </div>
        </div>

        <!-- Payment Method -->
        <div class="card p-6">
          <div class="flex items-center justify-between mb-4">
            <h2 class="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <CreditCard class="w-4 h-4 text-brand-500" /> Metode Pembayaran
            </h2>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label
              class="p-4 rounded-2xl border-2 cursor-pointer flex items-start gap-3 transition-colors"
              :class="paymentMethod === 'BANK_TRANSFER' ? 'border-brand-500 bg-brand-50/40' : 'border-slate-200 hover:border-slate-300'"
            >
              <input type="radio" class="mt-1" v-model="paymentMethod" value="BANK_TRANSFER" />
              <div>
                <p class="text-sm font-bold text-slate-900">Transfer Bank</p>
                <p class="text-xs text-slate-500">Transfer ke rekening resmi toko.</p>
              </div>
            </label>
            <label
              class="p-4 rounded-2xl border-2 cursor-pointer flex items-start gap-3 transition-colors"
              :class="paymentMethod === 'QRIS' ? 'border-brand-500 bg-brand-50/40' : 'border-slate-200 hover:border-slate-300'"
            >
              <input type="radio" class="mt-1" v-model="paymentMethod" value="QRIS" />
              <div>
                <p class="text-sm font-bold text-slate-900">QRIS</p>
                <p class="text-xs text-slate-500">Bayar instan menggunakan kode QRIS.</p>
              </div>
            </label>
            <label
              class="p-4 rounded-2xl border-2 cursor-pointer flex items-start gap-3 transition-colors"
              :class="paymentMethod === 'COD' ? 'border-brand-500 bg-brand-50/40' : 'border-slate-200 hover:border-slate-300'"
            >
              <input type="radio" class="mt-1" v-model="paymentMethod" value="COD" />
              <div>
                <p class="text-sm font-bold text-slate-900">COD (Bayar di Tempat)</p>
                <p class="text-xs text-slate-500">Bayar tunai saat pesanan tiba.</p>
              </div>
            </label>
          </div>
        </div>

        <!-- Note -->
        <div class="card p-6">
          <label class="label-field">Catatan untuk Penjual (opsional)</label>
          <textarea v-model="note" rows="2" placeholder="Contoh: Tolong packing bubble wrap ekstra." class="input-field"></textarea>
        </div>
      </div>

      <!-- Summary -->
      <div class="lg:col-span-4">
        <div class="card p-6 sticky top-32 space-y-4">
          <h3 class="text-base font-extrabold text-slate-900">Ringkasan Pesanan</h3>
          <div class="divide-y divide-slate-100 max-h-60 overflow-y-auto pr-1">
            <div v-for="item in cartStore.items" :key="item.product._id" class="py-2.5 flex items-center gap-3 text-xs">
              <img :src="resolveImageUrl(item.product.images?.[0]?.url)" class="w-12 h-12 rounded-lg object-cover bg-slate-100 shrink-0" />
              <div class="flex-1 min-w-0">
                <p class="font-semibold text-slate-800 line-clamp-1">{{ item.product.name }}</p>
                <p class="text-slate-500">{{ item.quantity }} x {{ formatRupiah(item.unitPrice) }}</p>
              </div>
              <span class="font-bold text-slate-900 shrink-0">{{ formatRupiah(item.subtotal) }}</span>
            </div>
          </div>

          <div class="border-t border-slate-100 pt-3 space-y-2 text-sm text-slate-600">
            <div class="flex justify-between">
              <span>Subtotal Produk</span>
              <span class="font-semibold text-slate-900">{{ formatRupiah(cartStore.subtotal) }}</span>
            </div>
            <div class="flex justify-between">
              <span>Ongkos Kirim</span>
              <span class="font-semibold" :class="isFreeShipping ? 'text-emerald-600' : 'text-slate-900'">
                {{ isFreeShipping ? 'GRATIS' : formatRupiah(shippingCost) }}
              </span>
            </div>
          </div>

          <div class="border-t border-slate-100 pt-3 flex justify-between items-baseline">
            <span class="text-sm font-bold text-slate-900">Total Pembayaran</span>
            <span class="text-xl font-extrabold text-brand-600">{{ formatRupiah(grandTotal) }}</span>
          </div>

          <button
            @click="placeOrder"
            :disabled="submitting || !selectedAddressId"
            class="btn-primary w-full !py-3"
          >
            {{ submitting ? 'Membuat Pesanan...' : 'Buat Pesanan Sekarang' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { MapPin, Truck, CreditCard } from 'lucide-vue-next'
import api from '@/services/api'
import { useCartStore } from '@/stores/cart'
import { useStorefrontStore } from '@/stores/store'
import { useToastStore } from '@/stores/toast'
import { formatRupiah, resolveImageUrl, getApiError } from '@/composables/useFormat'
import EmptyState from '@/components/common/EmptyState.vue'

const router = useRouter()
const cartStore = useCartStore()
const storefront = useStorefrontStore()
const toast = useToastStore()

const addresses = ref([])
const selectedAddressId = ref('')
const showAddrForm = ref(false)
const shippingCourier = ref('NEXORA Reguler')
const paymentMethod = ref('BANK_TRANSFER')
const note = ref('')
const submitting = ref(false)

const addrForm = reactive({
  label: 'Rumah',
  recipientName: '',
  phone: '',
  street: '',
  city: '',
  province: '',
  postalCode: '',
})

const couriers = computed(() => {
  const base = Number(storefront.settings.defaultShippingCost || 15000)
  return [
    { name: 'NEXORA Reguler', eta: 'Estimasi 2-4 hari kerja', cost: base },
    { name: 'NEXORA Express', eta: 'Estimasi 1-2 hari kerja', cost: Math.round(base * 1.8) },
  ]
})

const isFreeShipping = computed(() => cartStore.subtotal >= Number(storefront.settings.freeShippingThreshold || 250000))
const shippingCost = computed(() => {
  if (isFreeShipping.value) return 0
  return couriers.value.find((c) => c.name === shippingCourier.value)?.cost || 15000
})
const grandTotal = computed(() => cartStore.subtotal + shippingCost.value)

const loadAddresses = async () => {
  const { data } = await api.get('/users/addresses')
  addresses.value = data.data.addresses || []
  const def = addresses.value.find((a) => a.isDefault) || addresses.value[0]
  if (def) selectedAddressId.value = def._id
  else showAddrForm.value = true
}

const saveAddress = async () => {
  try {
    const { data } = await api.post('/users/addresses', addrForm)
    toast.success('Alamat berhasil ditambahkan.')
    await loadAddresses()
    selectedAddressId.value = data.data.address._id
    showAddrForm.value = false
    Object.assign(addrForm, { label: 'Rumah', recipientName: '', phone: '', street: '', city: '', province: '', postalCode: '' })
  } catch (err) {
    toast.error(getApiError(err))
  }
}

const placeOrder = async () => {
  if (!selectedAddressId.value) {
    toast.warning('Pilih atau tambahkan alamat pengiriman.')
    return
  }
  submitting.value = true
  try {
    const { data } = await api.post('/orders', {
      addressId: selectedAddressId.value,
      shippingCourier: shippingCourier.value,
      paymentMethod: paymentMethod.value,
      note: note.value,
    })
    toast.success('Pesanan berhasil dibuat!')
    await cartStore.fetchCart()
    router.push(`/orders/${data.data.order._id}`)
  } catch (err) {
    toast.error(getApiError(err))
  } finally {
    submitting.value = false
  }
}

onMounted(async () => {
  await Promise.all([cartStore.fetchCart(), loadAddresses()])
})
</script>
