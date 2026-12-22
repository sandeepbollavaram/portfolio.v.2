import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import type { ReactNode } from 'react'
import { Menu } from '@/components/Menu'
import { Motion } from '@/components/Motion'
import { me, siteUrl } from '@/data/site'
import { share } from '@/lib/share'
import './globals.css'

const dela = localFont({ src: '../fonts/dela-gothic-one.woff2', weight: '400', variable: '--dela', display: 'swap' })
const onest = localFont({ src: '../fonts/onest.woff2', weight: '100 900', variable: '--onest', display: 'swap' })

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: `${me.name}, AI/ML engineer`, template: `%s | ${me.name}` },
  description: me.description,
  alternates: { canonical: './' },
  openGraph: share('home', 'Sandeep at a floating desk, below the giant word Sandeep'),
  twitter: { card: 'summary_large_image' },
}

export const viewport: Viewport = { themeColor: '#8ec8ef', width: 'device-width', initialScale: 1, viewportFit: 'cover' }

// The page is sized by the width of the window without its scroll bar, which CSS alone cannot tell.
// This runs before anything is drawn, so nothing jumps. It also shows the buttons that only work with JavaScript.
const measure = `(function(d){d.dataset.js='';function f(){d.style.setProperty('--vw',d.clientWidth+'px')}f();addEventListener('resize',f)})(document.documentElement)`

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${dela.variable} ${onest.variable}`} data-scroll-behavior="smooth" suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: measure }} />
        <a className="skip" href="#main">
          Skip to the content
        </a>
        <Menu />
        {children}
        <Motion />
      </body>
    </html>
  )
}
