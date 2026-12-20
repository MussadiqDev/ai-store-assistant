import OpenAI from 'openai'
import type { ChatRequest } from '../../shared/types'
import { askAssistant } from '../utils/assistant'

const MAX_MESSAGES = 12
const MAX_LENGTH = 1000

export default defineEventHandler(async (event) => {
  const { aiApiKey, aiBaseUrl, aiModel } = useRuntimeConfig(event)
  if (!aiApiKey) {
    throw createError({ statusCode: 500, statusMessage: 'AI_API_KEY is not set. Add it to your .env file (see .env.example).' })
  }

  const body = await readBody<ChatRequest>(event)
  const messages = (body?.messages ?? [])
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-MAX_MESSAGES)
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_LENGTH) }))

  if (messages.length === 0 || messages.at(-1)?.role !== 'user') {
    throw createError({ statusCode: 400, statusMessage: 'Send at least one user message.' })
  }

  try {
    const client = new OpenAI({ apiKey: aiApiKey, baseURL: aiBaseUrl || undefined, maxRetries: 1 })
    return await askAssistant(client, aiModel, messages)
  } catch (error) {
    const { status, code, type, message } = error as { status?: number; code?: string; type?: string; message?: string }
    console.error('[chat] AI request failed:', status, code ?? type, message)
    const explained = explainAIError(status, `${code} ${type} ${message}`, aiModel)
    // In development, show the provider's own message to make debugging easier.
    const detail = import.meta.dev && message ? ` (${status ?? 'no status'}: ${message.slice(0, 200)})` : ''
    throw createError({ statusCode: 502, statusMessage: explained + detail })
  }
})

function explainAIError(status: number | undefined, details: string, model: string): string {
  if (/quota|billing|credit/i.test(details)) return 'Your AI provider account has no credit left. Add credit, or switch to a free provider in .env.'
  if (status === 401) return 'The AI provider rejected the API key. Check AI_API_KEY in your .env file.'
  if (status === 404) return `The model "${model}" is not available with this provider. Set AI_MODEL in your .env file.`
  if (status === 429) return 'The AI provider is rate limiting requests. Wait a moment and try again.'
  return 'The AI service did not respond. Try again in a moment.'
}
