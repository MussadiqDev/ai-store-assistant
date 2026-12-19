export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',
  devtools: { enabled: false },
  css: ['~/assets/main.css'],
  app: {
    head: {
      title: 'Fjellstad Outdoor · AI Shopping Assistant',
      meta: [{ name: 'description', content: 'A Nuxt + OpenAI shopping assistant demo with tool calling over a product catalog.' }]
    }
  },
  runtimeConfig: {
    // Server-only. Set with NUXT_OPENAI_API_KEY / NUXT_OPENAI_MODEL (or OPENAI_API_KEY below).
    openaiApiKey: process.env.OPENAI_API_KEY ?? '',
    openaiModel: process.env.OPENAI_MODEL ?? 'gpt-5.6-terra'
  }
})
