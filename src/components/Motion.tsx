'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useLayoutEffect } from 'react'
import { onePlace } from '@/lib/places'

/**
 * Turns movement on for the page, and brings things in when they scroll into view.
 * Without JavaScript, or when the visitor asked for less movement, everything is simply there.
 */
export function Motion() {
  const path = usePathname()

  useLayoutEffect(() => {
    const root = document.documentElement
    const calm = matchMedia('(prefers-reduced-motion: reduce)')
    let watch: IntersectionObserver | undefined
    let leave: (() => void) | undefined

    const start = () => {
      watch?.disconnect()
      leave?.()
      if (calm.matches) {
        delete root.dataset.motion
        return
      }
      const all = document.querySelectorAll<HTMLElement>('[data-rise], [data-fade], [data-print]')
      if (root.dataset.motion !== 'on') {
        // first visit: what is already on the screen stays as it is
        for (const el of all) if (el.getBoundingClientRect().top < innerHeight) el.dataset.in = ''
      }
      leave = onePlace()
      root.dataset.motion = 'on'
      watch = new IntersectionObserver(
        (entries) => {
          for (const { isIntersecting, target } of entries) {
            if (!isIntersecting) continue
            ;(target as HTMLElement).dataset.in = ''
            watch?.unobserve(target)
          }
        },
        { rootMargin: '0px 0px -14% 0px' },
      )
      for (const el of all) if (el.dataset.in === undefined) watch.observe(el)
    }

    start()
    calm.addEventListener('change', start)
    return () => {
      watch?.disconnect()
      leave?.()
      calm.removeEventListener('change', start)
    }
  }, [path])

  useEffect(() => {
    const root = document.documentElement
    let end: ReturnType<typeof setTimeout> | undefined
    const leave = (e: MouseEvent) => {
      const link = e.target instanceof Element ? e.target.closest('a') : null
      if (!link || link.origin !== location.origin) return
      if (link.pathname !== location.pathname) {
        // On the way back, a part of the page in the address (/#work) would win over the place where the visitor was.
        if (location.hash) history.replaceState(history.state, '', location.pathname + location.search)
      } else if (link.hash) {
        // A link to a part of this page glides there. Everything else, like going back, is there at once.
        root.dataset.glide = ''
        clearTimeout(end)
        end = setTimeout(() => delete root.dataset.glide, 1500)
      }
    }
    addEventListener('click', leave, true)
    return () => {
      clearTimeout(end)
      removeEventListener('click', leave, true)
    }
  }, [])

  return null
}
