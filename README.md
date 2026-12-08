# 次元手记 · Astro 博客

动漫风格个人博客，基于 Astro 静态生成。记录番剧与生活：追番手记、播客手记和生活碎片。

当前主题是受 Shoka / Bear 式笔记阅读体验与 astro-koharu 设计理念启发的原创雪花主题 Astro 主题，不是 Koharu 主题本身：冰雪蓝配色、雪花飘落、左侧书架式侧边栏、作者卡、分类精选、系列书架、置顶手记、首页分页、归档筛选、丝线目录与阅读进度、浅色/雪夜深色模式、全站搜索、移动端抽屉和阅读设置。主色为冰雪蓝 `#38BDF8` 与深海军蓝，霜白和银灰作辅助；所有代码、封面与装饰均为原创本地实现，不依赖外部图片或第三方主题代码。

## 本地开发

环境：Node.js 24（仓库根目录的 `.nvmrc` 已指定）。

```bash
npm install
npm run dev
```

打开终端输出的本地地址即可预览（Astro 默认通常是 <http://localhost:4321/>）。

## 主题功能

- **雪花主题与深色模式**：冰雪蓝、霜白与深海军蓝搭配；默认跟随系统 `prefers-color-scheme`，右上角按钮以圆形扩散过渡切换雪夜深色，设置会保存在浏览器 `localStorage`。
- **全站搜索**：点击搜索按钮或按 `Ctrl/Command + K` 打开，支持方向键选择、Enter 打开、Esc 关闭；索引由静态 `/search.json` 提供，包含已发布文章、关于页、分类、标签和系列入口，结果会标明类型，草稿不会进入索引。按 `?` 可打开键盘快捷键帮助。
- **侧边栏与移动抽屉**：桌面端显示 C Ji 作者卡、公告、随机手记、统计、分类书架、系列书架、标签云、最近手记和最近更新日期；移动端通过左上角菜单打开抽屉，可用遮罩、关闭按钮或 Esc 关闭。
- **阅读设置**：右上角设置按钮可调整主题（跟随系统/浅色/深色）、动效（完整/减少/关闭）、正文字号（标准/大字号）、行高（舒适/宽松）和正文宽度（标准/宽），选择会保存在当前浏览器。浏览器开启省流量模式时，默认减少雪花等非必要动效。
- **首页与系列**：雪花飘落 Hero、置顶手记、精选分类卡和最新文章列表；最新文章每页 6 篇，超过一页时生成 `/page/2/` 等分页，置顶只在第一页展示。系列有 `/series/` 索引和详情页，文章页会显示同系列顺序导航。
- **文章页**：封面、作者与阅读时长、丝线目录、阅读进度、标题锚点复制、代码复制、图片 lightbox、复制/分享链接、下载 Markdown、打印、较旧/较新导航和相关文章。Markdown 下载地址为 `/posts/文章文件名.md`，草稿不会生成。
- **归档**：时间线之外还有最近 26 周写作活动热力图，并可按年份、分类、标签筛选；无 JavaScript 时默认显示全部。
- **动效**：浮动胶囊页眉、导航指示条与雪花迸发、雪花飘落和卡片上浮均为轻量原生实现；尊重 `prefers-reduced-motion`，也可在设置中减少或关闭。

- **PWA 与部署硬化**：包含 `manifest.webmanifest`、192/512/maskable/apple-touch PNG 图标、`robots.txt` 和 Cloudflare Pages `_headers`（安全响应头与缓存策略）。正式域名未确认前不写假 sitemap/canonical/RSS 地址；未来接入评论或统计时需要按服务域名调整 CSP。

改主题色时，优先修改 `src/styles/global.css` 顶部的 CSS 变量。`--ice` / `--sky` 是冰雪蓝强调色，`--sky-strong` 是深冰蓝；`--link`、`--link-strong`、`--active-gradient` 等可点击颜色需要同时检查浅色和深色模式对比度。

## 写新文章

推荐用脚本生成草稿：

```bash
npm run new -- --title "我的新文章" --slug my-new-post --category 追番手记 --tag 追番 --description "一句话摘要" --series "2026 秋季新番" --series-order 2
```

`--title` 必填；`--slug`、`--category`、`--tag`、`--description`、`--series`、`--series-order`、`--cover`、`--cover-alt` 可选。分类和标签可重复传入，也可用逗号分隔。脚本会自动写入 Asia/Shanghai 的 `+08:00` 日期，默认 `draft: true`，并拒绝覆盖已有文件。运行 `npm run new -- --help` 查看完整说明。

也可以在 `src/content/posts/` 手动新建一个 Markdown 文件，文件名会成为文章 URL。例如新建 `src/content/posts/my-new-post.md`，文章地址就是 `/posts/my-new-post/`。

frontmatter 示例：

