import Link from 'next/link'
import { lead } from '@/lib/lead'
import { vars } from '@/lib/vars'
import { Cloud } from './Cloud'
import { Faller } from './Faller'
import { Letters } from './Letters'
import css from './Next.module.css'

type Props = {
  label: string
  title: string[]
  href: string
  color: string
  light?: boolean
  /** type size on a computer and on a phone */
  size: [number, number]
  /** how far he is turned */
  turn: number
}

/** The coloured block at the end of a page: one big link to the next one */
export function Next({ label, title, href, color, light, size, turn }: Props) {
  return (
    <nav className={css.next} data-land data-light={light} aria-label={label} style={vars({ nc: color, nt: size[0], mnt: size[1] })}>
      <div className="stage">
        <Cloud shape="wide" at={[-230, 420, 780]} phone={[-90, 284, 260]} deep={30} slow={3} />
        <Cloud shape="tall" at={[850, 370, 760]} phone={[150, 262, 300]} deep={46} slow={6} />
        <div className={css.faller}>
          <Faller sink turn={turn} w={480} mw={185} dark={light ? '18, 26, 36' : undefined} />
        </div>
        <Link href={href}>
          <span className={css.label}>{label}</span>{' '}
          <span className={css.title}>
            {title.map((line) => (
              <span key={line} style={vars({ lead: lead(line) })}>
                <Letters text={line} />{' '}
              </span>
            ))}
          </span>
        </Link>
      </div>
    </nav>
  )
}
