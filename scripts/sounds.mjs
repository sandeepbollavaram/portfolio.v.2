/**
 * The music and the sounds of the site.
 *
 *   npm run sounds              makes public/sound/ and src/data/sounds.json from assets/sound/ (needs ffmpeg)
 *   npm run sounds -- --make    first asks ElevenLabs for every sound that is not in assets/sound/ yet (or only for the
 *                               ones named after it). Needs ELEVENLABS_API_KEY in the environment, and costs credits.
 *
 * The wind is not here: the browser makes it, so that it can follow the scrolling (src/lib/player.ts).
 * To get a sound again, delete its file in assets/sound/ and run it with --make.
 */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const RAW = 'assets/sound'
const OUT = 'public/sound'
const API = 'https://api.elevenlabs.io'

/**
 * `loud` is the loudness in the file (LUFS for the music, the peak in dB for the short sounds).
 * `loop`: the music moves in steps of three seconds and ends on the chord it starts with. After this many seconds it begins
 * again, on the beat, while the last chord still rings out. For new music, look for a new number.
 */
const sounds = {
  music: {
    music: true,
    seconds: 68,
    loop: 60,
    loud: -21,
    prompt:
      'Weightless, warm ambient piece for floating slowly through a bright blue sky. Soft felt piano with long pauses, airy synth pads that breathe in and out, a few gentle kalimba notes like drops of light, wide open reverb. Calm, hopeful, a little playful. Free tempo: no drums, no beat, no bass drops, no vocals. The same quiet level from the first second to the last, no intro and no ending, made to loop softly in the background of a website.',
  },
  land: { seconds: 1.4, loud: -5, prompt: 'A person drops softly into a padded office chair: one short cushioned thump with a small puff of air, close and dry, no voice' },
  chair: { seconds: 1.6, loud: -8, prompt: 'An empty office chair rolls away quickly on small plastic wheels across a smooth floor, short, light creak at the end, dry' },
  chute: { seconds: 2.4, loud: -5, prompt: 'A parachute opens: fabric unfolds with a deep soft whoomp, then flutters briefly in the wind' },
  paper: { seconds: 1, loud: -8, prompt: 'One sheet of paper swishes quickly through the air, light and crisp, very short' },
  letter: { seconds: 1, loud: -10, prompt: 'One soft bright kalimba note with a tiny sparkle, gentle reward sound in a calm paper game' },
  home: { seconds: 2.4, loud: -8, prompt: 'Three soft rising kalimba notes with a warm airy tail, a gentle success sound in a calm game about paper planes' },
}

const ffmpeg = (...args) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { maxBuffer: 1 << 28 })
/** ffmpeg writes what it measured to stderr */
const measure = (file, filter) => {
  try {
    return execFileSync(process.platform === 'win32' ? 'cmd' : 'sh', process.platform === 'win32' ? ['/d', '/s', '/c', `ffmpeg -hide_banner -nostats -i "${file}" -af ${filter} -f null - 2>&1`] : ['-c', `ffmpeg -hide_banner -nostats -i "${file}" -af ${filter} -f null - 2>&1`], { encoding: 'utf8', windowsVerbatimArguments: true })
  } catch (e) {
    throw new Error(`ffmpeg could not measure ${file}: ${e.stdout}`)
  }
}

async function ask(path, body) {
  const key = process.env.ELEVENLABS_API_KEY
  if (!key) throw new Error('ELEVENLABS_API_KEY is not set')
  const res = await fetch(API + path, body && { method: 'POST', headers: { 'xi-api-key': key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) } || { headers: { 'xi-api-key': key } })
  if (!res.ok) throw new Error(`ElevenLabs ${path.split('?')[0]}: ${res.status} ${(await res.text()).slice(0, 300)}`)
  return res
}
const used = async () => (await (await ask('/v1/user/subscription')).json()).character_count

mkdirSync(RAW, { recursive: true })
mkdirSync(OUT, { recursive: true })
const raw = (id) => join(RAW, `${id}.mp3`)

