# 次元手记 · Astro 博客

动漫风格个人博客，基于 Astro 静态生成。记录番剧与生活：追番手记、播客手记和生活碎片。

当前主题是受 Shoka / Bear 式笔记阅读体验与 astro-koharu 设计理念启发的原创 Astro 主题，不是 Koharu 主题本身：粉蓝配色、左侧书架式侧边栏、作者卡、分类精选、置顶手记、丝线目录与阅读进度、浅色/夜樱深色模式、全站搜索、移动端抽屉和阅读设置。品牌粉为 `#FF8FB3`，第二强调色为天空蓝；所有代码、封面与装饰均为原创本地实现，不依赖外部图片或第三方主题代码。

## 本地开发

环境：Node.js 24（仓库根目录的 `.nvmrc` 已指定）。

```bash
npm install
npm run dev
```

打开终端输出的本地地址即可预览（Astro 默认通常是 <http://localhost:4321/>）。

## 主题功能

- **粉蓝主题与深色模式**：樱花粉搭配天空蓝；默认跟随系统 `prefers-color-scheme`，右上角按钮以圆形扩散过渡切换夜樱深色，设置会保存在浏览器 `localStorage`。
- **全站搜索**：点击搜索按钮或按 `Ctrl/Command + K` 打开，支持方向键选择、Enter 打开、Esc 关闭；索引由静态 `/search.json` 提供，只包含已发布文章。
- **侧边栏与移动抽屉**：桌面端显示 C Ji 作者卡、公告、随机手记、统计、分类书架、标签云和最近手记；移动端通过左上角菜单打开抽屉，可用遮罩、关闭按钮或 Esc 关闭。
- **阅读设置**：右上角设置按钮可调整主题（跟随系统/浅色/深色）、动效（完整/减少/关闭）和正文字号（标准/大字号），选择会保存在当前浏览器。
- **首页**：樱花飘落 Hero、置顶手记、精选分类卡和最新文章列表。精选分类自动取现有分类，展示篇数与该分类最新文章。
- **文章页**：封面、作者与阅读时长、丝线目录、阅读进度、标题锚点复制、代码复制、图片 lightbox、复制/分享链接、下载 Markdown、打印、较旧/较新导航和相关文章。Markdown 下载地址为 `/posts/文章文件名.md`，草稿不会生成。
- **归档**：时间线之外还有最近 26 周写作活动热力图，按 Asia/Shanghai 日期统计已发布文章。
- **动效**：浮动胶囊页眉、导航指示条与花瓣迸发、樱花飘落和卡片上浮均为轻量原生实现；尊重 `prefers-reduced-motion`，也可在设置中减少或关闭。

改主题色时，优先修改 `src/styles/global.css` 顶部的 CSS 变量。`--pink` 是品牌装饰粉，`--sky` / `--sky-strong` 是第二强调色；`--link`、`--link-strong`、`--active-gradient` 等可点击颜色需要同时检查浅色和深色模式对比度。

## 写新文章

在 `src/content/posts/` 新建一个 Markdown 文件，文件名会成为文章 URL。例如新建 `src/content/posts/my-new-post.md`，文章地址就是 `/posts/my-new-post/`。

frontmatter 示例：

```md
---
title: 文章标题
date: 2026-12-08T12:00:00+08:00
updated: 2026-12-09T12:00:00+08:00
description: 一句话摘要（可选，建议填写）
cover: /img/covers/my-cover.svg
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
- `cover`：可选封面图片路径，建议把本地封面放在 `public/img/covers/`，例如 `/img/covers/my-cover.svg`；不填时使用默认樱花封面。换封面只需替换文件或改这里的路径。
- `draft`：默认 `false`；设为 `true` 时不会生成文章页，也不会出现在首页、侧边栏、归档、标签、分类、搜索索引和 Markdown 下载端点中。
- `sticky`：默认 `false`；设为 `true` 时文章会进入首页「置顶手记」区，并从最新文章列表中移出，避免重复展示。
- 未来日期不会被自动隐藏：只要在下一次构建时文章不是草稿，就会直接发布。未写完的文章请用 `draft: true`，不要只靠改未来日期。
- `tags` / `categories` 中重复的值会自动去重。

关于页内容在 `src/content/pages/about.md`。横幅与默认封面是无字本地 SVG，位于 `public/img/banner.svg` 和 `public/img/cover-default.svg`；文章封面位于 `public/img/covers/`。

## 构建与预览

```bash
npm run check
npm run build
npm run preview
```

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
  pages/            # 首页、文章、归档、分类、标签、关于、404、search.json、Markdown 端点
  scripts/          # 原生交互脚本：主题、搜索、抽屉、设置、目录与文章操作
  styles/           # 全局主题样式与深色模式变量
public/
  img/
    covers/         # 文章封面 SVG
    banner.svg      # 无字横幅 SVG
    cover-default.svg
  favicon.svg
```
