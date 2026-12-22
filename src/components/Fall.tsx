'use client'

import { useEffect, useRef } from 'react'
import { clamp, ease, follow, mix, spot, WIDE } from '@/lib/screen'
import { seats, UP } from '@/lib/seats'
import { cue } from '@/lib/sound'
import { wind } from '@/lib/wind'
import css from './Fall.module.css'
import { Pic } from './Pic'

/**
 * The fall: one figure that drops through the whole home page while you scroll.
 *
 * It works like this. The page holds markers (data-way) at the places where he should be. For every marker we know at
 * which scroll position it reaches its height on the screen; between two markers he moves along a smooth curve.
 * An empty desk waits on every giant word (data-ledge). Where he lands he disappears, and the same picture with him in it
 * takes over; when he drops out again the desk stays behind empty. So there is never more than one of him.
 * A stretch between two disappearances is called a leg. His place depends on the scroll position only, so scrolling
 * back plays everything backwards.
 *
 * He is layered behind all text and all project pictures, so he can never cover anything you want to read.
 */

type Key = { at: number; x: number; y: number; r: number; w: number }
type Field = 'x' | 'y' | 'r' | 'w'
/** he sits on this word from `land` until `leave`; `him` is the picture that shows it */
type Landing = { el: HTMLElement; him: HTMLImageElement; land: Key; leave: Key; now: 'before' | 'on' | 'gone' }

const slope = (keys: Key[], i: number, f: Field) => {
  const a = keys[i - 1]
  const b = keys[i + 1]
  return a && b ? (b[f] - a[f]) / (b.at - a.at || 1) : 0
}

const read = (keys: Key[], at: number, f: Field) => {
  let i = 0
  while (i < keys.length - 2 && at > keys[i + 1]!.at) i++
  const a = keys[i]!
  const b = keys[i + 1] ?? a
  const span = b.at - a.at || 1
  const t = clamp((at - a.at) / span)
  const t2 = t * t
  const t3 = t2 * t
  return (
    (2 * t3 - 3 * t2 + 1) * a[f] +
    (t3 - 2 * t2 + t) * span * slope(keys, i, f) +
    (3 * t2 - 2 * t3) * b[f] +
    (t3 - t2) * span * slope(keys, i + 1, f)
  )
}

const number = (el: HTMLElement, name: string, or: number) => {
  const n = Number.parseFloat(getComputedStyle(el).getPropertyValue(name))
  return Number.isFinite(n) ? n : or
}

