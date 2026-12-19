# AI Store Assistant (Nuxt + OpenAI)

A shopping assistant for an online store, built with **Nuxt 4 (Vue 3)** and the **OpenAI Responses API**.
Customers describe what they need in plain language. The assistant searches the product catalog
through **tool calling**, checks stock, sizes and prices, and shows the products it recommends as cards.

> Demo store: "Fjellstad Outdoor" and its products are fictional sample data.

## What it shows

- **Tool calling against real data.** The model can only answer from `search_products`, `get_product`
  and `show_products`. It cannot invent products, prices or stock.
- **Product cards chosen by the AI.** The model calls `show_products` with the ids it recommends, and the
  server returns those products to the UI as structured data, not text.
- **Server-side API key.** The OpenAI key is used only in the Nuxt server route (`/api/chat`) and never reaches
  the browser.
- **Guardrails.** Bounded tool-call rounds, input length and history limits, catalog-only product ids,
  and friendly error states.
- **Tested.** Unit tests cover catalog search and the tool-calling loop (with a stubbed OpenAI client).
- **Responsive UI** built from scratch with Vue 3 `<script setup>` and a composable (`useChat`).

## How it works

```
Browser (Vue)                Nuxt server route                OpenAI Responses API
─────────────                ─────────────────                ────────────────────
useChat() ── POST /api/chat ─▶ askAssistant() ── responses.create ─▶ model
                               │   ▲                                │
                               │   └── function_call_output ◀─ function_call
                               ▼        (search_products, get_product, show_products)
                          catalog.ts (products.json)
◀── { reply, products[] } ─────┘
```

1. The browser sends the conversation to `/api/chat`.
2. The server asks the model, which can call `search_products`, `get_product` or `show_products`.
3. The server runs each tool against the catalog and sends the results back, for up to 4 rounds.
4. The final reply is returned with the products the model chose to show.

## Project structure

```
app/
  pages/index.vue           Chat UI
  components/ProductCard.vue
  composables/useChat.ts    Chat state and API calls
server/
  api/chat.post.ts          Validates input, calls the assistant
  utils/assistant.ts        Instructions, tool definitions, tool-calling loop
  utils/catalog.ts          Search and lookup over the catalog
  data/products.json        Sample catalog
shared/types.ts             Types shared by client and server
tests/                      Vitest unit tests
```

## Run it locally

Requirements: Node 22+ and an OpenAI API key.

```bash
npm install
cp .env.example .env      # then add your OPENAI_API_KEY
npm run dev               # http://localhost:3000
```

`OPENAI_MODEL` is optional and defaults to `gpt-5.6-terra`. Any Responses API model with function calling works.

```bash
npm test                  # unit tests
npm run build             # production build (Node server in .output/)
```

## Use it with your own store

Replace `server/data/products.json` with your catalog, or point `server/utils/catalog.ts` at your database,
Shopify or another commerce API. The tools and UI stay the same.

## Author

Built by **Mussadiq Ali**, a software engineer who builds web and mobile apps with Vue, Nuxt and React Native,
and AI features for real products.
