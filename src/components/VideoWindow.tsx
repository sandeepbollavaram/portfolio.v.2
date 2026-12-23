'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { hush } from '@/lib/sound'
import { Icon } from './icons'
import css from './VideoWindow.module.css'

type Kind = 'short' | 'walk'

/** The two videos of a project: how long they are, and the picture that shows before they start */
export type Videos = { slug: string; name: string } & Record<Kind, { seconds: number; poster: string }>

const kinds = [
  { kind: 'short', label: 'Short', end: '' },
  { kind: 'walk', label: 'Walkthrough', end: '-walk' },
] as const

export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

export const Triangle = () => (
  <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" focusable="false">
    <path d="M4 2.6v14.8a1 1 0 0 0 1.53.85l11.9-7.4a1 1 0 0 0 0-1.7L5.53 1.75A1 1 0 0 0 4 2.6Z" />
  </svg>
)

const Bars = () => (
  <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" focusable="false">
    <path d="M4.5 2h3a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1Zm8 0h3a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1Z" />
  </svg>
)

/**
 * The window with the player, and the function that opens it. It starts with the first video; the other one is a press
 * away, in the row at the top and at the end of the short one. A video is only fetched when it is chosen.
 * Keys: space or K plays and pauses, the arrows jump five seconds, C is captions, M is sound, Escape closes.
 */
export function useVideo(videos: Videos, first: Kind) {
  const [kind, setKind] = useState<Kind | null>(null)
  const [captions, setCaptions] = useState(true)
  const [muted, setMuted] = useState(false)
  const box = useRef<HTMLDialogElement>(null)
  const picks = useRef<HTMLDivElement>(null)
  const open = kind !== null

  // the video has its own voice and music
  useEffect(() => {
    if (!open) return
    hush('video', true)
    return () => hush('video', false)
  }, [open])

  const show = () => {
    setKind(first)
    box.current?.showModal()
  }

  const view = (
    <dialog ref={box} className={css.window} aria-label={`${videos.name}, the video`} onClose={() => setKind(null)}>
      {kind && (
        <>
          <div className={css.head}>
            <h2>{videos.name}</h2>
            <div ref={picks} className={css.picks} role="group" aria-label="Which video">
              {kinds.map((k) => (
                <button key={k.kind} type="button" aria-pressed={k.kind === kind} onClick={() => setKind(k.kind)}>
                  {k.label} <span>{clock(videos[k.kind].seconds)}</span>
                </button>
              ))}
            </div>
            <button type="button" className={css.close} onClick={() => box.current?.close()}>
              Close
            </button>
          </div>
          <Player
            key={kind}
            file={`/video/${videos.slug}${kinds.find((k) => k.kind === kind)!.end}`}
            {...videos[kind]}
            captions={captions}
            setCaptions={setCaptions}
            muted={muted}
            setMuted={setMuted}
          >
            {kind === 'short' && (
              <button
                type="button"
                className={`pill gold ${css.next}`}
                onClick={() => {
                  setKind('walk')
                  // this button goes away with the short video
                  picks.current?.querySelector<HTMLElement>('button:last-child')?.focus()
                }}
              >
                Now the full walkthrough
              </button>
            )}
          </Player>
        </>
      )}
    </dialog>
  )

  return { show, view }
}

type PlayerProps = {
  /** address of the video and its captions, without the ending */
  file: string
  seconds: number
  poster: string
  captions: boolean
  setCaptions: (next: (was: boolean) => boolean) => void
  muted: boolean
  setMuted: (next: boolean) => void
  /** what is offered at the end */
  children: React.ReactNode
}

