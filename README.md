# 次元手记 · Hexo 博客

动漫风格个人博客，Hexo + Butterfly 主题（粉色配色）。

## 本地预览

```bash
cd ~/workspace/hexo-anime-blog
npx hexo server
```

打开 http://localhost:4000/ 即可查看。

## 写新文章

```bash
npx hexo new post "文章标题"
```

然后编辑 `source/_posts/文章标题.md`，写完后重新生成：

```bash
npx hexo generate
```

## 改标题 / 副标题 / 作者

编辑 `_config.yml` 里的 `title`、`subtitle`、`author` 三行，改完重新生成即可。

## 重新生成静态站

```bash
npx hexo clean && npx hexo generate
```

生成的静态文件在 `public/` 目录。

## 部署到 Cloudflare Pages

两种方式，二选一，部署的都是 `public/` 里的静态文件。

**方式一：网页上直接传（不用命令行）**

1. 打开 Cloudflare 仪表盘 → Workers & Pages → Create → Pages → Upload assets
2. 项目名填 `ciciyuan`（部署后地址是 `https://ciciyuan.pages.dev`，名字被占了就换一个）
3. 把 `public/` 文件夹整个拖进去，点 Deploy
4. 以后更新文章：本地跑 `npx hexo generate` 重新生成，再回到这个项目的 Deployments 里拖新版 `public/` 上传即可

**方式二：命令行（Wrangler 已装在本项目里）**

```bash
cd ~/workspace/hexo-anime-blog
npx wrangler login
npx wrangler pages deploy public/ --project-name ciciyuan
```

以后更新：`npx hexo generate` 后再跑一遍上面那条 deploy 命令。

## GitHub + Cloudflare Pages（自动部署）

代码已是 Git 仓库（main 分支，已提交），推到 GitHub 后接 Cloudflare Pages，之后每次 push 自动重新部署。

**Cloudflare Pages 连接设置：**

- 构建命令：`npm run build`
- 输出目录：`public`
- Node 版本：24（项目里已有 `.nvmrc`）
- 根目录：仓库根目录

**部署公钥（加到 GitHub 仓库的 Settings → Deploy keys，勾选 Allow write access）：**

```
ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAICFaVqS1A912R0T1lt3A8It0bP0rQTycwOUuanwAYHNy hatch
```

## 说明

- 主题：hexo-theme-butterfly 5.7.3（npm 安装），粉色主题色 `#FF8FB3`，横幅图与默认封面为本地 SVG（`source/img/banner.svg` / `source/img/cover-default.svg`）。
- 部署目标：Cloudflare Pages（用户自己部署）。
