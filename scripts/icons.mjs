// Makes the browser tab icon and the phone home screen icon from src/app/icon.svg.
// Output: src/app/favicon.ico  and  src/app/apple-icon.png
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const app = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'app')
const svg = readFileSync(join(app, 'icon.svg'), 'utf8')
const png = (source, size) => sharp(Buffer.from(source), { density: (72 * size) / 16 }).resize(size, size).png({ compressionLevel: 9 }).toBuffer()

// Phones round the corners themselves, so this one is a full square.
writeFileSync(join(app, 'apple-icon.png'), await png(svg.replace(/ rx="\d+"/, ''), 180))

// An .ico file is a small table followed by the pictures.
const sizes = [16, 32, 48]
const pictures = await Promise.all(sizes.map((size) => png(svg, size)))
const head = Buffer.alloc(6 + 16 * sizes.length)
head.writeUInt16LE(1, 2)
head.writeUInt16LE(sizes.length, 4)
let at = head.length
sizes.forEach((size, i) => {
  const row = 6 + 16 * i
  head.writeUInt8(size, row)
  head.writeUInt8(size, row + 1)
  head.writeUInt16LE(1, row + 4)
  head.writeUInt16LE(32, row + 6)
  head.writeUInt32LE(pictures[i].length, row + 8)
  head.writeUInt32LE(at, row + 12)
  at += pictures[i].length
})
writeFileSync(join(app, 'favicon.ico'), Buffer.concat([head, ...pictures]))
console.log(`apple-icon.png and favicon.ico (${at} bytes)`)
