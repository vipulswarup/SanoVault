import Link from 'next/link';
import { formatPostDate } from '@/lib/blog/format';
import { listPublishedPosts } from '@/lib/blog/posts';
import { publicPageMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export const metadata = publicPageMetadata({
  title: 'Blog | SanoVault',
  description: 'Practical tips for keeping family health records organised and getting ready for appointments.',
  path: '/blog',
});

export default async function BlogPage() {
  const posts = await listPublishedPosts();

  return (
    <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-20">
      <div className="max-w-2xl">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">SanoVault Blog</h1>
        <p className="mt-4 text-lg leading-8 text-blue-slate">
          Practical tips for organising family health records, preparing for appointments and coordinating care at home.
        </p>
      </div>

      {posts.length ? (
        <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <li key={post.slug} className="min-w-0">
              <Link href={`/blog/${post.slug}`} className="block h-full overflow-hidden rounded-2xl border border-silver bg-white hover:border-sage hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-4">
                {post.image_url && (
                  // Distribb hosts the image. Load it directly from the browser.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={post.image_url} alt="" className="aspect-video w-full bg-cream object-cover" loading="lazy" decoding="async" referrerPolicy="no-referrer" />
                )}
                <div className="p-6">
                  <time className="text-sm text-blue-slate" dateTime={new Date(post.published_at).toISOString()}>
                    {formatPostDate(post.published_at)}
                  </time>
                  <h2 className="mt-2 text-xl font-semibold leading-snug wrap-anywhere">{post.title}</h2>
                  {post.description && <p className="mt-3 text-sm leading-6 text-blue-slate wrap-anywhere">{post.description}</p>}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-10 max-w-2xl rounded-2xl border border-silver bg-white p-6 sm:p-8">
          <h2 className="text-xl font-semibold">Our first article is on the way</h2>
          <p className="mt-2 leading-7 text-blue-slate">
            In the meantime, explore our <Link href="/guides" className="font-semibold text-coral underline underline-offset-4">guides to keeping family health records</Link>.
          </p>
        </div>
      )}
    </main>
  );
}
