import type { Metadata } from 'next'
import { me } from '@/data/site'

/** The picture and text that show up when a page is shared */
export const share = (picture: string, alt: string): Metadata['openGraph'] => ({
  type: 'website',
  siteName: me.name,
  locale: 'en_IN',
  images: [{ url: `/og/${picture}.jpg`, width: 1200, height: 630, alt }],
})
