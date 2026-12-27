#!/bin/sh
# Этапы на учебной 1С внутри контейнера: docker compose exec onec sh /usr/local/bin/steps.sh <этап>.
#   probe (без 1С), version, createinfobase, loadconfig, checkmodules, updatedbcfg, enterprise,
#   checkconfig (полная проверка конфигурации)
#   loadbad (конфигурация с лишней строкой, только в /home/onec/work/ib-bad)
#   loadai (конфигурация с правкой помощника, только в /home/onec/work/ib-ai)
#   dumpib, release, restoreib (выпуск на второй базе /home/onec/work/ib-prod)
#   buildext, noform (заказ без адреса мимо формы внешней обработкой)
#   enterprise [ib|ib-prod|ib-bad|ib-ai]
#   all (version createinfobase loadconfig checkmodules updatedbcfg enterprise)
# ONEC_SYSTEM_LIBSTDCPP=yes: запасной запуск 1С с системной libstdc++ (LD_PRELOAD), по умолчанию выключен.
# Состояние между этапами сохраняется: база /home/onec/work/ib, журналы /home/onec/work/logs/<этап>.log и .rc.
# Снимки экрана в /home/onec/work/screens оставляйте у себя: не на открытый сайт и не в репозиторий.
# Дистрибутив, ссылку на него и образ контейнера не выкладывать; ссылку в журналы не писать.
set -u
# Этапы всегда идут под onec, даже если exec вызван от root.
[ "$(id -u)" -ne 0 ] || exec env HOME=/home/onec setpriv --reuid=onec --regid=onec --init-groups sh "$0" "$@"

