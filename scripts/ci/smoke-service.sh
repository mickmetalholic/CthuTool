#!/usr/bin/env bash
set -euo pipefail

case "$1" in
  api) port=8080; path=/health ;;
  web) port=3000; path=/ ;;
  *) exit 2 ;;
esac
id=$(docker run --rm -d -p "127.0.0.1:39000:$port" "local/$1:test")
trap 'docker stop "$id" >/dev/null' EXIT
base=http://127.0.0.1:39000
body=$(curl -fsS --retry 10 --retry-delay 1 --retry-all-errors "$base$path")
if [[ $1 == api ]]; then
  grep -q '"status":"ok"' <<< "$body"
  curl -fsS "$base/health/ready" | grep -q '"status":"ready"'
else
  grep -q '服务状态' <<< "$body"
  asset=$(grep -oE '/assets/[^" ]+\.css' <<< "$body" | head -1)
  curl -fsS "$base$asset" -o /dev/null
fi
