# maynor.wiki

> 你好，我是 Maynor。一个人加 AI，就是一支团队。

这是我的个人主页 **[maynor.wiki](https://maynor.wiki)** 的源码。

我是 00 后 AI 出海独立开发者、极客智工场创始人，《OpenClaw 超级个体实操手册》作者，公众号【MaynorAI】主理人。2026 年做了 100+ 个 AI 出海网站，也把踩过的坑写成中文教程分享出来。

## 页面内容

- 首屏一句话 + 关键数字
- 我是谁 / Now（现在在做什么）
- 历程（2019 至今）和「说过的话」
- 作品：[TryAllAPI](https://tryallapi.com/)、[findaifor.me](https://findaifor.me/) 和 GitHub 开源教程
- 著作：《OpenClaw 超级个体实操手册》（[京东购买](https://item.jd.com/14669463.html)）
- 合作：我愿意卖什么 / 我愿意买什么 / 联系方式
- 分享：中英文页均可一键分享到 X、微博、微信（二维码）、LinkedIn、Telegram、Facebook，或复制链接、调用系统分享
- [`llms.txt`](https://maynor.wiki/llms.txt)：给 AI 读的纯文本自我介绍
- 英文版：[maynor.wiki/en/](https://maynor.wiki/en/)，内容与中文页对应，导航右上角可切换 中 / EN
- [`/en/llms.txt`](https://maynor.wiki/en/llms.txt)：英文纯文本自我介绍
- Now 部分有 2027 年目标：从月入 $2,000 做到月入 $10,000

## 技术说明

- 单个自包含的 `public/index.html`：内联 CSS 和 JS，不依赖任何外部 CDN、字体或图片
- 深色亮金 / 浅色金双主题，右上角可切换，适配手机
- 部署在 Cloudflare Workers（静态资源 + `src/index.js`），配置见 `wrangler.jsonc`
- `www.maynor.wiki` 由 Worker 301 跳转到 `https://maynor.wiki`，路径和查询参数保持不变
- 响应头（UTF-8 字符集、缓存策略）见 `public/_headers`

```bash
npx wrangler dev      # 本地预览
```

## 自动更新数字

- `.github/workflows/update-stats.yml` 每天 UTC 01:00（北京时间 09:00）运行，也可在 Actions 页面手动触发
- `scripts/update-stats.mjs` 读取 3 个 GitHub 仓库的 Star（awesome-openclaw-tutorial、gpt-codex、awesome-claudcode-tutorial）、X 粉丝（@MaynorAI1）和 B 站粉丝，更新中文页 `public/index.html`、`public/llms.txt` 和英文页 `public/en/index.html`、`public/en/llms.txt` 中的数字和截至日期
- 某个来源获取失败或返回异常值时，保留原来的数字，不会写入 0
- 有变化时以 github-actions 机器人提交到 `main`，提交信息为 `chore: 自动更新数字`，并随即自动部署

## 自动部署

- 推送到 `main`（包括合并 PR）会触发 `.github/workflows/deploy.yml`，自动部署到 maynor.wiki
- **请勿手动上传部署**：不要在 Cloudflare 控制台手动上传文件，也不要在本地直接 `wrangler deploy`，以免覆盖线上版本
- 所有改动走 PR，合并到 `main` 后自动上线

## 协作

所有修改请新建分支并提 PR，合并到 `main` 后自动上线。改内容时请同步更新 `public/llms.txt`、英文页 `public/en/index.html` 和 `public/en/llms.txt`。

## 联系

- 邮箱：contact@maynor.wiki（欢迎约个 Coffee Chat ☕）
- X：[@MaynorAI1](https://x.com/MaynorAI1)
- GitHub：[xianyu110](https://github.com/xianyu110)
- B 站：[space.bilibili.com/399102586](https://space.bilibili.com/399102586)
- 博客：[maynor1024.live](https://www.maynor1024.live/)
