import { clamp, mix } from './screen'

/**
 * Thin streaks of air that rush past him while he falls.
 * The faster the page moves, the faster, longer and clearer they get. Scrolling back up turns them around.
 * It draws only while there is something to see.
 */
export function wind(canvas: HTMLCanvasElement, look: { light: string; dark: string; count: number; bold: number; top?: () => number }) {
  const pen = canvas.getContext('2d')
  // the same streaks on every visit
  let seed = 41
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const streaks = Array.from({ length: look.count }, (_, i) => ({
    side: ((i + random()) / look.count) * 2 - 1,
    near: mix(0.45, 1, random()),
    start: random(),
    long: mix(0.6, 1.35, random()),
    color: i % 3 === 1 ? look.dark : look.light,
  }))
  let W = 0
  let H = 0
  let sharp = 1
  let frame = 0
  let last = 0
  let scroll = window.scrollY
  let speed = 0
  let travel = 0
  let power = 0
  const goal = { x: 0, y: 0, w: 1, power: 0 }

  const measure = () => {
    W = canvas.offsetWidth
    H = canvas.offsetHeight
    sharp = Math.min(1.5, window.devicePixelRatio || 1)
    canvas.width = Math.round(W * sharp)
    canvas.height = Math.round(H * sharp)
  }

  const step = (now: number) => {
    if (!pen) return
    const time = last ? clamp((now - last) / 1000, 0.001, 0.05) : 0.016
    last = now
    const moved = window.scrollY - scroll
    scroll += moved
    // a jump with the menu is not wind
    const pace = Math.abs(moved) > window.innerHeight ? 0 : clamp(moved / time, -5000, 5000)
    speed += (pace - speed) * (1 - Math.exp(-7 * time))
    power += (goal.power - power) * (1 - Math.exp(-(goal.power > power ? 4 : 9) * time))

    pen.setTransform(sharp, 0, 0, sharp, 0, 0)
    pen.clearRect(0, 0, W, H)
    if (power < 0.01 && goal.power === 0) {
      frame = 0
      last = 0
      return
    }

    const screen = window.innerHeight
    const top = look.top?.() ?? 0
    const rush = clamp(Math.abs(speed) / 2400)
    travel += (560 + (speed > 0 ? speed * 0.85 : speed * 1.7)) * time
    const span = screen * 1.5
    pen.lineCap = 'round'
    for (const s of streaks) {
      const long = mix(0.09, 0.32, rush) * screen * s.long * s.near
      const along = (((s.start - (travel * s.near) / span) % 1) + 1) % 1
      const y = along * span - screen * 0.25
      const x = goal.x + s.side * goal.w * 0.72
      // clearest next to him, gone further away
      const far = Math.abs(y + long / 2 - goal.y) / (screen * 0.58)
      const alpha = power * mix(0.46, 0.98, rush) * mix(0.55, 1, s.near) * clamp(1.15 - far)
      if (alpha < 0.02 || x < -4 || x > W + 4) continue
      const a = y - top
      const fade = pen.createLinearGradient(0, a, 0, a + long)
      const up = speed > -330
      fade.addColorStop(up ? 0 : 1, `rgba(${s.color}, ${alpha.toFixed(3)})`)
      fade.addColorStop(up ? 1 : 0, `rgba(${s.color}, 0)`)
      pen.strokeStyle = fade
      pen.lineWidth = mix(1, 2.6, s.near) * look.bold
      pen.beginPath()
      pen.moveTo(x, a)
      pen.lineTo(x, a + long)
      pen.stroke()
    }
    frame = requestAnimationFrame(step)
  }

  measure()
  return {
    measure,
    blow(x: number, y: number, w: number, strength: number) {
      goal.power = strength
      if (!strength) return
      goal.x = x
      goal.y = y
      goal.w = w
      if (!frame) {
        scroll = window.scrollY
        speed = 0
        frame = requestAnimationFrame(step)
      }
    },
    stop() {
      cancelAnimationFrame(frame)
      pen?.clearRect(0, 0, canvas.width, canvas.height)
    },
  }
}