# Как в start.sh: недоустановленная платформа без метки не годится.
installed() {
  for f in /opt/1cv8t/x86_64/*/1cv8t; do
    [ -x "$f" ] && [ -f "$(dirname "$f")/.installed" ] && printf '%s\n' "$f" && return 0
  done
  return 0
}
BIN=$(installed)
W=/home/onec/work
PIDF=/tmp/enterprise.pid
LOGS=$W/logs
SHOTS=$W/screens
IB=$W/ib
CFG=$W/config
PROD=$W/ib-prod
BAD=$W/ib-bad
AI=$W/ib-ai
DT=$W/backup/ib-prod.dt
EXTNAME=ПроведениеЗаказаБезАдреса
EPF=$W/ext/$EXTNAME.epf
RESULT=$LOGS/7-noform-result.txt
NL='
'

# Файлы платформы не меняем: при конфликте библиотек только переменная окружения.
PRELOAD=
[ "${ONEC_SYSTEM_LIBSTDCPP:-no}" = yes ] && PRELOAD=/usr/lib/x86_64-linux-gnu/libstdc++.so.6

mkdir -p "$LOGS/old" "$SHOTS"
export DISPLAY=:99 LANG=ru_RU.UTF-8 LC_ALL=ru_RU.UTF-8 NO_AT_BRIDGE=1

# Прошлый результат этапа не удаляем, а откладываем.
shelve() {
  archive=$(mktemp -d "$LOGS/old/$1.XXXXXX") || return 1
  for f in "$LOGS/$1.log" "$LOGS/$1.rc" "$LOGS/$1.receipt"; do
    if [ -e "$f" ]; then
      mv "$f" "$archive/$(basename "$f")" || return 1
    fi
  done
  return 0
}

# step <имя> <команда...>: вывод в журнал, код в .rc, при сбое выход.
step() {
  name=$1
  shift
  shelve "$name" || exit 1
  "$@" >"$LOGS/$name.log" 2>&1
  rc=$?
  echo "$rc" >"$LOGS/$name.rc"
  echo "$name rc=$rc"
  [ "$rc" -eq 0 ] || exit "$rc"
}

# onec <предел, с> <режим и ключи...>: пакетный запуск с /Out и /DumpResult.
onec() (
  limit=$1
  shift
  [ -n "$BIN" ] || { echo "Нет целой установки 1С"; return 1; }
  temp=$(mktemp -d) || return 1
  trap 'rm -rf "$temp"' EXIT
  out=$temp/out
  res=$temp/result
  : > "$out"
  : > "$res"
  timeout -k 10 "$limit" env LD_PRELOAD="$PRELOAD" "$BIN" "$@" /DisableStartupDialogs /DisableStartupMessages /Out "$out" /DumpResult "$res"
  rc=$?
  cat "$out"
  # Только целое значение 0, а не цифры, извлеченные из сообщения об ошибке.
  result=$(LC_ALL=C sed '1s/^\xEF\xBB\xBF//' "$res" | tr -d '[:space:]')
  echo "DumpResult=$result exit=$rc"
  [ "$rc" -eq 0 ] || return "$rc"
  [ "$result" = 0 ] || { echo "Нет корректного нулевого DumpResult"; return 1; }
)

# Проба без 1С: экран виден, папок Mac нет, замер скорости.
probe() {
  fail=0
  if timeout 10 xdpyinfo >/dev/null; then echo "экран :99 есть"; else echo "НЕТ экрана :99"; fail=1; fi
  if timeout 10 curl --noproxy '*' -fsS -o /dev/null http://127.0.0.1:6080/vnc.html; then echo "noVNC отвечает"; else echo "НЕТ noVNC"; fail=1; fi
  timeout 20 xmessage -timeout 15 "проба экрана" &
  msg=$!
  sleep 2
  timeout 30 import -window root "$SHOTS/probe.png" || fail=1
  kill "$msg" 2>/dev/null
  echo "Слушают порты (5900 только 127.0.0.1):"
  ss -ltn | grep -E ':(5900|6080) '
  ss -ltn | grep -E ':5900 ' | grep -vE '127\.0\.0\.1:|\[::1\]:' && { echo "ПОРТ ОТКРЫТ НЕ ТОЛЬКО НА localhost"; fail=1; }
  for d in /Users /Volumes /Applications /Library /private /mnt/mac; do
    if [ -n "$(ls -A "$d" 2>/dev/null)" ]; then echo "ВИДНА папка Mac: $d"; fail=1; else echo "нет $d"; fi
  done
  start=$(date +%s%N)
  head -c 1073741824 /dev/zero | sha256sum >/dev/null
  echo "процессор: sha256 1 ГБ за $((($(date +%s%N) - start) / 1000000)) мс"
  for d in /var/tmp "$W"; do
    f=$(mktemp "$d/probe.XXXXXX")
    start=$(date +%s%N)
    dd if=/dev/zero of="$f" bs=1M count=256 conv=fsync status=none || fail=1
    echo "запись 256 МБ в $d за $((($(date +%s%N) - start) / 1000000)) мс"
    : >"$f"
    mv "$f" /tmp/
  done
  echo "ядер: $(nproc)"
  grep MemTotal /proc/meminfo
  return "$fail"
}

version() {
  ls /opt/1cv8t/x86_64
  [ -x "$BIN" ]
}

create() {
  if [ -f "$1/1Cv8.1CD" ]; then
    [ -f "$1/.created" ] || {
      echo "База есть без подтверждения создания: $1. Сохраните ее отдельно и повторите создание."; return 1
    }
    echo "База уже есть: $1"
    return 0
  fi
  [ ! -f "$1/.created" ] || { echo "Метка создания без базы: $1"; return 1; }
  onec 180 CREATEINFOBASE "File=\"$1\"" && [ -f "$1/1Cv8.1CD" ] && touch "$1/.created"
}

# passed <этап>: этап уже прошел с кодом 0.
passed() {
  [ "$(cat "$LOGS/$1.rc" 2>/dev/null)" = 0 ] || { echo "Сначала этап $1 с кодом 0"; return 1; }
}

# Отпечаток включает пути и содержимое всех обычных файлов; другие виды файлов не допускаются.
file_hash() {
  hash=$(sha256sum -- "$1") || return 1
  printf '%s\n' "${hash%% *}"
}

config_hash() (
  cd "$1" || return 1
  temp=$(mktemp -d) || return 1
  trap 'rm -rf "$temp"' EXIT
  find . ! -type f ! -type d -print > "$temp/special" || return 1
  [ ! -s "$temp/special" ] || { echo "В конфигурации есть не обычные файлы" >&2; return 1; }
  find . -type f -print0 > "$temp/files" || return 1
  [ -s "$temp/files" ] || return 1
  LC_ALL=C sort -z -o "$temp/files" "$temp/files" || return 1
  xargs -0 sha256sum --zero -- < "$temp/files" > "$temp/hashes" || return 1
  file_hash "$temp/hashes"
)

source_and_base() {
  source_hash=$(config_hash "$CFG") || return 1
  base_hash=$(file_hash "$IB/1Cv8.1CD") || return 1
  printf '%s\n%s\n' "$source_hash" "$base_hash"
}

backup_state() {
  backup_hash=$(file_hash "$DT") || return 1
  base_hash=$(file_hash "$PROD/1Cv8.1CD") || return 1
  printf '%s\n%s\n' "$backup_hash" "$base_hash"
}

receipt_matches() {
  [ "$(cat "$LOGS/$1.rc" 2>/dev/null)" = 0 ] &&
    [ "$2" = "$(cat "$LOGS/$1.receipt" 2>/dev/null)" ]
}

# same_source <этап> <отпечаток файлов>: успешный этап относится к этим же файлам конфигурации.
same_source() {
  [ "$(cat "$LOGS/$1.rc" 2>/dev/null)" = 0 ] &&
    [ "$2" = "$(sed -n '1p' "$LOGS/$1.receipt" 2>/dev/null)" ]
}

# Успешная проверка относится к файлам конфигурации: данные, введенные в базу, ее не отменяют.
repeat_checkmodules() {
  state=$(source_and_base) || return 1
  source_hash=${state%%"$NL"*}
  same_source 3-loadconfig "$source_hash" && same_source 4-checkmodules "$source_hash" || return 1
  echo "4-checkmodules уже выполнен для этих файлов конфигурации"
  receipt_matches 4-checkmodules "$state" || receipt_matches 5-updatedbcfg "$state" ||
    echo "База с тех пор изменилась. Если вы меняли в ней только данные, делать ничего не нужно; если конфигурацию, повторите loadconfig, checkmodules и updatedbcfg."
}

# Обновление относится и к самой базе: по ее файлу не отличить новые данные от другой конфигурации.
repeat_update() {
  state=$(source_and_base) || return 1
  source_hash=${state%%"$NL"*}
  same_source 3-loadconfig "$source_hash" && same_source 4-checkmodules "$source_hash" || return 1
  receipt_matches 5-updatedbcfg "$state" || return 1
  echo "5-updatedbcfg уже выполнен для этой версии"
}

# ready <прошлый этап>: сверка до запуска этапа, чтобы отказ не убрал его прежний результат.
ready() {
  passed "$1" || return 1
  state=$(source_and_base) || return 1
  source_hash=${state%%"$NL"*}
  if [ "$1" = 4-checkmodules ] && ! same_source 3-loadconfig "$source_hash"; then
    echo "Сначала успешная загрузка этих файлов: повторите loadconfig, checkmodules и updatedbcfg."
    return 1
  fi
  receipt_matches "$1" "$state" && return 0
  if ! same_source "$1" "$source_hash"; then
    echo "Файлы конфигурации не те, что прошли этап $1. Повторите loadconfig, checkmodules и updatedbcfg."
  elif [ "$1" = 4-checkmodules ] && same_source 5-updatedbcfg "$source_hash"; then
    echo "Обновление этой конфигурации уже выполнено, база с тех пор изменилась. Если вы меняли в ней только данные, делать ничего не нужно; если конфигурацию, повторите loadconfig, checkmodules и updatedbcfg."
  else
    echo "База изменилась после этапа $1, конфигурация в ней могла стать другой. Повторите loadconfig, checkmodules и updatedbcfg."
  fi
  return 1
}

require_receipt() {
  passed "$1" || return 1
  [ "$2" = "$(cat "$LOGS/$1.receipt" 2>/dev/null)" ] || {
    echo "Этап $1 относится к другой версии или не имеет квитанции"; return 1
  }
}

# Передаем неизменяемую копию того набора файлов, для которого сверили отпечаток.
load_snapshot() (
  base=$1
  expected=$2
  snapshot=$(mktemp -d) || return 1
  trap 'rm -rf "$snapshot"' EXIT
  cp -R "$CFG/." "$snapshot/" || return 1
  actual=$(config_hash "$snapshot") || return 1
  [ "$actual" = "$expected" ] || { echo "Конфигурация изменилась"; return 1; }
  onec 300 DESIGNER /F "$base" /LoadConfigFromFiles "$snapshot"
)

load() {
  # Любая новая попытка загрузки отменяет прежние проверки, даже если база не готова.
  shelve 4-checkmodules && shelve 4-checkconfig && shelve 5-updatedbcfg || return 1
  [ -f "$IB/.created" ] || { echo "Сначала успешное создание базы"; return 1; }
  expected=$(config_hash "$CFG") || return 1
  load_snapshot "$IB" "$expected" || return 1
  actual=$(config_hash "$CFG") || return 1
  [ "$actual" = "$expected" ] || return 1
  base_hash=$(file_hash "$IB/1Cv8.1CD") || return 1
  printf '%s\n%s\n' "$expected" "$base_hash" > "$LOGS/3-loadconfig.receipt"
}

checkmodules() {
  state=$(source_and_base) || return 1
  require_receipt 3-loadconfig "$state" || return 1
  expected=$(config_hash "$CFG") || return 1
  onec 300 DESIGNER /F "$IB" /CheckModules -ThinClient -Server || return 1
  actual=$(config_hash "$CFG") || return 1
  [ "$actual" = "$expected" ] || return 1
  base_hash=$(file_hash "$IB/1Cv8.1CD") || return 1
  printf '%s\n%s\n' "$expected" "$base_hash" > "$LOGS/4-checkmodules.receipt"
}

update() {
  state=$(source_and_base) || return 1
  same_source 3-loadconfig "${state%%"$NL"*}" || return 1
  require_receipt 4-checkmodules "$state" || return 1
  onec 300 DESIGNER /F "$IB" /UpdateDBCfg || return 1
  source_and_base > "$LOGS/5-updatedbcfg.receipt"
}

# Ключи: /CheckConfig без мобильных режимов и проверки поставки.
checkconfig() {
  onec 600 DESIGNER /F "$IB" /CheckConfig -ConfigLogIntegrity -IncorrectReferences \
    -ThinClient -WebClient -Server -ExternalConnection -ExternalConnectionServer \
    -ThickClientManagedApplication -ThickClientServerManagedApplication \
    -ThickClientOrdinaryApplication -ThickClientServerOrdinaryApplication \
    -UnreferenceProcedures -HandlersExistence -EmptyHandlers \
    -ExtendedModulesCheck -CheckUseSynchronousCalls -CheckUseModality
}

# Конфигурация с лишней строкой идет только в отдельную базу.
loadbad() {
  create "$BAD" &&
    onec 300 DESIGNER /F "$BAD" /LoadConfigFromFiles "$W/config-bad" &&
    onec 300 DESIGNER /F "$BAD" /CheckModules -ThinClient -Server &&
    onec 300 DESIGNER /F "$BAD" /UpdateDBCfg
}

# Правка помощника (config-ai) идет только в отдельную базу. Ключи проверки те же, что у checkconfig:
# подоболочка меняет IB только для этого вызова.
loadai() {
  create "$AI" &&
    onec 300 DESIGNER /F "$AI" /LoadConfigFromFiles "$W/config-ai" &&
    onec 300 DESIGNER /F "$AI" /CheckModules -ThinClient -Server &&
    (IB=$AI && checkconfig) &&
    onec 300 DESIGNER /F "$AI" /UpdateDBCfg
}

# Копия рабочей базы. Если ее еще нет, создаем из config: это исходное состояние.
dumpib() {
  shelve 6-release && shelve 6-restoreib || return 1
  # Метка .ready: прерванная загрузка не должна дать копию пустой базы.
  if [ ! -f "$PROD/.ready" ]; then
    create "$PROD" &&
      expected=$(config_hash "$CFG") && load_snapshot "$PROD" "$expected" &&
      onec 300 DESIGNER /F "$PROD" /UpdateDBCfg &&
      touch "$PROD/.ready" || return 1
  fi
  mkdir -p "$W/backup"
  if [ -e "$DT" ]; then
    mv "$DT" "$DT.$(date +%Y%m%d-%H%M%S)" || return 1
  fi
  onec 300 DESIGNER /F "$PROD" /DumpIB "$DT" && [ -s "$DT" ] &&
    backup_state > "$LOGS/6-dumpib.receipt"
}

release() {
  passed 4-checkmodules || return 1
  expected=$(config_hash "$CFG") || return 1
  checked=$(sed -n '1p' "$LOGS/4-checkmodules.receipt") || return 1
  [ "$expected" = "$checked" ] || { echo "Конфигурация не соответствует проверенной"; return 1; }
  same_source 3-loadconfig "$expected" || { echo "Сначала успешная загрузка этих файлов"; return 1; }
  state=$(backup_state) || return 1
  require_receipt 6-dumpib "$state" || return 1
  load_snapshot "$PROD" "$expected" && onec 300 DESIGNER /F "$PROD" /UpdateDBCfg
}

restoreib() {
  passed 6-dumpib || return 1
  [ -s "$DT" ] || { echo "Нет копии $DT"; return 1; }
  expected=$(sed -n '1p' "$LOGS/6-dumpib.receipt") || return 1
  actual=$(file_hash "$DT") || return 1
  [ "$actual" = "$expected" ] || { echo "Копия базы изменилась"; return 1; }
  onec 300 DESIGNER /F "$PROD" /RestoreIB "$DT"
}

buildext() {
  mkdir -p "$W/ext"
  if [ -e "$EPF" ]; then
    mv "$EPF" "$EPF.$(date +%Y%m%d-%H%M%S)" || return 1
  fi
  onec 300 DESIGNER /F "$IB" /LoadExternalDataProcessorOrReportFromFiles "$W/config-ext/$EXTNAME.xml" "$EPF" &&
    [ -s "$EPF" ]
}

# client <база> <ключи...>: 1С:Предприятие службой, остается открытой.
client() {
  base=$1
  shift
  close_client
  LD_PRELOAD="$PRELOAD" nohup "$BIN" ENTERPRISE /F "$base" /DisableStartupDialogs /DisableStartupMessages "$@" >"$LOGS/enterprise-client.log" 2>&1 &
  echo $! >"$PIDF"
}

# Ждем до 300 с: окно предупреждения безопасности подтверждают через noVNC.
noform() {
  passed 5-updatedbcfg && passed 7-buildext || return 1
  state=$(source_and_base) || return 1
  source_hash=${state%%"$NL"*}
  same_source 3-loadconfig "$source_hash" && same_source 4-checkmodules "$source_hash" &&
    same_source 5-updatedbcfg "$source_hash" || {
      echo "Сначала успешная загрузка, проверка и обновление этих файлов конфигурации"; return 1
    }
  if [ -e "$RESULT" ]; then
    mv "$RESULT" "$LOGS/old/$(date +%Y%m%d-%H%M%S)-7-noform-result.txt" || return 1
  fi
  client "$IB" /Execute "$EPF" /Out "$LOGS/noform-out.log" || return 1
  n=0
  while [ ! -s "$RESULT" ] && [ "$n" -lt 60 ]; do
    sleep 5
    n=$((n + 1))
  done
  sleep 3
  timeout 30 import -window root "$SHOTS/noform.png"
  [ -s "$RESULT" ] || { echo "Нет результата за 300 с: смотри экран"; return 1; }
  cat "$RESULT"
  echo
  grep -q 'Проведен=Да' "$RESULT"
}

# 1С остается открытой: на нее смотрят через noVNC.
shot() {
  client "$W/$1" /URL "e1cib/list/Документ.ЗаказПокупателя" /Out "$LOGS/enterprise-out.log" || return 1
  sleep 60
  kill -0 "$(cat "$PIDF")" 2>/dev/null || { echo "1С завершилась до снимка"; return 1; }
  timeout 30 import -window root "$SHOTS/enterprise-$1.png" && [ -s "$SHOTS/enterprise-$1.png" ]
}

# Номер из старого файла после перезапуска может принадлежать другой программе.
close_client() {
  [ -s "$PIDF" ] || return 0
  pid=$(cat "$PIDF")
  [ "$(cat "/proc/$pid/comm" 2>/dev/null)" != 1cv8t ] || kill "$pid" 2>/dev/null
  return 0
}

run() {
  case $1 in
    probe) step 0-probe probe ;;
    version) step 1-version version ;;
    createinfobase) step 2-createinfobase create "$IB" ;;
    loadconfig) close_client; step 3-loadconfig load ;;
    checkmodules) close_client; repeat_checkmodules || { ready 3-loadconfig || exit 1; step 4-checkmodules checkmodules; } ;;
    updatedbcfg) close_client; repeat_update || { ready 4-checkmodules || exit 1; step 5-updatedbcfg update; } ;;
    checkconfig) close_client; step 4-checkconfig checkconfig ;;
    loadbad) close_client; step 4-loadbad loadbad ;;
    loadai) close_client; step 4-loadai loadai ;;
    dumpib) close_client; step 6-dumpib dumpib ;;
    release) close_client; step 6-release release ;;
    restoreib) close_client; step 6-restoreib restoreib ;;
    buildext) close_client; step 7-buildext buildext ;;
    noform) step 7-noform noform ;;
    enterprise)
      case ${2:-ib} in
        ib | ib-prod | ib-bad | ib-ai) step 5-enterprise shot "${2:-ib}" ;;
        *) echo "База: ib, ib-prod, ib-bad или ib-ai" >&2; exit 2 ;;
      esac
      ;;
    *) echo "Этапы: probe version createinfobase loadconfig checkmodules checkconfig updatedbcfg enterprise loadbad loadai dumpib release restoreib buildext noform all" >&2; exit 2 ;;
  esac
}

if [ "${1:-}" = all ]; then
  for s in version createinfobase loadconfig checkmodules updatedbcfg enterprise; do run "$s"; done
else
  run "${1:-}" "${2:-}"
fi
