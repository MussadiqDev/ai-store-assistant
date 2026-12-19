import OpenAI from 'openai'
import type { ChatRequest } from '../../shared/types'
import { askAssistant } from '../utils/assistant'

const MAX_MESSAGES = 12
const MAX_LENGTH = 1000

export default defineEventHandler(async (event) => {
  const { openaiApiKey, openaiModel } = useRuntimeConfig(event)
  if (!openaiApiKey) {
    throw createError({ statusCode: 500, statusMessage: 'OPENAI_API_KEY is not set. Add it to your .env file.' })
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
    const client = new OpenAI({ apiKey: openaiApiKey })
    return await askAssistant(client, openaiModel, messages)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    console.error('[chat] OpenAI request failed:', message)
    throw createError({ statusCode: 502, statusMessage: 'The AI service did not respond. Try again in a moment.' })
  }
})
