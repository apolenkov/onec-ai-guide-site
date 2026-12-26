#!/bin/sh
# Exercise the real steps.sh entry point on synthetic files, without 1C or Docker.
set -eu
[ "$(id -u)" -ne 0 ] || { echo "Run the synthetic controls as a non-root user" >&2; exit 2; }
source_dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
root=$(mktemp -d)
trap 'rm -rf "$root"' EXIT HUP INT TERM
work=$root/work
platform=$root/platform
mkdir -p "$work/config" "$platform/8.5.4" "$platform/8.5.5"
# Only the fixed container paths change in this copy; its command dispatch and checks stay intact.
sed -e "s|/opt/1cv8t/x86_64|$platform|g" -e "s|^W=/home/onec/work$|W=$work|" \
  -e "s|^PIDF=/tmp/enterprise.pid$|PIDF=$root/pid|" "$source_dir/steps.sh" > "$root/steps.sh"
cat > "$platform/8.5.4/1cv8t" <<'FAKE'
#!/bin/sh
set -eu
base= result= output= operation= argument=
while [ "$#" -gt 0 ]; do
  case "$1" in
    File=*) base=${1#File=\"}; base=${base%\"} ;;
    /F) shift; base=$1 ;;
    /LoadConfigFromFiles|/DumpIB|/RestoreIB|/Execute) operation=$1; shift; argument=$1 ;;
    /LoadExternalDataProcessorOrReportFromFiles) operation=$1; shift; shift; argument=$1 ;;
    /CheckModules|/UpdateDBCfg|CREATEINFOBASE) operation=$1 ;;
    /DumpResult) shift; result=$1 ;;
    /Out) shift; output=$1 ;;
  esac
  shift
done
printf '%s\n' "$operation" >> "$FAKE_CALLS"
case "$operation" in
  CREATEINFOBASE) mkdir -p "$base"; printf 'database\n' > "$base/1Cv8.1CD" ;;
  /LoadConfigFromFiles) printf 'loaded\n' > "$base/1Cv8.1CD" ;;
  /UpdateDBCfg) printf 'updated\n' >> "$base/1Cv8.1CD" ;;
  /DumpIB) cp "$base/1Cv8.1CD" "$argument" ;;
  /RestoreIB) cp "$argument" "$base/1Cv8.1CD" ;;
  /LoadExternalDataProcessorOrReportFromFiles) printf 'synthetic extension\n' > "$argument" ;;
  /Execute)
    printf 'Проведен=Да\n' > "$(dirname "$base")/logs/7-noform-result.txt"
    exit 0 ;;

esac
[ -z "$output" ] || printf 'synthetic output\n' > "$output"
case "${FAKE_RESULT:-ok}" in
  ok) printf '0\r\n' > "$result" ;;
  missing) : ;;
  bad) printf 'error 0\n' > "$result" ;;
  nonzero) printf '101\n' > "$result" ;;
