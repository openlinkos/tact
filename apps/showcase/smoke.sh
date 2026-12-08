#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${1:?Usage: smoke.sh <base-url>}"
BASE_URL="${BASE_URL%/}"

check_status() {
  local path="$1"
  local expected="$2"
  local code
  code="$(curl -sS -o /dev/null -w '%{http_code}' "${BASE_URL}${path}")"
  if [ "$code" != "$expected" ]; then
    echo "FAIL: ${path} returned ${code}, expected ${expected}" >&2
    exit 1
  fi
  echo "OK ${code} ${path}"
}

for route in "/" "/registry" "/patterns" "/workbench" "/methodology" "/benchmark" "/favicon.svg" "/theme-init.js"; do
  check_status "$route" 200
done

# Verify Strict CSP on /
csp="$(curl -sSI "${BASE_URL}/" | tr -d '\r' | grep -i '^content-security-policy:' || true)"
if ! printf '%s' "$csp" | grep -q "style-src 'self'"; then
  echo "FAIL: missing strict style-src 'self' CSP on /: ${csp}" >&2
  exit 1
fi
if printf '%s' "$csp" | grep -q "unsafe-inline"; then
  echo "FAIL: unexpected unsafe-inline in CSP on /: ${csp}" >&2
  exit 1
fi
echo "OK Strict CSP on /"

# Verify registry JSON manifests and CORS header
cors="$(curl -sSI "${BASE_URL}/r/registry.json" | tr -d '\r' | grep -i '^access-control-allow-origin:' || true)"
if ! printf '%s' "$cors" | grep -q '\*'; then
  echo "FAIL: missing Access-Control-Allow-Origin: * on /r/registry.json: ${cors}" >&2
  exit 1
fi

count="$(curl -sSf "${BASE_URL}/r/registry.json" | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); if (!Array.isArray(d.items) || d.items.length < 62) process.exit(1); console.log(d.items.length);")"
echo "OK /r/registry.json (${count} items, CORS *)"

for item in "openlinkos-style" "thinking-orb" "slider" "spring-curve" "popover" "tabs"; do
  check_status "/r/${item}.json" 200
done

echo "All Tact site smoke checks passed for ${BASE_URL}"
