import 'server-only';

import { cache } from 'react';
import { sql } from '@/lib/db/neon';

type PostSummary = {
  slug: string;
  title: string;
  description: string;
  image_url: string | null;
  image_alt: string;
  author: string;
  published_at: string;
  updated_at: string;
};

type Post = PostSummary & { content_html: string };

export async function listPublishedPosts() {
  return await sql`
    SELECT slug, title, description, image_url, image_alt, author, published_at, updated_at
    FROM blog_posts
    WHERE is_published
    ORDER BY published_at DESC, slug
  ` as PostSummary[];
}

export const getPublishedPost = cache(async (slug: string) => {
  const [post] = await sql`
    SELECT slug, title, description, image_url, image_alt, author,
           published_at, updated_at, content_html
    FROM blog_posts
    WHERE slug = ${slug} AND is_published
  ` as Post[];
  return post ?? null;
});

export async function listPublishedPostPermalinks() {
  return await sql`
    SELECT slug, updated_at
    FROM blog_posts
    WHERE is_published
    ORDER BY published_at DESC, slug
  ` as Pick<PostSummary, 'slug' | 'updated_at'>[];
}
