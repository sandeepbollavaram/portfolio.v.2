import type { Metadata } from 'next'
import { Courier } from '@/components/Courier'
import { share } from '@/lib/share'

export const metadata: Metadata = {
  title: 'Cloud Courier',
  description: 'A small sky game. Ride the rising air on a paper plane, collect the letters and land them safely.',
  openGraph: share('play', 'Sandeep surfs through the sky on a paper plane.'),
}

export default function Play() {
  return (
    <main id="main">
      <Courier />
    </main>
  )
}
