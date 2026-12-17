// @vitest-environment node
import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { loadOcrAssets, lowerOrtMemoryCeiling, OCR_ASSETS } from './ocrAssets'

const assets = Object.values(OCR_ASSETS)

function stubCache(hits: string[] = []) {
  const store = new Map(hits.map((url) => [url, new Response('cached')]))
  vi.stubGlobal('caches', {
    open: async () => ({
      match: async (url: string) => store.get(url)?.clone(),
      put: async (url: string, response: Response) => void store.set(url, response),
      keys: async () => [...store.keys()].map((url) => ({ url })),
      delete: async (request: { url: string }) => store.delete(request.url),
    }),
  })
  return store
}

describe('OCR assets', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('matches the files PaddleOCR would load by itself', () => {
    const library = readFileSync('node_modules/@paddleocr/paddleocr-js/dist/index.mjs', 'utf8')
    expect(library).toContain(OCR_ASSETS.detection.url)
    expect(library).toContain(OCR_ASSETS.recognition.url)
    expect(library).toContain(OCR_ASSETS.wasm.url.replace(/[^/]+$/, ''))
  })

  it('retries smaller memory reservations when the browser refuses a large one', () => {
    const tried: number[] = []
    const script = lowerOrtMemoryCeiling('return new WebAssembly.Memory({initial:256,maximum:65536,shared:!0})')
    const run = (limit: number) => new Function('WebAssembly', script)({
      Memory: class {
        constructor({ maximum }: { maximum: number }) {
          tried.push(maximum)
          if (maximum > limit) throw new RangeError('Out of memory')
        }
      },
    })
    run(16384)
    expect(tried).toEqual([65536, 32768, 16384])
    expect(() => run(0)).toThrow('Out of memory')
  })

  it('reports rising progress up to 100% and caches every file', async () => {
    const store = stubCache(['https://example.com/old-model.tar'])
    vi.stubGlobal('fetch', vi.fn(async () => new Response('bytes')))
    const seen: number[] = []
    const urls = await loadOcrAssets((fraction) => seen.push(fraction))
    expect(seen[0]).toBe(0)
    expect(seen.at(-1)).toBe(1)
    expect(seen).toEqual([...seen].sort((a, b) => a - b))
    expect([...store.keys()].sort()).toEqual(assets.map((asset) => asset.url).sort())
    expect(Object.values(urls).every((url) => url.startsWith('blob:'))).toBe(true)
  })

  it('downloads and reports nothing when everything is cached', async () => {
    stubCache(assets.map((asset) => asset.url))
    const fetch = vi.fn()
    const onProgress = vi.fn()
    vi.stubGlobal('fetch', fetch)
    await loadOcrAssets(onProgress)
    expect(fetch).not.toHaveBeenCalled()
    expect(onProgress).not.toHaveBeenCalled()
  })

  it('rejects a failed download without caching it', async () => {
    const store = stubCache()
    vi.stubGlobal('fetch', vi.fn(async () => new Response('missing', { status: 404 })))
    await expect(loadOcrAssets(() => {})).rejects.toThrow('404')
    expect(store.size).toBe(0)
  })
})
