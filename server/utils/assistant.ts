import OpenAI from 'openai'
import type { FunctionTool, ResponseInputItem } from 'openai/resources/responses/responses'
import type { ChatRequest, ChatResponse, Product } from '../../shared/types'
import { getProduct, listCategories, searchProducts } from './catalog'

const MAX_TOOL_ROUNDS = 4

const INSTRUCTIONS = `You are the shopping assistant for Fjellstad Outdoor, an online outdoor gear store.
Help customers find products, compare them and check sizes, colors, stock and price.
Rules:
- Only recommend products returned by your tools. Never invent products, prices or stock.
- When you recommend products, call show_products with their ids so the customer sees product cards.
- Mention when something is out of stock and suggest an in-stock alternative.
- Prices are in EUR. Keep answers short and friendly: 2-4 sentences, plain text, no markdown.
- If a question is not about shopping in this store, politely steer back to it.`

const tools: FunctionTool[] = [
  {
    type: 'function',
    name: 'search_products',
    description: 'Search the store catalog by keywords, with optional category, max price and stock filters.',
    strict: false,
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Keywords, e.g. "waterproof hiking"' },
        category: { type: 'string', enum: listCategories() },
        maxPrice: { type: 'number', description: 'Maximum price in EUR' },
        inStockOnly: { type: 'boolean' }
      }
    }
  },
  {
    type: 'function',
    name: 'get_product',
    description: 'Get full details for one product by id.',
    strict: false,
    parameters: {
      type: 'object',
      properties: { id: { type: 'string' } },
      required: ['id']
    }
  },
  {
    type: 'function',
    name: 'show_products',
    description: 'Show product cards to the customer next to your reply. Use the ids of products you recommend (max 4).',
    strict: false,
    parameters: {
      type: 'object',
      properties: { ids: { type: 'array', items: { type: 'string' }, maxItems: 4 } },
      required: ['ids']
    }
  }
]

function runTool(name: string, rawArgs: string, shown: Map<string, Product>): unknown {
  let args: Record<string, unknown> = {}
  try {
    args = JSON.parse(rawArgs || '{}')
  } catch {
    return { error: 'Invalid JSON arguments' }
  }

  switch (name) {
    case 'search_products':
      return searchProducts({
        query: args.query as string | undefined,
        category: args.category as string | undefined,
        maxPrice: args.maxPrice as number | undefined,
        inStockOnly: args.inStockOnly as boolean | undefined
      })
    case 'get_product':
      return getProduct(String(args.id)) ?? { error: `No product with id ${args.id}` }
    case 'show_products': {
      const ids = Array.isArray(args.ids) ? args.ids.slice(0, 4) : []
      for (const id of ids) {
        const product = getProduct(String(id))
        if (product) shown.set(product.id, product)
      }
      return { shown: [...shown.keys()] }
    }
    default:
      return { error: `Unknown tool ${name}` }
  }
}

export async function askAssistant(
  client: OpenAI,
  model: string,
  history: ChatRequest['messages']
): Promise<ChatResponse> {
  const input: ResponseInputItem[] = history.map((m) => ({ role: m.role, content: m.content }))
  const shown = new Map<string, Product>()

  for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
    const response = await client.responses.create({
      model,
      instructions: INSTRUCTIONS,
      input,
      tools
    })

    const calls = response.output.filter((item) => item.type === 'function_call')
    if (calls.length === 0) {
      return { reply: response.output_text.trim(), products: [...shown.values()] }
    }

    // Send the model's tool calls back together with our results.
    input.push(...(response.output as ResponseInputItem[]))
    for (const call of calls) {
      input.push({
        type: 'function_call_output',
        call_id: call.call_id,
        output: JSON.stringify(runTool(call.name, call.arguments, shown))
      })
    }
  }

  return {
    reply: 'Sorry, I could not finish that request. Could you try asking in a different way?',
    products: [...shown.values()]
  }
}
