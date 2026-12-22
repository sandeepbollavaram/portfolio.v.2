import type { CSSProperties } from 'react'
import { Pic, type PicName } from './Pic'

type Shape = PicName extends infer N ? (N extends `cloud-${infer S}` ? S : never) : never

type Props = {
  shape: Shape
  /** left, top and width on a computer, then on a phone. Leave a set out to hide the cloud there. */
  at?: [number, number, number]
  phone?: [number, number, number]
  flip?: boolean
  /** how strongly it moves against the page while scrolling; clouds that are closer move more */
  deep?: number
  slow?: number
  opacity?: number
  className?: string
  /** for clouds at the top of a page: load at once */
  soon?: boolean
}

export function Cloud({ shape, at, phone, flip, deep, slow, opacity, className = '', soon }: Props) {
  const style = {
    ...(at ? { '--x': at[0], '--y': at[1], '--w': at[2] } : {}),
    ...(phone ? { '--mx': phone[0], '--my': phone[1], '--mw': phone[2] } : {}),
    '--deep': deep,
    '--slow': slow,
    opacity,
  } as CSSProperties
  return (
    <div aria-hidden="true" className={`cloud at ${flip ? 'flip ' : ''}${at ? '' : 'phone-only '}${phone ? '' : 'wide-only '}${className}`} style={style}>
      <Pic name={`cloud-${shape}` as PicName} w={at?.[2] ?? 300} mw={phone?.[2] ?? 300} soon={soon} />
    </div>
  )
}
