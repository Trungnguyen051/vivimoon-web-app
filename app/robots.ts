import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/seo/site-url';

export default function robots(): MetadataRoute.Robots {
  const site = siteUrl();
  return {
    rules: { userAgent: '*', allow: '/', disallow: '/api/' },
    ...(site ? { sitemap: `${site}/sitemap.xml` } : {}),
  };
}
