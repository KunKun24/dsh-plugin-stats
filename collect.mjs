#!/usr/bin/env node
// Daily download / traffic collector for KunKun24 DSH plugins.
// Writes shields.io endpoint badges + a dated snapshot + SUMMARY.md, then exits.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TOKEN = process.env.GITHUB_TOKEN || fs.readFileSync('/root/.dsh/github-token', 'utf8').trim();
const OWNER = 'KunKun24';
const REPOS = [
  'dsh-until-done', 'dsh-global-prompt', 'dsh-enter-newline', 'dsh-fold-delete',
  'dsh-ghost-input', 'dsh-sidebar-editor', 'dsh-forum',
  'tg-bot-security-auditor', 'autonomous-dev-security-auditor-skills',
];
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const BADGES = path.join(ROOT, 'badges');
const HIST = path.join(ROOT, 'history');
fs.mkdirSync(BADGES, { recursive: true });
fs.mkdirSync(HIST, { recursive: true });

async function api(p) {
  const r = await fetch(`https://api.github.com${p}`, {
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'dsh-plugin-stats',
    },
  });
  if (!r.ok) throw new Error(`${p} -> ${r.status}`);
  return r.json();
}

const human = (n) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n));

const out = { generatedAt: new Date().toISOString(), repos: {} };
let totalVer = 0, totalFloat = 0, totalAll = 0;

for (const repo of REPOS) {
  let ver = 0, floating = 0, releases = 0, stars = 0, clones = 0, clonesUnique = 0;
  try {
    for (let page = 1; page <= 3; page++) {
      const rels = await api(`/repos/${OWNER}/${repo}/releases?per_page=100&page=${page}`);
      if (!rels.length) break;
      for (const r of rels) {
        for (const a of r.assets || []) {
          if (!a.name.endsWith('.tgz')) continue;
          if (/-\d+\.\d+\.\d+\.tgz$/.test(a.name)) ver += a.download_count;
          else floating += a.download_count;
        }
      }
      if (rels.length < 100) break;
    }
    const meta = await api(`/repos/${OWNER}/${repo}`);
    stars = meta.stargazers_count || 0;
    try {
      const c = await api(`/repos/${OWNER}/${repo}/traffic/clones`);
      clones = c.count || 0; clonesUnique = c.uniques || 0;
    } catch { /* traffic needs push scope; ignore */ }
  } catch (e) {
    console.error(`[warn] ${repo}: ${e.message}`);
  }
  const all = ver + floating;
  totalVer += ver; totalFloat += floating; totalAll += all;
  out.repos[repo] = { versioned: ver, floating, total: all, stars, clones14d: clones, clonesUnique14d: clonesUnique };
  fs.writeFileSync(path.join(BADGES, `${repo}.json`), JSON.stringify({
    schemaVersion: 1, label: 'downloads', message: human(all), color: 'blue',
  }) + '\n');
  console.log(`${repo.padEnd(38)} ${String(ver).padStart(6)} ${String(floating).padStart(6)} ${String(all).padStart(6)}  ★${stars}`);
}

fs.writeFileSync(path.join(BADGES, '_total.json'), JSON.stringify({
  schemaVersion: 1, label: 'total downloads', message: human(totalAll), color: 'brightgreen',
}) + '\n');

const day = out.generatedAt.slice(0, 10);
out.totals = { versioned: totalVer, floating: totalFloat, total: totalAll };
fs.writeFileSync(path.join(HIST, `${day}.json`), JSON.stringify(out, null, 2) + '\n');

const rows = REPOS.map((r) => {
  const v = out.repos[r] || {};
  return `| [${r}](https://github.com/${OWNER}/${r}) | ${v.versioned ?? 0} | ${v.floating ?? 0} | **${v.total ?? 0}** | ${v.clones14d ?? 0} | ${v.stars ?? 0} |`;
}).join('\n');

fs.writeFileSync(path.join(ROOT, 'SUMMARY.md'), `# DSH 插件下载量

快照：${out.generatedAt}（UTC）

- 版本号资产（历史累计）：**${totalVer}**
- 浮动别名（11-30 起市场自动更新用）：**${totalFloat}**
- 合计：**${totalAll}**

| 仓库 | 版本号资产 | 浮动别名 | 合计 | 14 天克隆 | Star |
|---|---:|---:|---:|---:|---:|
${rows}

> 口径：只统计 Release 里的 \`.tgz\` 资产；\`xxx-x.y.z.tgz\` 与 \`xxx.tgz\` 分开计数，避免重复。
> 由 \`collect.mjs\` 每日生成，徽章数据在 \`badges/<repo>.json\`（shields.io endpoint）。
`);

console.log(`\nTOTAL versioned=${totalVer} floating=${totalFloat} all=${totalAll}`);