```md
---
title: 文章标题
date: 2026-12-08T12:00:00+08:00
updated: 2026-12-09T12:00:00+08:00
description: 一句话摘要（可选，建议填写）
cover: /img/covers/my-cover.svg
coverAlt: 封面图片的替代文字
series: 2026 秋季新番
seriesOrder: 2
draft: false
sticky: false
tags:
  - 追番
categories:
  - 追番手记
---

正文从这里开始。
```

- `date` / `updated`：请写带时区的 ISO 时间，例如 `2026-12-08T12:00:00+08:00`；`updated` 可选，与 `date` 不同时会在文章页显示更新日期。
- `description`：可选的一句话摘要，会用作文章卡片摘要；不填时自动截取正文。
- `cover` / `coverAlt`：可选封面图片路径与替代文字，建议把本地封面放在 `public/img/covers/`，例如 `/img/covers/my-cover.svg`；不填时使用默认雪花封面。文章页会使用 `coverAlt`，卡片封面保持装饰性，避免读屏重复。
- `series` / `seriesOrder`：可选系列名称与系列内顺序；设置后会进入系列索引、详情、侧栏和文章页系列导航。
- `draft`：默认 `false`；设为 `true` 时不会生成文章页，也不会出现在首页、分页、侧边栏、归档、标签、分类、系列、搜索索引和 Markdown 下载端点中。
- `sticky`：默认 `false`；设为 `true` 时文章会进入首页「置顶手记」区，并从最新文章列表中移出，避免重复展示。
- 未来日期不会被自动隐藏：只要在下一次构建时文章不是草稿，就会直接发布。未写完的文章请用 `draft: true`，不要只靠改未来日期。
- `tags` / `categories` 中重复的值会自动去重。

Markdown 支持 GitHub 风格 callout：

```md
> [!NOTE] 自定义标题
> 这是一条注记。

> [!WARNING]
> 这是一条注意提示。
```

支持 `NOTE`、`TIP`、`IMPORTANT`、`WARNING`、`CAUTION`。外部 HTTP(S) 链接会自动在新窗口打开并带 `rel="noopener noreferrer"` 与读屏提示；代码块使用 Shiki 浅色/深色双主题。

关于页内容在 `src/content/pages/about.md`。横幅与默认封面是无字本地 SVG，位于 `public/img/banner.svg` 和 `public/img/cover-default.svg`；文章封面位于 `public/img/covers/`。

## 构建与预览

```bash
npm run check
npm run build
npm run test:dist
npm run preview
```

`npm run test:dist` 会检查构建产物中的站内链接、重复 title/description、重复 id、图片 alt、manifest/图标/_headers/robots、搜索索引草稿隔离和 Markdown 端点；CI 也会在构建后运行它。

`npm run build` 会执行 `astro build`，静态文件生成到 `dist/`。

## GitHub + Cloudflare Pages

仓库推送到 GitHub 后，在 Cloudflare Pages 连接该仓库即可自动部署。连接设置：

- 框架预设：Astro 或 None
- 构建命令：`npm run build`
- 输出目录：`dist`
- Node 版本：24（仓库已有 `.nvmrc`；如需在 Pages 环境变量中指定，设置 `NODE_VERSION=24`）
- 根目录：仓库根目录

> ⚠️ 如果 Cloudflare Pages 已经按旧 Hexo 设置链接，请把输出目录从 `public` 改为 `dist`；构建命令仍为 `npm run build`。框架预设可选 Astro 或 None。

## 项目结构

```text
src/
  content/
    posts/          # 文章 Markdown
    pages/about.md  # 关于页内容
  layouts/          # 全站布局、页眉、页脚、搜索/设置对话框
  components/       # 侧边栏、作者标记、图标、文章卡片、分类卡片
  pages/            # 首页/分页、文章、归档、分类、标签、系列、关于、404、search.json、Markdown 端点
  scripts/          # 原生交互脚本：主题、搜索、抽屉、设置、目录与文章操作
  styles/           # 全局主题样式与深色模式变量
scripts/
  new-post.mjs      # 生成新文章草稿
  check-dist.mjs    # 构建产物质量检查
public/
  icons/            # PWA 与 apple-touch PNG 图标
  manifest.webmanifest
  robots.txt
  _headers          # Cloudflare Pages 安全与缓存响应头
  img/
    covers/         # 文章封面 SVG
    banner.svg      # 无字横幅 SVG
    cover-default.svg
  favicon.svg
```

## 仍待正式域名或资料确认的事项

正式域名确认后再补 canonical、绝对 Open Graph URL、sitemap、RSS、JSON-LD 和统计；评论、社交账号、真实头像、友链、Bangumi、音乐和 Newsletter 需要账号或个人资料后再接入。当前不猜测 Pages 地址，也不编造这些入口。
