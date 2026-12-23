// Checks the finished website in a real browser. Build it first, then:
//   npm test                 everything, about two minutes
//   npm test links access    only these parts
//   npm test outside         also opens every link that leaves the site
//   SITE=https://… npm test  checks a site that is already running
// The parts do not depend on each other, so three of them run at the same time.
import { spawn } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { projects } from '../src/data/projects.ts'
import { siteUrl } from '../src/data/site.ts'

const me = fileURLToPath(import.meta.url)
const root = join(dirname(me), '..')
const PORT = 4311
const site = process.env.SITE || `http://localhost:${PORT}`

const works = projects.map((p) => `/work/${p.slug}`)
const all = ['/', '/resume', '/play', ...works]
/** one page of every kind, with the longest titles and both text colours */
const kinds = ['/', '/work/vayu', '/work/gubern', '/work/sentinel', '/work/vr', '/resume', '/play', '/lost']

const WIDE = { width: 1440, height: 900 }
const PHONE = { width: 390, height: 844 }

// ---------- small helpers ----------
const problems = []
let checks = 0
const check = (ok, text) => {
  checks++
  if (!ok) problems.push(text)
  return ok
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const until = async (test, ms = 5000) => {
  for (const end = Date.now() + ms; Date.now() < end; await wait(60)) if (await test()) return true
  return false
}

let browser
const open = async (size, options = {}) => {
  // one browser for everything, also when several pages are opened at the same time
  browser ??= chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu'] })
  const phone = size.width < 700
  const context = await (await browser).newContext({ viewport: size, isMobile: phone, hasTouch: phone, ...options })
  const page = await context.newPage()
  page.on('pageerror', (e) => check(false, `${page.url()}: ${e.message}`))
  page.on('console', (m) => {
    if (m.type() === 'error' && !(page.url().endsWith('/lost') && m.text().includes('404'))) check(false, `${page.url()}: ${m.text()}`)
  })
  page.on('response', (r) => {
    if (r.status() >= 400 && !r.url().endsWith('/lost')) check(false, `${page.url()}: ${r.url()} answered ${r.status()}`)
  })
  return page
}
/** scrolls like a person, so that everything loads and moves. Tells which links and buttons lie under something else. */
const read = (page) =>
  page.evaluate(async () => {
    const root = document.documentElement
    const covered = new Set()
    const above = (el) => {
      const box = el.getBoundingClientRect()
      const x = box.left + box.width / 2
      const y = box.top + box.height / 2
      if (!box.width || x < 0 || x > innerWidth || y < 4 || y > innerHeight - 4) return
      const top = document.elementFromPoint(x, y)
      // the menu may pass over a link while you scroll
      return top && !el.contains(top) && !top.contains(el) && !top.closest('nav, body > button') ? top : undefined
    }
    const look = async () => {
      for (const el of document.querySelectorAll('main a, main button')) {
        if (el.closest('dialog') || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue
        // things may still be on their way to their place
        for (let i = 0; i < 40 && above(el); i++) await new Promise((r) => setTimeout(r, 40))
        const top = above(el)
        if (top) covered.add(`${el.textContent.trim().slice(0, 30)} lies under ${top.tagName} ${top.className}`)
      }
    }
    for (let y = 0; y < root.scrollHeight - innerHeight; y += innerHeight * 0.4) {
      scrollTo({ top: y, behavior: 'instant' })
      await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30)))
      await look()
    }
    scrollTo({ top: root.scrollHeight, behavior: 'instant' })
    await new Promise((r) => setTimeout(r, 120))
    await look()
    return [...covered]
  })
/** runs a few pages at the same time through one list of jobs */
const share = async (jobs, many, start, work) => {
  const list = [...jobs]
  await Promise.all(
    Array.from({ length: many }, async () => {
      const page = await start()
      for (let job = list.shift(); job; job = list.shift()) await work(page, job)
      await page.context().close()
    }),
  )
}

/** how long a video is, read from its file */
const seconds = (file) => {
  const start = readFileSync(file).subarray(0, 4096)
  const at = start.indexOf('mvhd') + 4
  // version 1 has longer numbers
  const [scale, length] = start[at] ? [start.readUInt32BE(at + 20), Number(start.readBigUInt64BE(at + 24))] : [start.readUInt32BE(at + 12), start.readUInt32BE(at + 16)]
  return length / scale
}

