import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Breadcrumbs } from '@/components/marketing/Breadcrumbs';
import { JsonLd } from '@/components/marketing/JsonLd';
import { formatPostDate } from '@/lib/blog/format';
import { getPublishedPost } from '@/lib/blog/posts';
import { breadcrumbJsonLd, OG_IMAGE_URL, publicPageMetadata } from '@/lib/seo';
import { CANONICAL_SITE_URL, SITE_NAME } from '@/lib/site';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) return { robots: { index: false, follow: false } };

  const description = post.description || `Read ${post.title} on the SanoVault Blog.`;
  const metadata = publicPageMetadata({
    title: `${post.title} | SanoVault`,
    description,
    path: `/blog/${post.slug}`,
    type: 'article',
  });

  const image = { url: post.image_url || OG_IMAGE_URL, alt: post.image_alt || post.title };
  return {
    ...metadata,
    openGraph: {
      ...metadata.openGraph,
      type: 'article',
      images: [image],
      publishedTime: new Date(post.published_at).toISOString(),
      modifiedTime: new Date(post.updated_at).toISOString(),
    },
    twitter: { ...metadata.twitter, images: [image] },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) notFound();

  const path = `/blog/${post.slug}`;
  const datePublished = new Date(post.published_at).toISOString();
  const dateModified = new Date(post.updated_at).toISOString();
  const crumbs = [{ name: 'Home', path: '/' }, { name: 'Blog', path: '/blog' }, { name: post.title, path }];

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-16">
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: post.title,
        description: post.description,
        image: post.image_url || OG_IMAGE_URL,
        datePublished,
        dateModified,
        author: post.author
          ? { '@type': 'Person', name: post.author }
          : { '@type': 'Organization', name: SITE_NAME, url: CANONICAL_SITE_URL },
        publisher: { '@type': 'Organization', name: SITE_NAME, url: CANONICAL_SITE_URL },
        mainEntityOfPage: `${CANONICAL_SITE_URL}${path}`,
      }} />
      <Breadcrumbs items={crumbs} />
      <article className="mt-7 wrap-anywhere">
        <header>
          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">{post.title}</h1>
          <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-blue-slate">
            <span>{post.author || SITE_NAME}</span>
            <span aria-hidden="true">·</span>
            <time dateTime={datePublished}>{formatPostDate(post.published_at)}</time>
          </p>
          {post.image_url && (
            // Distribb hosts the image. Load it directly from the browser.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={post.image_url} alt={post.image_alt} className="mt-8 max-h-[32rem] w-full rounded-2xl border border-silver bg-white object-contain" decoding="async" referrerPolicy="no-referrer" />
          )}
        </header>
        {/* The webhook sanitises external HTML before storing it. */}
        <div className="blog-content mt-8" dangerouslySetInnerHTML={{ __html: post.content_html }} />
      </article>
    </main>
  );
}
