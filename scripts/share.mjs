// Makes the pictures that show up when a page is shared, 1200 x 630 each: public/og/<name>.jpg
// Start the site first (npm run build, npm start), then: npm run share
// Another address: SITE=http://localhost:4000 npm run share    only a few projects: npm run share -- vayu alos
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import sharp from 'sharp'
import { cover, projects } from '../src/data/projects.ts'

const site = process.env.SITE || 'http://localhost:3000'
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'public', 'og')
const images = JSON.parse(readFileSync(join(root, 'src', 'data', 'images.json'), 'utf8'))
mkdirSync(out, { recursive: true })

const src = (name, width) => {
  const { id, widths } = images[name]
  return `/img/${name}-${id}-${widths.find((w) => w >= width) ?? widths.at(-1)}.webp`
}
const text = (words) => words.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)

/** Name, one line about it, the main picture, and him on its upper edge */
const card = (p) => {
  const falls = typeof p.top === 'number'
  const { w, h } = images[falls ? 'fall' : p.top]
  const who = falls ? 330 : Math.min(370, (240 * w) / h)
  return `<!doctype html><style>
    @font-face { font-family: dela; src: url(/share-fonts/dela-gothic-one.woff2) }
    @font-face { font-family: onest; src: url(/share-fonts/onest.woff2); font-weight: 100 900 }
    * { margin: 0; box-sizing: border-box }
    body { position: relative; width: 1200px; height: 630px; overflow: hidden; background: ${p.color}; color: ${p.light ? '#121a24' : '#fff'}; font: 600 35px/1.28 onest }
    h1 { position: absolute; left: 60px; top: 52px; font: 400 ${p.title.length > 1 ? 116 : 196}px/0.98 dela; letter-spacing: -0.035em; white-space: nowrap }
    h1 span { display: block; width: fit-content }
    p { position: absolute; left: 64px; top: 328px; width: 430px; text-wrap: balance }
    small { position: absolute; left: 64px; bottom: 50px; font-size: 25px }
    .shot { position: absolute; left: 540px; top: 330px; width: 600px; border-radius: 16px; box-shadow: 0 18px 50px rgba(0, 0, 0, 0.32) }
    .who { position: absolute; right: ${falls ? 90 : 78}px; ${falls ? `top: 70px; rotate: ${p.top}deg` : 'bottom: 297px'}; width: ${who}px }
  </style>
  <h1 data-room="${1200 - 60 - who - 110}" data-gap="${p.deep ? 64 : 34}">${p.title.map((line) => `<span>${text(line)}</span>`).join('')}</h1>
  <p>${text(p.line).replace(/\S+-\S+/g, '<nobr>$&</nobr>')}</p><small>Sandeep Kumar Bollavaram</small>
  <img class="shot" src="${src(cover(p), 1200)}"><img class="who" src="${src(falls ? 'fall' : p.top, 700)}">`
}

const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu'] })
const context = await browser.newContext({ viewport: { width: 1200, height: 630 } })
await context.route('**/share-fonts/*', (route) => route.fulfill({ path: join(root, 'src', 'fonts', new URL(route.request().url()).pathname.split('/').pop()) }))
const save = async (page, name) => {
  // only the pictures in this window: the ones further down load when somebody scrolls there
  const lost = await page.evaluate(async () => {
    await document.fonts.ready
    const here = [...document.images].filter((i) => i.checkVisibility() && i.getBoundingClientRect().top < 630 && i.getBoundingClientRect().bottom > 0)
    const wait = new Promise((r) => setTimeout(r, 8000))
    await Promise.race([Promise.all(here.map((i) => i.decode().catch(() => {}))), wait])
    return here.filter((i) => !i.naturalWidth).map((i) => i.src)
  })
  if (lost.length) throw new Error(`${name}: ${lost[0]} did not load`)
  const jpg = await sharp(await page.screenshot({ type: 'png' })).jpeg({ quality: 84, mozjpeg: true }).toBuffer()
  writeFileSync(join(out, `${name}.jpg`), jpg)
  return Math.round(jpg.length / 1024)
}

/** The first window of a page, without the menu */
const view = async (name, path, change, css = '') => {
  const page = await context.newPage()
  const answer = await page.goto(site + path, { waitUntil: 'load' })
  if (!answer?.ok()) throw new Error(`${site + path} answered ${answer?.status()}`)
  await page.addStyleTag({ content: `nav, .skip { display: none !important } ${css}` })
  if (change) await page.evaluate(change)
  await page.waitForTimeout(2600) // he lands, the clouds appear
  const size = await save(page, name)
  await page.close()
  return size
}

try {
  const sizes = {}
  const only = process.argv.slice(2)
  const list = projects.filter((p) => !only.length || only.includes(p.slug))
  const work = async () => {
    const page = await context.newPage()
    await page.goto(`${site}/robots.txt`)
    for (let p = list.shift(); p; p = list.shift()) {
      await page.setContent(card(p), { waitUntil: 'load' })
      await page.evaluate(async () => {
        await document.fonts.ready
        const h1 = document.querySelector('h1')
        const wide = Math.max(...[...h1.children].map((line) => line.offsetWidth))
        const size = parseFloat(getComputedStyle(h1).fontSize)
        h1.style.fontSize = `${Math.min(size, (size * Number(h1.dataset.room)) / wide)}px`
        // the line follows the title
        document.querySelector('p').style.top = `${Math.max(250, h1.offsetTop + h1.offsetHeight + Number(h1.dataset.gap))}px`
      })
      sizes[p.slug] = await save(page, p.slug)
    }
    await page.close()
  }
  const pages = async () => {
    sizes.home = await view('home', '/')
    // without the way back, and with the floor he stands on at the lower edge
    sizes.resume = await view('resume', '/resume', undefined, 'header a[href="/"] { visibility: hidden } header { min-height: 634px !important }')
    sizes.play = await view(
      'play',
      '/play',
      () => {
        const say = document.querySelector('h2')
        say.textContent = 'Cloud Courier'
        say.style.fontSize = '92px'
        document.querySelector('#courier-says').textContent = 'A small sky game by Sandeep Kumar Bollavaram'
        document.querySelector('#courier-says').style.cssText = 'font-size: 32px; margin-top: 10px'
        document.querySelector('#courier-says ~ div').style.display = 'none'
      },
      'header { display: none !important }',
    )
  }
  await Promise.all([work(), work(), only.length ? undefined : pages()])
  console.log(Object.entries(sizes).map(([name, size]) => `${name} ${size} KB`).join(', '))
} finally {
  await browser.close()
}
