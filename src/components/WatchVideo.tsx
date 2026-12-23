'use client'

import { Triangle, useVideo, type Videos } from './VideoWindow'
import css from './WatchVideo.module.css'

/** The yellow "Watch video" button. It opens the short video. */
export function WatchVideo({ videos, className = '' }: { videos: Videos; className?: string }) {
  const { show, view } = useVideo(videos, 'short')
  return (
    <>
      <button type="button" className={`pill gold ${css.open} ${className}`} aria-haspopup="dialog" onClick={show}>
        <Triangle /> Watch video<span className="sr"> about {videos.name}</span>
      </button>
      {view}
    </>
  )
}
