'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { hush } from '@/lib/sound'
import { Icon } from './icons'
import css from './WatchVideo.module.css'

type Props = { slug: string; name: string; seconds: number; poster: string; className?: string }

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

const Triangle = () => (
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
 * The yellow "Watch video" button and the window it opens. The video is only fetched when the window opens.
 * Keys: space or K plays and pauses, the arrows jump five seconds, C is captions, M is sound, Escape closes.
 */
export function WatchVideo({ slug, name, seconds, poster, className = '' }: Props) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDialogElement>(null)

  // the video has its own voice and music
  useEffect(() => {
    if (!open) return
    hush('video', true)
    return () => hush('video', false)
  }, [open])

  return (
    <>
      <button
        type="button"
        className={`pill gold ${css.open} ${className}`}
        aria-haspopup="dialog"
        onClick={() => {
          setOpen(true)
          box.current?.showModal()
        }}
      >
        <Triangle /> Watch video<span className="sr"> about {name}</span>
      </button>
      <dialog ref={box} className={css.window} aria-label={`${name}, the video`} onClose={() => setOpen(false)}>
        {open && <Player slug={slug} name={name} seconds={seconds} poster={poster} close={() => box.current?.close()} />}
      </dialog>
    </>
  )
}

function Player({ slug, name, seconds, poster, close }: Omit<Props, 'className'> & { close: () => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const seek = useRef<HTMLInputElement>(null)
  const subtitles = useRef<HTMLTrackElement>(null)
  const [playing, setPlaying] = useState(false)
  const [now, setNow] = useState(0)
  const [length, setLength] = useState(seconds)
  const [captions, setCaptions] = useState(true)
  const [muted, setMuted] = useState(false)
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
      else if (key === 'm') v.muted = !v.muted
      else if (key === 'c') setCaptions((c) => !c)
      else return
      e.preventDefault()
    }
    addEventListener('keydown', press)
    return () => removeEventListener('keydown', press)
  }, [toggle, jump])

  return (
    <>
      <div className={css.head}>
        <h2>{name}</h2>
        <button type="button" className={css.close} onClick={close}>
          Close
        </button>
      </div>

      <div className={css.stagebox}>
        <div className={css.frame}>
          <video
            ref={video}
            src={`/video/${slug}.mp4`}
            poster={poster}
            playsInline
            preload="auto"
            onClick={toggle}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onVolumeChange={(e) => setMuted(e.currentTarget.muted)}
            onTimeUpdate={(e) => setNow(e.currentTarget.currentTime)}
            onLoadedMetadata={(e) => setLength(e.currentTarget.duration)}
            onError={() => setBad(true)}
          >
            <track ref={subtitles} kind="captions" srcLang="en" label="English" src={`/video/${slug}.vtt`} />
          </video>
          {!playing && !bad && (
            <button type="button" className={css.big} onClick={play} aria-label={now > 0 && now < length - 0.2 ? 'Go on playing' : 'Play'}>
              <Triangle />
            </button>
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
        <button type="button" aria-pressed={captions} onClick={() => setCaptions(!captions)}>
          Captions {captions ? 'on' : 'off'}
        </button>
        <button
          type="button"
          aria-pressed={!muted}
          onClick={() => {
            if (video.current) video.current.muted = !video.current.muted
          }}
        >
          <Icon name={muted ? 'mute' : 'sound'} />
          <span className={css.long}>Sound {muted ? 'off' : 'on'}</span>
        </button>
      </div>
    </>
  )
}
