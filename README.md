# 次元手记 · Astro 博客

动漫风格个人博客，基于 Astro 静态生成，粉色主题色 `#FF8FB3`。记录番剧与生活：追番手记、播客手记和生活碎片。

## 本地开发

环境：Node.js 24（仓库根目录的 `.nvmrc` 已指定）。

```bash
npm install
npm run dev
```

打开终端输出的本地地址即可预览（Astro 默认通常是 <http://localhost:4321/>）。

## 写新文章

在 `src/content/posts/` 新建一个 Markdown 文件，文件名会成为文章 URL。例如新建 `src/content/posts/my-new-post.md`，文章地址就是 `/posts/my-new-post/`。

frontmatter 示例：

```md
---
title: 文章标题
date: 2026-12-08 12:00:00
description: 一句话摘要（可选）
tags:
  - 追番
categories:
  - 追番手记
---

正文从这里开始。
```

关于页内容在 `src/content/pages/about.md`。横幅与默认封面是本地 SVG，位于 `public/img/banner.svg` 和 `public/img/cover-default.svg`，不依赖外部图片。

## 构建与预览

```bash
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
  layouts/          # 页面布局
  components/       # 文章卡片等组件
  pages/            # 首页、文章、归档、标签、关于、404
  styles/           # 全局样式
public/
  img/              # 横幅与默认封面 SVG
  favicon.svg
```
