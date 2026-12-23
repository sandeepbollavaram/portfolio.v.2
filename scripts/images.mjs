// Makes every picture on the site from the originals in assets/.
// Each one is saved as AVIF and WebP in a few widths, with a short code in its name that changes
// when the picture changes, so browsers can keep it for a year.
// Output: public/img/*  and  src/data/images.json
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const src = join(root, 'assets')
const out = join(root, 'public', 'img')
const list = join(root, 'src', 'data', 'images.json')
mkdirSync(out, { recursive: true })
sharp.concurrency(2)

const settings = {
  people: { widths: [360, 700, 1080, 1536], avif: 58, webp: 82, prefix: '' },
  clouds: { widths: [500, 1000, 1500], big: { bank: [1400, 2800] }, avif: 48, webp: 74, prefix: 'cloud-' },
  screens: { widths: [480, 800, 1200, 1700], avif: 56, webp: 80, prefix: '' },
  posters: { widths: [640, 1280], avif: 50, webp: 76, prefix: 'poster-' },
  films: { widths: [480, 800, 1200, 1800], avif: 52, webp: 78, prefix: 'film-' },
}

// The code depends on the picture and on the settings above.
const code = (file, set) => createHash('sha1').update(readFileSync(file)).update(JSON.stringify(set)).digest('hex').slice(0, 8)

const jobs = []
const images = {}
for (const [folder, set] of Object.entries(settings)) {
  const dir = join(src, folder)
  if (!existsSync(dir)) continue
  for (const file of readdirSync(dir)) {
    const path = join(dir, file)
    const name = set.prefix + file.replace(/\.\w+$/, '')
    const id = code(path, set)
    jobs.push(async () => {
      const { width, height } = await sharp(path).metadata()
      const wanted = set.big?.[file.replace(/\.\w+$/, '')] ?? set.widths
      const widths = [...new Set(wanted.map((w) => Math.min(w, width)))]
      images[name] = { id, w: width, h: height, widths }
      for (const w of widths) {
        const base = join(out, `${name}-${id}-${w}`)
        if (existsSync(`${base}.avif`) && existsSync(`${base}.webp`)) continue
        const buf = await sharp(path).resize({ width: w }).png({ compressionLevel: 1 }).toBuffer()
        await sharp(buf).avif({ quality: set.avif, effort: 4 }).toFile(`${base}.avif`)
        await sharp(buf).webp({ quality: set.webp, alphaQuality: 90, effort: 4 }).toFile(`${base}.webp`)
      }
    })
  }
}

const started = Date.now()
await Promise.all(Array.from({ length: 5 }, async () => { while (jobs.length) await jobs.shift()() }))

const sorted = Object.fromEntries(Object.entries(images).sort(([a], [b]) => a.localeCompare(b)))
writeFileSync(list, JSON.stringify(sorted, null, 1) + '\n')

// clear out files this script made earlier that no picture uses now
const wanted = new Set(Object.entries(sorted).flatMap(([n, i]) => i.widths.flatMap((w) => [`${n}-${i.id}-${w}.avif`, `${n}-${i.id}-${w}.webp`])))
let removed = 0
for (const f of readdirSync(out)) if (!wanted.has(f)) { rmSync(join(out, f)); removed++ }
console.log(`${Object.keys(sorted).length} pictures, ${wanted.size} files, ${removed} old files removed, ${((Date.now() - started) / 1000).toFixed(0)} s`)
