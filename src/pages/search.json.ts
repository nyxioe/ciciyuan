import type { APIRoute } from 'astro';
import { getEntry } from 'astro:content';
import {
  categoryHref,
  categorySummaries,
  countTaxonomy,
  excerpt,
  getSortedPosts,
  isoDate,
  plainText,
  seriesHref,
  seriesSummaries,
  tagHref,
} from '../lib/posts';

export const GET: APIRoute = async () => {
  const posts = await getSortedPosts();
  const about = await getEntry('pages', 'about');
  const index = [
    ...posts.map((post) => ({
      type: '文章',
      title: post.data.title,
      description: excerpt(post, 180),
      categories: post.data.categories,
      tags: post.data.tags,
      series: post.data.series ? [post.data.series] : [],
      date: isoDate(post.data.date),
      url: `/posts/${post.id}/`,
      text: plainText(post),
    })),
    ...(about
      ? [
          {
            type: '页面',
            title: '关于 C Ji',
            description: '关于 C Ji 与次元手记：记录番剧、动漫播客和生活碎片。',
            categories: [] as string[],
            tags: [] as string[],
            series: [] as string[],
            date: about.data.date ? isoDate(about.data.date) : '',
            url: '/about/',
            text: (about.body ?? '').replace(/[#>*_`~-]/g, ' ').replace(/\s+/g, ' ').trim(),
          },
        ]
      : []),
    ...categorySummaries(posts).map((category) => ({
      type: '分类',
      title: category.name,
      description: `「${category.name}」分类共 ${category.count} 篇手记。`,
      categories: [category.name],
      tags: [] as string[],
      series: [] as string[],
      date: isoDate(category.latest.data.date),
      url: categoryHref(category.name),
      text: `${category.name} ${category.latest.data.title}`,
    })),
    ...countTaxonomy(posts, 'tags').map(([tag, count]) => ({
      type: '标签',
      title: `#${tag}`,
      description: `标签「${tag}」下共 ${count} 篇手记。`,
      categories: [] as string[],
      tags: [tag],
      series: [] as string[],
      date: '',
      url: tagHref(tag),
      text: tag,
    })),
    ...seriesSummaries(posts).map((series) => ({
      type: '系列',
      title: series.name,
      description: `「${series.name}」系列共 ${series.count} 篇手记。`,
      categories: [] as string[],
      tags: [] as string[],
      series: [series.name],
      date: isoDate(series.latest.data.date),
      url: seriesHref(series.name),
      text: `${series.name} ${series.posts.map((post) => post.data.title).join(' ')}`,
    })),
  ];

  return new Response(JSON.stringify(index), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=300, must-revalidate',
    },
  });
};
