import { describe, expect, it } from 'vitest'
import { getProduct, listCategories, searchProducts } from '../server/utils/catalog'

describe('catalog search', () => {
  it('ranks products that match more query words first', () => {
    const results = searchProducts({ query: 'waterproof hiking' })
    expect(results[0]?.tags).toEqual(expect.arrayContaining(['waterproof', 'hiking']))
  })

  it('filters by category and max price', () => {
    const results = searchProducts({ category: 'jackets', maxPrice: 100 })
    expect(results.length).toBeGreaterThan(0)
    expect(results.every((p) => p.category === 'jackets' && p.price <= 100)).toBe(true)
  })

  it('can hide sold-out products', () => {
    const results = searchProducts({ query: 'running', inStockOnly: true })
    expect(results.some((p) => p.stock === 0)).toBe(false)
  })

  it('returns nothing for unrelated words', () => {
    expect(searchProducts({ query: 'espresso machine' })).toEqual([])
  })

  it('looks up products by id', () => {
    expect(getProduct('jkt-001')?.name).toBe('Ridgeline Rain Jacket')
    expect(getProduct('nope')).toBeUndefined()
  })

  it('lists unique categories', () => {
    expect(listCategories()).toEqual(['jackets', 'footwear', 'bags', 'camping', 'accessories'])
  })
})

describe('catalog search with an unknown category', () => {
  it('treats the unknown category as a keyword instead of returning nothing', () => {
    const results = searchProducts({ category: 'midlayer' })
    expect(results.map((p) => p.id)).toContain('jkt-003')
  })
})
