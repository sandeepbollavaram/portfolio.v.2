import Link from 'next/link'
import type { ReactNode } from 'react'
import images from '@/data/images.json'
import type { Pose } from '@/data/projects'
import { lead } from '@/lib/lead'
import { vars } from '@/lib/vars'
import { Faller } from './Faller'
import { Him } from './Him'
import { Icon } from './icons'
import { Letters } from './Letters'
import { Puffs } from './Puffs'
import css from './Top.module.css'

type Props = {
  color: string
  /** the colour is light, so the text is dark */
  light?: boolean
  back: { href: string; label: string }
  title: string[]
  /** type size on a computer and on a phone */
  size: [number, number]
  /** the title has a letter that hangs low */
  deep?: boolean
  /** who is on the lower edge: a pose, or the falling figure and how far it is turned */
  figure: Pose | number
  /** height of the pose on a computer and on a phone */
  high?: [number, number]
  /** height of the area below the title on a computer */
  room?: number
  /** how much of the next part should be in the first window */
  peek?: number
  children: ReactNode
}

/** The coloured top of a page */
export function Top({ color, light, back, title, size, deep, figure, high = [380, 200], room = 356, peek = 70, children }: Props) {
  const tall = Math.round(130 + title.length * size[0] * 0.94 + (deep ? 78 : 34) + room + peek)
  const wide = typeof figure === 'number' ? 1 : images[figure].w / images[figure].h
  return (
    <header className={css.top} data-light={light} data-deep={deep} style={vars({ c: color, t: size[0], mt: size[1], tall, room, fh: high[0], mfh: high[1] })}>
      <div className="stage">
        <Link className={css.back} href={back.href}>
          <Icon name="back" /> {back.label}
        </Link>
        <h1 className={css.title}>
          {title.map((line, i) => (
            <span key={line} style={vars({ from: title.slice(0, i).join('').length, lead: lead(line) })}>
              <Letters text={line} />{' '}
            </span>
          ))}
        </h1>
        <div className={css.intro}>{children}</div>
        {typeof figure === 'number' ? (
          <div className={`${css.who} ${css.falling}`} data-land>
            <Faller turn={figure} w={600} mw={255} dark={light ? '18, 26, 36' : undefined} />
          </div>
        ) : (
          <div className={css.who} data-land aria-hidden="true">
            <div className={css.lands}>
              <Him pose={figure} w={high[0] * wide} mw={high[1] * wide} first />
            </div>
            <Puffs />
          </div>
        )}
      </div>
    </header>
  )
}
