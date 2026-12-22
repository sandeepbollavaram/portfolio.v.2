'use client'

import { useEffect, useRef, useState } from 'react'
import { cue } from '@/lib/sound'
import css from './CopyEmail.module.css'
import { Icon } from './icons'

/** For visitors whose computer has no mail program: one click copies the address. */
export function CopyEmail({ email }: { email: string }) {
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle')
  const text = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (state === 'idle') return
    const back = setTimeout(() => setState('idle'), 2400)
    return () => clearTimeout(back)
  }, [state])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email)
      setState('done')
      cue('paper')
    } catch {
      // the browser said no: select the address, so that it can be copied by hand
      const range = document.createRange()
      range.selectNodeContents(text.current!)
      getSelection()?.removeAllRanges()
      getSelection()?.addRange(range)
      setState('failed')
    }
  }

  return (
    <button type="button" className={css.copy} onClick={copy}>
      <span className="sr">Copy email address: </span>
      <span ref={text}>{email}</span>
      <Icon name={state === 'done' ? 'done' : 'copy'} size={20} />
      <span role="status" className={state === 'idle' ? 'sr' : undefined}>
        {state === 'done' ? 'Copied' : state === 'failed' ? 'Press Ctrl+C to copy' : ''}
      </span>
    </button>
  )
}
