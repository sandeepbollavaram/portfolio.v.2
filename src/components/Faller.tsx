'use client'

import { useEffect, useRef, type CSSProperties } from 'react'
import { wind } from '@/lib/wind'
import css from './Faller.module.css'
import { Pic } from './Pic'

type Props = {
  /** how far he is turned, in degrees */
  turn: number
  w: number
  mw: number
  /** also sinks through the page while you scroll */
  sink?: boolean
  /** colours of the wind, as "r, g, b" */
  light?: string
  dark?: string
}

/** The falling figure on the other pages: he hangs in the wind, and the wind follows the scrolling. */
export function Faller({ turn, w, mw, sink, light = '255, 255, 255', dark = '255, 255, 255' }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const air = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const el = box.current!
    const canvas = air.current!
    const calm = matchMedia('(prefers-reduced-motion: reduce)')
    let top = 0
    let seen = false
    const breeze = wind(canvas, { light, dark, count: 18, bold: 1, top: () => canvas.getBoundingClientRect().top })
    const blow = () => {
      if (calm.matches || !seen) return breeze.blow(0, 0, 0, 0)
      const r = el.getBoundingClientRect()
      top = r.top + r.height / 2
      breeze.blow(canvas.offsetWidth / 2, top, el.offsetWidth * 1.15, 0.8)
    }
    const watch = new IntersectionObserver(([e]) => {
      seen = !!e?.isIntersecting
      blow()
    })
    watch.observe(el)
    const size = new ResizeObserver(() => {
      breeze.measure()
      blow()
    })
    size.observe(el)
    const onScroll = () => {
      if (seen) blow()
    }
    addEventListener('scroll', onScroll, { passive: true })
    calm.addEventListener('change', blow)
    return () => {
      breeze.stop()
      watch.disconnect()
      size.disconnect()
      removeEventListener('scroll', onScroll)
      calm.removeEventListener('change', blow)
    }
  }, [light, dark])

  return (
    <div ref={box} className={`him ${css.box}`} data-him={`0.5 0.333 1 ${turn}`} aria-hidden="true">
      <canvas ref={air} className={css.air} />
      <div className={sink ? css.sink : undefined}>
        <div className={css.turn} style={{ '--turn': `${turn}deg` } as CSSProperties}>
          <div>
            <Pic name="fall" w={w} mw={mw} soon />
          </div>
        </div>
      </div>
    </div>
  )
}
