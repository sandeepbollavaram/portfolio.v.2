// Makes the web versions of the 19 project videos: smaller files that start playing at once.
// Source: ../videos/<slug>/brag.mp4 and captions.vtt    Output: public/video/<slug>.mp4 and .vtt
// Run one or a few:  node scripts/videos.mjs vayu alos
import { execFile } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readdirSync, renameSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const run = promisify(execFile)
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const from = join(root, '..', 'videos')
const to = join(root, 'public', 'video')
mkdirSync(to, { recursive: true })

const all = readdirSync(from).filter((s) => existsSync(join(from, s, 'brag.mp4')))
const only = process.argv.slice(2)
const todo = only.length ? all.filter((s) => only.includes(s)) : all

const one = async (slug) => {
  const out = join(to, `${slug}.mp4`)
  const part = join(to, `${slug}.part.mp4`)
  const started = Date.now()
  await run('ffmpeg', [
    '-v', 'error', '-y', '-i', join(from, slug, 'brag.mp4'),
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '27', '-pix_fmt', 'yuv420p',
    '-profile:v', 'high', '-g', '60', '-threads', '4',
    '-c:a', 'aac', '-b:a', '112k', '-ar', '48000',
    '-movflags', '+faststart', '-map_metadata', '-1', part,
  ])
  renameSync(part, out)
  copyFileSync(join(from, slug, 'captions.vtt'), join(to, `${slug}.vtt`))
  const mb = (f) => (statSync(f).size / 1048576).toFixed(1)
  console.log(`${slug}: ${mb(join(from, slug, 'brag.mp4'))} MB -> ${mb(out)} MB in ${((Date.now() - started) / 1000).toFixed(0)} s`)
}

const queue = [...todo]
await Promise.all([0, 1].map(async () => { while (queue.length) await one(queue.shift()) }))
