export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',
  devtools: { enabled: false },
  css: ['~/assets/main.css'],
  app: {
    head: {
      title: 'Fjellstad Outdoor · AI Shopping Assistant',
      meta: [{ name: 'description', content: 'A Nuxt shopping assistant demo with LLM tool calling over a product catalog.' }]
    }
  },
  runtimeConfig: {
    // Server-only. Works with any OpenAI-compatible provider (see .env.example).
    aiApiKey: process.env.AI_API_KEY ?? process.env.OPENAI_API_KEY ?? '',
    aiBaseUrl: process.env.AI_BASE_URL ?? '',
    aiModel: process.env.AI_MODEL ?? 'openai/gpt-oss-120b'
  }
})
