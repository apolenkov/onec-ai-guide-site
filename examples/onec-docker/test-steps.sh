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
    /LoadConfigFromFiles|/DumpIB|/RestoreIB) operation=$1; shift; argument=$1 ;;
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
run dumpib
# Changing the configuration after checks must block release before platform invocation.
printf 'changed\n' >> "$work/config/module.txt"
count=$(wc -l < "$FAKE_CALLS")
reject release 'stale source check'
reject checkmodules 'stale source checkmodules repeat'
reject updatedbcfg 'stale source update repeat'
[ "$(wc -l < "$FAKE_CALLS")" = "$count" ] || { printf 'FAIL: release invoked 1C on stale source\n'; failures=$((failures + 1)); }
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
# An interrupted installation must never be offered as ready.
mv "$platform/8.5.4/.installed" "$root/installed"
reject version 'partial platform only'
[ "$failures" -eq 0 ] || exit 1
printf 'PASS: all synthetic Docker stage controls\n'
