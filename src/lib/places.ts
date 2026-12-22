import { clamp } from './screen'
import { UP } from './seats'
import { cue, gust } from './sound'

/** Where he is on the screen: the middle of the figure, its width and its angle */
const where = (place: HTMLElement) => {
  const him = place.querySelector<HTMLElement>('[data-him]')!
  const [x = 0.5, y = 0.333, size = 1, turn = UP] = him.dataset.him!.split(' ').map(Number)
  const r = him.getBoundingClientRect()
  return { x: r.left + r.width * x, y: r.top + r.width * y, w: r.width * size, turn, seen: r.bottom > 0 && r.top < innerHeight }
}

/**
 * He is in one place at a time. The places (data-land) follow each other down the page: on the edge of the picture at the
 * top, on the giant word, and in the coloured block at the end. When the next place comes up he leaves the one where he is
 * and falls to it; scrolling back plays that backwards. On the home page Fall.tsx does this instead.
 */
export function onePlace() {
  const places = [...document.querySelectorAll<HTMLElement>('[data-land]:not([data-ledge])')]
  // a giant word has to be up before he lands on it; the block at the end has him as soon as it is there
  const marks = places.map((el) => ({ el: el.querySelector<HTMLElement>('[data-rise]') ?? el, high: el.querySelector('[data-rise]') ? 0.8 : 1 }))
  let now = -1
  let frame = 0
  let flight: Animation | undefined
  let arrival: ReturnType<typeof setTimeout> | undefined

  const wake = () => {
    frame ||= requestAnimationFrame(look)
  }

  /** the last place that has come up, and whose picture has arrived */
  const which = () => {
    let n = 0
    if (scrollY < 40) return n
    for (const [i, { el, high }] of marks.entries()) {
      if (!i || el.getBoundingClientRect().top >= innerHeight * high + (i <= now ? 40 : 0)) continue
      const img = places[i]!.querySelector<HTMLImageElement>('[data-him] img')
      if (img?.naturalWidth) n = i
      else img?.addEventListener('load', wake, { once: true })
    }
    return n
  }

  const move = (to: number) => {
    const from = now
    now = to
    flight?.cancel()
    flight = undefined
    for (const [i, el] of places.entries()) {
      if (i !== to) delete el.dataset.in
      if (i >= to) delete el.dataset.gone
      else el.dataset.gone = i === from ? 'now' : (el.dataset.gone ?? '')
    }
    const target = places[to]!
    const down = to > from
    const drop = from < 0 ? null : places[Math.max(from, to)]!.querySelector<HTMLElement>('[data-drop]')
    const end = drop?.getBoundingClientRect()
    const start = from < 0 ? undefined : where(places[Math.min(from, to)]!)
    // far away, or nobody would see it: he is simply there
    if (!drop || !end || !start || end.bottom < 0 || end.top > innerHeight * 1.4 || (!down && !start.seen)) {
      target.dataset.in = ''
      return
    }
    // from the place above, or from above the window when that has gone
    const x = start.seen ? start.x - end.left - end.width / 2 : end.width * 0.16
    const y = start.seen ? start.y - end.top - end.height / 2 : -end.bottom
    const size = start.seen ? start.w / end.width : 1
    const turn = start.seen ? start.turn : UP - 130
    const mine = drop.animate(
      [
        { opacity: 1, transform: `translate(${x}px, ${y}px) rotate(${turn}deg) scale(${size})` },
        { opacity: 1, transform: `translate(${x * 0.7}px, ${y * 0.6}px) rotate(${(turn + UP) / 2 - (start.seen ? 46 : 0)}deg) scale(${(size + 1) / 2})`, offset: 0.5 },
        { opacity: 1, transform: `rotate(${UP}deg)` },
      ],
      { duration: 280 + clamp(Math.abs(y) * 0.45, 0, 300), easing: 'cubic-bezier(0.45, 0, 0.8, 0.75)', direction: down ? 'normal' : 'reverse' },
    )
    flight = mine
    gust(0.6, 0.3)
    mine.onfinish = () => {
      // he may be on his way somewhere else already
      if (flight !== mine) return
      target.dataset.in = down ? 'now' : ''
      if (down) cue('land', (end.left + end.width / 2) / innerWidth)
      // the figure stays for a moment, until the picture with him in it is there
      if (down) flight = drop.animate([{ opacity: 1, transform: `rotate(${UP}deg)` }, { opacity: 0, transform: `rotate(${UP}deg)` }], 60)
    }
  }

  const look = () => {
    frame = 0
    const n = which()
    if (n !== now) move(n)
  }

  if (places.length) {
    look()
    // at the top of a page he lands by himself (Top.module.css)
    if (now === 0 && places[0]!.querySelector('.lander')) arrival = setTimeout(() => cue('land', 0.7, 0.8), 640)
    addEventListener('scroll', wake, { passive: true })
    addEventListener('resize', wake)
  }
  return () => {
    cancelAnimationFrame(frame)
    clearTimeout(arrival)
    flight?.cancel()
    removeEventListener('scroll', wake)
    removeEventListener('resize', wake)
  }
}
