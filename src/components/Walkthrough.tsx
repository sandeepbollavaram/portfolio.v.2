'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { keep } from '@/lib/keep'
import { clock, Triangle, useVideo, type Videos } from './VideoWindow'
import css from './Walkthrough.module.css'

/** Shows the silent seconds from their start, but not to visitors who asked for less movement or less data. */
const run = (clip: HTMLVideoElement) => {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } }
  if (!clip.paused || connection?.saveData || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  clip.currentTime = 0
  clip.play().catch(() => {})
}

type Props = {
  videos: Videos
  /** what happens in it */
  line: string
  side: 'left' | 'right'
  /** the picture it starts with */
  children: ReactNode
}

/**
 * The walkthrough of a project: a very large print that slides up. A few seconds of it play once, without sound, when it
 * is in view, and again under the pointer. A press opens the whole video.
 */
export function Walkthrough({ videos, line, side, children }: Props) {
  const { show, view } = useVideo(videos, 'walk')
  const clip = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const el = clip.current!
    const watch = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return
        watch.disconnect()
        run(el)
      },
      { threshold: 0.6 },
    )
    watch.observe(el)
    return () => watch.disconnect()
  }, [])

  return (
    <>
      <figure className={css.print} data-side={side} data-print>
        <button
          type="button"
          className={css.open}
          aria-haspopup="dialog"
          onPointerEnter={(e) => e.pointerType === 'mouse' && run(clip.current!)}
          onClick={() => {
            clip.current!.pause()
            show()
          }}
        >
          <span className={css.picture}>
            {children}
            <video ref={clip} src={`/video/${videos.slug}-peek.mp4`} muted playsInline preload="none" aria-hidden="true" tabIndex={-1} disablePictureInPicture />
          </span>
          <span className={css.sticker}>
            <Triangle />
            <span className="sr">Play the full walkthrough of {videos.name}, </span>
            {clock(videos.walk.seconds)}
          </span>
        </button>
        <figcaption>
          <h2 id="walkthrough">The full walkthrough</h2>
          <p>{keep(line)}</p>
        </figcaption>
      </figure>
      {view}
    </>
  )
}
