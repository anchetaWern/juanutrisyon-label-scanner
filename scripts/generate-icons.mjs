// Generates the PWA icons: the leaf mark with a magnifying glass overlay.
// Run: node scripts/generate-icons.mjs  (source: scripts/assets/leaf-source.png)
import sharp from 'sharp'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'icons')
const source = join(dirname(fileURLToPath(import.meta.url)), 'assets', 'leaf-source.png')
const GREEN = '#598D21'

// Magnifier drawn on a 512 canvas: lens centred at (350,350), handle to the bottom-right.
const magnifier = (size) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
  <g stroke-linecap="round" fill="none">
    <line x1="388" y1="388" x2="470" y2="470" stroke="#fff" stroke-width="64"/>
    <circle cx="340" cy="340" r="82" fill="#fff" stroke="#fff" stroke-width="30"/>
    <line x1="388" y1="388" x2="468" y2="468" stroke="${GREEN}" stroke-width="40"/>
    <circle cx="340" cy="340" r="82" fill="#fff" fill-opacity=".92" stroke="${GREEN}" stroke-width="30"/>
  </g></svg>`)

async function compose({ size, scale = 1, background }) {
  const inner = Math.round(size * scale)
  const offset = Math.round((size - inner) / 2)
  const leaf = await sharp(source).resize(inner, inner).toBuffer()
  const mag = await sharp(magnifier(512)).resize(inner, inner).toBuffer()
  return sharp({ create: { width: size, height: size, channels: 4, background: background ?? { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: leaf, left: offset, top: offset }, { input: mag, left: offset, top: offset }])
    .png()
}

const white = '#ffffff'
await (await compose({ size: 192 })).toFile(join(dir, 'icon-192x192.png'))
await (await compose({ size: 512 })).toFile(join(dir, 'icon-512x512.png'))
await (await compose({ size: 512, scale: 0.7, background: white })).toFile(join(dir, 'icon-maskable-512x512.png'))
await (await compose({ size: 180, scale: 0.84, background: white })).toFile(join(dir, 'apple-touch-icon.png'))
await (await compose({ size: 32 })).toFile(join(dir, 'favicon-32x32.png'))
console.log('icons written')
