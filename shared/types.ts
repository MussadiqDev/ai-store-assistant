export interface Product {
  id: string
  name: string
  category: string
  price: number
  colors: string[]
  sizes: string[]
  stock: number
  tags: string[]
  description: string
}

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
  /** Products the assistant chose to show as cards with this reply. */
  products?: Product[]
}

export interface ChatRequest {
  messages: Pick<ChatMessage, 'role' | 'content'>[]
}

export interface ChatResponse {
  reply: string
  products: Product[]
}
