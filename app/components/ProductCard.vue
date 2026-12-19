<script setup lang="ts">
import type { Product } from '../../shared/types'

const props = defineProps<{ product: Product }>()

const palette: Record<string, [string, string]> = {
  jackets: ['#2f5d50', '#7fb069'],
  footwear: ['#7a4b2a', '#d9a066'],
  bags: ['#34495e', '#8fb8de'],
  camping: ['#5b3f72', '#c38fd6'],
  accessories: ['#8a3b2e', '#e8a87c']
}

const colors = computed(() => palette[props.product.category] ?? ['#444', '#999'])
const initials = computed(() =>
  props.product.name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
)
const inStock = computed(() => props.product.stock > 0)
</script>

<template>
  <article class="card">
    <div class="thumb" :style="{ background: `linear-gradient(135deg, ${colors[0]}, ${colors[1]})` }">
      <span>{{ initials }}</span>
    </div>
    <div class="body">
      <p class="category">{{ product.category }}</p>
      <h3>{{ product.name }}</h3>
      <p class="meta">{{ product.colors.join(' · ') }}</p>
      <div class="row">
        <strong>€{{ product.price }}</strong>
        <span :class="['stock', { out: !inStock }]">{{ inStock ? `${product.stock} in stock` : 'Sold out' }}</span>
      </div>
    </div>
  </article>
</template>

<style scoped>
.card {
  display: flex;
  flex-direction: column;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 14px;
  overflow: hidden;
  min-width: 0;
}
.thumb {
  height: 92px;
  display: grid;
  place-items: center;
  color: rgba(255, 255, 255, 0.92);
  font-weight: 700;
  font-size: 26px;
  letter-spacing: 1px;
}
.body {
  padding: 10px 12px 12px;
}
.category {
  margin: 0;
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--muted);
}
h3 {
  margin: 2px 0 4px;
  font-size: 14px;
  line-height: 1.3;
}
.meta {
  margin: 0 0 8px;
  font-size: 12px;
  color: var(--muted);
}
.row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 14px;
}
.stock {
  font-size: 11px;
  color: var(--accent);
}
.stock.out {
  color: #b5452f;
}
</style>
