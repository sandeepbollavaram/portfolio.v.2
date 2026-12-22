import type { NextConfig } from 'next'

const year = 'public, max-age=31536000, immutable'

const config: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  async headers() {
    return [
      // the names of pictures and sounds change when their content changes, so they can be kept for a year
      { source: '/img/:file*', headers: [{ key: 'Cache-Control', value: year }] },
      { source: '/sound/:file*', headers: [{ key: 'Cache-Control', value: year }] },
      { source: '/video/:file*', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }] },
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ]
  },
  async redirects() {
    // addresses of the old site, so links that people already have keep working
    return [
      { source: '/projects', destination: '/#work', permanent: true },
      { source: '/work', destination: '/#work', permanent: true },
      { source: '/contact', destination: '/#contact', permanent: true },
      { source: '/hire', destination: '/#contact', permanent: true },
      { source: '/startup', destination: '/#experience', permanent: true },
      { source: '/Sandeep_Kumar_Bollavaram_Resume.pdf', destination: '/Sandeep-Kumar-Bollavaram-Resume.pdf', permanent: true },
    ]
  },
}

export default config
