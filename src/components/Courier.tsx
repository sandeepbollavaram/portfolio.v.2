'use client'

import Link from 'next/link'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { courier, type News, type Stage } from '@/lib/courier-draw'
import { cue, gust } from '@/lib/sound'
import css from './Courier.module.css'
import { Icon } from './icons'

const LETTERS = 12
const BEST = 'cloud-courier-best'

const readBest = () => {
  try {
    return Number(localStorage.getItem(BEST)) || 0
  } catch {
    return 0
  }
}

/** What the screen says. The turn by turn version uses the words of the design. */
const words: Record<Stage, [title: string, text: ReactNode]> = {
  ready: [
    'Catch some lift',
    <>
      <span className={css.mouse}>Hold the space bar or the mouse to rise, let go to sink. </span>
      <span className={css.touch}>Hold the screen to rise, let go to sink. </span>
      <span className={css.second}>Collect the letters, stay out of the rain and land on the strip.</span>
    </>,
  ],
  fly: ['', ''],
  moving: ['', ''],
  paused: ['Paused', 'The wind waits for you.'],
  landed: ['Smooth landing', ''],
  low: ['Under the clouds', 'You sank too deep. Hold a little longer next time.'],
  high: ['Flew right past', 'The rising air kept you high. Let go a little earlier.'],
  choose: ['Catch some lift', 'Warm air rises. Which breeze carries you over the cloud bank?'],
  glide: ['Now bring it down', 'The landing strip is just below. Which breeze takes you there?'],
  home: ['Smooth landing', 'You made both wind calls and landed safely.'],
  under: ['Under the clouds', 'That breeze pushed you lower. Try one that lifts.'],
  past: ['Flew right past', 'The rising air kept you high. Try one that sinks.'],
}

const result = (letters: number, best: number) => {
  if (letters >= LETTERS) return `All ${LETTERS} letters delivered. A perfect flight.`
  const count = letters === 0 ? 'No letters this time.' : `You delivered ${letters} of ${LETTERS} letters.`
  return best > letters ? `${count} Your best is ${best}.` : count
}

