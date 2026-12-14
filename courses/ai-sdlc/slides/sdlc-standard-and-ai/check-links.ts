#!/bin/sh
# Lists every link URI in deck.pdf and fails if there are none or any points
# to a private repository or a local file. With --http also checks that each
# page answers 200 without login.
set -eu
http=0
[ "${1:-}" = "--http" ] && { http=1; shift; }
pdf="${1:-$(dirname "$0")/deck.pdf}"
uris=$(LC_ALL=C grep -aoE '/URI ?\([^)]*\)' "$pdf" | sed -E 's#^/URI ?\(##; s#\)$##' | sort -u || true)
total=$(printf '%s\n' "$uris" | grep -c . || true)
bad=$(printf '%s\n' "$uris" | grep -cE 'github\.com/apolenkov/(private-notes|private-course)|file:' || true)
fail=0
if [ "$http" -eq 1 ]; then
  for u in $uris; do
    for try in 1 2; do
      c=$(curl -s -o /dev/null -L --max-time 30 -A Mozilla/5.0 -w '%{http_code}' "${u%%#*}") || c="ошибка $?"
      [ "$c" = "200" ] && break
    done
    echo "$c $u"; [ "$c" = "200" ] || fail=$((fail + 1))
  done
else
  echo "$uris"
fi
if [ "$http" -eq 1 ]; then opened="не открылись: $fail"; else opened="доступность не проверялась, запустите с --http"; fi
echo "URI: $total, на закрытые репозитории и файлы: $bad, $opened"
[ "$total" -gt 0 ] && [ "$bad" -eq 0 ] && [ "$fail" -eq 0 ]
