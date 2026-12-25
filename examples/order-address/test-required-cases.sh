#!/bin/sh
# Prove that a reduced or changed oracle cannot earn a green OneScript report.
set -eu
source_dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
fixture=$(mktemp -d)
trap 'rm -rf "$fixture"' EXIT HUP INT TERM
cp "$source_dir/test.os" "$source_dir/common-module.bsl" "$fixture/"
failures=0
reject() {
  jq "$1" "$source_dir/cases.json" > "$fixture/cases.json"
  if oscript "$fixture/test.os"; then
    echo "FAIL: accepted $2"
    failures=$((failures + 1))
  else
    echo "PASS: refused $2"
  fi
}
reject 'del(.cases[1])' 'missing mandatory posting case'
reject '.cases[1] = .cases[2]' 'duplicate draft instead of empty posting'
# New scenarios remain supported, including the lesson that extends the table.
jq '.cases += [{address:"Заполнен",action:"Записать черновик",outcome:"Сохраняет черновик без предупреждения",warns:false}]' \
  "$source_dir/cases.json" > "$fixture/cases.json"
oscript "$fixture/test.os"
[ "$failures" -eq 0 ] || exit 1
echo 'PASS: mandatory case controls'
