import type { MetadataRoute } from 'next'
import { projects } from '@/data/projects'
import { siteUrl } from '@/data/site'

export default function sitemap(): MetadataRoute.Sitemap {
  return ['', '/resume', '/play', ...projects.map(({ slug }) => `/work/${slug}`)].map((path) => ({ url: siteUrl + (path || '/') }))
}
