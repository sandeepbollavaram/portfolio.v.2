import type { Metadata } from 'next'
import Link from 'next/link'
import { Cloud } from '@/components/Cloud'
import { Faller } from '@/components/Faller'
import { Letters } from '@/components/Letters'
import css from './not-found.module.css'

export const metadata: Metadata = {
  title: 'Page not found',
  description: 'This page does not exist.',
  robots: { index: false },
  // it has no address of its own
  alternates: null,
}

export default function NotFound() {
  return (
    <main id="main" className={css.page}>
      <div className={`stage ${css.stage}`}>
        <Cloud shape="wide" at={[420, 36, 520]} phone={[-86, 322, 230]} deep={20} slow={3} soon />
        <h1 className={css.title} data-rise>
          <span>
            <Letters text="Lost in" />{' '}
          </span>
          <span>
            <Letters text="the clouds" />
          </span>
        </h1>
        <div className={css.words}>
          <p>This page does not exist, or it has moved.</p>
          <Link className="pill ink" href="/">
            Back to home
          </Link>
        </div>
        <div className={css.faller}>
          <Faller turn={150} w={470} mw={270} dark="66, 126, 178" />
        </div>
      </div>
      <div className={css.sea} aria-hidden="true">
        <Cloud shape="tall" at={[-120, 120, 720]} phone={[-90, 60, 330]} deep={8} slow={5} soon />
        <Cloud shape="wide" at={[420, 150, 900]} phone={[90, 90, 400]} deep={14} soon />
        <Cloud shape="puff" at={[960, 100, 640]} phone={[230, 40, 270]} deep={10} slow={3} soon />
      </div>
    </main>
  )
}