function play(home: HTMLElement, me: HTMLElement, air: HTMLCanvasElement) {
  const find = <T extends HTMLElement>(what: string) => [...home.querySelectorAll<T>(what)]
  const seat = home.querySelector<HTMLElement>('[data-seat]')!
  const who = home.querySelector<HTMLElement>('[data-who]')!
  const chute = home.querySelector<HTMLElement>('[data-chute]')!
  const night = home.querySelector<HTMLElement>('[data-night]')!
  const rider = home.querySelector<HTMLElement>('[data-rider]')!
  const plane = home.querySelector<HTMLElement>('[data-plane]')!
  const stops = find('[data-stop]')
  const dark = home.querySelector<HTMLCanvasElement>('[data-wind]')!
  let darkTop = 0
  let darkLeft = 0
  const many = matchMedia(WIDE).matches ? 34 : 18
  const dayWind = wind(air, { light: '255, 255, 255', dark: '66, 126, 178', count: many, bold: 1.45 })
  const nightWind = wind(dark, { light: '226, 238, 250', dark: '126, 160, 200', count: many, bold: 1, top: () => darkTop - window.scrollY })

  let legs: Key[][] = []
  let landings: Landing[] = []
  let route: { el: HTMLElement; from: number; to: number; look: number; at: (y: number) => { x: number; y: number; turn: number } } | undefined
  let stopAt: number[] = []
  let base = { w: 1, h: 1, wide: 1 }
  let feet = 0
  let sky = { from: 0, to: 1, drop: 0, x: 0, y: 0, w: 1 }
  let out = false
  let drawn = -1
  let first = true

  const measure = () => {
    const H = document.documentElement.clientHeight
    const W = document.documentElement.clientWidth
    const wide = matchMedia(WIDE).matches
    base = { w: me.offsetWidth, h: me.offsetHeight, wide: W }
    dayWind.measure()
    nightWind.measure()
    darkTop = spot(dark).y
    darkLeft = spot(dark).x

    // in the chair
    const chair = spot(seat)
    legs = [[{ at: 0, x: chair.x + chair.w * 0.53, y: chair.y + chair.h * 0.51, r: -38, w: chair.w * 0.8 }]]

    // a phone has no room next to the two lines under the chair: they are gone before his feet get there
    feet = wide ? 0 : Math.max(60, spot(who).y - chair.y - chair.h * 0.51 - chair.w * 0.29)

    const before = new Map(landings.map(({ el, now }) => [el, now]))
    landings = []
    const marks = find('[data-way], [data-ledge]').filter((el) => el.offsetParent)
    /** the scroll position at which he reaches a marker */
    const moment = (el: HTMLElement) => {
      if (el.dataset.ledge === undefined) return spot(el).y + el.offsetHeight / 2 - number(el, '--high', 0.5) * H
      const pose = spot(el.querySelector<HTMLElement>('[data-pose]')!)
      // the height on the screen at which the feet touch the word
      return pose.y + pose.h - Math.min(H * 0.9, Math.max(H * 0.64, pose.h + 84))
    }
    for (const [i, el] of marks.entries()) {
      const leg = legs[legs.length - 1]!
      if (el.dataset.ledge !== undefined) {
        const box = el.querySelector<HTMLElement>('[data-pose]')!
        const pose = spot(box)
        const [sx, sy, sw] = seats[box.dataset.pose as keyof typeof seats]
        const x = pose.x + pose.w * sx
        const y = pose.y + pose.w * sy
        const w = pose.w * sw
        const at = moment(el)
        const next = marks[i + 1]
        // how much there is to scroll from the marker before, and to the next one
        const past = at - (i ? moment(marks[i - 1]!) : 0)
        const rest = next ? moment(next) - at : H
        const spin = landings.length % 2 ? -1 : 1
        const last = leg[leg.length - 1]!
        // one somersault between two words: he always arrives with his feet down
        let up = UP
        if (wide) while (up < last.r + 110) up += 360
        const land = { at, x, y: y - at - pose.w * 0.04, r: up, w }
        const away = at + (wide ? Math.min(H * 0.24, rest * 0.32) : Math.min(H * 0.3, rest * 0.44))
        const leave = { at: away, x, y: y - away, r: up, w }
        landings.push({ el, him: box.querySelector<HTMLImageElement>('[data-him] img')!, land, leave, now: before.get(el) ?? 'before' })
        if (wide) {
          // he arrives high above the desk, past the text next to it, and drops straight down into the chair
          const near = at - Math.min(H * 0.15, past * 0.2)
          // the first time there are numbers on his left: he keeps to the right until they have gone
          const first = landings.length === 1
          if (first) leg.push({ at: mix(last.at, near, 0.62), x: last.x + w * 0.03, y: mix(last.y + last.at, y - w * 0.36, 0.66) - mix(last.at, near, 0.62), r: mix(last.r, up - 48, 0.62), w: w * 0.94 })
          leg.push({ at: near, x: mix(last.x, x, first ? 0.86 : 0.96), y: y - near - w * 0.36, r: up - 48, w }, land)
          // and later drops out of it again, behind the word
          legs.push([leave])
        } else {
          // a phone has no room next to the text, so he jumps off to the right and tumbles in again just above the next word.
          // he comes from far away: small at first, so he stays clear of the text above
          const far = Math.min(H * 0.24, past * 0.34)
          const close = Math.min(H * 0.1, past * 0.14)
          const line = pose.y + pose.h - at
          leg.push(
            { at: at - far, x: W + w * 0.25, y: line - pose.h + far - w * 0.16, r: UP - 150 * spin, w: w * 0.4 },
            { at: at - close, x: x + w * 0.24, y: line - pose.h + close + w * 0.04, r: UP - 50 * spin, w: w * 0.7 },
            land,
          )
          const gone = away + Math.min(H * 0.1, rest * 0.14)
          legs.push([leave, { at: gone, x: W + w * 0.6, y: y - gone - pose.h * 0.06, r: UP + 110, w: w * 0.8 }])
        }
        continue
      }
      const place = spot(el)
      const high = number(el, '--high', 0.5) * H
      const exit = el.dataset.exit
      const w = Math.min(place.w, base.w)
      const x = exit === 'right' ? W + w * 0.75 : exit === 'left' ? -w * 0.75 : place.x + place.w / 2
      const last = leg[leg.length - 1]!
      const key = { at: place.y + place.h / 2 - high, x, y: high, r: number(el, '--turn', 0), w }
      // keep turning the same way
      while (key.r < last.r - 60 && el.dataset.way !== 'start') key.r += 360
      if (el.dataset.way === 'start') legs.push([key])
      else leg.push(key)
    }

    // the parachute: he falls into the clouds between day and night, and comes out below them
    const pack = spot(chute)
    const hang = spot(rider)
    const inside = spot(night).y - hang.w * 0.07
    const from = inside - H * 0.6
    sky = { from, to: Math.max(pack.y + pack.h - H * 0.84, from + H * 0.35), drop: hang.y + hang.h / 2 - inside, x: hang.x + hang.w / 2, y: hang.y + hang.h / 2, w: hang.w }
    if (wide) {
      const leg = legs[legs.length - 1]!
      const last = leg[leg.length - 1]!
      const key = { at: from, x: hang.x + hang.w / 2, y: H * 0.6, r: -38, w: hang.w }
      while (key.r < last.r - 60) key.r += 360
      leg.push(key)
    }

    for (const leg of legs) {
      // markers can end up too close together on odd screen sizes; keep them in order
      for (let i = 1; i < leg.length; i++) leg[i]!.at = Math.max(leg[i]!.at, leg[i - 1]!.at + 12)
    }

    // the dotted line and the paper plane
    const line = find('[data-route]').find((el) => el.offsetParent)
    route = undefined
    if (line) {
      const box = spot(line)
      const path = line.querySelector('path')
      const steps = 240
      const dots = path
        ? Array.from({ length: steps + 1 }, (_, i) => {
            const p = path.getPointAtLength((path.getTotalLength() * i) / steps)
            const k = box.w / path.ownerSVGElement!.viewBox.baseVal.width
            return { x: p.x * k, y: p.y * k }
          })
        : [
            { x: box.w / 2, y: 0 },
            { x: box.w / 2, y: box.h },
          ]
      route = {
        el: line,
        from: box.y,
        to: box.y + box.h,
        look: H * 0.6,
        at: (y) => {
          let i = 1
          while (i < dots.length - 1 && dots[i]!.y < y) i++
          const a = dots[i - 1]!
          const b = dots[i]!
          const t = clamp((y - a.y) / (b.y - a.y || 1))
          const c = dots[Math.min(dots.length - 1, i + 4)]!
          const z = dots[Math.max(0, i - 5)]!
          return { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), turn: (Math.atan2(c.y - z.y, c.x - z.x) * 180) / Math.PI }
        },
      }
    }
    stopAt = stops.map((el) => spot(el).y + el.offsetHeight / 2)
    drawn = -1
  }

  const draw = (at: number, scroll: number) => {
    // out of the chair, and back into it
    const away = at > 5
    if (away !== out || first) {
      out = away
      seat.toggleAttribute('data-out', away)
      if (away && !first) cue('chair')
    }
    who.style.opacity = feet ? (1 - ease(at, feet * 0.2, feet)).toFixed(3) : ''

    // on a word: the picture with him in it takes over
    let sits = false
    for (const one of landings) {
      let now: Landing['now'] = at < one.land.at - (one.now === 'on' ? 30 : 0) ? 'before' : at < one.leave.at ? 'on' : 'gone'
      // his picture has not arrived yet (a slow connection): the empty desk stays until it has
      if (now === 'on' && !one.him.naturalWidth) now = 'before'
      sits ||= now === 'on'
      if (now === one.now && !first) continue
      const { dataset } = one.el
      const lands = now === 'on' && !first && one.now === 'before'
      if (lands) cue('land', one.land.x / base.wide)
      if (now === 'on') dataset.in = lands ? 'now' : ''
      else delete dataset.in
      if (now === 'gone') dataset.gone = !first && one.now === 'on' ? 'now' : ''
      else delete dataset.gone
      one.now = now
    }

    const leg = legs.find((keys) => keys.length > 1 && at >= keys[0]!.at && at <= keys[keys.length - 1]!.at)
    const show = !!leg && away && !sits
    if (show) {
      const sway = Math.sin(at / 170)
      const w = read(leg, at, 'w')
      const x = read(leg, at, 'x') + sway * 10
      const y = read(leg, at, 'y')
      const r = read(leg, at, 'r') + sway * 4
      dayWind.blow(x, y, w, 1)
      me.style.transform = `translate3d(${(x - base.w / 2).toFixed(1)}px, ${(y - base.h / 2).toFixed(1)}px, 0) rotate(${r.toFixed(2)}deg) scale(${(w / base.w).toFixed(4)})`
    } else dayWind.blow(0, 0, 0, 0)
    me.toggleAttribute('data-show', show)

    const along = route ? scroll + route.look - route.from : 0
    if (route && Math.min(Math.max(along, -61), route.to - route.from + 121) !== drawn) {
      drawn = Math.min(Math.max(along, -61), route.to - route.from + 121)
      const y = clamp(along, 0, route.to - route.from)
      const p = route.at(y)
      const tail = ease(scroll + route.look, route.from - 60, route.from + 40) * (1 - ease(scroll + route.look, route.to - 20, route.to + 120))
      // nothing at all before the plane arrives, not even half of the first dot
      route.el.style.clipPath = `inset(-20px -40px calc(100% ${y > 0 ? `- ${y.toFixed(0)}` : '+ 20'}px) -40px)`
      const box = route.el
      plane.style.transform = `translate3d(${(box.offsetLeft + p.x).toFixed(1)}px, ${(box.offsetTop + p.y).toFixed(1)}px, 0) translate(-50%, -50%) rotate(${p.turn.toFixed(1)}deg)`
      plane.style.opacity = tail.toFixed(2)
      stops.forEach((el, i) => el.toggleAttribute('data-on', scroll + route!.look >= stopAt[i]!))
    }

    const t = clamp((at - sky.from) / (sky.to - sky.from))
    const lift = -sky.drop * (1 - ease(t, 0, 1))
    // free fall below the clouds; with the parachute open there is hardly any wind left
    nightWind.blow(sky.x - darkLeft, sky.y + lift - scroll, sky.w, t > 0 && t < 1 ? (t > 0.6 ? 0.25 : 1) : 0)
    chute.style.transform = `translate3d(0, ${lift.toFixed(1)}px, 0) rotate(${(Math.sin(t * 9) * 5 * (1 - t)).toFixed(2)}deg)`
    chute.toggleAttribute('data-on', at > sky.from)
    if (t > 0.6 && !chute.hasAttribute('data-open') && !first) cue('chute')
    chute.toggleAttribute('data-open', t > 0.6)
    if (t >= 1 && chute.dataset.in === undefined) {
      chute.dataset.in = first ? '' : 'now'
      if (!first) cue('land')
    }
    if (t < 0.97) delete chute.dataset.in
    night.toggleAttribute('data-hit', chute.dataset.in === 'now')
    first = false
  }

  measure()
  home.dataset.live = ''
  const loop = follow(draw)
  const again = () => {
    measure()
    loop.wake()
  }
  const size = new ResizeObserver(again)
  size.observe(home)
  for (const { him } of landings) if (!him.naturalWidth) him.addEventListener('load', loop.wake, { once: true })
  let width = innerWidth
  let height = innerHeight
  const turn = () => {
    // on a phone the address bar changes the height all the time; only a real change counts
    if (innerWidth === width && Math.abs(innerHeight - height) < 140) return
    width = innerWidth
    height = innerHeight
    again()
  }
  addEventListener('resize', turn)
  document.fonts?.ready.then(again).catch(() => {})

  return () => {
    loop.stop()
    dayWind.stop()
    nightWind.stop()
    size.disconnect()
    removeEventListener('resize', turn)
    for (const { him } of landings) him.removeEventListener('load', loop.wake)
    delete home.dataset.live
    seat.removeAttribute('data-out')
    me.removeAttribute('data-show')
    for (const el of [who, chute, plane, ...(route ? [route.el] : [])]) el.removeAttribute('style')
    for (const { el } of landings) {
      delete el.dataset.in
      delete el.dataset.gone
    }
    night.removeAttribute('data-hit')
  }
}

export function Fall() {
  const me = useRef<HTMLDivElement>(null)
  const air = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const figure = me.current!
    const home = figure.closest('main')!
    const calm = matchMedia('(prefers-reduced-motion: reduce)')
    let stop: (() => void) | undefined
    const start = () => {
      stop?.()
      stop = calm.matches ? undefined : play(home, figure, air.current!)
    }
    start()
    calm.addEventListener('change', start)
    return () => {
      stop?.()
      calm.removeEventListener('change', start)
    }
  }, [])

  return (
    <>
      <canvas ref={air} className={css.air} aria-hidden="true" />
      <div ref={me} className={css.me} aria-hidden="true">
        <div className={css.sway}>
          <Pic name="fall" w={720} mw={330} soon />
        </div>
      </div>
    </>
  )
}
