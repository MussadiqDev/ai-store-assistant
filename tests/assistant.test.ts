import { describe, expect, it, vi } from 'vitest'
import type OpenAI from 'openai'
import { askAssistant } from '../server/utils/assistant'

type ToolCall = { id: string; name: string; args: string }

/** A Chat Completions response with either tool calls or a final text reply. */
function reply(content: string | null, toolCalls: ToolCall[] = []) {
  return {
    choices: [
      {
        message: {
          role: 'assistant',
          content,
          tool_calls: toolCalls.map((c) => ({
            id: c.id,
            type: 'function',
            function: { name: c.name, arguments: c.args }
          }))
        }
      }
    ]
  }
}

/** A fake OpenAI client that replays scripted responses. */
function fakeClient(responses: unknown[]) {
  const create = vi.fn()
  for (const r of responses) create.mockResolvedValueOnce(r)
  return { client: { chat: { completions: { create } } } as unknown as OpenAI, create }
}

describe('askAssistant', () => {
  it('runs tool calls, then returns the reply with the products it chose to show', async () => {
    const { client, create } = fakeClient([
      reply(null, [
        { id: 'c1', name: 'search_products', args: '{"query":"rain jacket"}' },
        { id: 'c2', name: 'show_products', args: '{"ids":["jkt-001"]}' }
      ]),
      reply('The Ridgeline Rain Jacket is a great pick.')
    ])

    const result = await askAssistant(client, 'test-model', [{ role: 'user', content: 'rain jacket?' }])

    expect(result.reply).toBe('The Ridgeline Rain Jacket is a great pick.')
    expect(result.products.map((p) => p.id)).toEqual(['jkt-001'])

    // The second request carries both tool results back to the model.
    const secondMessages = create.mock.calls[1][0].messages
    const toolResults = secondMessages.filter((m: { role: string }) => m.role === 'tool')
    expect(toolResults.map((m: { tool_call_id: string }) => m.tool_call_id)).toEqual(['c1', 'c2'])
  })

  it('ignores ids that are not in the catalog', async () => {
    const { client } = fakeClient([
      reply(null, [{ id: 'c1', name: 'show_products', args: '{"ids":["fake-999"]}' }]),
      reply('Done.')
    ])

    const result = await askAssistant(client, 'test-model', [{ role: 'user', content: 'hi' }])
    expect(result.products).toEqual([])
  })

  it('forces a final text answer, without tools, after too many tool rounds', async () => {
    const rounds = Array.from({ length: 6 }, (_, i) =>
      reply(null, [{ id: `c${i}`, name: 'search_products', args: `{"query":"q${i}"}` }])
    )
    const { client, create } = fakeClient([...rounds, reply('Here is what I found.')])

    const result = await askAssistant(client, 'test-model', [{ role: 'user', content: 'hi' }])
    expect(result.reply).toBe('Here is what I found.')
    expect(create).toHaveBeenCalledTimes(7)
    expect(create.mock.calls[6][0].tools).toBeUndefined()
  })

  it('stops early when the model repeats a tool call it already made', async () => {
    const same = reply(null, [{ id: 'c', name: 'search_products', args: '{"query":"jacket"}' }])
    const { client, create } = fakeClient([same, same, reply('Done.')])

    const result = await askAssistant(client, 'test-model', [{ role: 'user', content: 'hi' }])
    expect(result.reply).toBe('Done.')
    expect(create).toHaveBeenCalledTimes(3)
  })

  it('falls back to a friendly message if the final answer is empty', async () => {
    const loop = reply(null, [{ id: 'c', name: 'search_products', args: '{}' }])
    const { client } = fakeClient(Array(7).fill(loop))

    const result = await askAssistant(client, 'test-model', [{ role: 'user', content: 'hi' }])
    expect(result.reply).toMatch(/could not finish/)
  })
})

describe('askAssistant resilience', () => {
  it('retries once when the provider rejects a malformed tool call', async () => {
    const create = vi.fn()
    create.mockRejectedValueOnce(Object.assign(new Error('Failed to call a function (tool_use_failed)'), { status: 400 }))
    create.mockResolvedValueOnce(reply('All good.'))
    const client = { chat: { completions: { create } } } as unknown as OpenAI

    const result = await askAssistant(client, 'test-model', [{ role: 'user', content: 'hi' }])
    expect(result.reply).toBe('All good.')
    expect(create).toHaveBeenCalledTimes(2)
  })

  it('strips markdown bold from replies', async () => {
    const { client } = fakeClient([reply('Try the **Trailhead Fleece**.')])
    const result = await askAssistant(client, 'test-model', [{ role: 'user', content: 'hi' }])
    expect(result.reply).toBe('Try the Trailhead Fleece.')
  })
})
