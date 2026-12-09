#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const dist = path.join(root, 'dist');
const errors = [];

function fail(message) {
  errors.push(message);
}

function walk(directory) {
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

function relative(file) {
  return path.relative(dist, file).split(path.sep).join('/');
}

function decodeHtml(value) {
  return value
    .replaceAll('&amp;', '&')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>');
}

function attributes(tag) {
  const result = new Map();
  const pattern = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
  let match;
  while ((match = pattern.exec(tag))) {
    if (match[1].startsWith('<')) continue;
    result.set(match[1].toLowerCase(), decodeHtml(match[2] ?? match[3] ?? match[4] ?? ''));
  }
  return result;
}

function tags(html, name) {
  return [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'gi'))].map((match) => ({
    raw: match[0],
    attrs: attributes(match[0]),
  }));
}

function pngSize(file) {
  const buffer = readFileSync(file);
  const signature = '89504e470d0a1a0a';
  if (buffer.length < 24 || buffer.subarray(0, 8).toString('hex') !== signature) return null;
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

if (!existsSync(dist)) {
  console.error('dist 检查失败：dist/ 不存在，请先运行 npm run build。');
  process.exit(1);
}

const requiredFiles = [
  'index.html',
  '404.html',
  'manifest.webmanifest',
  'robots.txt',
  '_headers',
  'search.json',
  'sitemap.xml',
  'rss.xml',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
  'series/index.html',
  'archive/index.html',
  'about/index.html',
];
for (const file of requiredFiles) {
  if (!existsSync(path.join(dist, file))) fail(`缺少 dist/${file}`);
}

const iconSizes = new Map([
  ['icons/icon-192.png', 192],
  ['icons/icon-512.png', 512],
  ['icons/icon-maskable-512.png', 512],
  ['icons/apple-touch-icon.png', 180],
]);
for (const [file, expected] of iconSizes) {
  const full = path.join(dist, file);
  if (!existsSync(full)) continue;
  const size = pngSize(full);
  if (!size || size.width !== expected || size.height !== expected) {
    fail(`${file} 尺寸应为 ${expected}x${expected}，实际为 ${size ? `${size.width}x${size.height}` : '非 PNG'}`);
  }
}

let manifest;
try {
  manifest = JSON.parse(readFileSync(path.join(dist, 'manifest.webmanifest'), 'utf8'));
  for (const key of ['name', 'short_name', 'description', 'lang', 'start_url', 'display', 'theme_color', 'background_color']) {
    if (!manifest[key]) fail(`manifest 缺少 ${key}`);
  }
  if (manifest.lang !== 'zh-CN') fail('manifest lang 应为 zh-CN');
  if (!Array.isArray(manifest.icons) || manifest.icons.length < 3) {
    fail('manifest icons 不完整');
  } else {
    for (const icon of manifest.icons) {
      const iconPath = String(icon.src ?? '').replace(/^\//, '');
      if (!iconPath || !existsSync(path.join(dist, iconPath))) fail(`manifest 图标不存在：${icon.src}`);
    }
    if (!manifest.icons.some((icon) => String(icon.purpose ?? '').includes('maskable'))) {
      fail('manifest 缺少 maskable 图标');
    }
  }
} catch (error) {
  fail(`manifest.webmanifest 不是有效 JSON：${error.message}`);
}

const headers = existsSync(path.join(dist, '_headers'))
  ? readFileSync(path.join(dist, '_headers'), 'utf8')
  : '';
for (const marker of [
  'X-Content-Type-Options: nosniff',
  'Referrer-Policy:',
  'Permissions-Policy:',
  'X-Frame-Options: DENY',
  'Content-Security-Policy:',
  '/_astro/*',
  'immutable',
  '/img/*',
  '/search.json',
]) {
  if (!headers.includes(marker)) fail(`_headers 缺少 ${marker}`);
}

const robots = existsSync(path.join(dist, 'robots.txt'))
  ? readFileSync(path.join(dist, 'robots.txt'), 'utf8')
  : '';
if (!/^User-agent:\s*\*/im.test(robots) || !/^Allow:\s*\//im.test(robots)) {
  fail('robots.txt 应允许抓取');
}
if (!/^Sitemap:\s*https:\/\/nyxora\.me\/sitemap\.xml\s*$/im.test(robots)) {
  fail('robots.txt 应指向 https://nyxora.me/sitemap.xml');
}

const sitemap = existsSync(path.join(dist, 'sitemap.xml'))
  ? readFileSync(path.join(dist, 'sitemap.xml'), 'utf8')
  : '';
if (!sitemap.includes('<urlset') || !sitemap.includes('<loc>https://nyxora.me/</loc>')) {
  fail('sitemap.xml 应包含 https://nyxora.me/ 首页地址');
}
const rss = existsSync(path.join(dist, 'rss.xml'))
  ? readFileSync(path.join(dist, 'rss.xml'), 'utf8')
  : '';
if (!rss.includes('<rss') || !rss.includes('<link>https://nyxora.me</link>')) {
  fail('rss.xml 应包含 https://nyxora.me 频道地址');
}

const htmlFiles = walk(dist).filter((file) => file.endsWith('.html'));
const titles = new Map();
const descriptions = new Map();
const idsByPage = new Map();
const pendingAnchors = [];

function resolveInternalTarget(sourceFile, rawUrl) {
  const url = decodeHtml(rawUrl.trim());
  if (!url || url.startsWith('#')) return { anchor: url.slice(1), file: sourceFile };
  if (/^(?:[a-z][a-z\d+.-]*:)?\/\//i.test(url) || /^(?:mailto|tel|data|blob|javascript):/i.test(url)) {
    return null;
  }
  const [withoutHash, hash = ''] = url.split('#', 2);
  const pathname = withoutHash.split('?')[0];
  if (!pathname) return { anchor: hash, file: sourceFile };
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    fail(`${relative(sourceFile)} 链接编码无效：${rawUrl}`);
    return null;
  }
  const target = decoded.startsWith('/')
    ? path.join(dist, decoded.slice(1))
    : path.resolve(path.dirname(sourceFile), decoded);
  const candidates = decoded.endsWith('/')
    ? [path.join(target, 'index.html')]
    : [target, path.join(target, 'index.html'), `${target}.html`];
  const found = candidates.find((candidate) => existsSync(candidate) && statSync(candidate).isFile());
  return { anchor: hash, file: found, url };
}

for (const file of htmlFiles) {
  const html = readFileSync(file, 'utf8');
  const page = relative(file);
  const title = html.match(/<title>([\s\S]*?)<\/title>/i)?.[1]?.trim();
  if (!title) fail(`${page} 缺少 title`);
  else {
    const list = titles.get(title) ?? [];
    list.push(page);
    titles.set(title, list);
  }

  const metas = tags(html, 'meta');
  const description = metas.find((meta) => meta.attrs.get('name') === 'description')?.attrs.get('content')?.trim();
  if (!description) fail(`${page} 缺少 meta description`);
  else {
    const list = descriptions.get(description) ?? [];
    list.push(page);
    descriptions.set(description, list);
  }
  if (!metas.some((meta) => meta.attrs.get('name') === 'author' && meta.attrs.get('content'))) {
    fail(`${page} 缺少 author meta`);
  }
  if (!html.includes('rel="manifest"')) fail(`${page} 未引用 manifest`);
  if (!html.includes('apple-touch-icon')) fail(`${page} 未引用 apple-touch-icon`);
  if (!html.includes('name="theme-color"')) fail(`${page} 缺少 theme-color`);
  const isNoindex = metas.some(
    (meta) => meta.attrs.get('name') === 'robots' && meta.attrs.get('content')?.includes('noindex'),
  );
  const canonical = tags(html, 'link').find((link) => link.attrs.get('rel') === 'canonical');
  if (!isNoindex && !canonical?.attrs.get('href')?.startsWith('https://nyxora.me/')) {
    fail(`${page} 缺少 https://nyxora.me canonical`);
  }
  if (!html.includes('property="og:image"')) fail(`${page} 缺少 og:image`);
  if (!html.includes('application/ld+json')) fail(`${page} 缺少 JSON-LD`);

  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
  idsByPage.set(file, new Set(ids));
  const duplicateIds = ids.filter((id, index) => ids.indexOf(id) !== index);
  if (duplicateIds.length > 0) fail(`${page} 存在重复 id：${[...new Set(duplicateIds)].join(', ')}`);

  for (const image of tags(html, 'img')) {
    if (!image.attrs.has('alt')) fail(`${page} 图片缺少 alt 属性：${image.raw.slice(0, 160)}`);
  }

  for (const tagName of ['a', 'link', 'img', 'script', 'source']) {
    for (const tag of tags(html, tagName)) {
      const url = tag.attrs.get('href') ?? tag.attrs.get('src');
      if (!url) continue;
      const resolved = resolveInternalTarget(file, url);
      if (!resolved) continue;
      if (!resolved.file) {
        fail(`${page} 站内链接不存在：${url}`);
      } else if (resolved.anchor) {
        pendingAnchors.push({ source: page, target: resolved.file, anchor: resolved.anchor, url });
      }
    }
  }
}

for (const [title, pages] of titles) {
  if (pages.length > 1) fail(`重复 title「${title}」：${pages.join(', ')}`);
}
for (const [description, pages] of descriptions) {
  if (pages.length > 1) fail(`重复 meta description「${description}」：${pages.join(', ')}`);
}
for (const pending of pendingAnchors) {
  let anchor = pending.anchor;
  try {
    anchor = decodeURIComponent(anchor);
  } catch {
    // Keep the raw anchor for the error message.
  }
  if (!idsByPage.get(pending.target)?.has(anchor)) {
    fail(`${pending.source} 锚点不存在：${pending.url}`);
  }
}

function frontmatter(file) {
  const text = readFileSync(file, 'utf8');
  const match = text.match(/^---\n([\s\S]*?)\n---/);
  const data = {};
  if (!match) return data;
  for (const line of match[1].split('\n')) {
    const item = line.match(/^([A-Za-z][\w-]*):\s*(.*)$/);
    if (item) data[item[1]] = item[2].replace(/^"|"$/g, '');
  }
  return data;
}

const postFiles = walk(path.join(root, 'src/content/posts')).filter((file) => file.endsWith('.md'));
const published = [];
const drafts = [];
for (const file of postFiles) {
  const slug = path.basename(file, '.md');
  const data = frontmatter(file);
  (data.draft === 'true' ? drafts : published).push({ slug, title: data.title ?? slug });
}

let searchIndex = [];
try {
  searchIndex = JSON.parse(readFileSync(path.join(dist, 'search.json'), 'utf8'));
  if (!Array.isArray(searchIndex)) fail('search.json 应为数组');
} catch (error) {
  fail(`search.json 不是有效 JSON：${error.message}`);
}
for (const type of ['文章', '页面', '分类', '标签', '系列']) {
  if (!searchIndex.some((item) => item.type === type)) fail(`search.json 缺少「${type}」类型条目`);
}
for (const draft of drafts) {
  if (searchIndex.some((item) => item.url === `/posts/${draft.slug}/` || item.title === draft.title)) {
    fail(`草稿进入 search.json：${draft.slug}`);
  }
  if (existsSync(path.join(dist, 'posts', draft.slug, 'index.html'))) fail(`草稿生成文章页：${draft.slug}`);
  if (existsSync(path.join(dist, 'posts', `${draft.slug}.md`))) fail(`草稿生成 Markdown 端点：${draft.slug}`);
}
for (const post of published) {
  if (!existsSync(path.join(dist, 'posts', post.slug, 'index.html'))) fail(`已发布文章缺少页面：${post.slug}`);
  if (!existsSync(path.join(dist, 'posts', `${post.slug}.md`))) fail(`已发布文章缺少 Markdown 端点：${post.slug}`);
  if (!searchIndex.some((item) => item.type === '文章' && item.url === `/posts/${post.slug}/`)) {
    fail(`search.json 缺少文章：${post.slug}`);
  }
}

const markerChecks = [
  ['archive/index.html', 'data-archive-filters', '归档筛选'],
  ['archive/index.html', '面包屑导航', '归档面包屑'],
  ['404.html', 'data-search-open', '404 搜索入口'],
  ['404.html', 'data-random-post', '404 随机手记入口'],
  ['404.html', 'noindex', '404 noindex'],
  ['series/index.html', '系列', '系列索引'],
];
for (const [file, marker, label] of markerChecks) {
  const full = path.join(dist, file);
  if (!existsSync(full) || !readFileSync(full, 'utf8').includes(marker)) fail(`缺少${label}标记`);
}
for (const post of published) {
  const html = readFileSync(path.join(dist, 'posts', post.slug, 'index.html'), 'utf8');
  if (!html.includes('面包屑导航')) fail(`文章缺少面包屑：${post.slug}`);
  if (!/约 \d+ 分钟/.test(html) || !/\d[\d,]* 字/.test(html)) fail(`文章缺少阅读时长或字数：${post.slug}`);
  if (!html.includes('转载请注明出处')) fail(`文章缺少版权提示：${post.slug}`);
  if (!html.includes('article:published_time')) fail(`文章缺少发布时间 meta：${post.slug}`);
}

if (errors.length > 0) {
  console.error(`dist 检查失败（${errors.length} 项）：`);
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log(
  `dist 检查通过：${htmlFiles.length} 个 HTML、${published.length} 篇已发布文章、${searchIndex.length} 条搜索索引，链接与关键文件完整。`,
);
