import { createHash, timingSafeEqual } from 'node:crypto';
import sanitizeHtml from 'sanitize-html';
import { z } from 'zod';

export const blogSlug = z.string().max(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const dateTime = z.iso.datetime({ offset: true }).nullish();

export const distribbPayload = z.object({
  event_type: z.enum(['publish_articles', 'update_articles']),
  timestamp: dateTime,
  data: z.object({
    articles: z.array(z.object({
      id: z.string().trim().min(1).max(160),
      slug: blogSlug,
      title: z.string().trim().min(1).max(300),
      content_html: z.string().trim().min(1).max(450_000),
      meta_description: z.string().trim().max(1000).nullish(),
      image_url: z.string().trim().max(2048).nullish(),
      alt_text: z.string().trim().max(500).nullish(),
      author: z.string().trim().max(240).nullish(),
      status: z.enum(['Published', 'Draft']),
      published_at: dateTime,
      updated_at: dateTime,
      is_update: z.boolean().optional(),
      update_only: z.boolean().optional(),
    })).min(1).max(20).refine(
      (articles) => new Set(articles.map(({ id }) => id)).size === articles.length,
    ),
  }),
});

export function hasDistribbToken(headers: Headers, token: string) {
  const digest = (value: string) => createHash('sha256').update(value).digest();
  const expected = digest(token);
  const bearer = /^Bearer (.+)$/i.exec(headers.get('authorization') ?? '')?.[1];
  return [bearer, headers.get('x-api-key'), headers.get('x-make-apikey')].some(
    (value) => value != null && timingSafeEqual(digest(value), expected),
  );
}

function httpsImage(value: string | undefined) {
  try {
    const url = new URL(value ?? '');
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

function cleanArticleHtml(html: string) {
  return sanitizeHtml(html, {
    allowedTags: [
      'p', 'br', 'hr', 'h2', 'h3', 'h4', 'h5', 'h6', 'strong', 'b', 'em', 'i',
      'a', 'ul', 'ol', 'li', 'blockquote', 'figure', 'figcaption', 'img', 'pre',
      'code', 'table', 'caption', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td',
      'div', 'span', 'sup', 'sub', 'details', 'summary',
    ],
    allowedAttributes: {
      a: ['href', 'rel'],
      img: ['src', 'alt', 'loading', 'decoding', 'referrerpolicy'],
      th: ['scope', 'colspan', 'rowspan'],
      td: ['colspan', 'rowspan'],
      ol: ['start'],
    },
    allowedSchemes: ['https', 'http', 'mailto'],
    allowedSchemesByTag: { img: ['https'] },
    allowProtocolRelative: false,
    transformTags: {
      h1: 'h2',
      a: (_tag, attrs) => ({ tagName: 'a', attribs: { ...attrs, rel: 'ugc' } }),
      img: (_tag, attrs) => ({
        tagName: 'img',
        attribs: {
          src: httpsImage(attrs.src) ?? '',
          alt: attrs.alt ?? '',
          loading: 'lazy',
          decoding: 'async',
          referrerpolicy: 'no-referrer',
        },
      }),
    },
    exclusiveFilter: (frame) => frame.tag === 'img' && !frame.attribs.src,
  }).trim();
}

export function prepareDistribbArticles(payload: z.infer<typeof distribbPayload>) {
  const deliveryTime = payload.timestamp ?? new Date().toISOString();

  return payload.data.articles.map((article) => {
    const published = article.slug !== 'connection-test' && article.status === 'Published';

    return {
      distribb_id: article.id,
      slug: article.slug,
      title: article.title,
      content_html: cleanArticleHtml(article.content_html),
      description: article.meta_description ?? undefined,
      image_url: article.image_url === undefined ? undefined : httpsImage(article.image_url ?? undefined),
      image_alt: article.alt_text ?? undefined,
      author: article.author ?? undefined,
      is_published: published,
      published_at: published ? article.published_at ?? deliveryTime : null,
      updated_at: article.updated_at ?? deliveryTime,
      update_only: article.update_only || article.is_update || false,
    };
  });
}
