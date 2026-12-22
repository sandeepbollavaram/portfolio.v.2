'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { keep } from '@/lib/keep'
import { Pic, type PicName } from '../Pic'
import css from './MoreList.module.css'

type Row = { slug: string; name: string; line: string; cover: string }

/** The other projects. With a mouse or the keyboard, a small picture of the project shows next to its name. */
export function MoreList({ rows }: { rows: Row[] }) {
  const [on, setOn] = useState<number | null>(null)
  const [ready, setReady] = useState(false)
  const peek = useRef<HTMLDivElement>(null)
  const goal = useRef({ x: 0, y: 0 })

  // the picture glides after the pointer
  useEffect(() => {
    if (on === null) return
    const el = peek.current!
    let frame = 0
    let { x, y } = goal.current
    const step = () => {
      x += (goal.current.x - x) * 0.18
      y += (goal.current.y - y) * 0.18
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`
      frame = requestAnimationFrame(step)
    }
    step()
    return () => cancelAnimationFrame(frame)
  }, [on])

  const aim = (x: number, y: number) => {
    const el = peek.current!
    const w = el.offsetWidth
    const h = el.offsetHeight || w * 0.75
    const right = x + 28 + w < document.documentElement.clientWidth - 12
    goal.current = { x: right ? x + 28 : x - w - 28, y: Math.min(innerHeight - h - 12, Math.max(12, y - h / 2)) }
  }

  return (
    <>
      <ul className={css.list} onPointerEnter={() => setReady(true)} onPointerLeave={() => setOn(null)}>
        {rows.map((r, i) => (
          <li key={r.slug} data-fade style={{ '--i': i % 7 } as React.CSSProperties}>
            <Link
              className={css.row}
              href={`/work/${r.slug}`}
              onPointerMove={(e) => {
                if (e.pointerType !== 'mouse') return
                aim(e.clientX, e.clientY)
                setOn(i)
              }}
              onFocus={(e) => {
                if (!e.currentTarget.matches(':focus-visible')) return
                const box = e.currentTarget.getBoundingClientRect()
                setReady(true)
                aim(box.left + box.width * 0.45, box.top + box.height / 2)
                setOn(i)
              }}
              onBlur={() => setOn(null)}
            >
              <span className={css.name}>{r.name}</span>
              <span className={css.line}>{keep(r.line)}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div ref={peek} className={css.peek} data-show={on === null ? undefined : ''} aria-hidden="true">
        <span className={css.paper}>
          {ready && rows.map((r, i) => <Pic key={r.slug} name={r.cover as PicName} w={300} className={i === on ? css.on : undefined} soon />)}
        </span>
      </div>
    </>
  )
}
