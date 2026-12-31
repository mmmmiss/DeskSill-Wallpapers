import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const CATALOG_PATH = path.join(ROOT, 'catalog.json');
const README_PATH = path.join(ROOT, 'README.md');
const CHECK_ONLY = process.argv.includes('--check');

const CATEGORY_EMOJI = {
  anime: '🌸',
  nature: '🏔️',
  cozy: '☕',
  city: '🌃',
  minimal: '🎨',
  'classic-study': '🪟',
  scifi: '🌌',
  guofeng: '🖌️',
  fantasy: '🔮',
  architecture: '🏛️',
  retro: '🎞️',
  macro: '🪼',
};

function sha256File(filePath) {
  const hash = crypto.createHash('sha256');
  hash.update(fs.readFileSync(filePath));
  return hash.digest('hex');
}

function readJpegSize(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) {
    throw new Error(`Not a JPEG file: ${filePath}`);
  }
  let offset = 2;
  while (offset + 9 < buf.length) {
    if (buf[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = buf[offset + 1];
    if (marker === 0xff) {
      offset += 1;
      continue;
    }
    if (
      marker === 0xc0 ||
      marker === 0xc1 ||
      marker === 0xc2 ||
      marker === 0xc3 ||
      marker === 0xc5 ||
      marker === 0xc6 ||
      marker === 0xc7 ||
      marker === 0xc9 ||
      marker === 0xca ||
      marker === 0xcb ||
      marker === 0xcd ||
      marker === 0xce ||
      marker === 0xcf
    ) {
      const height = buf.readUInt16BE(offset + 5);
      const width = buf.readUInt16BE(offset + 7);
      return { width, height };
    }
    const segmentLen = buf.readUInt16BE(offset + 2);
    offset += 2 + segmentLen;
  }
  throw new Error(`Could not determine JPEG dimensions: ${filePath}`);
}

function renderCardCell(item) {
  return [
    '    <td width="50%" align="center">',
    `      <a href="${item.rawUrl}"><img src="${item.thumbnail}" alt="${item.title} 4K 原图" width="100%" /></a>`,
    `      <br /><b>${item.title}</b>（<code>${item.width}×${item.height}</code> · ${item.sizeMB.toFixed(2)} MB）`,
    '      <br />',
    `      <a href="${item.rawUrl}">⬇️ 4K 原图直链</a> ·`,
    `      <a href="${item.mirrorUrl}">🚀 国内加速原图</a>`,
    '    </td>',
  ].join('\n');
}

function renderCategorySection(cat, items) {
  const emoji = CATEGORY_EMOJI[cat.id] || '🖼️';
  const rows = [];
  for (let i = 0; i < items.length; i += 2) {
    const left = renderCardCell(items[i]);
    const right = items[i + 1]
      ? renderCardCell(items[i + 1])
      : '    <td width="50%"></td>';
    rows.push(`  <tr>\n${left}\n${right}\n  </tr>`);
  }
  return [
    `<a id="cat-${cat.id}"></a>`,
    `## ${emoji} ${cat.name}（${items.length} 张）`,
    '',
    `${cat.desc}`,
    '',
    '<table>',
    ...rows,
    '</table>',
  ].join('\n');
}

function buildReadme(catalog) {
  const totalCount = catalog.wallpapers.length;
  const approxZipMB = Math.round(catalog.wallpapers.reduce((s, w) => s + w.sizeBytes, 0) / (1024 * 1024));
  const navLinks = catalog.categories
    .map((c) => `**[${CATEGORY_EMOJI[c.id] || '🖼️'} ${c.name.split(' · ')[0]}](#cat-${c.id})**`)
    .join(' · ');

  const sections = catalog.categories.map((cat) => {
    const items = catalog.wallpapers.filter((w) => w.category === cat.id);
    return renderCategorySection(cat, items);
  });

  return `<div align="center">

# 🖼️ DeskSill 官方 4K 原图壁纸库

**100% 原创无水印 · 真 \`3840×2160\` 4K 超分精修 · MIT 开源免费自取 · 全套附国内免梯加速直链**

[![Wallpapers](https://img.shields.io/badge/4K%20原图数量-${totalCount}%20张-0284c7?style=flat-square)](#cat-anime)
[![Resolution](https://img.shields.io/badge/分辨率-3840×2160%20(16%3A9)-10b981?style=flat-square)](#cat-anime)
[![Validate](https://github.com/mmmmiss/DeskSill-Wallpapers/actions/workflows/validate.yml/badge.svg)](https://github.com/mmmmiss/DeskSill-Wallpapers/actions/workflows/validate.yml)
[![License](https://img.shields.io/badge/开源协议-MIT%20免费自取-6366f1?style=flat-square)](LICENSE)

**[📦 一键打包下载全部 ${totalCount} 张 4K 原图（国内加速 ZIP）](https://gh-proxy.org/https://github.com/mmmmiss/DeskSill-Wallpapers/archive/refs/heads/main.zip)** · **[⬅️ 返回 DeskSill 主仓库](https://github.com/mmmmiss/DeskSill)** · **[🧩 官方插件库](https://github.com/mmmmiss/DeskSill-Plugins)** · **[📥 下载与导入教程](#-怎么保存与导入-desksill)** · **[🤝 投稿壁纸](CONTRIBUTING.md)**

${navLinks}

</div>

---

> 💡 **下载说明**：
> - **整套一键下载（最省事）**：直接点击 **[📦 一键打包下载全部 ${totalCount} 张 4K 原图（国内加速 ZIP · 约 ${approxZipMB} MB）](https://gh-proxy.org/https://github.com/mmmmiss/DeskSill-Wallpapers/archive/refs/heads/main.zip)**（或 [GitHub 官方 ZIP](https://github.com/mmmmiss/DeskSill-Wallpapers/archive/refs/heads/main.zip)），点击后浏览器会直接触发下载，解压后在 \`wallpapers/\` 目录里即可拿到全部 4K 原图。
> - **单张自取**：画廊展示的是轻量缩略图以保证秒开，点击每张图下方的 **「🚀 国内加速原图」**（或 **「⬇️ 4K 原图直链」**）打开完整 \`3840×2160\` 原图后，**右键「图片另存为」**（或按 \`Ctrl+S\`）即可保存。
> - 全部壁纸均经 **AI 原创生成 + Real-ESRGAN 4× GPU 超分 + Lanczos 精修**，零水印、零文字乱码，可直接设为 Windows / macOS 桌面壁纸，或一键导入 **[DeskSill 沉浸自习室](https://github.com/mmmmiss/DeskSill)** 使用。

---

${sections.join('\n\n---\n\n')}

---

## 📥 怎么保存与导入 DeskSill？

### 1. 保存 4K 原图作为电脑桌面壁纸
- **一键打包全套（推荐）**：点击 **[📦 国内加速 ZIP 直下](https://gh-proxy.org/https://github.com/mmmmiss/DeskSill-Wallpapers/archive/refs/heads/main.zip)**，直接弹出浏览器下载框，一次性下载全部 ${totalCount} 张真 4K 原图。
- **单张保存**：点击壁纸下方的 **「🚀 国内加速原图」**（基于 \`gh-proxy.org\` 节点）或 **「⬇️ 4K 原图直链」**，浏览器打开原图后 **右键「图片另存为」**（或 \`Ctrl+S\`）即可保存原尺寸文件。

### 2. 导入到 DeskSill 专注自习室
1. 打开 **[DeskSill](https://github.com/mmmmiss/DeskSill/releases/latest)** → 进入 **番茄钟专注** → 点击 **切换专注场景**。
2. 点击 **「导入自定义壁纸」**，选中刚刚保存的 4K \`.jpg\` 原图即可立刻设为沉浸全屏自习室背景，还可以自由叠加 7 首精选纯音乐与 6 款自然白噪音。

> 📌 如果你也在找 DeskSill 里的 **4 款实景自然 4K 动态视频壁纸（MP4）**，可以直接前往主仓库的 **[resources/media/wallpapers/](https://github.com/mmmmiss/DeskSill/tree/main/resources/media/wallpapers)** 自取。

---

## 🗂️ 仓库结构与校验

\`\`\`text
DeskSill-Wallpapers/
├── wallpapers/          # 真 3840×2160 原图（按风格主题分目录）
│   ├── anime/           # 治愈二次元 · 日系清新
│   ├── nature/          # 绝美自然风景
│   ├── cozy/            # 温馨室内 · 沉浸空间
│   ├── city/            # 赛博 · 都市夜景
│   ├── minimal/         # 极简护眼 · 高级质感
│   ├── classic-study/   # DeskSill 经典书房系列
│   ├── scifi/           # 宇宙科幻 · 星际深空
│   ├── guofeng/         # 国风美学 · 新中式
│   ├── fantasy/         # 奇幻秘境 · 史诗幻想
│   ├── architecture/    # 建筑光影 · 空间几何
│   ├── retro/           # 复古胶片 · 落日黄昏
│   └── macro/           # 深海微距 · 治愈自然
├── thumbs/              # 640×360 画廊轻量预览缩略图
├── catalog.json         # 机器可读索引（含分辨率、体积、SHA256 与加速直链）
└── scripts/
    └── generate-readme.mjs
\`\`\`

---

<div align="center">
  <sub>基于 <a href="LICENSE">MIT 协议</a>开源 · 与 <a href="https://github.com/mmmmiss/DeskSill">DeskSill</a> 主仓库完全解耦 · 持续更新中，欢迎 ⭐ Star 收藏</sub>
</div>
`;
}

function main() {
  const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf-8'));
  const errors = [];

  if (!Array.isArray(catalog.wallpapers) || catalog.wallpapers.length === 0) {
    errors.push('catalog.json has no wallpapers');
  }

  for (const w of catalog.wallpapers) {
    const wpPath = path.join(ROOT, w.path);
    const thPath = path.join(ROOT, w.thumbnail);
    if (!fs.existsSync(wpPath)) {
      errors.push(`Missing wallpaper file: ${w.path}`);
      continue;
    }
    if (!fs.existsSync(thPath)) {
      errors.push(`Missing thumbnail file: ${w.thumbnail}`);
    }
    const { width, height } = readJpegSize(wpPath);
    if (width !== 3840 || height !== 2160) {
      errors.push(`Wallpaper ${w.id} is ${width}x${height}, expected 3840x2160`);
    }
    const actualSha = sha256File(wpPath);
    if (actualSha !== w.sha256) {
      errors.push(`SHA256 mismatch for ${w.id}: expected ${w.sha256}, got ${actualSha}`);
    }
    const stat = fs.statSync(wpPath);
    if (stat.size !== w.sizeBytes) {
      errors.push(`Size mismatch for ${w.id}: expected ${w.sizeBytes}, got ${stat.size}`);
    }
  }

  if (errors.length > 0) {
    console.error('Validation failed:\n' + errors.map((e) => `  - ${e}`).join('\n'));
    process.exit(1);
  }

  const nextReadme = buildReadme(catalog);
  if (CHECK_ONLY) {
    const current = fs.existsSync(README_PATH) ? fs.readFileSync(README_PATH, 'utf-8') : '';
    if (current.replace(/\r\n/g, '\n') !== nextReadme.replace(/\r\n/g, '\n')) {
      console.error('README.md is out of sync with catalog.json. Run: node scripts/generate-readme.mjs');
      process.exit(1);
    }
    console.log(`OK: Verified ${catalog.wallpapers.length} 4K wallpapers (3840x2160, SHA256, thumbnails, README sync).`);
  } else {
    fs.writeFileSync(README_PATH, nextReadme, 'utf-8');
    console.log(`Generated README.md and verified ${catalog.wallpapers.length} 4K wallpapers.`);
  }
}

main();
