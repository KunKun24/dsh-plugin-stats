#!/usr/bin/env bash
# Daily stats refresh: collect -> commit -> push (no-op when nothing changed).
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$DIR"
export GITHUB_TOKEN="${GITHUB_TOKEN:-$(cat /root/.dsh/github-token)}"
node collect.mjs
if [[ -n "$(git status --porcelain)" ]]; then
  git add -A
  git -c user.name='KunKun24' -c user.email='KunKun24@users.noreply.github.com' \
      commit -q -m "chore: daily stats $(date -u +%Y-%m-%d)"
  git push -q "https://x-access-token:${GITHUB_TOKEN}@github.com/KunKun24/dsh-plugin-stats.git" HEAD:main
  echo "pushed $(date -u +%FT%TZ)"
else
  echo "no changes $(date -u +%FT%TZ)"
fi
