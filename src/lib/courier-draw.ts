// Draws Cloud Courier on a canvas and keeps it running. The rules of the flight are in courier.ts.
import images from '@/data/images.json'
import { FOOT, HEAD, height, letters, retry, route, SEA, start, step, STEP, TOP, type Flight, type Point } from './courier'
import { clamp, ease, mix, WIDE } from './screen'

/** Flying: ready, fly, paused, landed, low, high. Turn by turn: choose, glide, home, under, past, and moving in between. */
export type Stage = 'ready' | 'fly' | 'paused' | 'landed' | 'low' | 'high' | 'choose' | 'glide' | 'home' | 'under' | 'past' | 'moving'
export type News = { stage: Stage; letters: number; hint?: 'lift' | 'land' }

type Pen = CanvasRenderingContext2D
type PicName = keyof typeof images

const INK = '#121a24'
const YELLOW = '#f5c518'
const TILE = 2600 // the sea of clouds repeats after this many units

/** always the same "random" number between 0 and 1 for the same n */
const dice = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return s - Math.floor(s)
}

const load = async (name: PicName, width: number, tries = 3): Promise<HTMLImageElement> => {
  const { id, widths } = images[name]
  const picture = new Image()
  picture.src = `/img/${name}-${id}-${widths.find((w) => w >= width) ?? widths[widths.length - 1]}.webp`
  try {
    await picture.decode()
  } catch (error) {
    // a busy browser may refuse to decode a picture that did arrive
    if (!picture.naturalWidth) {
      if (tries <= 1) throw error
      await new Promise((again) => setTimeout(again, 900))
      return load(name, width, tries - 1)
    }
  }
  return picture
}

const box = (pen: Pen, x: number, y: number, w: number, h: number, r: number) => {
  pen.beginPath()
  pen.moveTo(x + r, y)
  pen.arcTo(x + w, y, x + w, y + h, r)
  pen.arcTo(x + w, y + h, x, y + h, r)
  pen.arcTo(x, y + h, x, y, r)
  pen.arcTo(x, y, x + w, y, r)
  pen.closePath()
}

/** Draws something once, so that it can be stamped many times */
const stamp = (w: number, h: number, sharp: number, paint: (pen: Pen) => void) => {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(w * sharp)
  canvas.height = Math.ceil(h * sharp)
  const pen = canvas.getContext('2d')!
  pen.scale(sharp, sharp)
  paint(pen)
  return canvas
}

/** Points at equal distances along a line */
const beads = (line: (t: number) => Point, steps: number, gap: number) => {
  const dots: Point[] = []
  let last = line(0)
  let rest = 0
  for (let i = 1; i <= steps; i++) {
    const next = line(i / steps)
    const long = Math.hypot(next.x - last.x, next.y - last.y)
    for (; rest < long; rest += gap) dots.push({ x: mix(last.x, next.x, rest / long), y: mix(last.y, next.y, rest / long) })
    rest -= long
    last = next
  }
  return dots
}

/** The same picture in the light of the evening */
const sunset = (picture: HTMLImageElement | HTMLCanvasElement) =>
  stamp(picture.width, picture.height, 1, (pen) => {
    pen.drawImage(picture, 0, 0)
    pen.globalCompositeOperation = 'source-atop'
    pen.fillStyle = 'rgba(255, 172, 92, 0.2)'
    pen.fillRect(0, 0, picture.width, picture.height)
  })

const bend = (a: Point, b: Point, c: Point, t: number): Point => ({
  x: mix(mix(a.x, b.x, t), mix(b.x, c.x, t), t),
  y: mix(mix(a.y, b.y, t), mix(b.y, c.y, t), t),
})

/** The turn by turn version fits on one screen. These are the places in the design, for a computer and for a phone. */
const short = {
  wide: { w: 1440, h: 900, sea: 661, size: 0.96, line: { x: 210, y: 250, w: 980, h: 280 }, strip: { x: 1050, y: 596, w: 330, size: 0.92 }, hill: { x: 440, y: 345, w: 500 } },
  phone: { w: 390, h: 844, sea: 527, size: 0.6, line: { x: 59, y: 290, w: 246, h: 190 }, strip: { x: 190, y: 500, w: 186, size: 0.46 }, hill: { x: 76, y: 368, w: 236 } },
}
// the dotted line of the design, in parts of its box: three curves
const curves = [0, 170, 120, 190, 170, 0, 350, 0, 550, 0, 650, 0, 730, 80, 800, 150, 850, 270, 980, 280]

type Parts = { canvas: HTMLCanvasElement; dusk: HTMLElement; head: HTMLElement; bar: () => HTMLElement | null; tell: (news: News) => void }

