import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://yaaro.live'
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/rooms', '/pricing', '/privacy', '/guidelines', '/hra', '/login', '/signup'],
        disallow: ['/admin', '/api/', '/auth/', '/onboarding'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  }
}
