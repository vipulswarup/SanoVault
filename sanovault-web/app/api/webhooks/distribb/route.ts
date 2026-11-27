import { distribbPayload, hasDistribbToken, prepareDistribbArticles } from '@/lib/blog/distribb';
import { sql } from '@/lib/db/neon';
import { CANONICAL_SITE_URL } from '@/lib/site';

const MAX_BODY_BYTES = 2_000_000;

function respond(body: object, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

async function readJson(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return { status: 400 } as const;

  const decoder = new TextDecoder('utf-8', { fatal: true });
  let bytes = 0;
  let text = '';
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_BODY_BYTES) {
        await reader.cancel();
        return { status: 413 } as const;
      }
      text += decoder.decode(value, { stream: true });
    }
    return { status: 200, value: JSON.parse(text + decoder.decode()) as unknown } as const;
  } catch {
    return { status: 400 } as const;
  } finally {
    reader.releaseLock();
  }
}

export async function POST(request: Request) {
  const token = process.env.DISTRIBB_WEBHOOK_TOKEN?.trim();
  if (!token) return respond({ success: false, error: 'Webhook is unavailable' }, 503);
  if (!hasDistribbToken(request.headers, token)) {
    return respond({ success: false, error: 'Unauthorized' }, 401);
  }

  const contentType = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (contentType !== 'application/json') {
    return respond({ success: false, error: 'Expected application/json' }, 415);
  }

  const body = await readJson(request);
  if (body.status !== 200) {
    return respond({
      success: false,
      error: body.status === 413 ? 'Payload too large' : 'Invalid JSON',
    }, body.status);
  }

  const payload = distribbPayload.safeParse(body.value);
  if (!payload.success) {
    return respond({ success: false, error: 'Invalid Distribb article payload' }, 422);
  }

  const articles = prepareDistribbArticles(payload.data);
  if (articles.some((article) => !article.content_html)) {
    return respond({ success: false, error: 'Article is missing readable HTML' }, 422);
  }

  const isUpdate = payload.data.event_type === 'update_articles';

  const deliveryKey = request.headers.get('idempotency-key')?.trim() || null;
  if (deliveryKey && deliveryKey.length > 256) {
    return respond({ success: false, error: 'Invalid idempotency key' }, 400);
  }

  try {
    const posts = await sql`
      SELECT * FROM apply_distribb_delivery(${JSON.stringify(articles)}::jsonb, ${isUpdate}::boolean, ${deliveryKey}::text)
    ` as { slug: string; is_published: boolean }[];
    const results = posts.map(({ slug, is_published }, index) => ({
      id: articles[index].distribb_id,
      action: isUpdate || articles[index].update_only ? 'updated' : is_published ? 'published' : 'draft',
      ...(is_published ? { published_url: `${CANONICAL_SITE_URL}/blog/${slug}` } : {}),
    }));
    return respond({
      success: true,
      processed: results.length,
      ...(results.length === 1 ? results[0] : { articles: results }),
    });
  } catch (error) {
    const code = error && typeof error === 'object' && 'code' in error ? error.code : undefined;
    if (code === 'P0002') return respond({ success: false, error: 'Article not found for update' }, 404);
    if (code === '23505') return respond({ success: false, error: 'Article slug already in use' }, 409);
    console.error('Distribb webhook database write failed', code);
    return respond({ success: false, error: 'Could not save articles' }, 500);
  }
}
