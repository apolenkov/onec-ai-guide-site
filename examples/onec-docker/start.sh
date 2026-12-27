#!/bin/sh
# Вход контейнера: поднимает экран, при первом запуске ставит учебную 1С
# из /distro в том /opt/1cv8t и открывает 1С:Предприятие. Программ 1С в образе нет.
# Тихая установка не показывает лицензионное соглашение: его принимает человек,
# согласие передаете переменной ONEC_LICENSE_OK=yes.
set -eu

DISTRO=/distro
ROOT=/opt/1cv8t
export HOME="${HOME:-/home/onec}" DISPLAY=:99 LANG=ru_RU.UTF-8 LC_ALL=ru_RU.UTF-8 NO_AT_BRIDGE=1

note() {
  printf '%s\nЧто сделать: %s\n' "$1" "$2"
}

# Установщик 1С требует root: ставим отдельным вызовом, дальше всё идёт под onec.
if [ "${1:-}" != install ]; then
  [ "$(id -u)" -ne 0 ] || {
    HOME=/root "$0" install || true
    exec setpriv --reuid=onec --regid=onec --init-groups "$0"
  }

# Экран: Xvnc (TigerVNC) 1440x900, openbox, VNC 5900 только localhost,
# websockify на 0.0.0.0:6080 — только так до него доходит проброс порта Docker,
# наружу он выходит как 127.0.0.1:6081.
# После docker compose restart в /tmp остаются файлы экрана от прошлого запуска,
# Xvnc на них подниматься отказывается: убираем их в сторону.
for stale in /tmp/.X99-lock /tmp/.X11-unix/X99; do
  if [ -e "$stale" ]; then
    mv "$stale" "$stale.old"
  fi
done
Xvnc :99 -geometry 1440x900 -depth 24 -localhost=1 -rfbport 5900 \
  -SecurityTypes None -AlwaysShared -AcceptSetDesktopSize=0 >/tmp/xvnc.log 2>&1 &
screen_pid=$!
sleep 2
kill -0 "$screen_pid" || {
  echo "Xvnc не поднялся. Вот его вывод:" >&2
  cat /tmp/xvnc.log >&2
  exit 1
}
openbox >/tmp/openbox.log 2>&1 &
websockify --web=/usr/share/novnc 0.0.0.0:6080 127.0.0.1:5900 >/tmp/novnc.log 2>&1 &
# Под эмуляцией websockify поднимается не сразу: ждём до 30 с.
for _ in $(seq 1 30); do
  curl --noproxy '*' -fsS -o /dev/null http://127.0.0.1:6080/vnc.html 2>/dev/null && break
  sleep 1
done
curl --noproxy '*' -fsS -o /dev/null http://127.0.0.1:6080/vnc.html || {
  echo "noVNC не отвечает на 127.0.0.1:6080. Вот вывод websockify:" >&2
  cat /tmp/novnc.log >&2
  exit 1
}
echo "Экран: http://localhost:6081/vnc.html?autoconnect=1&resize=scale"
fi

