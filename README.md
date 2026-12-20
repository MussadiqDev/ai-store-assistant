# AI Store Assistant (Nuxt + LLM tool calling)

A shopping assistant for an online store, built with **Nuxt 4 (Vue 3)** and the **OpenAI SDK**. It runs on any
OpenAI-compatible provider: OpenAI, Groq (free), Google Gemini, OpenRouter or a local Ollama model.
Customers describe what they need in plain language. The assistant searches the product catalog
through **tool calling**, checks stock, sizes and prices, and shows the products it recommends as cards.

> Demo store: "Fjellstad Outdoor" and its products are fictional sample data.

![AI Shopping Assistant](docs/00-cover.png)

| Multi-product answer | Follow-up with a sold-out item | Size and stock check |
|---|---|---|
| ![3-day trek setup](docs/01-trek-setup.png) | ![Follow-up question](docs/02-follow-up-sold-out.png) | ![Size check](docs/03-size-check.png) |

*Real responses from `openai/gpt-oss-120b` on Groq.*

## What it shows

- **Tool calling against real data.** The model can only answer from `search_products`, `get_product`
  and `show_products`. It cannot invent products, prices or stock.
- **Product cards chosen by the AI.** The model calls `show_products` with the ids it recommends, and the
  server returns those products to the UI as structured data, not text.
- **Provider-agnostic.** Switch between OpenAI, Groq or Gemini with two environment variables, no code changes.
- **Server-side API key.** The key is used only in the Nuxt server route (`/api/chat`) and never reaches
  the browser.
- **Guardrails.** Bounded tool-call rounds with a forced final answer, loop detection for repeated tool calls,
  a retry for malformed tool calls, input length and history limits, catalog-only product ids, and clear error
  messages (no credit, bad key, unknown model, rate limit).
- **Tested.** Unit tests cover catalog search and the tool-calling loop (with a stubbed client).
- **Responsive UI** built from scratch with Vue 3 `<script setup>` and a composable (`useChat`).

## How it works

```
Browser (Vue)                Nuxt server route                  LLM (Chat Completions)
─────────────                ─────────────────                  ──────────────────────
useChat() ── POST /api/chat ─▶ askAssistant() ── chat.completions ─▶ model
                               │   ▲                                  │
                               │   └────── tool results ◀───── tool_calls
                               ▼        (search_products, get_product, show_products)
                          catalog.ts (products.json)
◀── { reply, products[] } ─────┘
```

1. The browser sends the conversation to `/api/chat`.
2. The server asks the model (via the Chat Completions API), which can call `search_products`, `get_product` or `show_products`.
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

Requirements: Node 22+ and an API key from any OpenAI-compatible provider.
The quickest free option is [Groq](https://console.groq.com/keys) (no card needed).

```bash
npm install
cp .env.example .env      # then add your AI_API_KEY
npm run dev               # http://localhost:3000
```

| Provider | `AI_BASE_URL` | Example `AI_MODEL` |
|---|---|---|
| Groq (free tier) | `https://api.groq.com/openai/v1` | `openai/gpt-oss-120b` |
| Google Gemini (free tier) | `https://generativelanguage.googleapis.com/v1beta/openai/` | `gemini-3.8-flash` |
| OpenAI | *(leave empty)* | `gpt-5.6-terra` |

Any model with function calling works.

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
