// Makes one picture with fal.ai and saves it. The key is read from .env.local and never printed.
// node scripts/make-picture.mjs <output.png> "<what to draw>" [landscape_16_9 | square_hd | 1536x640 | ...] [seed]
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const key = readFileSync(join(root, '.env.local'), 'utf8').match(/^FAL_KEY=(.+)$/m)?.[1]?.trim()
const [out, prompt, size = 'landscape_16_9', seed = '7'] = process.argv.slice(2)
const shape = /^\d+x\d+$/.test(size) ? { width: Number(size.split('x')[0]), height: Number(size.split('x')[1]) } : size
if (!key) throw new Error('FAL_KEY is missing from .env.local')
if (!out || !prompt) throw new Error('Usage: make-picture.mjs <output.png> "<prompt>" [size] [seed]')

const res = await fetch('https://fal.run/fal-ai/flux/dev', {
  method: 'POST',
  headers: { Authorization: `Key ${key}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({ prompt, image_size: shape, num_inference_steps: 32, guidance_scale: 3.5, seed: Number(seed), output_format: 'png' }),
  signal: AbortSignal.timeout(120_000),
})
if (!res.ok) throw new Error(`fal.ai answered ${res.status}: ${(await res.text()).slice(0, 200)}`)
const { images } = await res.json()
const pic = await fetch(images[0].url, { signal: AbortSignal.timeout(60_000) })
writeFileSync(out, Buffer.from(await pic.arrayBuffer()))
console.log(`saved ${out} (${images[0].width} x ${images[0].height})`)
