import type { APIRoute } from 'astro';
import { SITE, excerpt, getSortedPosts } from '../lib/posts';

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
  const items = posts
    .map((post) => {
      const link = new URL(`/posts/${post.id}/`, SITE.url).href;
      const categories = [...post.data.categories, ...post.data.tags]
        .map((value) => `      <category>${escapeXml(value)}</category>`)
        .join('\n');
      return [
        '    <item>',
        `      <title>${escapeXml(post.data.title)}</title>`,
        `      <link>${escapeXml(link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
        `      <description>${escapeXml(excerpt(post, 180))}</description>`,
        `      <pubDate>${post.data.date.toUTCString()}</pubDate>`,
        ...(categories ? [categories] : []),
        '    </item>',
      ].join('\n');
    })
    .join('\n');

  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    `    <title>${escapeXml(SITE.title)}</title>`,
    `    <link>${escapeXml(SITE.url)}</link>`,
    `    <description>${escapeXml(SITE.description)}</description>`,
    '    <language>zh-CN</language>',
    `    <atom:link href="${escapeXml(new URL('/rss.xml', SITE.url).href)}" rel="self" type="application/rss+xml" />`,
    ...(posts[0]
      ? [
          `    <lastBuildDate>${(posts[0].data.updated ?? posts[0].data.date).toUTCString()}</lastBuildDate>`,
        ]
      : []),
    items,
    '  </channel>',
    '</rss>',
    '',
  ].join('\n');

  return new Response(body, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300, must-revalidate',
    },
  });
};