if (process.argv[2] === '--make') {
  const only = process.argv.slice(3)
  const missing = Object.entries(sounds).filter(([id]) => !existsSync(raw(id)) && (!only.length || only.includes(id)))
  const before = await used()
  console.log(`${missing.length} sounds to make: ${missing.map(([id]) => id).join(', ')}`)
  for (const [id, s] of missing) {
    const res = s.music
      ? await ask('/v1/music?output_format=mp3_44100_128', { prompt: s.prompt, music_length_ms: s.seconds * 1000, model_id: 'music_v2_5', force_instrumental: true })
      : await ask('/v1/sound-generation?output_format=mp3_44100_128', { text: s.prompt, duration_seconds: s.seconds, prompt_influence: 0.6, model_id: 'eleven_text_to_sound_v2' })
    writeFileSync(raw(id), Buffer.from(await res.arrayBuffer()))
    console.log(`  ${id} ready`)
  }
  console.log(`credits used: ${(await used()) - before}`)
}

const list = {}
const keep = new Set()
for (const [id, s] of Object.entries(sounds)) {
  if (!existsSync(raw(id))) {
    console.log(`  ${id} is missing: run it with --make`)
    continue
  }
  const wav = join(tmpdir(), `sound-${process.pid}-${id}.wav`)
  const length = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', raw(id)], { encoding: 'utf8' }))
  if (s.loop) {
    // The file is a little longer than the loop and repeats itself there, so the exact place where a browser starts to
    // play an mp3 does not matter.
    const more = 0.4
    const rest = length - s.loop
    const blend = `[0:a]atrim=0:${s.loop},asetpts=N/SR/TB,afade=t=in:d=0.01[a];[0:a]atrim=start=${s.loop},asetpts=N/SR/TB,afade=t=out:st=${(rest / 2).toFixed(2)}:d=${(rest / 2).toFixed(2)},apad=whole_dur=${s.loop}[b];[a][b]amix=inputs=2:normalize=0:duration=first,asplit[c][d];[d]atrim=0:${more},asetpts=N/SR/TB[e];[c][e]concat=n=2:v=0:a=1[out]`
    ffmpeg('-i', raw(id), '-filter_complex', blend, '-map', '[out]', '-ar', '44100', '-c:a', 'pcm_f32le', wav)
    const now = Number(/I:\s+(-?[\d.]+) LUFS/.exec(measure(wav, 'ebur128').split('Summary:')[1])[1])
    s.gain = s.loud - now
  } else {
    // no silence before a short sound: it has to come exactly when he lands
    ffmpeg('-i', raw(id), '-af', 'silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.004,areverse,silenceremove=start_periods=1:start_threshold=-52dB,afade=t=in:d=0.05,areverse', '-ac', '1', '-ar', '44100', wav)
    s.gain = s.loud - Number(/max_volume: (-?[\d.]+) dB/.exec(measure(wav, 'volumedetect'))[1])
  }
  const mp3 = join(tmpdir(), `sound-${process.pid}-${id}.mp3`)
  ffmpeg('-i', wav, '-af', `volume=${s.gain.toFixed(2)}dB,alimiter=limit=0.89:level=0`, '-c:a', 'libmp3lame', '-b:a', '80k', '-map_metadata', '-1', '-id3v2_version', '0', mp3)
  const bytes = readFileSync(mp3)
  const file = `${id}-${createHash('sha256').update(bytes).digest('hex').slice(0, 8)}.mp3`
  writeFileSync(join(OUT, file), bytes)
  keep.add(file)
  list[id] = s.loop ? { file, loop: s.loop } : { file }
  rmSync(wav)
  rmSync(mp3)
  console.log(`  ${file}  ${(bytes.length / 1024).toFixed(0)} KB  ${s.loop ? `loop of ${s.loop} s` : `${length.toFixed(2)} s`}  gain ${s.gain.toFixed(1)} dB`)
}
// only files that this script made itself
for (const file of readdirSync(OUT)) if (!keep.has(file) && /^[a-z]+-[0-9a-f]{8}\.mp3$/.test(file)) rmSync(join(OUT, file))
writeFileSync('src/data/sounds.json', `${JSON.stringify(list, null, 2)}\n`)
console.log(`${keep.size} sounds`)
