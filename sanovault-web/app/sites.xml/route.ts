import sitemap from '../sitemap';

// Search Console already knows this URL. Keep it serving the same entries
// as /sitemap.xml with a direct 200 response.
export const dynamic = 'force-dynamic';

export async function GET() {
  const entries = await sitemap();
  const urls = entries.map(({ url, lastModified, changeFrequency, priority }) => {
    const fields = [
      `    <loc>${url}</loc>`,
      lastModified && `    <lastmod>${new Date(lastModified).toISOString()}</lastmod>`,
      changeFrequency && `    <changefreq>${changeFrequency}</changefreq>`,
      priority != null && `    <priority>${priority}</priority>`,
    ].filter(Boolean).join('\n');
    return `  <url>\n${fields}\n  </url>`;
  }).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
}