// ---------- the parts ----------
const parts = {
  /** The game can always be won, and also be lost. The videos are as long as the pages say, with captions to the end. */
  async rules() {
    for (const { slug, video, walk } of projects) {
      const file = (end) => join(root, 'public', 'video', `${slug}${end}`)
      for (const [end, says] of [['', video], ['-walk', walk.seconds]]) {
        const real = seconds(file(`${end}.mp4`))
        check(Math.abs(real - says) < 0.4, `${slug}${end}.mp4 is ${real.toFixed(1)} seconds long, the page says ${says}`)
        const words = readFileSync(file(`${end}.vtt`), 'utf8')
        const ends = [...words.matchAll(/--> (?:(\d+):)?(\d\d):(\d\d\.\d{3})/g)].map(([, h = 0, m, s]) => h * 3600 + m * 60 + Number(s))
        check(words.startsWith('WEBVTT') && ends.length > 3 && ends.at(-1) <= real + 0.3 && ends.at(-1) > real - 6, `${slug}${end}.vtt: ${ends.length} captions, the last one ends at ${ends.at(-1)} of ${real.toFixed(1)} seconds`)
      }
      // what moves by itself has to be over within five seconds
      const [from, long] = walk.peek
      check(long <= 5 && from + long < walk.seconds && Math.abs(seconds(file('-peek.mp4')) - long) < 0.2, `${slug}-peek.mp4 is ${seconds(file('-peek.mp4')).toFixed(1)} seconds long, not ${long}`)
    }

    const { height, letters, retry, route, start, step } = await import('../src/lib/courier.ts')
    const fly = (seed, pilot) => {
      const f = start(route(seed))
      while (f.state === 'air' && f.time < 200) step(f, pilot(f))
      return f
    }
    const line = (f) => f.y + f.v * 0.16 > height(f.route, f.x + 60)
    const lost = []
    for (let seed = 1; seed <= 500; seed++) {
      const f = fly(seed * 7919, line)
      if (f.state !== 'landed' || letters(f) !== 12) lost.push(seed)
    }
    check(!lost.length, `game: ${lost.length} of 500 routes cannot be flown perfectly, for example ${lost[0]}`)
    for (let seed = 1; seed <= 40; seed++) {
      check(fly(seed, () => false).state === 'low', `game: route ${seed} does not end below the clouds when nobody presses`)
      check(fly(seed, () => true).state === 'high', `game: route ${seed} does not end too high when somebody always presses`)
    }
    const again = retry(fly(3, () => false))
    check(again.state === 'air' && again.time < 200, 'game: trying again does not start in the air')
  },

  /** Every page, link, picture and address on the site leads somewhere, and nothing private is on it. */
  async links() {
    const html = new Map()
    const get = async (path) => {
      if (!html.has(path)) html.set(path, fetch(site + path).then(async (r) => ({ status: r.status, text: await r.text() })))
      return html.get(path)
    }
    const map = [...(await get('/sitemap.xml')).text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname)
    check(map.length === all.length && all.every((p) => map.includes(p)), `sitemap: ${map.length} pages, expected ${all.length}`)

    const files = new Map()
    const anchors = []
    const outside = new Map()
    const titles = new Map()
    for (const path of [...all, '/lost']) {
      const { status, text } = await get(path)
      if (!check(status === (path === '/lost' ? 404 : 200), `${path} answered ${status}`)) continue
      const tag = (re) => re.exec(text)?.[1]?.replace(/&#x27;/g, '’').trim()
      const title = tag(/<title>([^<]+)</)
      check(title && !titles.has(title), `${path} has the same title as ${titles.get(title)}: ${title}`)
      titles.set(title, path)
      check((tag(/<meta name="description" content="([^"]+)"/) ?? '').length > 20, `${path} has no description`)
      check((text.match(/<h1\b/g) ?? []).length === 1, `${path} has no h1, or more than one`)
      if (path === '/lost') check(!/<link rel="canonical"/.test(text), 'the 404 page claims to have an address')
      else {
        check(tag(/<link rel="canonical" href="([^"]+)"/)?.endsWith(path === '/' ? '' : path), `${path} has a wrong canonical address`)
        const picture = tag(/<meta property="og:image" content="([^"]+)"/)
        if (check(picture, `${path} has no picture for link previews`)) files.set(new URL(picture).pathname, path)
      }
      for (const [, attribute, value] of text.matchAll(/\s(href|src|poster|srcSet|srcset|imageSrcSet|imagesrcset)="([^"]*)"/g)) {
        for (const raw of attribute.toLowerCase().endsWith('set') ? value.split(',').map((v) => v.trim().split(' ')[0]) : [value]) {
          const to = raw.replaceAll('&amp;', '&')
          if (/^(mailto|data):/.test(to)) continue
          const url = new URL(to, new URL(path, site))
          if (url.origin !== new URL(site).origin) outside.set(url.href, path)
          else if (url.hash) anchors.push([path, url.pathname, decodeURIComponent(url.hash.slice(1))])
          else files.set(url.pathname, path)
        }
      }
      // hidden text of the page counts too
      check(!/(?:\+91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b/.test(text.replace(/<path[^>]*>|"d":"[^"]*"/g, '')), `${path} seems to hold a phone number`)
      check(!/localhost|127\.0\.0\.1|(?<![a-z\d])[a-z]:[\\/]+[a-z]/i.test(text), `${path} mentions a private address`)
    }
    for (const p of projects) for (const end of ['.mp4', '.vtt', '-walk.mp4', '-walk.vtt', '-peek.mp4']) files.set(`/video/${p.slug}${end}`, `/work/${p.slug}`)
    for (const file of ['/robots.txt', '/favicon.ico', '/icon.svg', '/apple-icon.png']) files.set(file, 'the browser')
    await Promise.all(
      Array.from({ length: 8 }, async (_, i) => {
        for (const [file, from] of [...files].filter((_, n) => n % 8 === i)) {
          const r = await fetch(site + file, { method: 'HEAD' })
          check(r.status === 200, `${from} links to ${file}, which answered ${r.status}`)
        }
      }),
    )
    for (const [from, to, id] of anchors) check((await get(to)).text.includes(`id="${id}"`), `${from} links to ${to}#${id}, which is not there`)
    for (const [from, to] of [
      ['/projects', '/#work'],
      ['/work', '/#work'],
      ['/contact', '/#contact'],
      ['/hire', '/#contact'],
      ['/startup', '/#experience'],
    ]) {
      const r = await fetch(site + from, { redirect: 'manual' })
      check(r.status >= 301 && r.status <= 308 && r.headers.get('location')?.endsWith(to), `${from} should lead to ${to}, got ${r.status} ${r.headers.get('location')}`)
    }
    const head = (await fetch(site)).headers
    for (const name of ['x-content-type-options', 'referrer-policy', 'x-frame-options']) check(head.get(name), `the header ${name} is missing`)

    // secrets stay out of everything that is sent to visitors
    const env = join(root, '.env.local')
    const secrets = existsSync(env) ? [...readFileSync(env, 'utf8').matchAll(/^\w*(?:KEY|SECRET|TOKEN)\w*\s*=\s*"?([^"\s]{12,})/gm)].map((m) => m[1]) : []
    const walk = (dir) => (existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(join(dir, f.name)) : [join(dir, f.name)])) : [])
    const sent = [...walk(join(root, '.next', 'static')), ...walk(join(root, 'public'))].filter((f) => /\.(js|css|html|txt|svg|vtt|json|map)$/.test(f))
    for (const file of sent) check(!secrets.some((s) => readFileSync(file, 'utf8').includes(s)), `a secret key is in ${file}`)

    if (process.env.OUTSIDE)
      await Promise.all(
        // the addresses of this site itself work only after it is online
        [...outside].filter(([url]) => !url.startsWith(siteUrl)).map(async ([url, from]) => {
          const status = await fetch(url, { signal: AbortSignal.timeout(20000), headers: { 'user-agent': 'Mozilla/5.0' } }).then((r) => r.status, (e) => e.name)
          // some sites send every program away, LinkedIn with 999 and Roboflow with 403
          check([200, 403, 999].includes(status), `${from} links to ${url}, which answered ${status}`)
        }),
      )
  },

  /** Every page, read from top to bottom on a computer and on a phone: no errors, no missing pictures, no covered links. */
  async pages() {
    for (const size of [WIDE, PHONE]) {
      await share(all.filter((p) => p !== '/play'), 2, () => open(size), async (page, path) => {
        await page.goto(site + path, { waitUntil: 'load' })
        const covered = await read(page)
        const at = `${path} at ${size.width}`
        check(!covered.length, `${at}: ${covered.join(', ')}`)
        const missing = () => page.evaluate(() => [...document.images].filter((i) => i.checkVisibility() && !(i.complete && i.naturalWidth)).map((i) => {
          const name = (i.currentSrc || i.src).split('/').pop().replace(/-\d+\.\w+$/, '')
          return `${name} (${performance.getEntriesByType('resource').some((e) => e.name.includes(name)) ? 'arrived, not shown' : 'has not arrived'})`
        }))
        await until(async () => !(await missing()).length, 15000)
        for (const picture of await missing()) check(false, `${at}: ${picture}`)
        // whatever was passed too quickly has to appear when it is on the screen
        const hidden = await page.evaluate(async () => {
          const late = [...document.querySelectorAll('[data-rise], [data-fade], [data-print]')].filter((el) => el.checkVisibility() && el.dataset.in === undefined)
          for (const el of late) {
            el.scrollIntoView({ block: 'center', behavior: 'instant' })
            for (let i = 0; i < 40 && el.dataset.in === undefined; i++) await new Promise((r) => setTimeout(r, 30))
          }
          return late.filter((el) => el.dataset.in === undefined).map((el) => el.textContent.slice(0, 40))
        })
        check(!hidden.length, `${at}: never appears: ${hidden[0]}`)
      })
    }
  },

  /** No page can be pushed sideways, from a small phone to a very wide screen, and nothing is cut off. */
  async sizes() {
    const sizes = [[320, 568], [360, 740], [412, 915], [600, 960], [699, 900], [768, 1024], [820, 1180], [899, 700], [844, 390], [932, 430], [1024, 768], [1280, 720], [1366, 650], [1536, 730], [1920, 1080], [2560, 1300]]
    await share(kinds, 2, () => open({ width: 700, height: 800 }), async (page, path) => {
      await page.goto(site + path, { waitUntil: 'load' })
      for (const [width, height] of sizes) {
        await page.setViewportSize({ width, height })
        // the page has seen its new size, and has drawn itself
        await until(() => page.evaluate(async () => {
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
          const root = document.documentElement
          return root.style.getPropertyValue('--vw') === `${root.clientWidth}px`
        }))
        const { wide, cut } = await page.evaluate(() => {
          const root = document.documentElement
          scrollTo({ left: 200, behavior: 'instant' })
          const wide = Math.max(scrollX, root.scrollWidth - root.clientWidth)
          scrollTo({ left: 0, behavior: 'instant' })
          // text that sticks out of the window
          const cut = []
          const walk = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT)
          for (let node = walk.nextNode(); node; node = walk.nextNode()) {
            const el = node.parentElement
            if (!node.data.trim() || el.closest('.sr, dialog, script, style, noscript') || !el.checkVisibility()) continue
            const range = document.createRange()
            range.selectNodeContents(node)
            const r = range.getBoundingClientRect()
            // the giant words on the home page touch the edges on purpose
            const room = el.closest('[data-word]') ? root.clientWidth * 0.035 : 1
            if (r.width > 1 && (r.left < -room || r.right > root.clientWidth + room)) cut.push(`${node.data.trim().slice(0, 40)} (${Math.round(r.left)} to ${Math.round(r.right)})`)
          }
          return { wide, cut }
        })
        check(wide <= 0, `${path} at ${width}x${height} can be pushed ${wide} pixels sideways`)
        check(!cut.length, `${path} at ${width}x${height}: cut off: ${cut[0]}`)
      }
    })
  },

  /** Menu, copy button, list, links and the keyboard. */
  async use() {
    const focus = (page) => page.evaluate(() => (document.activeElement?.getAttribute('aria-label') || document.activeElement?.textContent || '').trim())
    const computer = async () => {
      const page = await open(WIDE, { permissions: ['clipboard-read', 'clipboard-write'] })
      await page.goto(site, { waitUntil: 'load' })
      await page.keyboard.press('Tab')
      check((await focus(page)) === 'Skip to the content', `the first Tab should reach the skip link, not "${await focus(page)}"`)

      const nav = page.locator('nav').first()
      const place = () => nav.locator('li').last().boundingBox()
      const scroll = (y) => page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y)
      check(await until(async () => (await place()).y < 80), 'the menu does not start at the top')
      await scroll(900)
      check(await until(async () => (await nav.getAttribute('data-icons')) === '' && (await place()).x < 40 && (await place()).y > 150), 'the menu does not move to the left corner')
      await scroll(0)
      check(await until(async () => (await nav.getAttribute('data-icons')) === null && (await place()).x > 400), 'the menu does not come back up')
      await nav.getByRole('link', { name: 'Contact' }).click()
      const seen = await until(() => page.evaluate(() => Math.abs(document.querySelector('#contact').getBoundingClientRect().top) < innerHeight * 0.6), 8000)
      check(seen && page.url().endsWith('#contact'), 'the menu does not lead to the contact part')

      const copy = page.getByRole('button', { name: 'Copy email address' })
      await copy.click()
      check(await until(async () => (await copy.textContent()).includes('Copied')), 'the copy button does not say that it copied')
      check((await page.evaluate(() => navigator.clipboard.readText())).includes('@'), 'the copy button did not copy an address')

      // a picture shows next to the name under the mouse
      const row = page.locator('section[aria-labelledby="more"] li a').first()
      await row.scrollIntoViewIfNeeded()
      await wait(900)
      await row.hover()
      check(await until(() => page.evaluate(() => [...document.querySelectorAll('section[aria-labelledby="more"] [class*="peek"] img')].some((i) => i.naturalWidth && getComputedStyle(i).opacity > 0.5))), 'the list of projects shows no picture')

      // to a project and back to the same place
      const first = page.locator('#work a[href^="/work/"]').first()
      await first.scrollIntoViewIfNeeded()
      await wait(700)
      await page.evaluate(() => addEventListener('click', () => sessionStorage.setItem('at', String(scrollY)), { capture: true, once: true }))
      await first.click()
      check(await until(async () => /\/work\//.test(page.url()) && (await page.evaluate(() => scrollY)) === 0), 'a project does not open at its top')
      await page.goBack()
      const away = () => page.evaluate(() => (location.pathname === '/' ? scrollY - Number(sessionStorage.getItem('at')) : NaN))
      check(await until(async () => Math.abs(await away()) < 30), `going back lands ${await away()} pixels from where the visitor was`)
      await page.context().close()
    }
    const phone = async () => {
      const page = await open(PHONE)
      await page.goto(site, { waitUntil: 'load' })
      const button = page.getByRole('button', { name: 'Menu' })
      await button.click()
      const dialog = page.locator('dialog[data-menu]')
      check(await until(() => dialog.evaluate((d) => d.open && d.contains(document.activeElement))), 'the phone menu does not open')
      await page.keyboard.press('Escape')
      check(await until(() => dialog.evaluate((d) => !d.open)), 'Escape does not close the phone menu')
      check((await focus(page)).startsWith('Menu'), 'the keyboard is lost after the phone menu')
      await button.click()
      await dialog.getByRole('link', { name: 'Work' }).click()
      check(await until(() => page.evaluate(() => !document.querySelector('dialog[data-menu]').open && Math.abs(document.querySelector('#work').getBoundingClientRect().top) < innerHeight * 0.6), 8000), 'the phone menu does not lead to the work')
      const state = () => page.evaluate(() => document.querySelector('[data-state]')?.dataset.state)
      const by = (d) => page.evaluate(async (d) => {
        for (let i = 0; i < 12; i++) {
          scrollBy({ top: d, behavior: 'instant' })
          await new Promise((r) => setTimeout(r, 20))
        }
      }, d)
      await by(40)
      check(await until(async () => (await state()) === 'away'), 'the menu button does not step aside while reading')
      await by(-40)
      check(await until(async () => (await state()) === 'round'), 'the menu button does not come back')
      await page.context().close()
    }
    await computer()
    await phone()
  },

  /** He is in one place at a time: never twice on the screen, going down and coming back up. He lands, and he leaves again. */
  async fall() {
    const tablet = { width: 820, height: 1180 }
    const tall = { width: 1080, height: 1920 }
    const jobs = [['/', WIDE], ['/', PHONE], ['/', tablet], ['/work/kairo', PHONE], ['/work/vayu', PHONE], ['/work/shukra', WIDE], ['/work/gubern', tall], ['/work/agv', tablet], ['/work/vayu', tall], ['/resume', PHONE]]
    await share(jobs, 2, () => open(WIDE), async (page, [path, size]) => {
      await page.setViewportSize(size)
      await page.goto(site + path, { waitUntil: 'load' })
      // the page has started, and all his pictures are there
      const ready = await until(() => page.evaluate(() => {
        const his = [...document.querySelectorAll('.him img')]
        for (const img of his) img.loading = 'eager'
        return !!document.querySelector('main[data-live], [data-land][data-in]') && his.every((img) => img.complete && img.naturalWidth)
      }), 15000)
      check(ready, `${path} at ${size.width}: the fall does not start`)
      const { twice, landed, empty } = await page.evaluate(async () => {
        const him = /\/img\/(fall|type|ai|emb|lidar|sem)-[0-9a-f]{8}-/
        const all = [...document.images].filter((i) => him.test(i.src))
        const frame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 20)))
        const flies = () => document.getAnimations().some((a) => a.playState === 'running' && a.effect.target?.matches('[data-drop]'))
        const seen = () => all.filter((i) => {
          const r = i.getBoundingClientRect()
          const w = Math.min(r.right, innerWidth) - Math.max(r.left, 0)
          const h = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)
          if (w <= 0 || h <= 0 || (w * h) / (r.width * r.height) < 0.12 || !i.checkVisibility({ visibilityProperty: true })) return false
          let opacity = 1
          for (let e = i; e; e = e.parentElement) opacity *= Number(getComputedStyle(e).opacity)
          return opacity > 0.25
        })
        const places = [...document.querySelectorAll('[data-land]')]
        const landed = new Set()
        const empty = new Set()
        const twice = []
        const end = document.documentElement.scrollHeight - innerHeight
        const way = Array.from({ length: Math.floor(end / 100) + 1 }, (_, i) => i * 100)
        for (const y of [...way, end, ...way.toReversed()]) {
          scrollTo({ top: y, behavior: 'instant' })
          await frame()
          await frame()
          // he may be on his way from one place to the next. Counted in drawn frames: a busy computer draws only a few
          for (let i = 0; i < 90 && (flies() || seen().length > 1); i++) await frame()
          if (seen().length > 1) twice.push(`${y} (${seen().map((i) => him.exec(i.src)[1]).join(' and ')})`)
          for (const [i, el] of places.entries()) {
            if (el.dataset.in !== undefined && Number(getComputedStyle(el.querySelector('.him')).opacity) > 0.9) landed.add(i)
            if (el.dataset.gone !== undefined) empty.add(i)
          }
        }
        return { twice, landed: places.length - landed.size, empty: places.length - empty.size }
      })
      const at = `${path} at ${size.width}`
      check(!twice.length, `${at}: he is there twice at ${twice.join(', ')}`)
      check(landed === 0, `${at}: he does not land on ${landed} of his places`)
      // he stays only in the last place of a page
      check(empty <= (path === '/' ? 0 : 1), `${at}: he never leaves ${empty} of his places`)
    })
  },

  /** Music and sounds: nothing before the visitor asks for it, quiet during a video, and off is off. */
  async sound() {
    for (const size of [WIDE, PHONE]) {
      const page = await open(size)
      const files = []
      page.on('response', (r) => r.url().includes('/sound/') && files.push(r.status()))
      await page.addInitScript(() => {
        const Real = AudioContext
        window.contexts = []
        window.AudioContext = class extends Real {
          constructor(...a) {
            super(...a)
            window.contexts.push(this)
          }
        }
        const start = AudioBufferSourceNode.prototype.start
        window.played = 0
        AudioBufferSourceNode.prototype.start = function (...a) {
          window.played++
          return start.apply(this, a)
        }
      })
      const at = `sound at ${size.width}`
      const state = () => page.evaluate(() => window.contexts.map((c) => c.state).join())
      const played = () => page.evaluate(() => window.played)
      const button = page.locator('button[aria-label="Sound"]:visible')
      const pressed = () => button.getAttribute('aria-pressed')
      await page.goto(site, { waitUntil: 'networkidle' })
      check(!files.length && (await state()) === '' && (await pressed()) === 'false', `${at}: something is loaded before anybody asked for it`)
      await button.click()
      check(await until(async () => (await state()) === 'running' && files.length === 7), `${at}: the button does not start the sound: ${await state()}, ${files.length} files`)
      check(files.every((f) => f === 200) && (await pressed()) === 'true', `${at}: a sound is missing, or the button does not show that it is on`)
      check(await until(async () => (await played()) >= 2), `${at}: there is no music`)
      const before = await played()
      await page.evaluate(async () => {
        for (let y = 0; y < innerHeight * 3; y += 50) {
          scrollTo({ top: y, behavior: 'instant' })
          await new Promise((r) => setTimeout(r, 25))
        }
      })
      check(await until(async () => (await played()) >= before + 2), `${at}: the chair and the landing cannot be heard`)

      // it goes on when the visitor opens another page, and is quiet during a video
      await page.locator('a[href="/work/vayu"]:visible').first().click()
      check(await until(async () => page.url().endsWith('/work/vayu') && (await state()) === 'running'), `${at}: the music stops on the next page`)
      await page.getByRole('button', { name: 'Watch video' }).click()
      check(await until(async () => (await state()) === 'suspended'), `${at}: the music plays into the video`)
      await page.keyboard.press('Escape')
      check(await until(async () => (await state()) === 'running'), `${at}: the music does not come back after the video`)

      // the choice is kept when the page is loaded again, but a browser waits for the first click
      await page.reload({ waitUntil: 'load' })
      check(await until(async () => (await pressed()) === 'true'), `${at}: the choice is lost when the page is loaded again`)
      await page.mouse.click(size.width / 2, size.height - 8)
      check(await until(async () => (await state()) === 'running'), `${at}: the music does not come back with the first click`)
      await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
      await wait(500)
      await button.click()
      check(await until(async () => (await state()) === 'suspended' && (await pressed()) === 'false'), `${at}: it does not go off`)
      await page.reload({ waitUntil: 'load' })
      await wait(300)
      check((await pressed()) === 'false', `${at}: it is on again after loading the page`)
      await page.context().close()
    }
  },

  /** Both videos of a project, and visitors without movement or without JavaScript. */
  async video() {
    const focus = (page) => page.evaluate(() => (document.activeElement?.getAttribute('aria-label') || document.activeElement?.textContent || '').trim())
    /** counts which videos a page has asked for */
    const listen = (page) => {
      const asked = new Set()
      page.on('request', (r) => r.url().includes('/video/') && asked.add(r.url().split('/').pop()))
      return asked
    }
    const both = async (size) => {
      const page = await open(size)
      const asked = listen(page)
      const at = `at ${size.width}`
      const film = (key) => page.evaluate((key) => document.querySelector('dialog[open] video')?.[key], key)
      const plays = (file, from = 0.5) => until(async () => (await film('currentTime')) > from && (await film('src')).endsWith(file), 12000)
      const words = () => until(() => page.evaluate(() => [...document.querySelectorAll('dialog[open] p')].some((p) => p.textContent.trim().length > 8 && getComputedStyle(p).visibility === 'visible')), 9000)
      const chosen = () => page.locator('dialog[open] [role="group"] [aria-pressed="true"]').textContent()
      await page.goto(`${site}/work/kairo`, { waitUntil: 'load' })
      const button = page.getByRole('button', { name: 'Watch video' })
      const print = page.getByRole('button', { name: 'Play the full walkthrough' })
      check(!asked.size, `${at}: a video loads before anybody asked for it: ${[...asked]}`)

      // the short one
      await button.click()
      check(await plays('/kairo.mp4'), `${at}: the short video does not play`)
      const was = await film('currentTime')
      await page.keyboard.press('ArrowRight')
      check(await until(async () => (await film('currentTime')) > was + 4), `${at}: the arrow keys do not move the video`)
      check(await words(), `${at}: the short video has no captions`)
      await page.keyboard.press('k')
      check(await until(() => film('paused')), `${at}: the key K does not pause the video`)
      await page.keyboard.press('Escape')
      check(await until(async () => (await page.locator('dialog video').count()) === 0), `${at}: Escape does not close the video`)
      check((await focus(page)).startsWith('Watch video'), `${at}: the keyboard is lost after the video`)

      // the walkthrough slides up, moves for a few seconds without sound, and is still again
      const peek = (key) => page.evaluate((key) => document.querySelector('figure video')[key], key)
      check(!asked.has('kairo-peek.mp4') && !asked.has('kairo-walk.mp4'), `${at}: the walkthrough loads before it is in view`)
      await print.scrollIntoViewIfNeeded()
      await print.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
      check(await until(async () => (await peek('currentTime')) > 0.4 && (await peek('muted'))), `${at}: the big print does not move`)
      check(await until(() => peek('ended'), 9000), `${at}: the big print does not stop moving`)
      check(!asked.has('kairo-walk.mp4'), `${at}: the walkthrough loads before anybody asked for it`)
      await print.click()
      check(await plays('/kairo-walk.mp4'), `${at}: the walkthrough does not play`)
      check(await words(), `${at}: the walkthrough has no captions`)
      check((await chosen()).startsWith('Walkthrough'), `${at}: the window does not show which video it is`)

      // to the short one and back: what was chosen for the captions and the sound stays
      await page.keyboard.press('c')
      await page.keyboard.press('m')
      await page.getByRole('button', { name: /^Short/ }).click()
      check(await plays('/kairo.mp4'), `${at}: the short video does not play after the walkthrough`)
      check((await film('muted')) && (await page.getByRole('button', { name: 'Captions off' }).count()) === 1, `${at}: captions and sound are on again in the other video`)
      await page.evaluate(() => {
        const v = document.querySelector('dialog[open] video')
        v.currentTime = v.duration - 0.3
      })
      await page.getByRole('button', { name: 'Now the full walkthrough' }).click()
      check(await plays('/kairo-walk.mp4', 0.1), `${at}: the short video does not lead to the walkthrough`)
      check((await focus(page)).startsWith('Walkthrough'), `${at}: the keyboard is lost at the end of the short video`)
      await page.keyboard.press('Escape')
      check(await until(async () => (await focus(page)).startsWith('Play the full walkthrough')), `${at}: the keyboard is lost after the walkthrough`)
      await page.context().close()
    }
    /** everything can be read without movement, and without JavaScript */
    const quiet = async (name, options) => {
      const page = await open(WIDE, options)
      for (const path of ['/', '/work/vayu', '/resume', '/lost']) {
        await page.goto(site + path, { waitUntil: 'load' })
        await wait(700)
        const dark = await page.evaluate(() =>
          [...document.querySelectorAll('main h1, main h2, main h3, main p, main dd, main li, main .letter')]
            .filter((el) => el.checkVisibility() && !el.closest('dialog, [aria-hidden="true"], noscript') && el.textContent.trim())
            .filter((el) => {
              for (let n = el; n; n = n.parentElement) if (Number(getComputedStyle(n).opacity) < 0.6) return true
              return false
            })
            .map((el) => el.textContent.trim().slice(0, 40)),
        )
        check(!dark.length, `${path} ${name}: cannot be read: ${dark[0]}`)
      }
      if (name === 'without movement') {
        check((await page.evaluate(() => document.documentElement.dataset.motion)) === undefined, 'movement is on although the visitor does not want it')
        const asked = listen(page)
        await page.goto(`${site}/work/vayu`, { waitUntil: 'load' })
        const print = page.getByRole('button', { name: 'Play the full walkthrough' })
        await print.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
        await wait(900)
        check(!asked.size, 'the big print moves although the visitor does not want it')
      }
      await page.context().close()
    }
    await Promise.all([both(WIDE), both(PHONE)])
    await quiet('without movement', { reducedMotion: 'reduce' })
    await quiet('without JavaScript', { javaScriptEnabled: false })
  },

  /** One whole flight in the real game, steered with the space bar. */
  async game() {
    const page = await open(WIDE)
    await page.goto(`${site}/play`, { waitUntil: 'load' })
    const ready = await until(() => page.evaluate(() => {
      const small = document.createElement('canvas')
      small.width = 40
      small.height = 25
      const pen = small.getContext('2d')
      pen.drawImage(document.querySelector('canvas'), 0, 0, 40, 25)
      return pen.getImageData(0, 0, 40, 25).data.filter((v, i) => i % 4 === 3 && v > 60).length > 300
    }), 9000)
    check(ready, 'the game stays empty')
    await page.getByRole('button', { name: 'Fly', exact: true }).click()
    // the pilot looks at the dotted line and presses the space bar like a visitor
    await page.evaluate(() => {
      let down = false
      const canvas = document.querySelector('canvas')
      const height = (route, x) => {
        const c = route.calls
        let i = c.findIndex((p) => p.x > x)
        if (i === 0) return c[0].y
        if (i < 0) i = c.length
        const a = c[i - 1]
        const b = c[i] ?? { x: a.x + 900, y: route.strip.y - 112 }
        const t = Math.min(1, (x - a.x) / (b.x - a.x))
        return a.y + ((b.y - a.y) * (1 - Math.cos(Math.PI * t))) / 2
      }
      const steer = () => {
        const f = canvas.flight
        const flying = document.querySelector('section[data-stage]').dataset.stage === 'fly'
        const want = flying && f.state === 'air' && f.y + f.v * 0.16 > height(f.route, f.x + 60)
        // a key that is held down repeats itself
        if (want || down) document.body.dispatchEvent(new KeyboardEvent(want ? 'keydown' : 'keyup', { code: 'Space', key: ' ', bubbles: true, repeat: want && down }))
        down = want
        if (f.state === 'air') requestAnimationFrame(steer)
      }
      steer()
    })
    await wait(2500)
    await page.keyboard.press('p')
    check(await until(async () => (await page.locator('h2').textContent()) === 'Paused'), 'P does not pause the game')
    const x = () => page.evaluate(() => document.querySelector('canvas').flight.x)
    const held = await x()
    await wait(400)
    check((await x()) === held, 'the plane flies on during a break')
    await page.getByRole('button', { name: 'Continue' }).click()
    const over = await until(async () => (await page.locator('section[data-stage]').getAttribute('data-stage')) === 'landed', 45000)
    check(over, `the flight did not end with a landing but with "${await page.locator('h2').textContent()}"`)
    if (over) check(/All 12 letters|1[01] of 12/.test(await page.locator('#courier-says').textContent()), `the pilot missed letters: ${await page.locator('#courier-says').textContent()}`)
    await page.context().close()
  },

  /** The game on phones: it fills the screen, he flies in the middle of it, and nothing covers him. */
  async phone() {
    // the last number is the bar of the browser, which can slide away and leave a taller screen
    const sizes = [[390, 844, 0], [360, 640, 0], [360, 560, 0], [412, 915, 56], [844, 390, 0], [667, 375, 0]]
    await share(sizes, 3, () => open(PHONE, { isMobile: true, hasTouch: true }), async (page, [width, height, bar]) => {
      const at = `the game at ${width} x ${height}`
      await page.setViewportSize({ width, height })
      await page.goto(`${site}/play`, { waitUntil: 'load' })
      const tools = await page.context().newCDPSession(page)
      await tools.send('Emulation.setSmallViewportHeightDifferenceOverride', { difference: bar })
      await page.waitForFunction(() => document.querySelector('canvas')?.view)
      await page.getByRole('button', { name: 'Fly', exact: true }).click()
      const seen = await page.evaluate(async () => {
        const canvas = document.querySelector('canvas')
        const game = canvas.parentElement
        const press = (down) => (down ? canvas : window).dispatchEvent(new PointerEvent(down ? 'pointerdown' : 'pointerup', { bubbles: true, pointerId: 7, button: 0 }))
        const height = ({ calls }, x) => {
          const i = Math.max(0, Math.min(calls.length - 2, Math.floor((x - calls[0].x) / 900)))
          const t = Math.max(0, Math.min(1, (x - calls[i].x) / 900))
          return calls[i].y + ((calls[i + 1].y - calls[i].y) * (1 - Math.cos(Math.PI * t))) / 2
        }
        const signs = () => [...document.querySelectorAll('header a, header p, header button, nav button, nav summary')].filter((el) => el.checkVisibility()).map((el) => [el.textContent.trim() || el.ariaLabel, el.getBoundingClientRect()])
        const hidden = new Set()
        const heights = []
        let down = false
        // over the first hill, down into the valley and up again
        while (canvas.flight.x < 2900 && canvas.flight.state === 'air' && heights.length < 2000) {
          await new Promise(requestAnimationFrame)
          const f = canvas.flight
          const { level, k, camera } = canvas.view()
          const x = (f.x - camera) * k
          const y = level + (f.y - 720) * k
          const want = f.y + f.v * 0.16 > height(f.route, f.x + 60)
          if (want !== down) press((down = want))
          if (f.x < 700) continue
          heights.push(y / innerHeight)
          for (const [name, r] of signs()) if (x + 60 * k > r.left && x - 90 * k < r.right && y - 143 * k < r.bottom - 1 && y + 112 * k > r.top) hidden.add(name)
        }
        press(false)
        const box = game.getBoundingClientRect()
        const state = canvas.flight.state
        // on to the last hill, where the second hint appears
        const { calls } = canvas.flight.route
        Object.assign(canvas.flight, { x: calls.at(-1).x + 100, y: calls.at(-1).y, v: 0, call: calls.length - 1 })
        const words = () => document.querySelector('[data-hint]:not([hidden])')
        for (const end = performance.now() + 3000; !words() && performance.now() < end; ) await new Promise(requestAnimationFrame)
        await new Promise((r) => setTimeout(r, 550))
        const hint = words()?.getBoundingClientRect()
        const { level, k } = canvas.view()
        return { box: [box.top, box.width, box.height], window: [0, innerWidth, innerHeight], middle: heights.reduce((a, b) => a + b, 0) / heights.length, frames: heights.length, hidden: [...hidden], state, strip: level - 64 * k, hint: hint && [hint.top, hint.bottom], tall: innerHeight }
      })
      check(seen.state === 'air' && seen.frames > 60, `${at}: the test flight ended early (${seen.state}, ${seen.frames} pictures)`)
      check(String(seen.box) === String(seen.window), `${at} does not fill the screen: ${seen.box} in ${seen.window}`)
      check(seen.middle > 0.42 && seen.middle < 0.6, `${at}: he flies at ${(seen.middle * 100).toFixed(0)}% of the height, not in the middle`)
      check(!seen.hidden.length, `${at}: he disappears behind ${seen.hidden.join(', ')}`)
      check(seen.hint && seen.hint[0] >= seen.strip && seen.hint[1] <= seen.tall, `${at}: the hint is not between the landing strip and the end of the screen (${seen.hint} at ${seen.strip})`)
      // turning the phone gives the player a break
      if (width === 390) {
        await page.setViewportSize({ width: height, height: width })
        check(await until(async () => (await page.locator('h2').textContent()) === 'Paused'), 'turning the phone does not pause the game')
        const box = await page.locator('section[data-stage]').boundingBox()
        check(box.width === height && box.height === width, `the turned game does not fill the screen: ${box.width} x ${box.height}`)
      }
    })
  },

  /** Contrast, names, roles and order for people who use a screen reader or the keyboard. */
  async access() {
    const axe = readFileSync(createRequire(me).resolve('axe-core/axe.min.js'), 'utf8')
    const look = async (page, where) => {
      const found = await page.evaluate(async () => {
        const { violations } = await window.axe.run(document, { resultTypes: ['violations'] })
        return violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(' ')} (${(n.any[0]?.message ?? v.help).slice(0, 160)})`))
      })
      for (const text of found) check(false, `${where}: ${text}`)
      checks++
    }
    const jobs = [WIDE, PHONE].flatMap((size) => [...kinds, '/work/complaint', '/work/vibrance', '/work/vr', '/work/lamphall'].map((path) => ({ size, path })))
    await share(jobs, 2, () => open(WIDE, { reducedMotion: 'reduce' }), async (page, { size, path }) => {
      await page.setViewportSize(size)
      await page.goto(site + path, { waitUntil: 'load' })
      await page.evaluate(axe)
      await page.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)))
      await wait(500)
      await look(page, `${path} at ${size.width}`)
      if (path === '/' && size === PHONE) {
        await page.getByRole('button', { name: 'Menu' }).click()
        await wait(500)
        await look(page, 'the phone menu')
      }
      if (path === '/work/vayu') {
        await page.getByRole('button', { name: 'Watch video' }).click()
        await wait(900)
        await look(page, `the video window at ${size.width}`)
        await page.evaluate(() => {
          const v = document.querySelector('dialog[open] video')
          v.currentTime = v.duration - 0.3
        })
        await page.getByRole('button', { name: 'Now the full walkthrough' }).waitFor()
        await look(page, `the end of the short video at ${size.width}`)
      }
    })
  },
}

// ---------- running them ----------
const wanted = process.argv.slice(2)
if (process.env.PART) {
  // one part, in its own process
  const time = Date.now()
  try {
    await parts[process.env.PART]()
  } catch (error) {
    problems.push(`stopped: ${error.stack}`)
  }
  await (await browser)?.close()
  const list = [...new Set(problems)]
  console.log(`${list.length ? '✗' : '✓'} ${process.env.PART}: ${checks} checks, ${list.length} problems, ${((Date.now() - time) / 1000).toFixed(0)} s`)
  for (const text of list.slice(0, 40)) console.log(`   ${text}`)
  process.exit(list.length ? 1 : 0)
}

let server
if (!process.env.SITE) {
  if (!existsSync(join(root, '.next', 'BUILD_ID'))) {
    console.log('Build the site first: npm run build')
    process.exit(1)
  }
  server = spawn(process.execPath, [join(root, 'node_modules', 'next', 'dist', 'bin', 'next'), 'start', '-p', String(PORT)], { cwd: root, stdio: 'ignore' })
  await until(() => fetch(site).then((r) => r.ok, () => false), 20000)
}
const names = wanted.filter((n) => n in parts)
const queue = names.length ? names : ['game', 'pages', 'fall', 'phone', 'sizes', 'sound', 'use', 'video', 'access', 'links', 'rules']
let failed = 0
await Promise.all(
  Array.from({ length: 3 }, async () => {
    for (let name = queue.shift(); name; name = queue.shift()) {
      const code = await new Promise((done) => {
        const child = spawn(process.execPath, [me], { cwd: root, env: { ...process.env, PART: name, SITE: site, OUTSIDE: wanted.includes('outside') ? '1' : '' }, stdio: ['ignore', 'pipe', 'inherit'] })
        let text = ''
        child.stdout.on('data', (d) => (text += d))
        child.on('close', (code) => {
          process.stdout.write(text)
          done(code)
        })
      })
      if (code) failed++
    }
  }),
)
server?.kill()
console.log(failed ? `${failed} parts found problems` : 'Everything works')
process.exit(failed ? 1 : 0)
