import { describe, expect, it, vi } from 'vitest'
import type OpenAI from 'openai'
import { askAssistant } from '../server/utils/assistant'

/** A fake OpenAI client that replays scripted Responses API outputs. */
function fakeClient(outputs: unknown[]) {
  const create = vi.fn()
  for (const output of outputs) create.mockResolvedValueOnce(output)
  return { client: { responses: { create } } as unknown as OpenAI, create }
}

describe('askAssistant', () => {
  it('runs tool calls, then returns the reply with the products it chose to show', async () => {
    const { client, create } = fakeClient([
      {
        output: [
          { type: 'function_call', call_id: 'c1', name: 'search_products', arguments: '{"query":"rain jacket"}' },
          { type: 'function_call', call_id: 'c2', name: 'show_products', arguments: '{"ids":["jkt-001"]}' }
        ],
        output_text: ''
      },
      { output: [{ type: 'message' }], output_text: 'The Ridgeline Rain Jacket is a great pick.' }
    ])

    const result = await askAssistant(client, 'test-model', [{ role: 'user', content: 'rain jacket?' }])

    expect(result.reply).toBe('The Ridgeline Rain Jacket is a great pick.')
    expect(result.products.map((p) => p.id)).toEqual(['jkt-001'])

    // The second request carries both tool results back to the model.
    const secondInput = create.mock.calls[1][0].input
    const outputs = secondInput.filter((i: { type?: string }) => i.type === 'function_call_output')
    expect(outputs.map((o: { call_id: string }) => o.call_id)).toEqual(['c1', 'c2'])
  })

  it('ignores ids that are not in the catalog', async () => {
    const { client } = fakeClient([
      {
        output: [{ type: 'function_call', call_id: 'c1', name: 'show_products', arguments: '{"ids":["fake-999"]}' }],
        output_text: ''
      },
      { output: [], output_text: 'Done.' }
    ])

    const result = await askAssistant(client, 'test-model', [{ role: 'user', content: 'hi' }])
    expect(result.products).toEqual([])
  })

  it('stops after too many tool rounds instead of looping forever', async () => {
    const loop = {
      output: [{ type: 'function_call', call_id: 'c', name: 'search_products', arguments: '{}' }],
      output_text: ''
    }
    const { client, create } = fakeClient(Array(10).fill(loop))

    const result = await askAssistant(client, 'test-model', [{ role: 'user', content: 'hi' }])
    expect(result.reply).toMatch(/could not finish/)
    expect(create).toHaveBeenCalledTimes(5)
  })
})
