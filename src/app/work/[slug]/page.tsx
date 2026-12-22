import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Cloud } from '@/components/Cloud'
import { Him } from '@/components/Him'
import { Letters } from '@/components/Letters'
import { Next } from '@/components/Next'
import { Pic, type PicName } from '@/components/Pic'
import { Puffs } from '@/components/Puffs'
import { Top } from '@/components/Top'
import { WatchVideo } from '@/components/WatchVideo'
import images from '@/data/images.json'
import { bySlug, nextOf, projects, type Pose } from '@/data/projects'
import { keep } from '@/lib/keep'
import { lead } from '@/lib/lead'
import { share } from '@/lib/share'
import { vars } from '@/lib/vars'
import css from './project.module.css'

type Props = { params: Promise<{ slug: string }> }

export const dynamicParams = false
export const generateStaticParams = () => projects.map(({ slug }) => ({ slug }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = bySlug((await params).slug)
  if (!p) return {}
  return { title: p.name, description: p.summary, openGraph: share(p.slug, `${p.name}: ${p.line}`) }
}

/** width divided by height of the pictures of him */
const shape = (pose: Pose) => images[pose].w / images[pose].h

/** how far he is turned while he falls to the next project */
const turns = [20, -30, 60, 150]

export default async function ProjectPage({ params }: Props) {
  const p = bySlug((await params).slug)
  if (!p) notFound()
  const next = nextOf(p.slug)
  const left = p.side === 'left'
  const poster = images[`poster-${p.slug}` as PicName]
  // the type stops growing at 380: a shorter word moves under his feet
  const short = !left && p.size.word[0] >= 380

  return (
    <main id="main" className={css.page} style={vars({ c: p.color, wc: p.wordColor ?? p.color, wd: p.size.word[0], mwd: p.size.word[1] })}>
      <Top color={p.color} light={p.light} back={{ href: '/#work', label: 'Back to work' }} title={p.title} size={p.size.title} deep={p.deep} figure={p.top}>
        <p className={css.summary}>{keep(p.summary)}</p>
        {p.links.length > 0 && (
          <p className={css.links}>
            {p.links.map(({ label, href }) => (
              <a key={href} className={`pill ${p.light ? 'ink' : ''}`} href={href} target="_blank" rel="noreferrer">
                {label}
                <span className="sr">, opens in a new tab</span>
              </a>
            ))}
          </p>
        )}
      </Top>

      <section className={css.show} aria-label="What it looks like" data-phones={p.phones && ''}>
        <div className="stage">
          {p.phones ? (
            // on a phone this row can be swiped, so the keyboard has to reach it too
            <ul className={css.phones} tabIndex={0} aria-label="Three screens of the app">
              {p.phones.map(({ name, alt }) => (
                <li key={name}>
                  <Pic name={name as PicName} w={360} mw={236} alt={alt} soon />
                </li>
              ))}
            </ul>
          ) : (
            <div className={css.screen} style={{ aspectRatio: p.ratio ?? 1.6 }}>
              <Pic name={`${p.slug}-main` as PicName} w={1312} mw={358} alt={p.alt} soon />
            </div>
          )}
          <div className={css.under}>
            <p className={css.caption}>
              {keep(p.caption)}
              {p.credit && (
                <small>
                  <a href={p.credit.href} target="_blank" rel="noreferrer">
                    {p.credit.text}
                  </a>
                  ,{' '}
                  <a href={p.credit.licenceHref} target="_blank" rel="noreferrer">
                    {p.credit.licence}
                  </a>
                </small>
              )}
            </p>
            <WatchVideo className={css.watch} slug={p.slug} name={p.name} seconds={p.video} poster={`/img/poster-${p.slug}-${poster.id}-${poster.widths.find((w) => w >= 1200) ?? poster.widths.at(-1)}.webp`} />
          </div>
        </div>
      </section>

      <section className={css.how} data-side={p.side} aria-labelledby="how">
        <div className="stage">
          <Cloud shape={left ? 'wide' : 'puff'} at={left ? [860, 300, 700] : [-210, 300, 660]} phone={left ? [190, 150, 300] : [-120, 150, 290]} deep={60} slow={4} />
          <div className={css.land} data-land>
            <h2 id="how" className={css.word} data-rise data-short={short || undefined} style={vars({ lead: lead(p.word) })}>
              <Letters text={p.word} press={left ? 1.4 : p.word.length - 2.2} />
            </h2>
            <div className={css.pose} aria-hidden="true">
              <Him pose={p.pose} w={424 * shape(p.pose)} mw={230 * shape(p.pose)} soon drop />
              <Puffs />
            </div>
          </div>
          <p className={css.text} data-fade>
            {keep(p.how)}
          </p>
        </div>
      </section>

      <section className={css.prints} data-side={p.side} aria-label="Close up">
        <div className="stage">
          <Cloud shape={left ? 'long' : 'tall'} at={left ? [-300, 560, 940] : [900, 540, 720]} phone={left ? [-130, 300, 400] : [180, 290, 300]} deep={70} slow={2} />
          {p.prints.map((print, i) => (
            <figure key={print.title} className={css.print} data-print>
              <div style={{ aspectRatio: print.ratio ?? 1.56 }}>
                <Pic name={`${p.slug}-${i ? 'b' : 'a'}` as PicName} w={i ? 568 : 708} mw={302} alt={print.alt} />
              </div>
              <figcaption>
                <h3>{print.title}</h3>
                <p>{keep(print.line)}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <Next label="Next project" title={next.title} href={`/work/${next.slug}`} color={next.color} light={next.light} size={next.size.next} turn={turns[projects.indexOf(p) % turns.length]!} />
    </main>
  )
}
