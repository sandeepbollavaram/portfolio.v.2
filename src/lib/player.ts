import sounds from '@/data/sounds.json'
import { clamp } from './screen'

const { music, ...short } = sounds
export type Cue = keyof typeof short

/** how loud everything is, from 0 to 1 */
const MUSIC = 0.55
const CUES = 0.6
/** the wind while nothing moves, and at full speed */
const CALM = 0.012
const STORM = 0.2

/** Five seconds of soft noise. Played in a loop through a filter it is the wind. */
function noise(ctx: BaseAudioContext) {
  const buffer = ctx.createBuffer(2, ctx.sampleRate * 5, ctx.sampleRate)
  for (let side = 0; side < 2; side++) {
    const data = buffer.getChannelData(side)
    let a = 0
    let b = 0
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1
      a = 0.985 * a + white * 0.12
      b = 0.86 * b + white * 0.18
      data[i] = a * 0.7 + b * 0.5
    }
  }
  return buffer
}

/** Plays the music, the wind and the short sounds. Only loaded when a visitor turns the sound on, see sound.ts. */
export function makePlayer(ctx: AudioContext) {
  const out = ctx.createGain()
  out.gain.value = 0
  out.connect(ctx.destination)

  const load = async (file: string) => {
    const res = await fetch(`/sound/${file}`)
    if (!res.ok) throw new Error(`${file}: ${res.status}`)
    return ctx.decodeAudioData(await res.arrayBuffer())
  }

  // ---------- short sounds ----------
  const ready = new Map<Cue, AudioBuffer>()
  const last = new Map<Cue, number>()
  for (const [name, { file }] of Object.entries(short)) {
    // without its file a sound is simply missing; the page does not need it
    load(file).then((buffer) => ready.set(name as Cue, buffer), () => {})
  }

  /** `x` is the place on the screen, 0 is left and 1 is right */
  const play = (name: Cue, x = 0.5, loud = 1) => {
    const buffer = ready.get(name)
    const now = ctx.currentTime
    if (!buffer || ctx.state !== 'running' || now - (last.get(name) ?? -1) < 0.09) return
    last.set(name, now)
    const source = ctx.createBufferSource()
    source.buffer = buffer
    // never exactly the same twice
    source.playbackRate.value = 0.96 + Math.random() * 0.08
    const gain = ctx.createGain()
    gain.gain.value = CUES * loud
    const pan = ctx.createStereoPanner()
    pan.pan.value = clamp((x - 0.5) * 1.2, -0.6, 0.6)
    source.connect(gain).connect(pan).connect(out)
    source.start()
  }

  // ---------- wind ----------
  const air = ctx.createBufferSource()
  air.buffer = noise(ctx)
  air.loop = true
  const tone = ctx.createBiquadFilter()
  tone.type = 'lowpass'
  tone.frequency.value = 320
  tone.Q.value = 0.4
  const force = ctx.createGain()
  force.gain.value = CALM
  air.connect(tone).connect(force).connect(out)
  // it is never quite even
  const breath = ctx.createOscillator()
  breath.frequency.value = 0.17
  const depth = ctx.createGain()
  depth.gain.value = 90
  breath.connect(depth).connect(tone.frequency)
  air.start()
  breath.start()

  /** a gust that dies down again, from 0 to 1 */
  const gust = (strength: number, seconds = 0.16) => {
    const now = ctx.currentTime
    const s = clamp(strength)
    for (const [param, high, low] of [
      [force.gain, CALM + (STORM - CALM) * s, CALM],
      [tone.frequency, 320 + 1700 * s, 320],
    ] as const) {
      param.cancelScheduledValues(now)
      param.setTargetAtTime(high, now, 0.09)
      param.setTargetAtTime(low, now + seconds, 0.42)
    }
  }

  let y = scrollY
  let when = performance.now()
  const onScroll = () => {
    const now = performance.now()
    // three pixels in a millisecond is a fast swipe
    gust(Math.abs(scrollY - y) / Math.max(8, now - when) / 3)
    y = scrollY
    when = now
  }
  addEventListener('scroll', onScroll, { passive: true })

  // ---------- music ----------
  load(music.file).then(
    (buffer) => {
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.loop = true
      // the file is a little longer than the loop and repeats itself there, see scripts/sounds.mjs
      source.loopStart = 0.2
      source.loopEnd = 0.2 + music.loop
      const gain = ctx.createGain()
      gain.gain.setValueAtTime(0, ctx.currentTime)
      gain.gain.linearRampToValueAtTime(MUSIC, ctx.currentTime + 2.5)
      source.connect(gain).connect(out)
      source.start()
    },
    () => {},
  )

  // ---------- on and off ----------
  let sleep: ReturnType<typeof setTimeout> | undefined
  const fade = (to: number, time: number) => {
    out.gain.cancelScheduledValues(ctx.currentTime)
    out.gain.setTargetAtTime(to, ctx.currentTime, time)
  }
  return {
    play,
    gust,
    on() {
      clearTimeout(sleep)
      ctx.resume().catch(() => {})
      fade(1, 0.25)
    },
    off() {
      clearTimeout(sleep)
      fade(0, 0.1)
      // then the computer has nothing to do for it any more
      sleep = setTimeout(() => ctx.suspend().catch(() => {}), 600)
    },
  }
}

export type Player = ReturnType<typeof makePlayer>