export function Courier() {
  const area = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const dusk = useRef<HTMLDivElement>(null)
  const head = useRef<HTMLElement>(null)
  const line = useRef<HTMLSpanElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const game = useRef<ReturnType<typeof courier>>(null)
  const acted = useRef(false)
  const [{ stage, letters, hint }, setNews] = useState<News>({ stage: 'ready', letters: 0 })
  const [best, setBest] = useState(0)

  /** the big button of each screen, also for the space bar */
  const main = useCallback(() => {
    const g = game.current
    if (!g) return
    const stage = g.stage()
    if (stage === 'ready' || stage === 'landed') g.fly()
    else if (stage === 'low' || stage === 'high') g.again()
    else if (stage === 'paused') g.go()
  }, [])

  useEffect(() => {
    let before: Stage = 'ready'
    let had = 0
    const g = courier({
      canvas: canvas.current!,
      dusk: dusk.current!,
      head: head.current!,
      bar: () => line.current,
      tell: (news) => {
        setNews(news)
        if (news.letters > had) cue('letter', 0.4)
        had = news.letters
        if (news.stage !== before) {
          if (news.stage === 'fly' && before !== 'paused') cue('paper', 0.35)
          if (news.stage === 'landed' || news.stage === 'home') cue('home')
        }
        if (news.stage === 'landed' && before !== 'landed') {
          const top = Math.max(readBest(), news.letters)
          setBest(top)
          try {
            localStorage.setItem(BEST, String(top))
          } catch {
            // private windows may not keep it
          }
        }
        before = news.stage
      },
    })
    game.current = g
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) g.calm()

    const off = new AbortController()
    const { signal } = off
    const act = () => (acted.current = true)
    for (const type of ['pointerdown', 'keydown', 'click']) addEventListener(type, act, { signal, capture: true })
    const sky = canvas.current!
    const rise = () => {
      g.press(true)
      gust(0.4, 0.3)
    }
    let finger = -1
    const release = (e: PointerEvent) => {
      if (e.pointerId === finger) g.press(false)
    }
    sky.addEventListener(
      'pointerdown',
      (e) => {
        if (e.button !== 0 || g.stage() !== 'fly') return
        finger = e.pointerId
        rise()
      },
      { signal },
    )
    addEventListener('pointerup', release, { signal })
    addEventListener('pointercancel', release, { signal })
    // a long press must not open a menu in the middle of a flight
    sky.addEventListener('contextmenu', (e) => g.stage() === 'fly' && e.preventDefault(), { signal })
    addEventListener(
      'keydown',
      (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey) return
        if (e.target instanceof Element && e.target.closest('a, button, dialog')) return
        const stage = g.stage()
        if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
          if (stage === 'fly') {
            e.preventDefault()
            if (!e.repeat) rise()
          } else if (!e.repeat && (stage === 'ready' || g.age() > 0.4)) {
            e.preventDefault()
            main()
          }
        } else if (e.code === 'Escape' || e.code === 'KeyP') {
          if (stage === 'fly') g.pause()
          else if (stage === 'paused') g.go()
        }
      },
      { signal },
    )
    addEventListener(
      'keyup',
      (e) => {
        if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') g.press(false)
      },
      { signal },
    )
    addEventListener('blur', () => g.pause(), { signal })
    document.addEventListener('visibilitychange', () => document.hidden && g.pause(), { signal })
    return () => {
      off.abort()
      g.stop()
      game.current = null
    }
  }, [main])

  // The button that was pressed is gone: put the keyboard where it makes sense.
  // Nothing moves before the visitor does something, also when the page opens with the turn by turn version.
  useEffect(() => {
    if (!acted.current) return
    if (stage === 'fly' || stage === 'moving') area.current?.focus({ preventScroll: true })
    else title.current?.focus({ preventScroll: true })
  }, [stage])

  const flying = stage === 'fly'
  const busy = flying || stage === 'paused'
  const turns = stage === 'choose' || stage === 'glide' || stage === 'home' || stage === 'under' || stage === 'past' || stage === 'moving'
  const [heading, text] = flying ? (hint === 'land' ? ['Now bring it down', 'Let go and land on the strip.'] : hint === 'lift' ? ['Catch some lift', 'Hold to rise.'] : ['', '']) : words[stage]
  const lift = <button type="button" key="up" className={`pill ${css.button}`} onClick={() => game.current?.choose(true)}>Ride the rising air</button>
  const sink = <button type="button" key="down" className={`pill ${css.button}`} onClick={() => game.current?.choose(false)}>Follow the sinking air</button>

  return (
    <section ref={area} className={css.game} data-stage={stage} tabIndex={-1} aria-label="Cloud Courier, the game">
      <div ref={dusk} className={css.dusk} />
      <canvas ref={canvas} className={css.sky} aria-hidden="true" />

      <header ref={head} className={css.head}>
        <Link className={css.back} href="/">
          <Icon name="back" /> Back to home
        </Link>
        <h1 className={busy ? 'sr' : css.name}>Cloud Courier</h1>
        {busy && (
          <div className={css.score}>
            <p>
              <Icon name="contact" />
              <span className="sr">Letters on board: </span>
              <b>{letters}</b> of {LETTERS}
              <span className={css.way} aria-hidden="true">
                <span ref={line} />
              </span>
            </p>
            {flying && (
              <button type="button" className={css.pause} aria-label="Pause" onClick={() => game.current?.pause()}>
                <Icon name="pause" size={22} />
              </button>
            )}
          </div>
        )}
      </header>

      <div className={css.say} data-hint={flying || undefined} hidden={!heading}>
        <h2 ref={title} tabIndex={-1} aria-describedby="courier-says">
          {heading}
        </h2>
        <p id="courier-says">{stage === 'landed' ? result(letters, best) : text}</p>
        {!flying && (
          <div className={css.buttons}>
            {stage === 'ready' && (
              <>
                <button type="button" className={`pill gold ${css.button}`} onClick={main}>
                  Fly
                </button>
                <button type="button" className={`pill ${css.button}`} onClick={() => game.current?.calm()}>
                  Turn by turn
                </button>
              </>
            )}
            {stage === 'paused' && (
              <button type="button" className={`pill gold ${css.button}`} onClick={main}>
                Continue
              </button>
            )}
            {(stage === 'low' || stage === 'high') && (
              <button type="button" className={`pill gold ${css.button}`} onClick={main}>
                Try again
              </button>
            )}
            {stage === 'choose' && [lift, sink]}
            {stage === 'glide' && [sink, lift]}
            {(stage === 'under' || stage === 'past') && (
              <button type="button" className={`pill gold ${css.button}`} onClick={() => game.current?.back()}>
                Try again
              </button>
            )}
            {(stage === 'landed' || stage === 'home') && (
              <>
                <button type="button" className={`pill gold ${css.button}`} onClick={() => (stage === 'home' ? game.current?.calm() : main())}>
                  Play again
                </button>
                <Link className={`pill ${css.button}`} href="/#work">
                  See my work
                </Link>
              </>
            )}
          </div>
        )}
      </div>

      {turns && stage !== 'moving' && (
        <button type="button" className={css.other} onClick={() => game.current?.ready()}>
          Fly it yourself
        </button>
      )}
      <noscript>
        <p className={css.none}>This game needs JavaScript.</p>
      </noscript>
    </section>
  )
}
