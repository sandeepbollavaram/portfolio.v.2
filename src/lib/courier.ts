// The rules of Cloud Courier, without any drawing. That way scripts/test.mjs can fly thousands of routes in a second.
// Lengths are in units: one unit is a little more than one pixel on a laptop. y points down.
// x and y are the middle of the figure on the paper plane.

export const SEA = 720 // the tops of the clouds at the bottom
export const FOOT = 112 // from the middle down to the belly of the plane
export const HEAD = 143 // from the middle up to the raised hand
export const TOP = 165 // he never flies higher than this
export const STEP = 1 / 120 // seconds: the game moves in steps of this size, so it is the same on every screen
export const SPEED = 330

const RISE = 285
const SINK = 235
const BREEZE = 95 // how much the moving air adds
const GRIP = 1 - Math.exp(-4.4 * STEP)
const GAP = 900 // from one wind call to the next
const PER_GAP = [1, 1, 2, 1, 1, 2, 1, 1, 1, 1] // letters

export type Point = { x: number; y: number }
/** A place where the wind turns: from here on the air rises or sinks. After a crash the flight goes on from the last one. */
export type Call = Point & { up: boolean }
export type Route = { calls: Call[]; letters: Point[]; storms: Point[]; strip: { x: number; y: number; w: number } }

export type Flight = {
  route: Route
  state: 'air' | 'landed' | 'low' | 'high'
  time: number
  /** the time at which the state changed */
  ended: number
  x: number
  y: number
  /** vertical speed, down is positive */
  v: number
  speed: number
  brake: number
  /** the player has taken over */
  held: boolean
  /** until here the plane flies level on its own */
  level: number
  /** for every letter the time at which it was picked up */
  got: (number | undefined)[]
  /** letters that the rain has washed away */
  lost: number
  /** the time of the last hit by a rain cloud */
  wet: number
  /** the last wind call that was passed, and what was on board there */
  call: number
  saved: { got: (number | undefined)[]; lost: number }
}

/** The height of the dotted line at x. It is always possible to follow it. */
export function height({ calls, strip }: Route, x: number) {
  const first = calls[0]!
  if (x <= first.x) return first.y
  const i = Math.min(calls.length - 1, Math.floor((x - first.x) / GAP))
  const a = calls[i]!
  const b = calls[i + 1] ?? { x: a.x + GAP, y: strip.y - FOOT }
  const t = Math.min(1, (x - a.x) / GAP)
  return a.y + ((b.y - a.y) * (1 - Math.cos(Math.PI * t))) / 2
}

/** A new route. The same number always gives the same route. */
export function route(seed: number): Route {
  let n = (Math.abs(Math.floor(seed)) % 2147483646) + 1
  const random = (from: number, to: number) => {
    n = (n * 16807) % 2147483647
    return from + ((n - 1) / 2147483646) * (to - from)
  }
  random(0, 1)
  const calls: Call[] = PER_GAP.map((_, i) => ({
    x: 420 + i * GAP,
    y: i === 0 ? 390 : i % 2 ? random(190, 262) : random(405, 500),
    up: i % 2 === 0,
  }))
  const last = calls[calls.length - 1]!
  const made: Route = { calls, letters: [], storms: [], strip: { x: last.x + GAP - 150, y: 628, w: 780 } }
  PER_GAP.forEach((count, i) => {
    for (const at of count === 1 ? [0.5] : [0.34, 0.66]) {
      const x = calls[i]!.x + at * GAP
      made.letters.push({ x, y: height(made, x) })
    }
  })
  // rain clouds hang where the dotted line is not: below its hills and above its valleys
  const free = Math.floor(random(2, calls.length - 1.01))
  calls.forEach(({ x, y, up }, i) => {
    if (i < 2 || i === calls.length - 1 || i === free) return
    made.storms.push({ x: x + random(-70, 70), y: y + (up ? -1 : 1) * random(238, 268) })
  })
  return made
}

export function start(route: Route): Flight {
  return {
    route,
    state: 'air',
    time: 0,
    ended: 0,
    x: 0,
    y: height(route, 0),
    v: 0,
    speed: SPEED,
    brake: 0,
    held: false,
    level: 560,
    got: route.letters.map(() => undefined),
    lost: 0,
    wet: -9,
    call: -1,
    saved: { got: [], lost: 0 },
  }
}

/** After a crash: on from the last wind call, with the letters that were on board there */
export function retry(flight: Flight): Flight {
  const fresh = start(flight.route)
  const call = flight.route.calls[flight.call]
  if (!call) return fresh
  return { ...fresh, x: call.x, y: call.y, level: call.x + 330, call: flight.call, got: [...flight.saved.got], lost: flight.saved.lost, saved: flight.saved, time: flight.time, wet: flight.time - 9 }
}

/** letters on board */
export const letters = (flight: Flight) => flight.got.filter((time) => time !== undefined).length - flight.lost

/** Moves the flight on by one STEP. `hold`: the player is holding the button. */
export function step(f: Flight, hold: boolean) {
  const { calls, strip, storms } = f.route
  f.time += STEP
  f.x += f.speed * STEP

  if (f.state === 'landed') {
    f.speed = Math.max(0, f.speed - f.brake * STEP)
    f.y += (strip.y - FOOT - f.y) * 0.12
    f.v = 0
    return
  }
  if (f.state === 'low') {
    f.speed *= 0.988
    f.v += (170 - f.v) * GRIP
    if (f.y < SEA + 340) f.y += f.v * STEP
    return
  }
  if (f.state === 'high') {
    f.v += (-70 - f.v) * GRIP
    f.y += f.v * STEP
    return
  }

  const next = calls[f.call + 1]
  if (next && f.x >= next.x) {
    f.call++
    f.saved = { got: [...f.got], lost: f.lost }
  }
  if (hold) f.held = true
  const air = calls[f.call]
  const push = air ? (air.up ? -BREEZE : BREEZE) : 0
  const goal = f.held || f.x > f.level ? (hold ? -RISE : SINK) + push : 0
  f.v += (goal - f.v) * GRIP
  f.y += f.v * STEP
  if (f.y < TOP) {
    f.y = TOP
    f.v = Math.max(0, f.v)
  }

  f.route.letters.forEach((letter, i) => {
    if (f.got[i] === undefined && ((letter.x - f.x) / 118) ** 2 + ((letter.y - f.y) / 128) ** 2 < 1) f.got[i] = f.time
  })
  if (f.time - f.wet > 1.5) {
    const cloud = storms.find(({ x, y }) => ((x - f.x) / 150) ** 2 + ((y - f.y) / 120) ** 2 < 1)
    if (cloud) {
      f.wet = f.time
      if (letters(f) > 0) f.lost++
      f.v = cloud.y > f.y ? -210 : 200
    }
  }

  const end = (state: Flight['state']) => {
    f.state = state
    f.ended = f.time
  }
  const belly = f.y + FOOT
  if (f.x + 90 > strip.x && f.x < strip.x + strip.w && belly >= strip.y) {
    end('landed')
    f.brake = f.speed ** 2 / 2 / Math.min(390, Math.max(60, strip.x + strip.w - 190 - f.x))
  } else if (belly > SEA + 24) end('low')
  else if (f.x > strip.x + strip.w + 40) end('high')
}
