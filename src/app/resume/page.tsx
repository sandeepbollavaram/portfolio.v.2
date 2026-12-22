import type { Metadata } from 'next'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { Cloud } from '@/components/Cloud'
import { Next } from '@/components/Next'
import { Top } from '@/components/Top'
import { resume } from '@/data/resume'
import { contact, me, resumePdf, siteUrl } from '@/data/site'
import { keep } from '@/lib/keep'
import { share } from '@/lib/share'
import css from './resume.module.css'

export const metadata: Metadata = {
  title: 'Resume',
  description: `The resume of ${me.name}: AI/ML engineer and computer science student. Experience, projects, skills, certificates and awards.`,
  openGraph: share('resume', `The resume of ${me.name}`),
}

const bare = (url: string) => url.replace(/^https:\/\/(www\.)?/, '')

/** One part of the resume: its name on the left, its entries on the right */
const Part = ({ id, name, children }: { id: string; name: string; children: ReactNode }) => (
  <section id={id} className={css.part} aria-labelledby={`${id}-name`}>
    <h2 id={`${id}-name`} data-fade>
      {name}
    </h2>
    <div className={css.entries}>{children}</div>
  </section>
)

type Job = { role: string; place: string; dates: string; lines: string[] }

const Jobs = ({ list }: { list: Job[] }) =>
  list.map(({ role, place, dates, lines }) => (
    <article key={role} className={css.job} data-fade>
      <h3>{role}</h3>
      <p className={css.place}>{place}</p>
      <p className={css.dates}>{dates}</p>
      <ul>
        {lines.map((line) => (
          <li key={line}>{keep(line)}</li>
        ))}
      </ul>
    </article>
  ))

/** This page is also the source of the PDF: `npm run resume` prints it on one sheet of A4. */
export default function Resume() {
  return (
    <main id="main" className={css.page}>
      <Top color="#f5c518" light back={{ href: '/', label: 'Back to home' }} title={['Resume']} size={[240, 77]} figure="sem" high={[510, 256]} room={470} peek={24}>
        <p className={css.name}>{me.name}</p>
        <p className={css.line}>{resume.line}</p>
        <div className={css.links}>
          <a className="pill ink" href={resumePdf} download>
            Download PDF
          </a>
          <ul>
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
          </ul>
        </div>
      </Top>

      {/* only on paper */}
      <div className={css.paper}>
        <div role="heading" aria-level={1}>
          {me.name}
        </div>
        <a href={siteUrl}>{bare(siteUrl)}</a>
        <p>{resume.line}</p>
        <span>{me.place}</span>
        <p>
          <a href={`mailto:${me.email}`}>{me.email}</a> · <a href={me.linkedin}>{bare(me.linkedin)}</a> · <a href={me.github}>{bare(me.github)}</a>
        </p>
      </div>

      <div className={`stage ${css.body}`}>
        <Cloud shape="round" at={[-250, 330, 640]} phone={[236, 6, 230]} deep={36} slow={4} />
        <Cloud shape="wide" at={[-330, 1320, 760]} deep={50} slow={2} />
        <Cloud shape="puff" at={[-260, 2150, 660]} deep={50} slow={6} />

        <Part id="experience" name="Experience">
          <Jobs list={resume.experience} />
        </Part>
        <Part id="leadership" name="Leadership">
          <Jobs list={resume.leadership} />
        </Part>
        <Part id="education" name="Education">
          <Jobs list={resume.education} />
        </Part>
        <Part id="projects" name="Projects">
          {resume.projects.map(({ slug, name, line }) => (
            <article key={slug} className={css.item} data-fade>
              <h3>
                <Link href={`/work/${slug}`}>{name}</Link>
              </h3>
              <p>{line}</p>
            </article>
          ))}
        </Part>
        <Part id="skills" name="Skills">
          {resume.skills.map(({ name, list }) => (
            <article key={name} className={css.item} data-fade>
              <h3>{name}</h3>
              <p>{list}</p>
            </article>
          ))}
        </Part>
        <Part id="certificates" name="Certificates">
          <ul className={css.certs}>
            {resume.certificates.map(({ name, from, date }) => (
              <li key={name} data-fade>
                <h3>{name}</h3>
                <p>
                  {from}, {date}
                </p>
              </li>
            ))}
          </ul>
        </Part>
        <Part id="awards" name="Awards">
          {resume.awards.map(({ name, line }) => (
            <article key={name} className={css.item} data-fade>
              <h3>{name}</h3>
              <p>{line}</p>
            </article>
          ))}
        </Part>
      </div>

      <Next label="Contact" title={[contact.heading]} href="/#contact" color="#17304d" size={[150, 56]} turn={-30} />
    </main>
  )
}
