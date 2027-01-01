#!/usr/bin/env node
// Update public numbers in public/index.html and public/llms.txt.
// Only writes a value when the source returns a sane positive integer; otherwise keeps the old value.
import { readFile, writeFile } from "node:fs/promises";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

function sane(value) {
  const n = typeof value === "string" && /^\d+$/.test(value.trim()) ? Number(value.trim()) : value;
  return Number.isInteger(n) && n > 0 && n < 1_000_000_000 ? n : null;
}

async function getJson(url, headers = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  try {
    const res = await fetch(url, { headers: { Accept: "application/json", ...headers }, signal: ctrl.signal });
    if (!res.ok) throw new Error("HTTP " + res.status);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function githubStars(repo) {
  const headers = { "User-Agent": "maynor-wiki-stats", Accept: "application/vnd.github+json" };
  if (process.env.GITHUB_TOKEN) headers.Authorization = "Bearer " + process.env.GITHUB_TOKEN;
  const data = await getJson("https://api.github.com/repos/xianyu110/" + repo, headers);
  return sane(data.stargazers_count);
}

async function bilibiliFollowers() {
  const data = await getJson("https://api.bilibili.com/x/relation/stat?vmid=399102586", {
    "User-Agent": UA,
    Referer: "https://space.bilibili.com/399102586",
  });
  if (data.code !== 0) throw new Error("bilibili code " + data.code);
  return sane(data.data && data.data.follower);
}

async function xFollowers() {
  const data = await getJson("https://api.fxtwitter.com/MaynorAI1", { "User-Agent": "maynor-wiki-stats" });
  return sane(data.user && data.user.followers);
}

const sources = [
  { key: "github-stars", name: "GitHub Star", get: () => githubStars("awesome-openclaw-tutorial") },
  { key: "codex-stars", name: "Codex 教程 Star", get: () => githubStars("gpt-codex"), listOnly: true },
  { key: "claude-stars", name: "Claude Code 教程 Star", get: () => githubStars("awesome-claudcode-tutorial"), listOnly: true },
  { key: "x-followers", name: "X 粉丝", get: xFollowers },
  { key: "bilibili-followers", name: "B 站粉丝", get: bilibiliFollowers },
];

const fmt = (n) => n.toLocaleString("en-US");

function today() {
  // Site dates use China time.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function currentValue(html, key) {
  const re = new RegExp('<span[^>]*data-stat="' + key + '"[^>]*data-count="(\\d+)"');
  const m = html.match(re);
  if (!m) throw new Error("missing data-stat marker for " + key);
  return Number(m[1]);
}

function replaceStat(html, key, value) {
  const shown = fmt(value);
  html = html.replace(
    new RegExp('(<span[^>]*data-stat="' + key + '"[^>]*data-count=")\\d+("[^>]*>)[\\d,]+(</span>)', "g"),
    (_, a, b, c) => a + value + b + shown + c,
  );
  html = html.replace(
    new RegExp('(<span data-stat="' + key + '">)[\\d,]+(</span>)', "g"),
    (_, a, b) => a + shown + b,
  );
  html = html.replace(
    new RegExp('(<div class="v" aria-label=")[\\d,]+(" data-stat-label="' + key + '")', "g"),
    (_, a, b) => a + shown + b,
  );
  return html;
}

function updateLlms(text, values, lang) {
  const lines = lang === "en" ? {
    "github-stars": /^(- GitHub project awesome-openclaw-tutorial \(Chinese OpenClaw tutorial\): )[\d,]+( stars)$/m,
    "x-followers": /^(- X account @MaynorAI1: )[\d,]+( followers)$/m,
    "bilibili-followers": /^(- Bilibili account MaynorAI \(space\.bilibili\.com\/399102586\): )[\d,]+( followers)$/m,
  } : {
    "github-stars": /^(- GitHub 开源项目 awesome-openclaw-tutorial（OpenClaw 中文教程）：)[\d,]+( Star)$/m,
    "x-followers": /^(- X 账号 @MaynorAI1：)[\d,]+( 粉丝)$/m,
    "bilibili-followers": /^(- B 站账号 MaynorAI（space\.bilibili\.com\/399102586）：)[\d,]+( 粉丝)$/m,
  };
  for (const [key, re] of Object.entries(lines)) {
    if (!re.test(text)) throw new Error("llms line missing for " + key + " (" + lang + ")");
    if (values[key]) text = text.replace(re, (_, a, b) => a + fmt(values[key]) + b);
  }
  const extra = lang === "en" ? {
    "github-stars": /^(- OpenClaw tutorial in Chinese \()[\d,]+( stars\))/m,
    "codex-stars": /^(- Codex tutorial site \()[\d,]+( stars\))/m,
    "claude-stars": /^(- Claude Code tutorial in Chinese \()[\d,]+( stars\))/m,
  } : {
    "github-stars": /^(- OpenClaw 中文教程（)[\d,]+( Star）：)/m,
    "codex-stars": /^(- Codex 教程站（)[\d,]+( Star）：)/m,
    "claude-stars": /^(- Claude Code 中文教程（)[\d,]+( Star）：)/m,
  };
  for (const [key, re] of Object.entries(extra)) {
    if (!re.test(text)) throw new Error("llms star line missing for " + key + " (" + lang + ")");
    if (values[key]) text = text.replace(re, (_, a, b) => a + fmt(values[key]) + b);
  }
  return text;
}

const pages = [
  {
    lang: "zh",
    htmlPath: new URL("../public/index.html", import.meta.url),
    llmsPath: new URL("../public/llms.txt", import.meta.url),
  },
  {
    lang: "en",
    htmlPath: new URL("../public/en/index.html", import.meta.url),
    llmsPath: new URL("../public/en/llms.txt", import.meta.url),
  },
];

for (const page of pages) {
  page.html = await readFile(page.htmlPath, "utf8");
  page.llms = await readFile(page.llmsPath, "utf8");
  for (const src of sources) currentValue(page.html, src.key);
  updateLlms(page.llms, {}, page.lang);
}

const zh = pages[0];
const next = {};
const changed = [];
for (const src of sources) {
  const old = currentValue(zh.html, src.key);
  let got = null;
  let failed = false;
  try {
    got = await src.get();
  } catch (err) {
    failed = true;
    console.log(src.name + ": 获取失败（" + err.message + "），保留 " + fmt(old));
  }
  if (got == null) {
    if (!failed) console.log(src.name + ": 返回值无效，保留 " + fmt(old));
    continue;
  }
  console.log(src.name + ": " + fmt(old) + " -> " + fmt(got));
  if (got !== old) {
    next[src.key] = got;
    changed.push(src.key);
  }
}

if (changed.length) {
  const iso = today();
  const [y, m, d] = iso.split("-").map(Number);
  const cn = y + " 年 " + m + " 月 " + d + " 日";
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const en = months[m - 1] + " " + d + ", " + y;
  for (const page of pages) {
    let html = page.html;
    let llms = page.llms;
    for (const key of changed) html = replaceStat(html, key, next[key]);
    llms = updateLlms(llms, next, page.lang);
    if (page.lang === "en") {
      html = html.replace(/(<time data-stat-date="en">)[^<]*(<\/time>)/g, "$1" + en + "$2");
      html = html.replace(/(<span data-stat-date="en">)[^<]*(<\/span>)/g, "$1" + en + "$2");
      llms = llms.replace(/(## Key numbers \(as of )[^)]+(\))/, "$1" + en + "$2");
    } else {
      html = html.replace(/(<time data-stat-date="iso">)[^<]*(<\/time>)/g, "$1" + iso + "$2");
      html = html.replace(/(<span data-stat-date="cn">)[^<]*(<\/span>)/g, "$1" + cn + "$2");
      llms = llms.replace(/(## 关键数字（截至 )[\d-]+(）)/, "$1" + iso + "$2");
    }
    for (const src of sources) {
      const v = currentValue(html, src.key);
      if (!sane(v)) throw new Error("refusing to write invalid value for " + src.key);
    }
    page.html = html;
    page.llms = llms;
  }
  for (const page of pages) {
    await writeFile(page.htmlPath, page.html);
    await writeFile(page.llmsPath, page.llms);
  }
  console.log("updated: " + changed.join(", ") + " date " + iso);
} else {
  console.log("no changes");
}
