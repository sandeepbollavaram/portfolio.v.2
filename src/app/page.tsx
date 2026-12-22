import Link from 'next/link'
import type { ReactNode } from 'react'
import { Cloud } from '@/components/Cloud'
import { CopyEmail } from '@/components/CopyEmail'
import { Fall } from '@/components/Fall'
import { Him } from '@/components/Him'
import { MoreList } from '@/components/home/MoreList'
import { Stars } from '@/components/home/Stars'
import { Letters } from '@/components/Letters'
import { Parachute } from '@/components/Parachute'
import { Pic, type PicName } from '@/components/Pic'
import { Puffs } from '@/components/Puffs'
import { cover, featured, more } from '@/data/projects'
import { about, contact, experience, ledges, me, siteUrl, tools, topCertificates } from '@/data/site'
import { keep } from '@/lib/keep'
import { vars } from '@/lib/vars'
import css from './home.module.css'

/** A heading whose lines come up one after the other */
const Lines = ({ lines }: { lines: string[] }): ReactNode =>
  lines.map((line, i) => (
    <span key={line}>
      <span className="riser" style={vars({ i: i * 3 })}>
        {line}
      </span>{' '}
    </span>
  ))

/**
 * A place where the falling figure passes. With `still` the figure is also drawn there for visitors who see no movement.
 * Numbers are left, top, width in the design; `turn` is his angle there and `high` his height on the screen (0 top, 1 bottom).
 */
function Way(p: { at?: [number, number, number]; phone?: [number, number, number]; turn: number; high?: number; still?: boolean; start?: boolean; exit?: 'left' | 'right' }) {
  const style = {
    ...vars({ turn: p.turn, high: p.high ?? 0.5 }),
    ...(p.at && vars({ x: p.at[0], y: p.at[1], w: p.at[2] })),
    ...(p.phone && vars({ mx: p.phone[0], my: p.phone[1], mw: p.phone[2] })),
    ...(p.still && vars({ r: p.turn, mr: p.turn })),
  }
  const only = `${p.at ? '' : 'phone-only'} ${p.phone ? '' : 'wide-only'}`
  return (
    <div className={`at ${p.still ? css.still : css.way} ${only}`} style={style} data-way={p.start ? 'start' : ''} data-exit={p.exit} aria-hidden="true">
      {p.still && <Pic name="fall" w={p.at?.[2] ?? 400} mw={p.phone?.[2] ?? 300} />}
    </div>
  )
}

const ledgePlaces = [
  { h: 640, fs: 300, wx: -20, pose: [515, 22, 470], tx: 1040, ty: 320, mfs: 85, mword: 233, mpose: [90, 0, 277] },
  { h: 640, fs: 262, wx: 5, pose: [240, 7, 410], tx: 740, ty: 320, mfs: 63, mword: 246, mpose: [30, 0, 254] },
  { h: 620, fs: 300, wx: -20, pose: [514, 54, 400], tx: 960, ty: 320, mfs: 86, mword: 223, mpose: [110, 0, 264] },
  { h: 820, fs: 330, wx: 334, pose: [592, -13, 500], tx: 92, ty: 372, mfs: 103, mword: 271, mpose: [52, 0, 319] },
]

const printPlaces = [
  { x: 64, y: 112, w: 760, tilt: -2.5, mtilt: -3 },
  { x: 900, y: 312, w: 476, tilt: 3, mtilt: 2.5 },
  { x: 110, y: 822, w: 500, tilt: 2.5, mtilt: -2 },
  { x: 690, y: 882, w: 686, tilt: -2, mtilt: 3 },
  { x: 64, y: 1522, w: 720, tilt: -1.5, mtilt: -2.5 },
  { x: 870, y: 1632, w: 500, tilt: 3, mtilt: 2 },
]

const jobPlaces = [
  { x: 820, y: 366, sx: -71, sy: 23 },
  { x: 64, y: 806, sx: 525, sy: 23 },
  { x: 900, y: 1246, sx: -71, sy: 23 },
  { x: 64, y: 1686, sx: 525, sy: 23 },
]

