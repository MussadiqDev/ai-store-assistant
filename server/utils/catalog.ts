import catalog from '../data/products.json'
import type { Product } from '../../shared/types'

const products = catalog as Product[]

export interface SearchFilters {
  query?: string
  category?: string
  maxPrice?: number
  inStockOnly?: boolean
}

export function listCategories(): string[] {
  return [...new Set(products.map((p) => p.category))]
}

export function getProduct(id: string): Product | undefined {
  return products.find((p) => p.id === id)
}

/**
 * Keyword search over name, description and tags, ranked by how many
 * query words match. Filters are applied before ranking.
 */
export function searchProducts(filters: SearchFilters, limit = 6): Product[] {
  const words = (filters.query ?? '')
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 1)

  const scored = products
    .filter((p) => !filters.category || p.category === filters.category.toLowerCase())
    .filter((p) => filters.maxPrice === undefined || p.price <= filters.maxPrice)
    .filter((p) => !filters.inStockOnly || p.stock > 0)
    .map((p) => {
      const haystack = [p.name, p.description, p.category, ...p.tags].join(' ').toLowerCase()
      const score = words.reduce((sum, w) => sum + (haystack.includes(w) ? 1 : 0), 0)
      return { p, score }
    })
    .filter(({ score }) => words.length === 0 || score > 0)
    .sort((a, b) => b.score - a.score || a.p.price - b.p.price)

  return scored.slice(0, limit).map(({ p }) => p)
}
