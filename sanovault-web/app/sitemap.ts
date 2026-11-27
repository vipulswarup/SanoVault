import type { MetadataRoute } from 'next';
import { listPublishedPostPermalinks } from '@/lib/blog/posts';
import { MARKETING_ROUTES } from '@/lib/marketing-routes';
import { CANONICAL_SITE_URL } from '@/lib/site';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const marketingPages: MetadataRoute.Sitemap = MARKETING_ROUTES.map((route) => ({
    url: route.path === '/' ? CANONICAL_SITE_URL : `${CANONICAL_SITE_URL}${route.path}`,
    lastModified: new Date(route.lastModified),
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
  const posts = await listPublishedPostPermalinks();
  return [
    ...marketingPages,
    ...posts.map(({ slug, updated_at }) => ({
      url: `${CANONICAL_SITE_URL}/blog/${slug}`,
      lastModified: new Date(updated_at),
    })),
  ];
}
