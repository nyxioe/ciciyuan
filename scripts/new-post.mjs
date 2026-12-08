#!/usr/bin/env node
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

const HELP = `用法：
  npm run new -- --title "文章标题" [选项]

选项：
  --title <标题>          必填，文章标题
  --slug <slug>           可选，只允许小写字母、数字和连字符；不填时自动生成
  --category <分类>       可重复，也可用逗号分隔；别名 --categories
  --tag <标签>            可重复，也可用逗号分隔；别名 --tags
  --description <摘要>    可选，一句话摘要
  --series <系列>         可选，系列名称
  --series-order <数字>   可选，系列内顺序（正整数）
  --cover <路径>          可选，封面路径
  --cover-alt <文字>      可选，封面替代文字
  --help                  显示帮助

新文章默认 draft: true，日期自动写为 Asia/Shanghai 的 +08:00 ISO 时间。
脚本拒绝覆盖已有文件。
`;

function parseArgs(argv) {
  const values = new Map();
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--help' || arg === '-h') return { help: true, values };
    if (!arg.startsWith('--')) throw new Error(`无法识别的参数：${arg}`);
    const equals = arg.indexOf('=');
    const key = equals === -1 ? arg.slice(2) : arg.slice(2, equals);
    const value = equals === -1 ? argv[++index] : arg.slice(equals + 1);
    if (value === undefined || value.startsWith('--')) {
      throw new Error(`参数 --${key} 缺少值`);
    }
    const list = values.get(key) ?? [];
    list.push(value);
    values.set(key, list);
  }
  return { help: false, values };
}

function first(values, ...keys) {
  for (const key of keys) {
    const value = values.get(key)?.at(-1)?.trim();
    if (value) return value;
  }
  return undefined;
}

function list(values, ...keys) {
  const result = [];
  for (const key of keys) {
    for (const raw of values.get(key) ?? []) {
      result.push(...raw.split(',').map((item) => item.trim()).filter(Boolean));
    }
  }
  return [...new Set(result)];
}

function shanghaiNow() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
    timeZone: 'Asia/Shanghai',
  }).formatToParts(new Date());
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return {
    iso: `${value.year}-${value.month}-${value.day}T${value.hour}:${value.minute}:${value.second}+08:00`,
    stamp: `${value.year}${value.month}${value.day}-${value.hour}${value.minute}${value.second}`,
  };
}

function yamlString(value) {
  return JSON.stringify(value);
}

function yamlList(name, values) {
  if (values.length === 0) return `${name}: []`;
  return [`${name}:`, ...values.map((value) => `  - ${yamlString(value)}`)].join('\n');
}

async function main() {
  const { help, values } = parseArgs(process.argv.slice(2));
  if (help) {
    console.log(HELP);
    return;
  }

  const title = first(values, 'title');
  if (!title) throw new Error('缺少必填参数 --title。运行 npm run new -- --help 查看用法。');

  const now = shanghaiNow();
  const slug = first(values, 'slug') ?? `post-${now.stamp}`;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new Error('slug 只允许小写字母、数字和单个连字符，且不能以连字符开头或结尾。');
  }

  const seriesOrderRaw = first(values, 'series-order', 'seriesOrder');
  let seriesOrder;
  if (seriesOrderRaw !== undefined) {
    seriesOrder = Number(seriesOrderRaw);
    if (!Number.isInteger(seriesOrder) || seriesOrder <= 0) {
      throw new Error('--series-order 必须是正整数。');
    }
  }

  const description = first(values, 'description');
  const cover = first(values, 'cover');
  const coverAlt = first(values, 'cover-alt', 'coverAlt');
  const series = first(values, 'series');
  const categories = list(values, 'category', 'categories');
  const tags = list(values, 'tag', 'tags');

  const lines = ['---', `title: ${yamlString(title)}`, `date: ${now.iso}`];
  if (description) lines.push(`description: ${yamlString(description)}`);
  if (cover) lines.push(`cover: ${yamlString(cover)}`);
  if (coverAlt) lines.push(`coverAlt: ${yamlString(coverAlt)}`);
  if (series) lines.push(`series: ${yamlString(series)}`);
  if (seriesOrder) lines.push(`seriesOrder: ${seriesOrder}`);
  lines.push('draft: true', 'sticky: false');
  lines.push(yamlList('tags', tags));
  lines.push(yamlList('categories', categories));
  lines.push('---', '', '正文从这里开始。', '');

  const directory = path.join(process.cwd(), 'src/content/posts');
  const file = path.join(directory, `${slug}.md`);
  await mkdir(directory, { recursive: true });
  try {
    await writeFile(file, lines.join('\n'), { encoding: 'utf8', flag: 'wx' });
  } catch (error) {
    if (error?.code === 'EEXIST') {
      throw new Error(`文件已存在，拒绝覆盖：src/content/posts/${slug}.md`);
    }
    throw error;
  }
  console.log(`已创建草稿：src/content/posts/${slug}.md`);
  console.log(`文章地址（发布后）：/posts/${slug}/`);
}

main().catch((error) => {
  console.error(`新建文章失败：${error.message}`);
  process.exitCode = 1;
});