esac
FAKE
chmod +x "$platform/8.5.4/1cv8t"
cp "$platform/8.5.4/1cv8t" "$platform/8.5.5/1cv8t"
# The second binary is intentionally only part of an installation.
touch "$platform/8.5.4/.installed"
export FAKE_CALLS=$root/calls
printf 'source\n' > "$work/config/module.txt"
run() { sh "$root/steps.sh" "$1"; }
reject() {
  if run "$1"; then printf 'FAIL: accepted %s\n' "$2"; failures=$((failures + 1)); else printf 'PASS: refused %s\n' "$2"; fi
}
failures=0
# Missing/bad /DumpResult must not create a successful receipt.
export FAKE_RESULT=missing
reject createinfobase 'missing DumpResult'
export FAKE_RESULT=ok
reject createinfobase 'retry after invalid DumpResult'
reject loadconfig 'load into unconfirmed base'
# The first failed attempt's diagnostics must remain available.
grep -r -q 'Нет корректного нулевого DumpResult' "$work/logs/old" || {
  printf 'FAIL: discarded failed creation diagnostic\n'; failures=$((failures + 1))
}
# Preserve the failed base; start a fresh exercise rather than accepting it.
mv "$work/ib" "$work/ib-failed"
run createinfobase
run createinfobase
export FAKE_RESULT=bad
reject loadconfig 'malformed DumpResult'
export FAKE_RESULT=nonzero
reject loadconfig 'nonzero DumpResult'
export FAKE_RESULT=ok
run createinfobase
run loadconfig
run checkmodules
run updatedbcfg
count=$(wc -l < "$FAKE_CALLS")
run checkmodules || { printf 'FAIL: repeat checkmodules\n'; failures=$((failures + 1)); }
run updatedbcfg || { printf 'FAIL: repeat updatedbcfg\n'; failures=$((failures + 1)); }
[ "$(wc -l < "$FAKE_CALLS")" = "$count" ] || { printf 'FAIL: repeat invoked 1C\n'; failures=$((failures + 1)); }
# Data entered after the update changes the base file, not the checked configuration.
kept() {
  [ "$(cat "$work/logs/$1.rc" 2>/dev/null)" = 0 ] && [ -s "$work/logs/$1.receipt" ] || {
    printf 'FAIL: %s lost its result after %s\n' "$1" "$2"; failures=$((failures + 1))
  }
}
cp "$work/logs/4-checkmodules.receipt" "$root/check-receipt"
cp "$work/logs/5-updatedbcfg.receipt" "$root/update-receipt"
printf 'order\n' >> "$work/ib/1Cv8.1CD"
run checkmodules || { printf 'FAIL: repeat checkmodules after data change\n'; failures=$((failures + 1)); }
kept 4-checkmodules 'data change'
reject updatedbcfg 'update repeat on a changed base'
kept 5-updatedbcfg 'data change'
cmp "$root/check-receipt" "$work/logs/4-checkmodules.receipt" || failures=$((failures + 1))
cmp "$root/update-receipt" "$work/logs/5-updatedbcfg.receipt" || failures=$((failures + 1))
[ "$(wc -l < "$FAKE_CALLS")" = "$count" ] || { printf 'FAIL: repeat after data change invoked 1C\n'; failures=$((failures + 1)); }
run dumpib
run release || { printf 'FAIL: release after data change\n'; failures=$((failures + 1)); }
# Changing the configuration after checks must block release before platform invocation.
printf 'changed\n' >> "$work/config/module.txt"
count=$(wc -l < "$FAKE_CALLS")
reject release 'stale source check'
reject checkmodules 'stale source checkmodules repeat'
reject updatedbcfg 'stale source update repeat'
[ "$(wc -l < "$FAKE_CALLS")" = "$count" ] || { printf 'FAIL: release invoked 1C on stale source\n'; failures=$((failures + 1)); }
kept 4-checkmodules 'stale source'
kept 5-updatedbcfg 'stale source'
run loadconfig
# Without an earlier check of this version, a base changed after the load may hold another configuration.
printf 'replaced\n' > "$work/ib/1Cv8.1CD"
reject checkmodules 'base changed between load and check'
run loadconfig
run checkmodules
printf 'replaced\n' > "$work/ib/1Cv8.1CD"
reject updatedbcfg 'base changed between check and update'
kept 4-checkmodules 'refused update'
run loadconfig
run checkmodules
run dumpib
# A different backup or changed target base is not covered by the old receipt.
printf 'changed backup\n' >> "$work/backup/ib-prod.dt"
reject release 'changed backup'
reject restoreib 'changed backup restore'
run dumpib
printf 'changed base\n' >> "$work/ib-prod/1Cv8.1CD"
reject release 'changed target database'
run dumpib
run release
run restoreib
# A fresh load of identical source still requires a genuine new check/update.
run updatedbcfg
run loadconfig
count=$(wc -l < "$FAKE_CALLS")
run checkmodules
run updatedbcfg
[ "$(wc -l < "$FAKE_CALLS")" -eq "$((count + 2))" ] || {
  printf 'FAIL: new load reused old receipts\n'; failures=$((failures + 1))
}
# A successful noform can use the verified configuration with newly entered data.
# Stub only the screenshot command; the real steps.sh launches the fake platform.
mkdir -p "$root/screen-bin"
cat > "$root/screen-bin/import" <<'FAKE'
#!/bin/sh
exit 0
FAKE
chmod +x "$root/screen-bin/import"
export PATH="$root/screen-bin:$PATH"
run buildext
printf 'order after update\n' >> "$work/ib/1Cv8.1CD"
run noform
grep -q 'Проведен=Да' "$work/logs/7-noform-result.txt"
# An archive failure leaves old diagnostics on disk, but they are no longer current.
real_mktemp=$(command -v mktemp)
export real_mktemp
mkdir -p "$root/bin"
cat > "$root/bin/mktemp" <<'FAKE'
#!/bin/sh
case "${*}" in
  *4-checkmodules.XXXXXX*) exit 1 ;;
esac
exec "$real_mktemp" "$@"
FAKE
chmod +x "$root/bin/mktemp"
cp "$work/logs/4-checkmodules.receipt" "$root/before-archive-check"
cp "$work/logs/5-updatedbcfg.receipt" "$root/before-archive-update"
original_path=$PATH
export PATH="$root/bin:$PATH"
reject loadconfig 'archive failure during new load'
export PATH="$original_path"
cmp "$root/before-archive-check" "$work/logs/4-checkmodules.receipt" || failures=$((failures + 1))
cmp "$root/before-archive-update" "$work/logs/5-updatedbcfg.receipt" || failures=$((failures + 1))
count=$(wc -l < "$FAKE_CALLS")
reject checkmodules 'old check after archive failure'
reject updatedbcfg 'old update after archive failure'
reject release 'old release after archive failure'
reject noform 'old noform after archive failure'
[ "$(wc -l < "$FAKE_CALLS")" = "$count" ] || { printf 'FAIL: old receipt invoked 1C after archive failure\n'; failures=$((failures + 1)); }
run loadconfig
run checkmodules
run updatedbcfg
# A failed new load must not leave receipts from the previous load usable.
mv "$work/ib/.created" "$root/created"
reject loadconfig 'load with lost creation marker'
reject checkmodules 'old check after failed new load'
reject updatedbcfg 'old update after failed new load'
reject release 'old release after failed new load'
reject noform 'old noform after failed new load'
# An interrupted installation must never be offered as ready.
mv "$platform/8.5.4/.installed" "$root/installed"
reject version 'partial platform only'
[ "$failures" -eq 0 ] || exit 1
printf 'PASS: all synthetic Docker stage controls\n'
