# dsh-plugin-stats

KunKun24 DSH 插件的下载量统计（每日自动更新），同时作为 README 徽章的数据源。

![total](https://img.shields.io/endpoint?url=https://raw.githubusercontent.com/KunKun24/dsh-plugin-stats/main/badges/_total.json)

- 最新快照：见 [SUMMARY.md](SUMMARY.md)
- 历史：`history/YYYY-MM-DD.json`
- 徽章：`badges/<repo>.json`（shields.io endpoint 格式）

用法（任意机器，需要带 `repo` 权限的 token 读 traffic）：

```bash
GITHUB_TOKEN=... node collect.mjs
```
