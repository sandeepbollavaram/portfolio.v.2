'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react'
import { clamp, ease, follow, mix, WIDE } from '@/lib/screen'
import { onSound, setSound, soundIsOn } from '@/lib/sound'
import { Icon, type IconName } from './icons'
import css from './Menu.module.css'
import { Pic } from './Pic'

const items: { id: IconName; label: string; href: string }[] = [
  { id: 'about', label: 'About', href: '/#about' },
  { id: 'work', label: 'Work', href: '/#work' },
  { id: 'experience', label: 'Experience', href: '/#experience' },
  { id: 'play', label: 'Play', href: '/play' },
  { id: 'contact', label: 'Contact', href: '/#contact' },
  { id: 'resume', label: 'Resume', href: '/resume' },
]
const phoneOrder = [0, 1, 2, 5, 3, 4].map((i) => items[i]!)

const SIZE = 46 // one icon button
const PAD = 16 // space on each side of a word

/**
 * On a computer the menu starts as a bar of words at the top. While you scroll down, the words turn into icons one by
 * one, the bar shrinks to a drop that slides to the left corner, and there it opens downwards. Scrolling back up plays
 * it backwards. On the other pages it is always the column of icons. The last one, the speaker, is an icon all the time.
 */
function animate(bar: HTMLElement, home: boolean) {
  const back = bar.querySelector<HTMLElement>(`.${css.back}`)!
  const cells = [...bar.querySelectorAll<HTMLElement>(`.${css.item}`)]
  const words = cells.map((el) => el.querySelector<HTMLElement>(`.${css.word}`)!)
  const icons = cells.map((el) => el.querySelector<HTMLElement>(`.${css.icon}`)!)
  let widths: number[] = []
  let W = 0
  let H = 0

  const measure = () => {
    W = document.documentElement.clientWidth
    H = document.documentElement.clientHeight
    widths = words.map((el) => (el.textContent ? el.offsetWidth + PAD * 2 : SIZE))
  }

  const place = (el: HTMLElement, x: number, y: number, w: number, h: number) => {
    el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`
    el.style.width = `${w.toFixed(2)}px`
    el.style.height = `${h.toFixed(2)}px`
  }

  const draw = (at: number) => {
    const p = home ? at / (H * 0.62) : 1
    const n = cells.length
    const move = ease(p, 0.3, 0.76) // from the middle to the left corner, while it closes to a drop
    const unroll = ease(p, 0.72, 1) // the drop opens downwards

    // the row: every word turns into its icon a little after the one before it
    const turned = cells.map((_, i) => ease(p, 0.02 + i * 0.035, 0.16 + i * 0.035))
    const row = widths.map((w, i) => mix(w, SIZE, turned[i]!))
    const rowWidth = row.reduce((a, b) => a + b, 8)
    const tall = mix(58, SIZE, ease(p, 0.02, 0.34))
    const closed = ease(p, 0.36, 0.72)

    const boxW = mix(rowWidth, SIZE, closed)
    const boxH = mix(tall, SIZE * n + 4, unroll)
    const boxX = mix((W - rowWidth) / 2 + (rowWidth - boxW) / 2, 10, move)
    const boxY = mix(28, 20, move)
    place(back, boxX, boxY, boxW, boxH)
    back.style.borderRadius = `${Math.min(tall / 2, boxW / 2).toFixed(1)}px`

    let x = 4
    cells.forEach((el, i) => {
      const w = mix(row[i]!, SIZE, closed)
      // folded into one drop, only the icon that you see can be clicked
      el.style.pointerEvents = i > 0 && closed > 0.5 && unroll < 0.5 ? 'none' : ''
      place(el, boxX + x * (1 - closed), boxY + (unroll ? 2 * unroll + SIZE * i * unroll : 0), w, mix(tall, SIZE, closed))
      x += row[i]!
      const t = turned[i]!
      words[i]!.style.opacity = (1 - t * 1.6).toFixed(2)
      words[i]!.style.transform = `translateY(${(-9 * t).toFixed(1)}px) scale(${(1 - 0.3 * t).toFixed(3)})`
      // while they lie on top of each other only the first icon shows
      const stacked = i === 0 ? 1 : 1 - closed * (1 - unroll)
      const shown = words[i]!.textContent ? t : 1
      icons[i]!.style.opacity = (clamp(shown * 1.8 - 0.8) * stacked * stacked).toFixed(2)
      icons[i]!.style.transform = `translateY(${(9 * (1 - shown)).toFixed(1)}px) rotate(${((1 - shown) * -50).toFixed(1)}deg)`
    })
    bar.toggleAttribute('data-icons', p >= 0.98)
  }

  measure()
  bar.dataset.live = ''
  let at = window.scrollY
  let mark: string | undefined
  const sections = home ? items.filter((i) => i.href.startsWith('/#')).map((i) => document.getElementById(i.id)) : []
  const loop = follow((now, scroll) => {
    at = now
    draw(now)
    if (!home) return
    // which part of the page are we in?
    let here: string | undefined
    for (const el of sections) if (el && el.getBoundingClientRect().top < H * 0.45) here = el.id
    if (scroll < H * 0.4) here = undefined
    if (here !== mark) {
      mark = here
      items.forEach(({ id }, i) => {
        const a = cells[i]!.querySelector('a')!
        if (id === here) a.setAttribute('aria-current', 'location')
        else a.removeAttribute('aria-current')
      })
    }
  }, 9)
  const again = () => {
    measure()
    draw(at)
  }
  addEventListener('resize', again)
  document.fonts?.ready.then(again).catch(() => {})
  return () => {
    loop.stop()
    removeEventListener('resize', again)
  }
}

export function Menu() {
  const path = usePathname()
  const home = path === '/'
  const bar = useRef<HTMLElement>(null)
  const open = useRef<HTMLButtonElement>(null)
  const speaker = useRef<HTMLButtonElement>(null)
  const page = useRef<HTMLDialogElement>(null)
  const [shown, setShown] = useState(false)
  const sound = useSyncExternalStore(onSound, soundIsOn, () => false)

  useEffect(() => {
    const el = bar.current!
    const wide = matchMedia(WIDE)
    let stop: (() => void) | undefined
    const start = () => {
      stop?.()
      stop = wide.matches ? animate(el, home) : undefined
    }
    start()
    wide.addEventListener('change', start)
    return () => {
      stop?.()
      wide.removeEventListener('change', start)
    }
  }, [home])

  // phone: the two buttons step aside while you read, and come back when you scroll up
  useEffect(() => {
    const el = open.current!
    let last = window.scrollY
    const look = () => {
      const now = window.scrollY
      if (now < 60) el.dataset.state = 'top'
      else if (now > last + 4) el.dataset.state = 'away'
      else if (now < last - 6) el.dataset.state = 'round'
      else if (el.dataset.state === undefined) el.dataset.state = 'round'
      speaker.current!.dataset.state = el.dataset.state
      if (Math.abs(now - last) > 3) last = now
    }
    look()
    addEventListener('scroll', look, { passive: true })
    return () => removeEventListener('scroll', look)
  }, [])

  const close = () => page.current?.close()

  return (
    <>
      <nav ref={bar} className={css.bar} aria-label="Main" data-dock={home ? undefined : ''}>
        <div className={css.back} />
        <ul className={css.list}>
          {items.map(({ id, label, href }) => (
            <li key={id} className={css.item}>
              <Link href={href} aria-current={href === path ? 'page' : undefined}>
                <span className={css.word}>{label}</span>
                <span className={css.icon}>
                  <Icon name={id} />
                </span>
              </Link>
              <span className={css.tip} aria-hidden="true">
                {label}
              </span>
            </li>
          ))}
          <li className={`${css.item} ${css.live}`}>
            <button type="button" aria-label="Sound" aria-pressed={sound} onClick={() => setSound(!sound)}>
              <span className={css.word} />
              <span className={css.icon}>
                <Icon name={sound ? 'sound' : 'mute'} />
              </span>
            </button>
            <span className={css.tip} aria-hidden="true">
              Turn the sound {sound ? 'off' : 'on'}
            </span>
          </li>
        </ul>
      </nav>

      <button ref={speaker} type="button" className={`${css.speaker} ${css.live}`} aria-label="Sound" aria-pressed={sound} onClick={() => setSound(!sound)}>
        <Icon name={sound ? 'sound' : 'mute'} size={22} />
      </button>
      <button
        ref={open}
        type="button"
        className={css.open}
        aria-haspopup="dialog"
        aria-expanded={shown}
        onClick={() => {
          page.current?.showModal()
          setShown(true)
        }}
      >
        <span className={css.say}>Menu</span>
        <Icon name="lines" size={24} className={css.lines} />
      </button>

      <dialog ref={page} className={css.page} data-menu aria-label="Menu" onClose={() => setShown(false)}>
        <nav className={css.inside} aria-label="Main">
          <button type="button" className={css.close} onClick={close}>
            Close
          </button>
          <ul>
            {phoneOrder.map(({ id, label, href }, i) => (
              <li key={id} style={{ '--i': i } as CSSProperties}>
                <Link href={href} onClick={close} aria-current={href === path ? 'page' : undefined}>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
          <div className={css.guy} aria-hidden="true">
            <div>
              <Pic name="fall" w={300} mw={320} />
            </div>
            <div>
              <Pic name="cloud-wide" w={400} mw={420} />
            </div>
          </div>
        </nav>
      </dialog>
    </>
  )
}
