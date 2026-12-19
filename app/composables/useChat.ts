import type { ChatMessage, ChatResponse } from '../../shared/types'

export function useChat() {
  const messages = useState<ChatMessage[]>('chat-messages', () => [
    {
      role: 'assistant',
      content: "Hi! I'm the Fjellstad Outdoor assistant. Tell me what you're planning and I'll find the right gear."
    }
  ])
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function send(text: string) {
    const content = text.trim()
    if (!content || loading.value) return

    error.value = null
    messages.value.push({ role: 'user', content })
    loading.value = true

    try {
      const history = messages.value.map(({ role, content }) => ({ role, content }))
      const res = await $fetch<ChatResponse>('/api/chat', { method: 'POST', body: { messages: history } })
      messages.value.push({ role: 'assistant', content: res.reply, products: res.products })
    } catch (e: unknown) {
      const statusMessage = (e as { statusMessage?: string })?.statusMessage
      error.value = statusMessage || 'Something went wrong. Please try again.'
    } finally {
      loading.value = false
    }
  }

  function reset() {
    messages.value = messages.value.slice(0, 1)
    error.value = null
  }

  return { messages, loading, error, send, reset }
}
