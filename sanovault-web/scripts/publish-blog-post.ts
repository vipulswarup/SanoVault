/**
 * Publish or update a blog post without Distribb.
 *
 *   npx tsx scripts/publish-blog-post.ts content/blog/<post>.json            # dry run
 *   npx tsx scripts/publish-blog-post.ts content/blog/<post>.json --apply     # write
 *   npx tsx scripts/publish-blog-post.ts content/blog/<post>.json --apply --update
 *
 * The JSON file holds the metadata and names an HTML file next to it. The post is
 * validated and sanitized by the same code the Distribb webhook uses, then written
 * through apply_distribb_delivery(), so behaviour matches a webhook delivery.
 * Uses DATABASE_URL from .env.local, which is the live database.
 */
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { neon } from '@neondatabase/serverless';
import dotenv from 'dotenv';
import { distribbPayload, prepareDistribbArticles } from '../lib/blog/distribb';

dotenv.config({ path: '.env.local', quiet: true });
dotenv.config({ quiet: true });

const metaPath = process.argv[2];
const apply = process.argv.includes('--apply');
const update = process.argv.includes('--update');

async function main() {
  if (!metaPath) throw new Error('Usage: publish-blog-post.ts <meta.json> [--apply] [--update]');
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) throw new Error('DATABASE_URL must be configured.');

  const meta = JSON.parse(await readFile(metaPath, 'utf8')) as Record<string, string>;
  const html = await readFile(join(dirname(metaPath), meta.html_file), 'utf8');
  const now = new Date().toISOString();

  const payload = distribbPayload.parse({
    event_type: update ? 'update_articles' : 'publish_articles',
    timestamp: now,
    data: {
      articles: [{
        id: meta.id,
        slug: meta.slug,
        title: meta.title,
        content_html: html,
        meta_description: meta.meta_description,
        image_url: meta.image_url,
        alt_text: meta.alt_text,
        author: meta.author,
        status: meta.status ?? 'Published',
        published_at: now,
        updated_at: now,
      }],
    },
  });
  const [article] = prepareDistribbArticles(payload);

  const images = [...article.content_html.matchAll(/<img[^>]*src="([^"]+)"/g)].map((m) => m[1]);
  console.log(`Database : ${new URL(databaseUrl).host}`);
  console.log(`Mode     : ${update ? 'update existing' : 'publish new'}${apply ? ' (APPLY)' : ' (dry run)'}`);
  console.log(`Post     : ${article.slug} | "${article.title}" | published=${article.is_published}`);
  console.log(`HTML     : ${html.length} bytes in, ${article.content_html.length} bytes after sanitizing`);
  console.log(`Images   : ${images.length} in body, feature image ${article.image_url ?? 'none'}`);
  const missing = [article.image_url, ...images].filter((url): url is string => Boolean(url));
  for (const url of missing) {
    const res = await fetch(url, { method: 'HEAD' }).catch(() => null);
    console.log(`  ${res?.ok ? 'live   ' : 'MISSING'} ${url}`);
  }

  if (!apply) {
    console.log('\nDry run only. Re-run with --apply to write.');
    return;
  }

  const sql = neon(databaseUrl);
  const rows = await sql`
    SELECT * FROM apply_distribb_delivery(${JSON.stringify([article])}::jsonb, ${update}::boolean, ${null}::text)
  ` as { slug: string; is_published: boolean }[];
  console.log('\nWritten:', rows);
  console.log(`URL: https://www.sanovault.com/blog/${rows[0].slug}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
