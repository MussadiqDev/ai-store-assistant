import type OpenAI from 'openai'
import type {
  ChatCompletionCreateParamsNonStreaming,
  ChatCompletionFunctionTool,
  ChatCompletionMessageParam
} from 'openai/resources/chat/completions/completions'
import type { ChatRequest, ChatResponse, Product } from '../../shared/types'
import { getProduct, listCategories, searchProducts } from './catalog'

const MAX_TOOL_ROUNDS = 5

const INSTRUCTIONS = `You are the shopping assistant for Fjellstad Outdoor, an online outdoor gear store.
Help customers find products, compare them and check sizes, colors, stock and price.
Rules:
- Only recommend products returned by your tools. Never invent products, prices or stock.
- Search efficiently: one search per thing the customer asked about, then answer.
- When you recommend products, call show_products once with their ids so the customer sees product cards.
- Mention when something is out of stock and suggest an in-stock alternative.
- You cannot reserve items, place orders or check delivery times, so never offer to.
- Prices are in EUR. Keep answers short and friendly: 2-4 sentences, plain text, no markdown.
- If a question is not about shopping in this store, politely steer back to it.`

const tools: ChatCompletionFunctionTool[] = [
  {
    type: 'function',
    function: {
      name: 'search_products',
      description: 'Search the store catalog by keywords, with optional category, max price and stock filters.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Keywords, e.g. "waterproof hiking"' },
          category: { type: 'string', description: `Optional. One of: ${listCategories().join(', ')}` },
          maxPrice: { type: 'number', description: 'Maximum price in EUR' },
          inStockOnly: { type: 'boolean' }
        }
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'get_product',
      description: 'Get full details for one product by id.',
      parameters: {
        type: 'object',
        properties: { id: { type: 'string' } },
        required: ['id']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'show_products',
      description:
        'Show product cards to the customer next to your reply. Use the ids of products you recommend (max 4).',
      parameters: {
        type: 'object',
        properties: { ids: { type: 'array', items: { type: 'string' }, maxItems: 4 } },
        required: ['ids']
      }
    }
  }
]

function runTool(name: string, rawArgs: string, shown: Map<string, Product>): unknown {
  let args: Record<string, unknown> = {}
  try {
    args = JSON.parse(rawArgs || '{}') ?? {}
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

/** Some open models occasionally emit a malformed tool call (HTTP 400). Retry those once. */
async function complete(client: OpenAI, params: ChatCompletionCreateParamsNonStreaming) {
  try {
    return await client.chat.completions.create(params)
  } catch (error) {
    const { status, message } = error as { status?: number; message?: string }
    if (status === 400 && /tool/i.test(message ?? '')) return client.chat.completions.create(params)
    throw error
  }
}

/** Models sometimes use markdown despite the instructions; the UI shows plain text. */
function toPlainText(text: string | null | undefined): string {
  return (text ?? '').replace(/\*\*(.+?)\*\*/g, '$1').replace(/__(.+?)__/g, '$1').trim()
}

/**
 * Runs the tool-calling loop with the Chat Completions API, so it works with any
 * OpenAI-compatible provider (OpenAI, Groq, Gemini, OpenRouter, Ollama).
 */
export async function askAssistant(
  client: OpenAI,
  model: string,
  history: ChatRequest['messages']
): Promise<ChatResponse> {
  const messages: ChatCompletionMessageParam[] = [
    { role: 'system', content: INSTRUCTIONS },
    ...history.map((m) => ({ role: m.role, content: m.content }))
  ]
  const shown = new Map<string, Product>()
  const seenCalls = new Set<string>()

  for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
    const completion = await complete(client, { model, messages, tools })
    const message = completion.choices[0]?.message
    const calls = (message?.tool_calls ?? []).filter((call) => call.type === 'function')

    if (!message || calls.length === 0) {
      return { reply: toPlainText(message?.content), products: [...shown.values()] }
    }

    // If the model only repeats calls it already made, it has all it needs: stop and answer.
    const signatures = calls.map((c) => `${c.function.name}:${c.function.arguments}`)
    if (signatures.every((sig) => seenCalls.has(sig))) break
    signatures.forEach((sig) => seenCalls.add(sig))

    // Send the model's tool calls back together with our results.
    messages.push({ role: 'assistant', content: message.content ?? null, tool_calls: calls })
    for (const call of calls) {
      messages.push({
        role: 'tool',
        tool_call_id: call.id,
        content: JSON.stringify(runTool(call.function.name, call.function.arguments, shown))
      })
    }
  }

  // Ask for a final answer from what the tools already returned. No tools are offered,
  // because some models ignore tool_choice: 'none'.
  const final = await complete(client, {
    model,
    messages: [
      ...messages,
      { role: 'user', content: 'Using only the tool results above, answer my question now. Do not call any tools.' }
    ]
  })
  const reply = toPlainText(final.choices[0]?.message?.content)

  return {
    reply: reply || 'Sorry, I could not finish that request. Could you try asking in a different way?',
    products: [...shown.values()]
  }
}