# Ставит 1С из одного файла .run, результат в глобальной bin.
install_from_run() {
  run=$1
  version=$(basename "$run" .run)
  version=${version#setup-training-}
  version=${version%-x86_64}
  tmp=$(mktemp -d)
  install -m 0755 "$run" "$tmp/setup.run"
  echo "Ставлю 1С $version, это несколько минут (предел 15)."
  if ! timeout 900 "$tmp/setup.run" --mode unattended --unattendedmodeui none \
    --installer-language ru --enable-components client_full,ru >"$tmp/setup.log" 2>&1; then
    echo "Установка 1С завершилась с ошибкой. Вот вывод установщика:" >&2
    cat "$tmp/setup.log" >&2
    rm -rf "$tmp"
    return 1
  fi
  bin=$ROOT/x86_64/$version/1cv8t
  [ -x "$bin" ] || {
    echo "Установщик завершился без ошибки, но $bin не появился." >&2
    echo "Вот вывод установщика:" >&2
    cat "$tmp/setup.log" >&2
    rm -rf "$tmp"
    return 1
  }
  rm -rf "$tmp"
  # Метка целой установки: без неё прерванная установка считалась бы готовой.
  touch "$(dirname "$bin")/.installed"
  echo "Установлено: $bin"
}

# Ищет дистрибутив в /distro и ставит, результат в глобальной bin.
install_1c() {
  [ "${ONEC_LICENSE_OK:-no}" = yes ] || {
    note "1С не установлена: тихая установка не показывает лицензионное соглашение, его принимает человек." \
      "ознакомьтесь с лицензией учебной версии на сайте фирмы «1С», затем выполните: ONEC_LICENSE_OK=yes docker compose up -d"
    return 1
  }
  runs=$(find "$DISTRO" -maxdepth 1 -type f -name 'setup-training-*-x86_64.run' | grep . || true)
  tars=$(find "$DISTRO" -maxdepth 1 -type f -name 'training_*_LinuxRun.tar.gz' | grep . || true)
  nruns=$(printf '%s\n' "$runs" | grep -c . || true)
  ntars=$(printf '%s\n' "$tars" | grep -c . || true)
  if [ "$nruns" -eq 0 ] && [ "$ntars" -eq 0 ]; then
    note "В /distro нет дистрибутива: нужен один training_*_LinuxRun.tar.gz или один setup-training-*-x86_64.run." \
      "скачайте учебную версию с сайта фирмы «1С» (вход свой), положите файл в папку distro рядом с compose.yaml и выполните: docker compose restart"
    return 1
  fi
  if [ $((nruns + ntars)) -gt 1 ]; then
    note "В /distro несколько дистрибутивов, а нужен ровно один." \
      "оставьте один training_*_LinuxRun.tar.gz или один setup-training-*-x86_64.run и выполните: docker compose restart"
    return 1
  fi
  if [ "$ntars" -eq 1 ]; then
    tar=$tars
    if tar -tzf "$tar" | grep -qE '(^/|(^|/)\.\.(/|$))'; then
      note "В архиве есть абсолютные пути или пути с .., распаковывать его нельзя." \
        "возьмите архив из официальной поставки, не пересобранную копию"
      return 1
    fi
    tmpd=$(mktemp -d)
    echo "Распаковываю архив учебной версии, это несколько минут."
    tar -xzf "$tar" -C "$tmpd" || {
      echo "Архив $tar не распаковался целиком." >&2
      rm -rf "$tmpd"
      return 1
    }
    runs=$(find "$tmpd" -type f -name 'setup-training-*-x86_64.run' | grep . || true)
    if [ "$(printf '%s\n' "$runs" | grep -c . || true)" -ne 1 ]; then
      note "В архиве нет ровно одного setup-training-*-x86_64.run." \
        "проверьте, что архив взят из официальной поставки учебной версии"
      rm -rf "$tmpd"
      return 1
    fi
  fi
  rc=0
  install_from_run "$runs" || rc=1
  [ "$ntars" -eq 0 ] || rm -rf "$tmpd"
  return "$rc"
}

# 1С считается установленной только с меткой конца установки.
installed() {
  for f in "$ROOT"/x86_64/*/1cv8t; do
    [ -x "$f" ] && [ -f "$(dirname "$f")/.installed" ] && printf '%s\n' "$f" && return 0
  done
  return 0
}
bin=$(installed)
if [ "${1:-}" = install ]; then
  [ -n "$bin" ] || install_1c
  exit
fi

if [ -n "$bin" ]; then
  # Своя база для показа: этапы steps.sh работают с другими базами и ей не мешают.
  IB=/home/onec/ib/orders
  version=$(basename "$(dirname "$bin")")
  [ "$(printf '8.5.1\n%s\n' "$version" | sort -V | head -n 1)" = 8.5.1 ] || {
    note "Установлена платформа $version, а пример требует 8.5.1 или новее." \
      "возьмите свежий дистрибутив учебной версии, затем: docker compose down -v и поднимите заново"
    wait "$screen_pid"
    exit 1
  }
  # Без метки .ready база не готова: прерванные создание или загрузка могли оставить её недописанной.
  out=$(mktemp)
  [ -f "$IB/.ready" ] || {
    if [ -e "$IB" ]; then
      broken=$IB.broken.$(date +%Y%m%d-%H%M%S)
      mv "$IB" "$broken" && echo "Недоделанная база отложена в $broken, создаю заново."
    fi &&
    echo "Создаю базу с примером, это несколько минут." &&
    "$bin" CREATEINFOBASE "File=\"$IB\"" /DisableStartupDialogs /Out "$out" &&
      "$bin" DESIGNER /F "$IB" /LoadConfigFromFiles /opt/example /UpdateDBCfg /DisableStartupDialogs /Out "$out" &&
      touch "$IB/.ready"
  } || {
    echo "База с примером не создалась. Вот вывод 1С:" >&2
    cat "$out" >&2
  }
  rm -f "$out"
  # Закрытое окно открывается снова; файл /tmp/noauto это отключает.
  while :; do
    [ -e /tmp/noauto ] || "$bin" ENTERPRISE /F "$IB" /URL "e1cib/list/Документ.ЗаказПокупателя" \
      /DisableStartupDialogs /DisableStartupMessages >/tmp/1cv8t.log 2>&1 || true
    sleep 3
  done &
  client_loop=$!
  echo "1С:Предприятие открывается на экране, первый раз это несколько минут."
fi

# docker compose stop: сначала даём 1С закрыться самой, иначе её убьёт SIGKILL.
client_loop=${client_loop:-}
shutdown() {
  [ -z "$client_loop" ] || kill "$client_loop" 2>/dev/null || true
  pkill -TERM -x 1cv8t 2>/dev/null || true
  for _ in $(seq 1 8); do
    pgrep -x 1cv8t >/dev/null 2>&1 || break
    sleep 1
  done
  exit 0
}
trap shutdown TERM INT
wait "$screen_pid"
