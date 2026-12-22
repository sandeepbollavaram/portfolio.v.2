// Prints /resume on one sheet of A4 and saves it as public/Sandeep-Kumar-Bollavaram-Resume.pdf.
// Start the site first (npm run build, npm start), then: npm run resume
// Another address: SITE=http://localhost:4000 npm run resume
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const site = process.env.SITE || 'http://localhost:3000'
const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'Sandeep-Kumar-Bollavaram-Resume.pdf')

const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' })
  const answer = await page.goto(`${site}/resume`, { waitUntil: 'load' })
  if (!answer?.ok()) throw new Error(`${site}/resume answered ${answer?.status()}`)
  await page.evaluate(() => document.fonts.ready)
  await page.evaluate(() => {
    document.title = 'Sandeep Kumar Bollavaram, resume'
    // links to other pages have to work outside this website too
    const home = new URL(document.querySelector('link[rel="canonical"]').href).origin
    for (const a of document.querySelectorAll('a[href^="/"]')) a.href = home + a.getAttribute('href')
  })
  // Chrome quietly makes everything smaller when one line is too long for the paper
  await page.emulateMedia({ media: 'print' })
  await page.setViewportSize({ width: 688, height: 1039 }) // A4 without its margins
  const long = await page.evaluate(() => [...document.querySelectorAll('main *')].filter((el) => el.getBoundingClientRect().right > 689).map((el) => el.textContent.slice(0, 80)))
  if (long.length) throw new Error(`Too long for one line: ${long[0]}`)
  const dir = mkdtempSync(join(tmpdir(), 'resume-'))
  const file = join(dir, 'resume.pdf')
  await page.pdf({ path: file, preferCSSPageSize: true, printBackground: true, tagged: true, outline: false })
  const pdf = readFileSync(file)
  rmSync(dir, { recursive: true })
  const pages = pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length ?? 0
  if (pages !== 1) throw new Error(`The resume needs ${pages} pages. It has to fit on one: shorten a text or make the type smaller.`)
  writeFileSync(out, pdf)
  console.log(`One page, ${Math.round(statSync(out).size / 1024)} KB: ${out}`)
} finally {
  await browser.close()
}
