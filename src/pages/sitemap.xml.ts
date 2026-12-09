import type { APIRoute } from 'astro';
import {
  SITE,
  categoryHref,
  categorySummaries,
  countTaxonomy,
  getSortedPosts,
  seriesHref,
  seriesSummaries,
  tagHref,
} from '../lib/posts';

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export const GET: APIRoute = async () => {
  const posts = await getSortedPosts();
  const latest = posts[0] ? (posts[0].data.updated ?? posts[0].data.date) : undefined;
  const entries: { path: string; lastmod?: Date }[] = [
    { path: '/', lastmod: latest },
    { path: '/archive/', lastmod: latest },
    { path: '/categories/', lastmod: latest },
    { path: '/tags/', lastmod: latest },
    { path: '/series/', lastmod: latest },
    { path: '/about/' },
    ...posts.map((post) => ({
      path: `/posts/${post.id}/`,
      lastmod: post.data.updated ?? post.data.date,
    })),
    ...categorySummaries(posts).map((category) => ({
      path: categoryHref(category.name),
      lastmod: category.latest.data.updated ?? category.latest.data.date,
    })),
    ...countTaxonomy(posts, 'tags').map(([tag]) => ({ path: tagHref(tag) })),
    ...seriesSummaries(posts).map((series) => ({
      path: seriesHref(series.name),
      lastmod: series.latest.data.updated ?? series.latest.data.date,
    })),
  ];

  const urls = entries
    .map((entry) => {
      const loc = escapeXml(new URL(entry.path, SITE.url).href);
      const lastmod = entry.lastmod
        ? `\n    <lastmod>${entry.lastmod.toISOString()}</lastmod>`
        : '';
      return `  <url>\n    <loc>${loc}</loc>${lastmod}\n  </url>`;
    })
    .join('\n');

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    {
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=300, must-revalidate',
      },
    },
  );
};
