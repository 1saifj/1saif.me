// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import worker, { Env, shots } from './index'

const QUARTER = 15 * 60 * 1000

const NOON = Date.UTC(2026, 11, 24, 12)

const stored = new Map<string, { value: ArrayBuffer; metadata: { at: number } }>()

const asked: string[] = []

let answer = () => new Response(new Uint8Array(60_000))

const env: Env = {
  BROWSER: {
    quickAction: async (_action, { url }) => {
      asked.push(url)

      return answer()
    },
  },
  PICTURES: {
    put: async (name, value, { metadata }) => { stored.set(name, { value, metadata }) },
    getWithMetadata: async name => stored.get(name) ?? { value: null, metadata: null },
  },
}

const passThroughOnException = vi.fn()

const get = (file: string, headers?: Record<string, string>) => worker.fetch(new Request(`https://1saif.me/live/${file}`, { headers }), env, { passThroughOnException })

const run = (scheduledTime: number) => worker.scheduled({ scheduledTime }, env)

beforeEach(() => {
  passThroughOnException.mockClear()
  stored.clear()
  asked.length = 0
  answer = () => new Response(new Uint8Array(60_000))
  vi.stubGlobal('fetch', vi.fn(async () => new Response('from Pages', { status: 302 })))
})

afterEach(() => vi.unstubAllGlobals())

describe('the live pictures', () => {
  it('takes every picture once in two hours, whenever the clock starts', async () => {
    for (let step = 0; step < shots.length; step++) await run(NOON + 3 * QUARTER + step * QUARTER)

    expect([...stored.keys()].sort()).toEqual(shots.map(shot => shot.file).sort())
    expect(asked.sort()).toEqual(shots.map(shot => shot.url).sort())
    expect(shots.length * QUARTER).toBe(2 * 60 * 60 * 1000)
  })

  it('answers with the stored picture, and with 304 to a browser that has it', async () => {
    await run(NOON)
    const [file] = stored.keys()

    const first = await get(file)
    const etag = first.headers.get('ETag') ?? ''

    expect(first.headers.get('Content-Type')).toBe('image/webp')
    expect((await first.arrayBuffer()).byteLength).toBe(60_000)
    expect((await get(file, { 'If-None-Match': `W/${etag}` })).status).toBe(304)

    await run(NOON + shots.length * QUARTER)
    expect((await get(file, { 'If-None-Match': etag })).status).toBe(200)
  })

  it('leaves a picture it does not have, and any other address, to Pages', async () => {
    expect((await get(shots[0].file)).status).toBe(302)
    expect((await get('../index.html')).status).toBe(302)
    expect(passThroughOnException).toHaveBeenCalledTimes(2)
  })

  it.each([
    ['an error', () => new Response(new Uint8Array(60_000), { status: 422 })],
    ['an empty page', () => new Response(new Uint8Array(5_000))],
  ])('keeps the last good picture after %s', async (_name, bad) => {
    await run(NOON)
    const [file] = stored.keys()
    answer = bad

    await expect(run(NOON + shots.length * QUARTER)).rejects.toThrow(file)
    expect(stored.get(file)?.metadata.at).toBe(NOON)
  })
})
