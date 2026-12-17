/**
 * Downloads the label reader's large files with byte progress and keeps them in
 * Cache Storage, so it does not depend on the service worker controlling the page.
 *
 * ocrAssets.spec.ts fails if a PaddleOCR upgrade moves any of these URLs.
 */
export const OCR_ASSET_CACHE = 'ocr-assets'

const ORT = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.24.3/dist/ort-wasm-simd-threaded.jsep'
const MODELS = 'https://paddle-model-ecology.bj.bcebos.com/paddlex/official_inference_model/paddle3.0.0'

// Sizes are the decompressed byte counts, used only to compute the percentage.
export const OCR_ASSETS = {
  mjs: { url: `${ORT}.mjs`, size: 46_595, type: 'text/javascript' },
  wasm: { url: `${ORT}.wasm`, size: 25_014_754, type: 'application/wasm' },
  detection: { url: `${MODELS}/PP-OCRv6_tiny_det_onnx_infer.tar`, size: 1_792_000, type: 'application/x-tar' },
  recognition: { url: `${MODELS}/PP-OCRv6_tiny_rec_onnx_infer.tar`, size: 4_526_080, type: 'application/x-tar' },
} as const

const ORT_MEMORY = 'new WebAssembly.Memory({initial:256,maximum:65536,shared:!0})'

/**
 * onnxruntime reserves room to grow to 4 GB, which phones (notably iOS Safari) can refuse
 * with "RangeError: Out of memory". Retry with 2 GB, 1 GB, then 512 MB.
 */
export function lowerOrtMemoryCeiling(script: string): string {
  return script.replace(ORT_MEMORY, '(()=>{for(let p=65536;;p/=2){try{'
    + 'return new WebAssembly.Memory({initial:256,maximum:p,shared:!0})'
    + '}catch(e){if(p<=8192)throw e}}})()')
}

export type OcrAssetName = keyof typeof OCR_ASSETS
export type OcrAssetUrls = Record<OcrAssetName, string>

async function openCache(): Promise<Cache | null> {
  try {
    return await caches.open(OCR_ASSET_CACHE)
  } catch {
    return null // Unavailable on insecure origins and in some private modes.
  }
}

async function download(url: string, onBytes: (count: number) => void): Promise<BlobPart[]> {
  const response = await fetch(url)
  if (!response.ok || !response.body) throw new Error(`Could not download the label reader (${response.status}).`)
  const reader = response.body.getReader()
  const chunks: BlobPart[] = []
  for (;;) {
    const { done, value } = await reader.read()
    if (done) return chunks
    chunks.push(value)
    onBytes(value.byteLength)
  }
}

/** Returns blob URLs for every file. `onProgress` is only called when something must be downloaded. */
export async function loadOcrAssets(onProgress: (fraction: number) => void): Promise<OcrAssetUrls> {
  const cache = await openCache()
  const entries = Object.entries(OCR_ASSETS)
  const cached = await Promise.all(entries.map(([, asset]) => cache?.match(asset.url)))
  const total = entries.reduce((sum, [, asset], index) => sum + (cached[index] ? 0 : asset.size), 0)
  let loaded = 0
  let percent = -1
  const report = (bytes: number) => {
    loaded += bytes
    // Hold at 99% until every file has arrived, in case a size above is stale.
    const next = Math.min(99, Math.floor((loaded / total) * 100))
    if (next > percent) onProgress((percent = next) / 100)
  }
  if (total) report(0)

  const blobs = await Promise.all(entries.map(async ([, asset], index) => {
    const hit = cached[index]
    if (hit) return new Blob([await hit.arrayBuffer()], { type: asset.type })
    const blob = new Blob(await download(asset.url, report), { type: asset.type })
    // A full or blocked cache only costs a re-download next time.
    await cache?.put(asset.url, new Response(blob, { headers: { 'Content-Type': asset.type } })).catch(() => {})
    return blob
  }))
  if (total) onProgress(1)

  // Drop files left behind by an earlier version.
  const current = new Set<string>(entries.map(([, asset]) => asset.url))
  for (const request of (await cache?.keys()) ?? []) {
    if (!current.has(request.url)) await cache?.delete(request)
  }

  // Patched after caching, so files cached by an earlier version are covered too.
  const script = new Blob([lowerOrtMemoryCeiling(await blobs[0]!.text())], { type: OCR_ASSETS.mjs.type })
  return Object.fromEntries(entries.map(([name], index) =>
    [name, URL.createObjectURL(name === 'mjs' ? script : blobs[index]!)])) as OcrAssetUrls
}

export async function clearOcrAssets(): Promise<void> {
  await globalThis.caches?.delete(OCR_ASSET_CACHE)
}
