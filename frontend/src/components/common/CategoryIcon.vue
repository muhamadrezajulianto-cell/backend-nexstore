<template>
  <component :is="resolvedIcon" :class="customClass" />
</template>

<script setup>
import { computed } from 'vue'
import {
  Smartphone,
  Shirt,
  Sparkles,
  Footprints,
  Home,
  Heart,
  Laptop,
  Dumbbell,
  Package,
  Watch,
  Headphones,
  ShoppingBag,
  Camera,
} from 'lucide-vue-next'

const props = defineProps({
  name: { type: String, default: 'Package' },
  customClass: { type: String, default: 'w-5 h-5' },
})

const map = {
  Smartphone,
  Shirt,
  Sparkles,
  Footprints,
  Home,
  Heart,
  Laptop,
  Dumbbell,
  Package,
  Watch,
  Headphones,
  ShoppingBag,
  Camera,
}

const resolvedIcon = computed(() => map[props.name] || Package)
</script>