function Player({ file, seconds, poster, captions, setCaptions, muted, setMuted, children }: PlayerProps) {
  const video = useRef<HTMLVideoElement>(null)
  const seek = useRef<HTMLInputElement>(null)
  const subtitles = useRef<HTMLTrackElement>(null)
  const [playing, setPlaying] = useState(false)
  const [ended, setEnded] = useState(false)
  const [now, setNow] = useState(0)
  const [length, setLength] = useState(seconds)
  const [words, setWords] = useState('')
  const [bad, setBad] = useState(false)

  const play = useCallback(() => {
    // a browser may refuse to start by itself; then the big button is there
    video.current?.play().catch(() => {})
  }, [])

  const toggle = useCallback(() => {
    const v = video.current
    if (!v) return
    if (v.paused) play()
    else v.pause()
  }, [play])

  const jump = useCallback((to: number) => {
    const v = video.current
    if (v) v.currentTime = Math.min(v.duration || 0, Math.max(0, to))
  }, [])

  // start, and move the yellow line along
  useEffect(() => {
    play()
    let frame = 0
    const step = () => {
      const v = video.current
      const bar = seek.current
      if (v && bar && v.duration) {
        const share = v.currentTime / v.duration
        bar.style.setProperty('--done', `${(share * 100).toFixed(2)}%`)
        if (document.activeElement !== bar || !v.paused) bar.value = String(v.currentTime)
      }
      frame = requestAnimationFrame(step)
    }
    step()
    return () => cancelAnimationFrame(frame)
  }, [play])

  // the captions are drawn by the page, so that they are easy to read on every screen
  useEffect(() => {
    const track = subtitles.current?.track
    if (!track) return
    track.mode = 'hidden'
    const show = () => setWords([...(track.activeCues ?? [])].map((c) => (c as VTTCue).text.replace(/<[^>]+>/g, '')).join('\n'))
    track.addEventListener('cuechange', show)
    return () => track.removeEventListener('cuechange', show)
  }, [])

  // keys work anywhere in the window
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const on = e.target as HTMLElement
      const key = e.key.toLowerCase()
      const v = video.current
      if (!v) return
      if (key === 'k' || (key === ' ' && on.tagName !== 'BUTTON')) toggle()
      else if (key === 'arrowright') jump(v.currentTime + 5)
      else if (key === 'arrowleft') jump(v.currentTime - 5)
      else if (key === 'm') setMuted(!v.muted)
      else if (key === 'c') setCaptions((c) => !c)
      else return
      e.preventDefault()
    }
    addEventListener('keydown', press)
    return () => removeEventListener('keydown', press)
  }, [toggle, jump, setCaptions, setMuted])

  return (
    <>
      <div className={css.stagebox}>
        <div className={css.frame}>
          <video
            ref={video}
            src={`${file}.mp4`}
            poster={poster}
            playsInline
            preload="auto"
            muted={muted}
            onClick={toggle}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onVolumeChange={(e) => setMuted(e.currentTarget.muted)}
            onTimeUpdate={(e) => {
              setNow(e.currentTarget.currentTime)
              setEnded(e.currentTarget.ended)
            }}
            onEnded={() => setEnded(true)}
            onLoadedMetadata={(e) => setLength(e.currentTarget.duration)}
            onError={() => setBad(true)}
          >
            <track ref={subtitles} kind="captions" srcLang="en" label="English" src={`${file}.vtt`} />
          </video>
          {!playing && !bad && (
            <div className={css.over} data-end={ended && children ? '' : undefined}>
              <button type="button" className={css.big} onClick={play} aria-label={now > 0 && !ended ? 'Go on playing' : ended ? 'Play again' : 'Play'}>
                <Triangle />
              </button>
              {ended && children}
            </div>
          )}
          {bad && <p className={css.bad}>The video did not load. Please check your connection and try again.</p>}
        </div>
        {captions && !bad && (
          <p className={css.words} style={words ? undefined : { visibility: 'hidden' }}>
            {words}
          </p>
        )}
      </div>

      <div className={css.bar}>
        <input
          ref={seek}
          className={css.seek}
          type="range"
          min={0}
          max={length}
          step={0.1}
          defaultValue={0}
          aria-label="Place in the video"
          aria-valuetext={`${clock(now)} of ${clock(length)}`}
          onChange={(e) => jump(Number(e.currentTarget.value))}
        />
        <button type="button" className={css.toggle} onClick={toggle} aria-label={playing ? 'Pause' : 'Play'}>
          {playing ? <Bars /> : <Triangle />}
        </button>
        <span className={css.time}>
          {clock(now)} / {clock(length)}
        </span>
        <button type="button" aria-pressed={captions} onClick={() => setCaptions((c) => !c)}>
          Captions {captions ? 'on' : 'off'}
        </button>
        <button type="button" aria-pressed={!muted} onClick={() => setMuted(!muted)}>
          <Icon name={muted ? 'mute' : 'sound'} />
          <span className={css.long}>Sound {muted ? 'off' : 'on'}</span>
        </button>
      </div>
    </>
  )
}
