import { getCollection, type CollectionEntry } from 'astro:content';

export type Post = CollectionEntry<'posts'>;

export const SITE = {
  title: '次元手记',
  subtitle: '记录番剧与生活',
  description: '一个动漫爱好者的个人博客：追番手记、播客与生活。',
  author: 'C Ji',
  url: 'https://nyxora.me',
  githubUrl: 'https://github.com/nyxioe/ciciyuan',
};

export const POSTS_PER_PAGE = 6;

export async function getSortedPosts(): Promise<Post[]> {
  const posts = await getCollection('posts', ({ data }) => !data.draft);
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'Asia/Shanghai',
  }).format(date);
}

export function isoDate(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Asia/Shanghai',
  }).format(date);
}

export function yearInShanghai(date: Date): number {
  return Number(
    new Intl.DateTimeFormat('en', {
      year: 'numeric',
      timeZone: 'Asia/Shanghai',
    }).format(date),
  );
}

export function excerpt(post: Post, maxLength = 96): string {
  if (post.data.description) return post.data.description;
  const text = (post.body ?? '')
    .replace(/^#{1,6}\s+.*$/gm, '')
    .replace(/[*_`>#-]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > maxLength ? `${text.slice(0, maxLength)}…` : text;
}

export function readingTimeMinutes(post: Post): number {
  const text = (post.body ?? '')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_`~-]/g, '')
    .replace(/\s/g, '');
  return Math.max(1, Math.ceil(text.length / 400));
}

export function wordCount(post: Post): number {
  return plainText(post).replace(/\s/g, '').length;
}

export function formatWordCount(post: Post): string {
  return `${wordCount(post).toLocaleString('zh-CN')} 字`;
}

export function tagHref(tag: string): string {
  return `/tags/${encodeURIComponent(tag)}/`;
}

export function categoryHref(category: string): string {
  return `/categories/${encodeURIComponent(category)}/`;
}

export function seriesHref(series: string): string {
  return `/series/${encodeURIComponent(series)}/`;
}

export function countTaxonomy(
  posts: Post[],
  field: 'tags' | 'categories',
): [string, number][] {
  const counts = new Map<string, number>();
  for (const post of posts) {
    for (const value of new Set(post.data[field])) {
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
  }
  return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0], 'zh-CN'));
}

export interface CategorySummary {
  name: string;
  count: number;
  latest: Post;
}

export function categorySummaries(posts: Post[]): CategorySummary[] {
  const summaries = new Map<string, CategorySummary>();

  for (const post of posts) {
    for (const category of new Set(post.data.categories)) {
      const current = summaries.get(category);
      if (!current) {
        summaries.set(category, { name: category, count: 1, latest: post });
      } else {
        current.count += 1;
        if (post.data.date.valueOf() > current.latest.data.date.valueOf()) {
          current.latest = post;
        }
      }
    }
  }

  return [...summaries.values()].sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-CN'),
  );
}

export interface SeriesSummary {
  name: string;
  count: number;
  posts: Post[];
  latest: Post;
}

export function seriesPosts(posts: Post[], series: string): Post[] {
  return posts
    .filter((post) => post.data.series === series)
    .sort(
      (a, b) =>
        (a.data.seriesOrder ?? Number.MAX_SAFE_INTEGER) -
          (b.data.seriesOrder ?? Number.MAX_SAFE_INTEGER) ||
        a.data.date.valueOf() - b.data.date.valueOf() ||
        a.data.title.localeCompare(b.data.title, 'zh-CN'),
    );
}

export function seriesSummaries(posts: Post[]): SeriesSummary[] {
  const names = [...new Set(posts.flatMap((post) => (post.data.series ? [post.data.series] : [])))];
  return names
    .map((name) => {
      const entries = seriesPosts(posts, name);
      return {
        name,
        count: entries.length,
        posts: entries,
        latest: [...entries].sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf())[0],
      };
    })
    .sort(
      (a, b) =>
        b.latest.data.date.valueOf() - a.latest.data.date.valueOf() ||
        a.name.localeCompare(b.name, 'zh-CN'),
    );
}

export function latestContentUpdate(posts: Post[]): Date | undefined {
  const dates = posts.map((post) => post.data.updated ?? post.data.date);
  return dates.sort((a, b) => b.valueOf() - a.valueOf())[0];
}

export function plainText(post: Post): string {
  return (post.body ?? '')
    .replace(/```[\s\S]*?```/g, (block) =>
      block.replace(/^```[^\n]*\n?/, '').replace(/```$/, ''),
    )
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/^\s*\d+\.\s+/gm, '')
    .replace(/[*_`>#~|]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function shanghaiDateTime(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
    timeZone: 'Asia/Shanghai',
  }).formatToParts(date);
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${value.year}-${value.month}-${value.day}T${value.hour}:${value.minute}:${value.second}+08:00`;
}

function yamlString(value: string): string {
  return JSON.stringify(value);
}

function yamlList(values: string[]): string {
  if (values.length === 0) return ' []';
  return `\n${values.map((value) => `  - ${yamlString(value)}`).join('\n')}`;
}

export function markdownDocument(post: Post): string {
  const lines = [
    '---',
    `title: ${yamlString(post.data.title)}`,
    `date: ${shanghaiDateTime(post.data.date)}`,
  ];
  if (post.data.updated) lines.push(`updated: ${shanghaiDateTime(post.data.updated)}`);
  if (post.data.description) lines.push(`description: ${yamlString(post.data.description)}`);
  if (post.data.cover) lines.push(`cover: ${yamlString(post.data.cover)}`);
  if (post.data.coverAlt) lines.push(`coverAlt: ${yamlString(post.data.coverAlt)}`);
  if (post.data.series) lines.push(`series: ${yamlString(post.data.series)}`);
  if (post.data.seriesOrder) lines.push(`seriesOrder: ${post.data.seriesOrder}`);
  lines.push(`draft: ${post.data.draft}`);
  lines.push(`sticky: ${post.data.sticky}`);
  lines.push(`tags:${yamlList(post.data.tags)}`);
  lines.push(`categories:${yamlList(post.data.categories)}`);
  lines.push('---', '', (post.body ?? '').trim(), '');
  return lines.join('\n');
}

export function relatedPosts(post: Post, posts: Post[], limit = 3): Post[] {
  const tags = new Set(post.data.tags);
  const categories = new Set(post.data.categories);

  return posts
    .filter((candidate) => candidate.id !== post.id)
    .map((candidate) => ({
      candidate,
      score:
        candidate.data.tags.filter((tag) => tags.has(tag)).length * 2 +
        candidate.data.categories.filter((category) => categories.has(category)).length,
    }))
    .filter(({ score }) => score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.candidate.data.date.valueOf() - a.candidate.data.date.valueOf(),
    )
    .slice(0, limit)
    .map(({ candidate }) => candidate);
}