const person = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: me.name,
  url: siteUrl,
  email: `mailto:${me.email}`,
  jobTitle: 'AI/ML Engineer',
  worksFor: { '@type': 'Organization', name: 'Algorithec' },
  affiliation: { '@type': 'CollegeOrUniversity', name: 'SCSVMV University' },
  address: { '@type': 'PostalAddress', addressLocality: 'Kanchipuram', addressRegion: 'Tamil Nadu', addressCountry: 'IN' },
  sameAs: [me.linkedin, me.github],
  knowsAbout: ['AI agents', 'Machine learning', 'Embedded systems', 'Robotics', 'Kubernetes', 'Go'],
}

export default function Home() {
  return (
    <main id="main" className={css.home}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person).replace(/</g, '\\u003c') }} />
      <Fall />

      <div className={css.day}>
        {/* ---------- top ---------- */}
        <section className={css.hero}>
          <div className="stage">
            <Cloud soon shape="wide" at={[-250, 560, 860]} phone={[-90, 470, 330]} deep={40} slow={4} />
            <Cloud soon shape="tall" at={[1010, 330, 640]} phone={[222, 330, 270]} deep={70} />
            <Cloud soon shape="thin" at={[330, 26, 470]} phone={[-60, 66, 210]} opacity={0.65} deep={20} slow={9} />
            <h1 className={css.name}>
              <span className="sr">{me.name}</span>
              <span aria-hidden="true">
                {[...me.first.toUpperCase()].map((c, i) => (
                  <span key={i} className="letter" style={vars({ i })}>
                    {c}
                  </span>
                ))}
              </span>
            </h1>
            <div className={css.seat} data-seat>
              <Pic className={css.desk} name="desk" w={900} mw={560} soon />
              <Pic className={css.chair} name="chair" w={900} mw={560} soon />
              <Pic className={css.sit} name="type" w={900} mw={560} first alt="Sandeep at a desk, typing on a keyboard and smiling. Scroll, and the chair is empty." />
            </div>
            <div className={css.who} data-who>
              <p aria-hidden="true">{me.name}</p>
              <p>{me.role}</p>
            </div>
          </div>
        </section>

        {/* ---------- about ---------- */}
        <section id="about" className={css.about}>
          <div className="stage">
            <Cloud shape="wide" at={[840, 590, 820]} phone={[150, 250, 330]} deep={60} slow={6} flip />
            {/* first between the two lines under the chair, then past the end of the headline */}
            <Way at={[762, -442, 430]} turn={-24} />
            <Way at={[845, -176, 470]} turn={-18} />
            <Way still at={[790, 60, 650]} phone={[80, -216, 300]} turn={-12} high={0.5} />
            <Way phone={[390, 0, 260]} turn={70} high={0.34} exit="right" />
            <div className={css.words}>
              <h2 className={css.big} data-rise>
                <Lines lines={about.heading} />
              </h2>
              <p className={css.lead} data-fade>
                {about.text}
              </p>
              <dl className={css.stats} data-fade>
                {about.stats.map(({ value, label }) => (
                  <div key={value}>
                    <dt>
                      {label.map((l) => (
                        <span key={l}>{l}</span>
                      ))}
                    </dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        {/* ---------- what I do ---------- */}
        <section aria-label="What I do">
          <div className="stage">
            <Cloud shape="round" at={[-300, 420, 700]} phone={[-140, 330, 300]} deep={80} slow={3} />
            <Cloud shape="puff" at={[1000, 1050, 640]} phone={[200, 780, 300]} deep={60} slow={8} />
            <Cloud shape="long" at={[-280, 1720, 980]} phone={[-150, 1240, 420]} deep={50} slow={2} />
            <Cloud shape="wide" at={[1010, 2450, 720]} phone={[190, 1690, 330]} deep={70} slow={5} />
            {ledges.map(({ word, text, pose, press, alt, see }, i) => {
              const { pose: p, mpose: m, ...place } = ledgePlaces[i]!
              return (
                <div key={word} className={css.ledge} style={vars(place)} data-ledge data-land>
                  <h3 className={css.word} data-rise data-word>
                    <Letters text={word} press={press} />
                  </h3>
                  <div className={`at ${css.pose}`} data-pose={pose} style={vars({ x: p[0]!, y: p[1]!, w: p[2]!, mx: m[0]!, my: m[1]!, mw: m[2]! })}>
                    <Him pose={pose} w={p[2]!} mw={m[2]!} alt={alt} />
                    <Puffs />
                  </div>
                  <div className={css.say} data-fade>
                    <p>{text}</p>
                    <p className={css.see}>
                      {see.map(({ label, href }) => (
                        <Link key={href} href={href}>
                          {label}
                        </Link>
                      ))}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        {/* ---------- selected work ---------- */}
        <section id="work" className={css.work}>
          <div className="stage">
            <Cloud shape="tall" at={[-330, 640, 760]} phone={[-130, 420, 330]} deep={60} />
            <Cloud shape="wide" at={[930, 960, 860]} phone={[180, 1000, 330]} deep={80} slow={7} />
            <Cloud shape="puff" at={[-250, 1560, 640]} phone={[-150, 1500, 330]} deep={50} slow={4} />
            <Cloud shape="long" at={[760, 2230, 980]} phone={[120, 1960, 420]} deep={70} slow={2} flip />
            <h2 className={css.huge} data-rise>
              <Lines lines={['Selected', 'work']} />
            </h2>
            <Way still at={[790, 20, 600]} turn={24} high={0.46} />
            <Way at={[580, 514, 560]} turn={92} />
            <Way at={[370, 1170, 540]} turn={168} />
            <Way at={[560, 1820, 540]} turn={214} />
            <Way at={[1500, 2090, 520]} turn={262} exit="right" />
            <ul className={css.prints}>
              {featured.map((p, i) => (
                <li key={p.slug} className={css.print} style={vars(printPlaces[i]!)} data-print>
                  <Link className={css.card} href={`/work/${p.slug}`}>
                    <div className={css.shot}>
                      <Pic name={cover(p) as PicName} w={printPlaces[i]!.w - 32} mw={310} alt="" />
                    </div>
                    <h3>{p.name}</h3>
                    <p>{keep(p.line)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className={css.more} aria-labelledby="more">
          <div className="stage" style={{ width: 'auto' }}>
            <h2 id="more" className={css.mid} data-rise>
              <Lines lines={[`And ${more.length} more`]} />
            </h2>
            <MoreList rows={more.map((p) => ({ slug: p.slug, name: p.name, line: p.line, cover: cover(p) }))} />
          </div>
        </section>

        {/* ---------- experience ---------- */}
        <section id="experience" className={css.past}>
          <div className="stage">
            <Cloud shape="wide" at={[-250, -190, 800]} phone={[-120, 60, 330]} deep={40} slow={3} />
            <Cloud shape="puff" at={[960, 560, 720]} phone={[210, 520, 300]} deep={70} />
            <Cloud shape="round" at={[-300, 1330, 760]} phone={[-150, 860, 300]} deep={60} slow={6} />
            <Cloud shape="long" at={[820, 1780, 900]} phone={[150, 1130, 400]} deep={50} slow={1} />
            <h2 className={css.huge} data-rise>
              <Lines lines={['Experience']} />
            </h2>
            <Way start phone={[390, -430, 260]} turn={-20} exit="right" />
            <Way start at={[-420, 60, 600]} turn={20} exit="left" />
            <Way still at={[20, 223, 600]} phone={[96, -224, 260]} turn={70} />
            <Way phone={[390, -20, 260]} turn={150} exit="right" />
            <Way at={[420, 520, 470]} turn={92} />
            <Way at={[840, 795, 500]} turn={124} />
            <Way still at={[80, 1133, 560]} turn={168} />
            <Way at={[820, 1603, 500]} turn={236} />
            <div className={css.jobs}>
              <div className={`${css.route} wide-only`} data-route>
                <svg viewBox="0 0 580 1920" fill="none" aria-hidden="true">
                  <path d="M580 0C580 200 160 160 160 340C160 560 0 580 0 780C0 1000 240 1020 240 1220C240 1440 0 1440 0 1660C0 1800 120 1820 120 1920" stroke="#121a24" strokeOpacity="0.7" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 12" />
                </svg>
              </div>
              <div className={`${css.route} ${css.lineroute} phone-only`} data-route aria-hidden="true" />
              <ol>
                {experience.map(({ role, place, dates, line }, i) => (
                  <li key={place} className={css.job} style={vars(jobPlaces[i]!)}>
                    <span className={css.stop} data-stop aria-hidden="true" />
                    <div data-fade>
                      <h3>
                        {role.map((r) => (
                          <span key={r}>{r} </span>
                        ))}
                      </h3>
                      <p className={css.place}>{place}</p>
                      <p className={css.dates}>{dates}</p>
                      <p className={css.line}>{keep(line)}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <div className={css.plane} data-plane aria-hidden="true">
                <Pic name="plane" w={90} mw={60} />
              </div>
            </div>
          </div>
        </section>

        {/* ---------- tools and certificates ---------- */}
        <section aria-label="Tools and certificates">
          <div className="stage">
            <Way at={[1210, 330, 420]} turn={340} />
            <div className={css.kit}>
              <div>
                <h2 data-rise>
                  <Lines lines={['What I use']} />
                </h2>
                <ul>
                  {tools.map(({ name, list }, i) => (
                    <li key={name} data-fade style={vars({ i })}>
                      <h3>{name}</h3>
                      <p>{list}</p>
                    </li>
                  ))}
                </ul>
              </div>
              <div className={css.certs}>
                <h2 data-rise>
                  <Lines lines={['Certificates']} />
                </h2>
                <ul>
                  {topCertificates.map(({ name, from }, i) => (
                    <li key={name} data-fade style={vars({ i })}>
                      <p className={css.cert}>{name}</p>
                      <p className={css.from}>{from}</p>
                    </li>
                  ))}
                </ul>
                <Link className={`${css.link} ${css.all}`} href="/resume#certificates">
                  See all 10
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* ---------- night ---------- */}
      <section className={css.night} data-night>
        <div className={css.bank} aria-hidden="true">
          <Pic name="cloud-bank" w={1610} mw={1180} />
        </div>
        <Stars className={css.stars} />
        <div className="stage">
          <Cloud shape="night-wide" at={[-330, -330, 820]} phone={[-160, -80, 330]} opacity={0.75} deep={40} slow={5} />
          <Cloud shape="night-puff" at={[1040, -470, 660]} phone={[220, -200, 280]} opacity={0.8} deep={60} slow={2} />
          <Cloud shape="night-long" at={[380, 330, 1080]} phone={[60, 150, 420]} opacity={0.5} deep={50} slow={8} />
        </div>
        <canvas className={css.rush} data-wind aria-hidden="true" />
        <div className={`stage ${css.sky}`}>
          <div className={css.chute} data-chute>
            <Parachute className={css.canopy} />
            <div className={css.rider} data-rider>
              <Pic name="fall" w={560} mw={230} alt="Sandeep, landing with a yellow and white parachute." />
            </div>
          </div>
        </div>
        <h2 id="contact" className={css.talk} data-rise>
          <Letters text={contact.heading} press={4} />
        </h2>
        <div className={css.reach}>
          <p data-fade>{contact.line}</p>
          <ul className={css.ways} data-fade>
            <li>
              <a href={`mailto:${me.email}`}>Email</a>
            </li>
            <li>
              <a href={me.linkedin} target="_blank" rel="noreferrer">
                LinkedIn
              </a>
            </li>
            <li>
              <a href={me.github} target="_blank" rel="noreferrer">
                GitHub
              </a>
            </li>
            <li>
              <Link href="/resume">Resume</Link>
            </li>
          </ul>
          <CopyEmail email={me.email} />
        </div>
        <div className="stage">
          <section className={css.game} aria-labelledby="courier">
            <Cloud shape="night-wide" at={[520, 20, 620]} phone={[60, 20, 330]} opacity={0.4} deep={14} />
            <Cloud shape="wide" at={[760, 330, 660]} phone={[110, 306, 330]} deep={20} slow={4} />
            <svg className={css.trail} viewBox="0 0 620 180" fill="none" aria-hidden="true">
              <path d="M0 180C120 20 260 20 360 110C440 180 560 140 620 0" stroke="#f5c518" strokeWidth="4" strokeLinecap="round" strokeDasharray="2 14" />
            </svg>
            <div className={css.flyer} aria-hidden="true">
              <Pic name="plane" w={200} mw={110} />
            </div>
            <h2 id="courier">
              <span>Cloud</span> <span>Courier</span>
            </h2>
            <p>A small sky game. Ride the wind, collect the letters and land the paper plane.</p>
            <Link className="pill gold" href="/play">
              Play<span className="sr"> Cloud Courier</span>
            </Link>
          </section>
          <footer className={css.foot}>
            <span>{me.name}</span>
            <a href="#main">Back to the top</a>
            <span>{me.place}</span>
          </footer>
        </div>
      </section>
    </main>
  )
}
