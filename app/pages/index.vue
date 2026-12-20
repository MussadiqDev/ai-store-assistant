<script setup lang="ts">
const { messages, loading, error, send, reset } = useChat()

const draft = ref('')
const list = ref<HTMLElement | null>(null)

const suggestions = [
  'I need a waterproof jacket for hiking in Norway, under €200',
  "What's a good setup for a 3-day trek?",
  'Do you have trail running shoes in size 42?',
  'Gift ideas under €50 for someone who camps'
]

async function submit(text = draft.value) {
  if (!text.trim()) return
  draft.value = ''
  const sent = await send(text)
  if (!sent) draft.value = text
}

watch(
  () => [messages.value.length, loading.value],
  async () => {
    await nextTick()
    list.value?.scrollTo({ top: list.value.scrollHeight, behavior: 'smooth' })
  }
)
</script>

<template>
  <div class="layout">
    <aside class="side">
      <div class="brand">
        <div class="logo">F</div>
        <div>
          <strong>Fjellstad Outdoor</strong>
          <p>AI shopping assistant</p>
        </div>
      </div>

      <p class="label">Try asking</p>
      <button v-for="s in suggestions" :key="s" class="suggestion" :disabled="loading" @click="submit(s)">
        {{ s }}
      </button>

      <div class="how">
        <p class="label">How it works</p>
        <p>
          The assistant uses LLM tool calling to search the product catalog, check stock, and show the
          products it recommends as cards. It never invents products or prices.
        </p>
      </div>
      <p class="demo-note">Demo store · sample products</p>
    </aside>

    <main class="chat">
      <header class="chat-head">
        <h1>Find your gear</h1>
        <button class="ghost" :disabled="loading || messages.length < 2" @click="reset">New chat</button>
      </header>

      <section ref="list" class="messages">
        <div v-for="(m, i) in messages" :key="i" :class="['msg', m.role]">
          <p class="bubble">{{ m.content }}</p>
          <div v-if="m.products?.length" class="products">
            <ProductCard v-for="p in m.products" :key="p.id" :product="p" />
          </div>
        </div>
        <div v-if="loading" class="msg assistant">
          <p class="bubble typing"><span /><span /><span /></p>
        </div>
        <p v-if="error" class="error">{{ error }}</p>
      </section>

      <form class="composer" @submit.prevent="submit()">
        <input
          v-model="draft"
          :disabled="loading"
          maxlength="1000"
          placeholder="Ask about jackets, boots, tents, sizes…"
          aria-label="Message"
        >
        <button type="submit" :disabled="loading || !draft.trim()">Send</button>
      </form>
    </main>
  </div>
</template>

<style scoped>
.layout {
  display: grid;
  grid-template-columns: 300px 1fr;
  height: 100vh;
}
.side {
  background: var(--accent);
  color: #f1f5f2;
  padding: 28px 22px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow-y: auto;
}
.brand {
  display: flex;
  gap: 12px;
  align-items: center;
  margin-bottom: 18px;
}
.brand p {
  margin: 2px 0 0;
  font-size: 13px;
  opacity: 0.75;
}
.logo {
  width: 42px;
  height: 42px;
  border-radius: 12px;
  background: #f4f1ea;
  color: var(--accent);
  display: grid;
  place-items: center;
  font-weight: 800;
  font-size: 20px;
}
.label {
  margin: 8px 0 2px;
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  opacity: 0.6;
}
.suggestion {
  text-align: left;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: inherit;
  border-radius: 10px;
  padding: 10px 12px;
  font-size: 13px;
  line-height: 1.4;
}
.suggestion:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.16);
}
.how {
  margin-top: 14px;
  font-size: 13px;
  line-height: 1.5;
  opacity: 0.85;
}
.how p:last-child {
  margin: 4px 0 0;
}
.demo-note {
  margin-top: auto;
  font-size: 12px;
  opacity: 0.55;
}
.chat {
  display: flex;
  flex-direction: column;
  min-height: 0;
  min-width: 0;
}
.chat-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 18px 32px;
  border-bottom: 1px solid var(--border);
  background: var(--surface);
}
h1 {
  margin: 0;
  font-size: 18px;
}
.ghost {
  background: none;
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 6px 12px;
  color: var(--ink);
}
.messages {
  flex: 1;
  overflow-y: auto;
  padding: 28px 32px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.msg {
  display: flex;
  flex-direction: column;
  max-width: 720px;
}
.msg.user {
  align-self: flex-end;
  align-items: flex-end;
}
.bubble {
  margin: 0;
  padding: 12px 16px;
  border-radius: 16px;
  line-height: 1.5;
  white-space: pre-wrap;
  background: var(--surface);
  border: 1px solid var(--border);
}
.user .bubble {
  background: var(--accent);
  color: #fff;
  border-color: var(--accent);
}
.products {
  margin-top: 10px;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 10px;
  width: 100%;
  max-width: 720px;
}
.typing {
  display: flex;
  gap: 5px;
  width: fit-content;
}
.typing span {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--muted);
  animation: blink 1.2s infinite ease-in-out;
}
.typing span:nth-child(2) {
  animation-delay: 0.2s;
}
.typing span:nth-child(3) {
  animation-delay: 0.4s;
}
@keyframes blink {
  0%,
  80%,
  100% {
    opacity: 0.25;
  }
  40% {
    opacity: 1;
  }
}
.error {
  color: #b5452f;
  font-size: 14px;
  margin: 0;
}
.composer {
  display: flex;
  gap: 10px;
  padding: 16px 32px 24px;
  background: var(--bg);
}
.composer input {
  flex: 1;
  padding: 14px 16px;
  border-radius: 12px;
  border: 1px solid var(--border);
  font: inherit;
  background: var(--surface);
}
.composer button {
  border: none;
  border-radius: 12px;
  padding: 0 22px;
  background: var(--accent);
  color: #fff;
  font-weight: 600;
}
button:disabled {
  opacity: 0.5;
  cursor: default;
}
@media (max-width: 800px) {
  .layout {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr);
  }
  .side {
    padding: 14px 16px;
    min-width: 0;
    gap: 8px;
  }
  .brand {
    margin-bottom: 4px;
  }
  .side .label {
    display: none;
  }
  .suggestion {
    font-size: 12px;
    padding: 8px 10px;
  }
  .suggestion:nth-of-type(n + 3) {
    display: none;
  }
  .msg {
    max-width: 88%;
  }
  .how,
  .demo-note {
    display: none;
  }
  .messages,
  .chat-head,
  .composer {
    padding-left: 16px;
    padding-right: 16px;
  }
}
</style>
