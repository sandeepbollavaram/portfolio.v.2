/** The computer layout. Keep this the same as the media query in the CSS files. */
export const WIDE = '(min-width: 900px), (min-width: 700px) and (orientation: landscape)'

export const clamp = (n: number, low = 0, high = 1) => Math.min(high, Math.max(low, n))

export const mix = (a: number, b: number, t: number) => a + (b - a) * t

/** 0 before `from`, 1 after `to`, and a soft S curve in between */
export const ease = (n: number, from: number, to: number) => {
  const t = clamp((n - from) / (to - from))
  return t * t * (3 - 2 * t)
}

/** Where an element sits on the page, without any movement that CSS adds to it */
export const spot = (el: HTMLElement) => {
  let x = 0
  let y = 0
  for (let e: HTMLElement | null = el; e; e = e.offsetParent as HTMLElement | null) {
    x += e.offsetLeft
    y += e.offsetTop
  }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight }
}

/**
 * Follows the scroll position with a little softness and calls `draw` until everything has come to rest.
 * It sleeps while nothing moves.
 */
export function follow(draw: (at: number, scroll: number) => void, softness = 11) {
  let at = window.scrollY
  let frame = 0
  let last = 0
  const step = (now: number) => {
    const scroll = window.scrollY
    const time = Math.min(0.05, last ? (now - last) / 1000 : 0.016)
    last = now
    // a jump, for example with the menu: do not play everything in between
    if (Math.abs(scroll - at) > window.innerHeight * 2.5) at = scroll
    at += (scroll - at) * (1 - Math.exp(-softness * time))
    if (Math.abs(scroll - at) < 0.4) at = scroll
    draw(at, scroll)
    if (at !== scroll) frame = requestAnimationFrame(step)
    else {
      frame = 0
      last = 0
    }
  }
  const wake = () => {
    if (!frame) frame = requestAnimationFrame(step)
  }
  window.addEventListener('scroll', wake, { passive: true })
  wake()
  return {
    wake,
    stop: () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', wake)
    },
  }
}