export function courier({ canvas, dusk, head, bar, tell }: Parts) {
  const pen = canvas.getContext('2d')!
  const still = matchMedia('(prefers-reduced-motion: reduce)')

  // ---------- size ----------
  let W = 0
  let H = 0
  let sharp = 1
  let wide = true
  let level = 0 // where the clouds at the bottom begin, in pixels
  let k = 1 // pixels in one unit
  // On a phone the words need the lower part of the screen. While he flies there are none, so the flight gets all of it.
  let words = { level, k }
  let sky = words
  let open = 0 // 0: room for the words, 1: the whole screen
  let roof = 0 // units of sky above the game, on a tall screen
  let own = short.wide
  let v = 1 // pixels in one pixel of the design

  // ---------- pictures ----------
  const art: Partial<Record<PicName, HTMLImageElement>> = {}
  let set = false // the pictures are here, so he can fly
  let sea: HTMLCanvasElement[] = [] // by day and in the evening
  let painted = 0 // how fine the sea was painted
  const warm: Partial<Record<PicName, HTMLCanvasElement>> = {}
  let rain: HTMLCanvasElement | undefined
  let shown = 0
  const envelope = stamp(72, 56, 3, (p) => {
    p.translate(36, 28)
    p.lineWidth = 4.5
    p.lineJoin = 'round'
    p.strokeStyle = INK
    p.fillStyle = '#fff'
    box(p, -30, -20, 60, 40, 7)
    p.fill()
    p.stroke()
    p.beginPath()
    p.moveTo(-27, -16)
    p.lineTo(0, 6)
    p.lineTo(27, -16)
    p.stroke()
    p.fillStyle = YELLOW
    p.beginPath()
    p.arc(0, 5, 7.5, 0, 7)
    p.fill()
    p.lineWidth = 3.5
    p.stroke()
  })
  const streak = (color: string, turn: number) =>
    stamp(turn % 2 ? 128 : 8, turn % 2 ? 8 : 128, 1, (p) => {
      const line = turn === 0 ? p.createLinearGradient(0, 0, 0, 128) : turn === 2 ? p.createLinearGradient(0, 128, 0, 0) : p.createLinearGradient(0, 0, 128, 0)
      line.addColorStop(0, `rgba(${color}, 1)`)
      line.addColorStop(1, `rgba(${color}, 0)`)
      p.fillStyle = line
      box(p, 0, 0, turn % 2 ? 128 : 8, turn % 2 ? 8 : 128, 4)
      p.fill()
    })
  const light = '255, 255, 255'
  const dark = '66, 126, 178'
  const lines = { up: [streak(light, 0), streak(dark, 0)], down: [streak(light, 2), streak(dark, 2)], by: [streak(light, 1), streak(dark, 1)] }

  // ---------- the game ----------
  let stage: Stage = 'ready'
  let flight: Flight = start(route(Math.random() * 1e9))
  let dots: Point[] = []
  let hold = false
  let rest = 0 // time that is not yet worth a step
  let clock = 0
  let since = 0 // clock when the stage changed
  let changed = 0 // the same in real time, which also runs in a break
  let lead = 0 // how far the camera is behind him
  let camera = 0
  let drift = 0 // speed of the camera when it no longer follows him
  let pitch = 0
  let told: News = { stage, letters: 0 }
  let drops: { x: number; y: number; at: number }[] = []
  let passed: number[] = []
  let frame = 0
  let last = 0
  let evening = 0
  // turn by turn
  let track: Point[] = []
  let guy = { x: 0, y: 0, turn: 0 }
  let part = 0 // how much of the dotted line is behind him
  let move: { path: (t: number) => Point; from: number; to: number; time: number; at: number; then: Spot; parts: [number, number] } | undefined

  const news = (next: Partial<News>) => {
    const now = { ...told, ...next }
    if (now.stage === told.stage && now.letters === told.letters && now.hint === told.hint) return
    if (now.stage !== told.stage) {
      since = clock
      changed = performance.now()
    }
    told = now
    stage = now.stage
    tell(now)
  }

  const calm = () => stage === 'choose' || stage === 'glide' || stage === 'home' || stage === 'under' || stage === 'past' || stage === 'moving'

  const along = (t: number): Point => {
    const { x, y, w, h } = own.line
    const i = Math.min(2, Math.floor(t * 3))
    const s = t * 3 - i
    const at = (n: number, side: 0 | 1) => (side ? y + (curves[i * 6 + n * 2 + 1]! / 280) * h : x + (curves[i * 6 + n * 2]! / 980) * w)
    const cubic = (side: 0 | 1) => (1 - s) ** 3 * at(0, side) + 3 * (1 - s) ** 2 * s * at(1, side) + 3 * (1 - s) * s * s * at(2, side) + s ** 3 * at(3, side)
    return { x: cubic(0), y: cubic(1) }
  }
  const calls = [1 / 3, 2 / 3] // both wind calls are where two curves meet
  /** Where he is on each screen of the turn by turn version */
  const spots = () => {
    const { strip, size } = own
    const a = along(0)
    const b = along(0.46)
    return {
      choose: { x: wide ? a.x - 17 : 88, y: wide ? a.y : a.y - 26, turn: -8 },
      glide: { x: b.x, y: b.y - 22 * size, turn: 4 },
      home: { x: strip.x + strip.w * (wide ? 0.36 : 0.3), y: strip.y - FOOT * size, turn: 0 },
      under: { x: own.w * (wide ? 0.59 : 0.74), y: own.sea + (wide ? 22 : -32), turn: 25 },
      past: { x: own.w * 0.87, y: own.line.y - 12 * size, turn: -15 },
    }
  }
  type Spot = keyof ReturnType<typeof spots>
  const rad = (degrees: number) => (degrees * Math.PI) / 180
  const pose = (spot: Spot) => ({ ...spots()[spot], turn: rad(spots()[spot].turn) })

  const aim = () => {
    level = mix(words.level, sky.level, open)
    k = mix(words.k, sky.k, open)
  }

  const halt = () => {
    if (stage !== 'fly' || flight.state !== 'air') return
    hold = false
    news({ stage: 'paused' })
  }

  const measure = () => {
    const before = W
    W = canvas.clientWidth
    H = canvas.clientHeight
    sharp = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = Math.round(W * sharp)
    canvas.height = Math.round(H * sharp)
    wide = matchMedia(WIDE).matches
    own = wide ? short.wide : short.phone
    v = Math.min(Math.min(W, wide ? 1920 : 560) / own.w, H / own.h)
    const shore = H * (own.sea / own.h)
    words = { level: shore, k: Math.min(shore / SEA, W / 680) }
    sky = words
    if (!wide || H <= 520) {
      // between the top row and some clouds, with the flight in the middle
      const top = head.offsetHeight
      const tall = SEA - TOP + HEAD
      const room = H - top - (W > H ? 50 : 36)
      const near = Math.min(room / tall, W / 680)
      sky = { level: top + tall * near + (room - tall * near) * 0.45, k: near }
    }
    roof = clamp(sky.level / sky.k - SEA, 0, 260)
    // the hints stand below the landing strip
    canvas.parentElement!.style.setProperty('--strip', `${Math.round(sky.level - 62 * sky.k)}px`)
    aim()
    track = beads(along, 90, wide ? 15 : 10)
    if (calm() && stage !== 'moving') guy = pose(stage as Spot)
    paintSea()
    lead = goal()
    camera = flight.x - lead
    // somebody who turns the phone during a flight needs a moment
    if (Math.abs(W - before) > before / 5) halt()
    if (!frame) draw()
  }

  /** The sea of clouds is put together once for this size. It can repeat forever without a seam. */
  const paintSea = () => {
    const fine = Math.min(1.6, Math.max(words.k, sky.k) * sharp)
    if (!set || fine === painted) return
    painted = fine
    const clouds: [PicName, number, number, number][] = [
      ['cloud-tall', 380, 6, 600],
      ['cloud-puff', 1240, 26, 560],
      ['cloud-round', 2060, 0, 620],
      ['cloud-wide', -140, 62, 900],
      ['cloud-wide', 760, 78, 860],
      ['cloud-tall', 1560, 58, 700],
      ['cloud-long', 180, 176, 1060],
      ['cloud-long', 1050, 168, 1180],
      ['cloud-long', 1960, 180, 1000],
    ]
    const day = stamp(TILE, 460, fine, (p) => {
      for (const [name, x, y, w] of clouds) {
        const picture = art[name]
        if (!picture) continue
        for (const turn of [-TILE, 0, TILE]) p.drawImage(picture, x + turn, y, w, (w * picture.height) / picture.width)
      }
      const fog = p.createLinearGradient(0, 210, 0, 400)
      fog.addColorStop(0, 'rgba(240, 246, 252, 0)')
      fog.addColorStop(1, 'rgba(240, 246, 252, 1)')
      p.fillStyle = fog
      p.fillRect(0, 210, TILE, 250)
    })
    sea = [day, sunset(day)]
  }

  /** he starts near the left edge, like in the design, and moves a little to the right when he flies */
  const goal = () => (stage === 'ready' ? W * (wide ? 0.134 : 0.23) : wide ? Math.max(W * 0.22, 254) : W * 0.24) / k

  // ---------- drawing ----------
  const image = (name: PicName, x: number, y: number, w: number) => {
    const picture = art[name]
    if (!picture) return
    const h = (w * picture.height) / picture.width
    pen.drawImage(picture, x, y, w, h)
    evenly(warm[name], x, y, w, h)
  }

  /** the evening copy comes through on top of what was just drawn */
  const evenly = (copy: HTMLCanvasElement | undefined, x: number, y: number, w: number, h: number) => {
    if (!copy || evening < 0.01) return
    const before = pen.globalAlpha
    pen.globalAlpha = before * evening
    pen.drawImage(copy, x, y, w, h)
    pen.globalAlpha = before
  }

  const waves = (from: number, size: number, y: number, wideness: number) => {
    const w = TILE * size
    for (let at = -(((from % w) + w) % w); at < wideness; at += w) {
      pen.drawImage(sea[0]!, at, y, w, 460 * size)
      evenly(sea[1], at, y, w, 460 * size)
    }
  }

  const dotted = (points: Point[], size: number, isPast: (p: Point, i: number) => boolean) => {
    for (const past of [true, false]) {
      pen.beginPath()
      points.forEach((p, i) => {
        if (isPast(p, i) !== past) return
        pen.moveTo(p.x + size, p.y)
        pen.arc(p.x, p.y, size, 0, 7)
      })
      pen.fillStyle = `rgba(18, 26, 36, ${past ? 0.16 : 0.68})`
      pen.fill()
    }
  }

  const windCall = (p: Point, up: boolean, age: number, size: number) => {
    const on = age >= 0
    pen.save()
    pen.translate(p.x, p.y)
    if (on && age < 0.7) {
      pen.globalAlpha *= 1 - age / 0.7
      pen.strokeStyle = YELLOW
      pen.lineWidth = 6 * size
      pen.beginPath()
      pen.arc(0, 0, (24 + age * 90) * size, 0, 7)
      pen.stroke()
      pen.globalAlpha /= 1 - age / 0.7
    }
    const pop = on ? 1 + 0.35 * Math.exp(-age * 7) : 1
    pen.scale(size * pop, size * pop)
    pen.fillStyle = on ? YELLOW : '#fff'
    pen.strokeStyle = INK
    pen.lineWidth = 5
    pen.beginPath()
    pen.arc(0, 0, 21, 0, 7)
    pen.fill()
    pen.stroke()
    // which way does the air move from here?
    if (up) pen.rotate(Math.PI)
    pen.lineCap = 'round'
    pen.lineJoin = 'round'
    pen.beginPath()
    pen.moveTo(-7, 1)
    pen.lineTo(0, 8)
    pen.lineTo(7, 1)
    pen.moveTo(0, 7)
    pen.lineTo(0, -8)
    pen.stroke()
    pen.restore()
  }

  /** The landing strip and the mailbox at its end. `post`: how many letters have arrived, and when the last one did. */
  const landing = (x: number, y: number, w: number, post: { full: boolean; age: number }) => {
    image('cloud-long', x - w * 0.2 - 60, y - 58, w * 1.4 + 120)
    pen.fillStyle = INK
    box(pen, x, y, w, 28, 14)
    pen.fill()
    pen.fillStyle = YELLOW
    for (let at = x + 28; at < x + w - 40; at += 54) pen.fillRect(at, y + 11, 29, 6)
    pen.save()
    pen.translate(x + w - 58, y)
    pen.fillStyle = INK
    pen.fillRect(-5, -56, 10, 58)
    pen.translate(0, -54)
    const pop = post.age >= 0 ? Math.exp(-post.age * 8) * 0.16 : 0
    pen.scale(1 + pop, 1 - pop)
    pen.strokeStyle = INK
    pen.lineWidth = 5
    pen.lineJoin = 'round'
    // the little flag goes up when everything is delivered
    pen.save()
    pen.translate(34, -26)
    pen.rotate(post.full ? 0 : Math.PI / 2)
    pen.fillStyle = INK
    pen.fillRect(-2.5, -40, 5, 42)
    pen.fillStyle = '#fff'
    pen.fillRect(2, -39, 20, 14)
    pen.strokeRect(2, -39, 20, 14)
    pen.restore()
    pen.fillStyle = YELLOW
    pen.beginPath()
    pen.moveTo(-40, 0)
    pen.lineTo(-40, -30)
    pen.arc(-16, -30, 24, Math.PI, 1.5 * Math.PI)
    pen.lineTo(16, -54)
    pen.arc(16, -30, 24, 1.5 * Math.PI, 2 * Math.PI)
    pen.lineTo(40, 0)
    pen.closePath()
    pen.fill()
    pen.stroke()
    pen.beginPath()
    pen.lineCap = 'round'
    pen.moveTo(-19, -31)
    pen.lineTo(19, -31)
    pen.stroke()
    pen.restore()
  }

  const letter = (x: number, y: number, turn: number, size: number, alpha = 1) => {
    pen.save()
    pen.globalAlpha *= alpha
    pen.translate(x, y)
    pen.rotate(turn)
    pen.scale(size, size)
    pen.drawImage(envelope, -36, -28, 72, 56)
    pen.restore()
  }

  /** The figure on the paper plane. The feet stay on the paper while the body balances. */
  const rider = (x: number, y: number, turn: number, size: number, sway: number) => {
    pen.save()
    pen.translate(x, y)
    pen.rotate(turn)
    pen.scale(size, size)
    if (art.plane) image('plane', -125, 14, 250)
    else {
      // without its picture the plane is a simple drawing
      pen.fillStyle = '#fff'
      pen.beginPath()
      pen.moveTo(125, 34)
      pen.lineTo(-125, 40)
      pen.lineTo(-88, 104)
      pen.fill()
    }
    if (art.fall) {
      pen.translate(-8, 40)
      pen.rotate(sway)
      pen.translate(8, -95)
      pen.rotate(-0.768)
      pen.drawImage(art.fall, -150, -100, 300, 200)
    }
    pen.restore()
  }

  /** Rising or sinking air between two wind calls */
  const breeze = (from: number, to: number, up: boolean, left: number, right: number) => {
    const cell = 50
    const high = 130 + roof
    const span = SEA + 110 + high
    for (let j = Math.ceil(Math.max(from, left - 40) / cell); j * cell < Math.min(to, right); j++) {
      const a = dice(j)
      const b = dice(j + 9973)
      const x = j * cell + a * 36
      const run = clock * mix(130, 250, a) * (up ? -1 : 1) + b * span
      const y = (((run % span) + span) % span) - high
      const alpha = (j % 3 === 1 ? 0.6 : 0.85) * mix(0.45, 1, b) * clamp((x - from) / 150) * clamp((to - x) / 150) * clamp((y + high) / 150) * clamp((SEA + 70 - y) / 220)
      if (alpha < 0.03) continue
      pen.globalAlpha = alpha * shown
      pen.drawImage(lines[up ? 'up' : 'down'][j % 3 === 1 ? 1 : 0]!, x, y, mix(2.2, 4.2, b), mix(70, 160, a))
    }
    pen.globalAlpha = shown
  }

  const backdrop = (cam: number, wideness: number) => {
    // far away clouds move slowly
    const far: [PicName, number, number, number][] = [
      ['cloud-wide', 60, 96, 420],
      ['cloud-tall', 1150, 30, 470],
      ['cloud-puff', 1980, 236, 250],
      ['cloud-thin', 2420, 110, 330],
      // only a tall screen reaches up here
      ['cloud-thin', 480, -122, 300],
      ['cloud-wide', 1560, -158, 340],
      ['cloud-round', 2330, -120, 210],
    ]
    pen.globalAlpha = 0.86 * shown
    const period = 2900
    const slow = cam * 0.24 + clock * (still.matches ? 0 : 5)
    for (const [name, x, y, w] of far) {
      const at = ((((x - slow) % period) + period) % period) - 480
      if (at < wideness) image(name, at, y, w)
    }
    if (sea.length) {
      pen.globalAlpha = 0.8 * shown
      waves(cam * 0.5 + 700, 0.6, SEA - 128, wideness)
    }
    pen.globalAlpha = shown
  }

  const front = (cam: number, wideness: number) => {
    if (!sea.length) return
    waves(cam * 1.12, 1, SEA - 66, wideness)
    // below them: the colour that the clouds end in
    pen.fillStyle = `rgb(${mix(240, 243, evening).toFixed(0)}, ${mix(246, 231, evening).toFixed(0)}, ${mix(252, 220, evening).toFixed(0)})`
    pen.fillRect(0, SEA + 392, wideness, H / k + 900)
  }

  const drawFlight = (wideness: number) => {
    const f = flight
    const { route } = f
    const x = f.x + f.speed * rest
    const idle = stage === 'ready' && !still.matches ? Math.sin(clock * 1.5) : 0
    const y = f.y + f.v * rest + idle * 9
    const left = camera
    const right = camera + wideness
    const seen = (at: number, size: number) => at + size > left && at - size < right

    pen.save()
    pen.translate(-camera, 0)
    // the hill of clouds that the first breeze carries you over
    if (seen(1010, 330)) image('cloud-tall', 700, 500, 640)
    route.calls.forEach((call, i) => {
      const to = route.calls[i + 1]?.x ?? route.strip.x + 60
      if (to > left && call.x < right) breeze(call.x, to, call.up, left, right)
    })
    dotted(
      dots.filter((p) => seen(p.x, 5)),
      2.7,
      (p) => p.x < x - 60,
    )
    route.calls.forEach((call, i) => {
      if (x >= call.x) passed[i] ??= clock
      if (seen(call.x, 60)) windCall(call, call.up, passed[i] === undefined ? -1 : clock - passed[i], 1)
    })

    // the letters go into the mailbox one after the other
    const { strip } = route
    const parked = f.state === 'landed' ? f.time - f.ended - 1.35 : -1
    const board = letters(f)
    const flying = 0.5
    const each = 0.13
    if (seen(strip.x + strip.w / 2, strip.w)) {
      const arrived = clamp(Math.floor((parked - flying) / each) + 1, 0, board)
      landing(strip.x, strip.y, strip.w, { full: f.state === 'landed' && arrived >= board && parked > 0, age: arrived > 0 ? parked - flying - (arrived - 1) * each : -1 })
    }

    route.letters.forEach((l, i) => {
      if (!seen(l.x, 60)) return
      const bob = still.matches ? 0 : Math.sin(clock * 2 + i * 1.7)
      const time = f.got[i]
      if (time === undefined) return letter(l.x, l.y + bob * 6, -0.1 + bob * 0.07, 1.06)
      const age = f.time - time
      if (age > 0.5 || age < 0) return
      pen.globalAlpha = (1 - age * 2) * shown
      pen.strokeStyle = YELLOW
      pen.lineWidth = 7
      pen.beginPath()
      pen.arc(l.x, l.y - age * 60, 34 + age * 130, 0, 7)
      pen.stroke()
      pen.globalAlpha = shown
      letter(l.x, l.y - age * 90, -0.1, 1.06 + age * 0.9, 1 - age * 2)
    })

    route.storms.forEach((storm, i) => {
      if (!seen(storm.x, 180) || !rain) return
      const at = storm.x + Math.sin(clock * 0.9 + i) * 7
      pen.lineCap = 'round'
      pen.strokeStyle = '#3d5f8d'
      pen.lineWidth = 3.4
      for (let j = 0; j < 8; j++) {
        const fall = (clock * 1.5 + dice(i * 31 + j)) % 1
        const rx = at - 84 + j * 25 - fall * 14
        const ry = storm.y + 26 + fall * 128
        pen.globalAlpha = 0.75 * (1 - fall) * clamp(fall * 5) * shown
        pen.beginPath()
        pen.moveTo(rx, ry)
        pen.lineTo(rx - 5, ry + 24)
        pen.stroke()
      }
      pen.globalAlpha = shown
      pen.drawImage(rain, at - 132, storm.y - 78, 264, (264 * rain.height) / rain.width)
    })

    drops = drops.filter((d) => clock - d.at < 1.6)
    for (const d of drops) {
      const age = clock - d.at
      letter(d.x - age * 60, d.y - 80 * age + 380 * age * age, age * 5, 0.95, 1 - age / 1.6)
    }

    // a few lines of air that rush by
    if (stage === 'fly' && f.state !== 'landed' && !still.matches)
      for (let i = 0; i < 9; i++) {
        const long = mix(90, 220, dice(i))
        const at = right + 200 - ((clock * mix(620, 900, dice(i + 40)) + dice(i + 80) * 2400) % (wideness + 700))
        pen.globalAlpha = 0.6 * shown * f.speed / 330
        pen.drawImage(lines.by[i % 3 === 1 ? 1 : 0]!, at, y - 190 + i * 44 + dice(i + 120) * 24, long, 3)
      }
    pen.globalAlpha = shown

    const bump = f.state === 'landed' ? f.time - f.ended : -1
    if (bump >= 0 && bump < 0.9)
      for (let i = 0; i < 4; i++) {
        pen.globalAlpha = 0.9 * (1 - bump / 0.9) * shown
        const size = (50 + 90 * bump) * mix(0.8, 1.2, dice(i))
        image('cloud-puff', x - 60 - i * 34 - bump * (60 + i * 40), strip.y - size * 0.42 - bump * 14, size)
      }
    pen.globalAlpha = shown
    const hop = bump >= 0 ? Math.abs(Math.sin(bump * 8)) * Math.exp(-bump * 4.5) * 20 : 0
    const tilt = stage === 'ready' ? -0.12 + idle * 0.02 : pitch
    rider(x, y - hop, tilt, 1, -tilt * 0.45 + (still.matches ? 0 : Math.sin(clock * 1.7) * 0.035))

    if (parked > 0)
      for (let i = 0; i < board; i++) {
        const t = (parked - i * each) / flying
        if (t < 0 || t > 1) continue
        const p = bend({ x: x + 40, y: y - 40 }, { x: mix(x, strip.x + strip.w - 58, 0.6), y: y - 260 }, { x: strip.x + strip.w - 58, y: strip.y - 88 }, t)
        letter(p.x, p.y, t * 6, mix(1, 0.45, t), clamp((1 - t) * 6))
      }
    pen.restore()
  }

  const drawShort = () => {
    pen.save()
    // from units to pixels of the design
    pen.setTransform(v * sharp, 0, 0, v * sharp, ((W - own.w * v) / 2) * sharp, (words.level - own.sea * v) * sharp)
    image('cloud-tall', own.hill.x, own.hill.y, own.hill.w)
    const near = Math.round(part * (track.length - 1))
    dotted(track, wide ? 2.4 : 1.7, (_, i) => i < near)
    const size = wide ? 0.86 : 0.62
    calls.forEach((t, i) => {
      const p = along(t)
      const behind = guy.x > p.x && part > 0.1
      if (behind) passed[i] ??= clock
      else delete passed[i]
      windCall(p, i === 0, passed[i] === undefined ? -1 : clock - passed[i], size)
    })
    pen.save()
    pen.translate(own.strip.x, own.strip.y)
    pen.scale(own.strip.size, own.strip.size)
    landing(0, 0, own.strip.w / own.strip.size, { full: stage === 'home', age: stage === 'home' ? clock - since : -1 })
    pen.restore()
    const idle = still.matches || stage === 'home' ? 0 : Math.sin(clock * 1.5)
    rider(guy.x, guy.y + idle * 6 * own.size, guy.turn, own.size, -guy.turn * 0.45 + idle * 0.03)
    pen.restore()
  }

  const draw = () => {
    pen.setTransform(1, 0, 0, 1, 0, 0)
    pen.globalAlpha = 1
    pen.clearRect(0, 0, canvas.width, canvas.height)
    if (shown <= 0) return
    const age = flight.time - flight.wet
    const shake = stage === 'fly' && age < 0.45 ? Math.sin(age * 55) * 7 * (1 - age / 0.45) : 0
    const unit = k * sharp
    pen.setTransform(unit, 0, 0, unit, shake * unit, (level - SEA * k) * sharp)
    pen.globalAlpha = shown
    const wideness = W / k
    const cam = calm() ? 0 : camera
    backdrop(cam, wideness)
    if (calm()) drawShort()
    else drawFlight(wideness)
    pen.globalAlpha = shown
    front(cam, wideness)
  }

  // ---------- time ----------
  const tick = (now: number) => {
    const time = Math.min(0.1, last ? (now - last) / 1000 : 0.016)
    last = now
    if (stage !== 'paused') clock += time
    if (set) shown = Math.min(1, shown + time * 3.5)

    if (stage === 'fly' && set) {
      const lost = flight.lost
      rest += time
      while (rest >= STEP) {
        step(flight, hold)
        rest -= STEP
      }
      if (flight.lost > lost) drops.push({ x: flight.x, y: flight.y, at: clock })
      const { route: way, state } = flight
      const since = flight.time - flight.ended
      const last = way.calls[way.calls.length - 1]!
      if (state === 'air') news({ letters: letters(flight), hint: flight.x > last.x + 120 ? 'land' : flight.held ? undefined : 'lift' })
      else if (since > (state === 'landed' ? 1.2 : 0.75)) news({ stage: state, hint: undefined })
      else news({ hint: undefined })
      pitch += (clamp(Math.atan2(flight.v, 420), -0.42, 0.42) * (state === 'landed' ? 0 : 0.95) - pitch) * (1 - Math.exp(-9 * time))
    } else if (stage === 'landed' || stage === 'low' || stage === 'high') {
      // it comes to rest behind the text
      rest += time
      while (rest >= STEP) {
        step(flight, false)
        rest -= STEP
      }
      pitch += ((stage === 'landed' ? 0 : Math.atan2(flight.v, 420)) - pitch) * (1 - Math.exp(-6 * time))
    }

    if (move) {
      const t = clamp((clock - move.at) / move.time)
      const soft = t * t * (3 - 2 * t)
      const a = move.path(soft)
      const b = move.path(Math.min(1, soft + 0.02))
      const c = move.path(Math.max(0, soft - 0.02))
      const way = Math.atan2(b.y - c.y, Math.abs(b.x - c.x) + 0.001) * 0.6
      guy = { ...a, turn: mix(mix(move.from, move.to, soft), way, Math.sin(Math.PI * t) * 0.8) }
      part = mix(move.parts[0], move.parts[1], soft)
      if (t >= 1) {
        const then = move.then
        move = undefined
        guy = pose(then)
        news({ stage: then })
      }
    }

    // the camera: closer or further away, and then along with him
    const whole = stage === 'fly' || stage === 'paused' ? 1 : 0
    open += (whole - open) * (still.matches || Math.abs(whole - open) < 0.002 ? 1 : 1 - Math.exp(-5 * time))
    aim()
    const wideness = W / k
    lead += (goal() - lead) * (1 - Math.exp(-2.2 * time))
    const end = flight.route.strip.x + flight.route.strip.w
    if (flight.state === 'high' || flight.state === 'landed') {
      // it swings to the end of the strip and leaves room for the words on the left
      const to = flight.state === 'high' ? end - wideness * 0.6 : end + 46 - wideness * (wide ? 0.96 : 1)
      drift += ((to - camera) * 4.4 - 4.2 * drift) * time
      camera += drift * time
    } else {
      camera = flight.x + flight.speed * rest - lead
      drift = flight.speed
    }
    const late = calm() ? (stage === 'home' ? 1 : part * 0.75) : ease(flight.x / flight.route.strip.x, 0.45, 0.98)
    const glow = evening + (late - evening) * (1 - Math.exp(-2.5 * time))
    if (Math.abs(glow - evening) > 0.0005) {
      evening = glow
      dusk.style.opacity = evening.toFixed(3)
    }
    const line = bar()
    if (line) line.style.transform = `scaleX(${clamp((flight.x + 90) / flight.route.strip.x).toFixed(4)})`
    draw()
    // without movement one picture is enough, until something changes
    const asleep = still.matches && stage !== 'fly' && !move && shown >= 1 && Math.abs(late - evening) < 0.003 && clock - since > 3
    frame = asleep ? 0 : requestAnimationFrame(tick)
    if (asleep) last = 0
  }
  const wake = () => {
    if (!frame) {
      last = 0
      frame = requestAnimationFrame(tick)
    }
  }

  const take = (next: Flight) => {
    if (next.route !== flight.route || !dots.length) {
      const { strip } = next.route
      dots = beads((t) => ({ x: t * (strip.x + 150), y: height(next.route, t * (strip.x + 150)) }), 700, 17)
    }
    flight = next
    passed = next.route.calls.map((_, i) => (i < next.call ? -9 : undefined)) as number[]
    if (next.call >= 0) passed[next.call] = -9
    drops = []
    hold = false
    rest = 0
    pitch = 0
    // lets the test script fly along
    Object.assign(canvas, { flight, view: () => ({ level, k, camera }) })
  }

  const go = (then: Spot, path: (t: number) => Point, turns: [number, number], parts: [number, number], time: number) => {
    if (still.matches) {
      guy = pose(then)
      part = parts[1]
      news({ stage: then })
    } else {
      move = { path, from: turns[0], to: turns[1], time, at: clock, then, parts }
      news({ stage: 'moving' })
    }
    wake()
  }
  /** along the dotted line from a to b, and from the place next to the line at a to the one at b */
  const follow = (a: Point, b: Point, from: number, to: number) => {
    const p = along(from)
    const q = along(to)
    return (t: number) => {
      const at = along(mix(from, to, t))
      return { x: at.x + mix(a.x - p.x, b.x - q.x, t), y: at.y + mix(a.y - p.y, b.y - q.y, t) }
    }
  }

  take(flight)
  measure()
  const size = new ResizeObserver(measure)
  size.observe(canvas)
  let gone = false
  const skies = ['cloud-wide', 'cloud-tall', 'cloud-puff', 'cloud-round', 'cloud-long', 'cloud-thin'] as const
  const unpack = () => {
    if (gone) return
    for (const name of skies) {
      const picture = art[name]
      if (picture) warm[name] ??= sunset(picture)
    }
    const cloud = art['cloud-round']
    const h = cloud ? (264 * cloud.height) / cloud.width : 150
    rain = stamp(264, h, 2, (p) => {
      if (cloud) p.drawImage(cloud, 0, 0, 264, h)
      else {
        p.fillStyle = '#c4d0de'
        for (const [x, y, r] of [[62, 92, 50], [130, 74, 70], [202, 94, 48]] as const) {
          p.beginPath()
          p.arc(x, y, r, 0, 7)
          p.fill()
        }
      }
      p.globalCompositeOperation = 'source-atop'
      const shade = p.createLinearGradient(0, 0, 0, h)
      shade.addColorStop(0, 'rgba(66, 86, 120, 0.5)')
      shade.addColorStop(1, 'rgba(28, 42, 70, 0.78)')
      p.fillStyle = shade
      p.fillRect(0, 0, 264, h)
    })
    set = true
    paintSea()
    wake()
  }
  // A picture that never arrives must not hold up the game: after a few seconds it starts without it.
  const late = setTimeout(unpack, 6000)
  Promise.allSettled((['fall', 'plane', ...skies] as const).map((name) => load(name, name === 'fall' ? 700 : name === 'plane' ? 660 : 860).then((picture) => (art[name] = picture)))).then(() => {
    clearTimeout(late)
    unpack()
  })
  wake()

  return {
    stage: () => stage,
    /** seconds since the stage changed */
    age: () => (performance.now() - changed) / 1000,
    press(down: boolean) {
      hold = down && stage === 'fly'
    },
    /** the first flight uses the route that is already on the screen */
    fly() {
      if (stage !== 'ready') {
        take(start(route(Math.random() * 1e9)))
        evening *= 0.4
      }
      news({ stage: 'fly', letters: 0, hint: 'lift' })
      wake()
    },
    again() {
      take(retry(flight))
      news({ stage: 'fly', letters: letters(flight), hint: 'lift' })
      wake()
    },
    pause: halt,
    go() {
      if (stage !== 'paused') return
      news({ stage: 'fly' })
      wake()
    },
    ready() {
      move = undefined
      take(start(route(Math.random() * 1e9)))
      news({ stage: 'ready', letters: 0, hint: undefined })
      lead = goal()
      wake()
    },
    calm() {
      open = 0
      aim()
      passed = []
      part = 0
      guy = pose('choose')
      news({ stage: 'choose', letters: 0, hint: undefined })
      wake()
    },
    /** turn by turn: ride the rising air, or follow the sinking air */
    choose(up: boolean) {
      const { choose, glide, home, under, past } = spots()
      if (stage === 'choose') {
        if (up) go('glide', follow(choose, glide, 0, 0.46), [rad(-8), rad(4)], [0, 0.46], 1.9)
        else go('under', (t) => bend(choose, { x: mix(choose.x, under.x, 0.6), y: choose.y }, under, t), [rad(-8), rad(25)], [0, 0], 1.6)
      } else if (stage === 'glide') {
        if (up) go('past', (t) => bend(glide, { x: mix(glide.x, past.x, 0.55), y: glide.y + 10 }, past, t), [rad(4), rad(-15)], [0.46, 0.46], 1.6)
        else go('home', follow(glide, home, 0.46, 1), [rad(4), 0], [0.46, 1], 1.9)
      }
    },
    /** turn by turn: back to the last choice */
    back() {
      const { choose, glide, under, past } = spots()
      if (stage === 'under') go('choose', (t) => bend(under, { x: mix(choose.x, under.x, 0.6), y: choose.y }, choose, t), [rad(25), rad(-8)], [0, 0], 0.8)
      if (stage === 'past') go('glide', (t) => bend(past, { x: mix(glide.x, past.x, 0.55), y: glide.y + 10 }, glide, t), [rad(-15), rad(4)], [0.46, 0.46], 0.8)
    },
    stop() {
      gone = true
      clearTimeout(late)
      cancelAnimationFrame(frame)
      size.disconnect()
    },
  }
}
