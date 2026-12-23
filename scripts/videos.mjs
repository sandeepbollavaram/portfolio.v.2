// Makes the web versions of the project videos: smaller files that start playing at once.
// Every project has two: the short video (brag.mp4, captions.vtt) and the walkthrough (walkthrough.mp4 and .vtt).
// A third, tiny one is cut from the walkthrough: the seconds that play without sound in the big print on the page.
// Source: ../videos/<slug>/    Output: public/video/<slug>.mp4 and .vtt, <slug>-walk.mp4 and .vtt, <slug>-peek.mp4,
// and the first picture of those seconds in assets/films/<slug>.jpg (run "npm run images" after it)
// Run one or a few:  node scripts/videos.mjs vayu alos        only one kind:  node scripts/videos.mjs walk vayu
import { execFile } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, renameSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { projects } from '../src/data/projects.ts'

const run = promisify(execFile)
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const from = join(root, '..', 'videos')
const to = join(root, 'public', 'video')
const stills = join(root, 'assets', 'films')
for (const dir of [to, stills]) mkdirSync(dir, { recursive: true })

const sound = ['-c:a', 'aac', '-b:a', '112k', '-ar', '48000']
const kinds = {
  short: { video: 'brag.mp4', words: 'captions.vtt', end: '', settings: ['-preset', 'medium', '-g', '60', ...sound], crf: 27, limit: 10 },
  walk: { video: 'walkthrough.mp4', words: 'walkthrough.vtt', end: '-walk', settings: ['-preset', 'slow', '-g', '150', ...sound], crf: 28, limit: 10 },
  peek: { video: 'walkthrough.mp4', end: '-peek', settings: ['-preset', 'slow', '-an', '-vf', 'scale=1280:-2'], crf: 26, limit: 0.9 },
}
// the videos are made from pictures and carry no name for their colours; without it a browser shows them slightly off
const colours = ['-bsf:v', 'h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=6:video_full_range_flag=0']

const args = process.argv.slice(2)
const wanted = Object.keys(kinds).filter((k) => args.includes(k))
const only = args.filter((a) => !(a in kinds))
const todo = projects
  .filter((p) => !only.length || only.includes(p.slug))
  .flatMap((p) => (wanted.length ? wanted : Object.keys(kinds)).map((k) => [p, kinds[k]]))
  .filter(([p, { video }]) => existsSync(join(from, p.slug, video)) || console.log(`${p.slug}: ${video} is missing`))

const mb = (file) => statSync(file).size / 1048576
const one = async ([{ slug, walk }, { video, words, end, settings, crf, limit }]) => {
  const source = join(from, slug, video)
  const out = join(to, `${slug}${end}.mp4`)
  const part = join(to, `${slug}${end}.part.mp4`)
  const cut = end === '-peek' ? ['-ss', String(walk.peek[0]), '-t', String(walk.peek[1])] : []
  const started = Date.now()
  let quality = crf
  // a file that comes out too big is made again with a little less quality
  for (; ; quality += 2) {
    await run('ffmpeg', [
      '-v', 'error', '-y', ...cut, '-i', source,
      '-c:v', 'libx264', ...settings, '-crf', String(quality), '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-threads', '4', ...colours,
      '-movflags', '+faststart', '-map_metadata', '-1', part,
    ])
    if (mb(part) < limit || quality >= crf + 8) break
  }
  renameSync(part, out)
  if (words) copyFileSync(join(from, slug, words), join(to, `${slug}${end}.vtt`))
  else await run('ffmpeg', ['-v', 'error', '-y', '-ss', String(walk.peek[0]), '-i', source, '-frames:v', '1', '-q:v', '2', join(stills, `${slug}.jpg`)])
  console.log(`${slug}${end}: ${mb(source).toFixed(1)} MB -> ${mb(out).toFixed(2)} MB (quality ${quality}) in ${((Date.now() - started) / 1000).toFixed(0)} s`)
}

const queue = [...todo]
await Promise.all([0, 1].map(async () => { while (queue.length) await one(queue.shift()) }))
