// @vitest-environment node
import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import worker, { Env, shots } from './index'

const QUARTER = 15 * 60 * 1000

const MONDAY = Date.UTC(2026, 11, 28, 3)

const DAY = 24 * 60 * 60 * 1000

const stored = new Map<string, { value: ArrayBuffer; metadata: { at: number } }>()

const down = new Map<string, number>()

let now = MONDAY

const asked: string[] = []

let answer: (url: string) => Response = () => new Response(new Uint8Array(60_000))

const env: Env = {
  BROWSER: {
    quickAction: async (_action, { url }) => {
      asked.push(url)

      return answer(url)
    },
  },
  PICTURES: {
    put: async (name, value, { metadata, expirationTtl }) => {
      if (value instanceof ArrayBuffer && metadata) stored.set(name, { value, metadata })
      else if (value && expirationTtl) down.set(name, now + expirationTtl * 1000)
    },
    get: async name => (down.get(name) ?? 0) > now ? 'down' : null,
    getWithMetadata: async name => stored.get(name) ?? { value: null, metadata: null },
  },
}

const passThroughOnException = vi.fn()

const get = (file: string, headers?: Record<string, string>) => worker.fetch(new Request(`https://1saif.me/live/${file}`, { headers }), env, { passThroughOnException })

const run = (scheduledTime: number) => {
  now = scheduledTime

  return worker.scheduled({ scheduledTime }, env)
}

beforeEach(() => {
  passThroughOnException.mockClear()
  stored.clear()
  down.clear()
  asked.length = 0
  answer = () => new Response(new Uint8Array(60_000))
  vi.stubGlobal('fetch', vi.fn(async () => new Response('from Pages', { status: 302 })))
})

afterEach(() => vi.unstubAllGlobals())

describe('the live pictures', () => {
  it('takes every picture once in the two hours of its cron', async () => {
    for (let step = 0; step < shots.length; step++) await run(MONDAY + step * QUARTER)

    expect([...stored.keys()].sort()).toEqual(shots.map(shot => shot.file).sort())
    expect(asked.sort()).toEqual(shots.map(shot => shot.url).sort())
    expect(readFileSync('workers/live/wrangler.jsonc', 'utf8')).toContain('"crons": ["*/15 3,4 * * MON"]')
    expect(shots.length * QUARTER).toBe(2 * 60 * 60 * 1000)
  })

  it.each([
    ['gives an error', async () => new Response(null, { status: 503 })],
    ['does not answer', async () => { throw new Error('timeout') }],
  ])('leaves a site alone for 60 days when it %s, and keeps its last pictures', async (_name, broken) => {
    const week = async (number: number) => {
      for (let step = 0; step < shots.length; step++) await run(MONDAY + number * 7 * DAY + step * QUARTER).catch(() => undefined)
    }

    await week(0)
    asked.length = 0
    answer = url => url.includes('wusool.to') ? new Response(null, { status: 422 }) : new Response(new Uint8Array(60_000))
    vi.stubGlobal('fetch', vi.fn(broken))

    for (let number = 1; number <= 10; number++) await week(number)

    // One try in week 1, and the next in week 10: the 60 days end between week 9 and week 10.
    expect(asked.filter(url => url.includes('wusool.to'))).toHaveLength(2)
    expect(asked.filter(url => url.includes('grads.uokufa.edu.iq'))).toHaveLength(10 * 4)

    for (const { site, file } of shots) expect(stored.get(file)?.metadata.at).toBeCloseTo(site === 'wusool' ? MONDAY : MONDAY + 70 * DAY, -8)

    // The site is back, and so are its pictures.
    answer = () => new Response(new Uint8Array(60_000))
    await week(18)
    expect(Math.min(...[...stored.values()].map(({ metadata }) => metadata.at))).toBeLessThan(MONDAY + DAY)
    await week(19)
    expect(Math.min(...[...stored.values()].map(({ metadata }) => metadata.at))).toBeGreaterThan(MONDAY + 7 * DAY * 18)
  })

  it('tries again after a week when the site answers and only its picture failed', async () => {
    answer = () => new Response(null, { status: 422 })
    await expect(run(MONDAY)).rejects.toThrow('422')
    answer = () => new Response(new Uint8Array(60_000))

    await run(MONDAY + 7 * DAY)
    expect(stored.size).toBe(1)
  })

  it('answers with the stored picture, and with 304 to a browser that has it', async () => {
    await run(MONDAY)
    const [file] = stored.keys()

    const first = await get(file)
    const etag = first.headers.get('ETag') ?? ''

    expect(first.headers.get('Content-Type')).toBe('image/webp')
    expect((await first.arrayBuffer()).byteLength).toBe(60_000)
    expect((await get(file, { 'If-None-Match': `W/${etag}` })).status).toBe(304)

    await run(MONDAY + shots.length * QUARTER)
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
    await run(MONDAY)
    const [file] = stored.keys()
    answer = bad

    await expect(run(MONDAY + shots.length * QUARTER)).rejects.toThrow(file)
    expect(stored.get(file)?.metadata.at).toBe(MONDAY)
  })
})
