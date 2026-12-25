# Учебная среда 1С: Debian 12 для linux/amd64, экран Xvnc (TigerVNC) + noVNC.
# Программ 1С в образе нет: start.sh ставит учебную версию при запуске из /distro в том /opt/1cv8t.
FROM debian:bookworm-slim

ENV DEBIAN_FRONTEND=noninteractive

# Пакеты проверены на Debian 12, плюс ffmpeg.
RUN apt-get update \
 && apt-get install -y --no-install-recommends \
    ca-certificates curl iproute2 locales ffmpeg \
    libfontconfig1 libfreetype6 libgsf-1-114 libglib2.0-0 libkrb5-3 libgssapi-krb5-2 libgomp1 \
    libatk1.0-0 libatk-bridge2.0-0 libpangocairo-1.0-0 libnss3 libglu1-mesa \
    libgtk-3-0 libwebkit2gtk-4.0-37 libjavascriptcoregtk-4.0-18 \
    fonts-dejavu fonts-liberation xfonts-base xfonts-75dpi xfonts-100dpi \
    dbus-x11 tigervnc-standalone-server xauth x11-utils xdotool imagemagick openbox novnc websockify \
 && sed -i 's/^# *ru_RU.UTF-8 UTF-8/ru_RU.UTF-8 UTF-8/' /etc/locale.gen \
 && locale-gen \
 && update-locale LANG=ru_RU.UTF-8 \
 && rm -rf /var/lib/apt/lists/*

# Экран и 1С работают под обычным пользователем onec, не под root.
# Каталоги томов создаём заранее с владельцем onec: иначе docker отдаёт
# каталог тома root, и 1С не может писать в свою папку.
RUN useradd --create-home --shell /bin/sh onec \
 && mkdir -p /opt/1cv8t /home/onec/ib /home/onec/work \
 && chown -R onec:onec /opt/1cv8t /home/onec

# Клипборд-мост для noVNC: файл рядом с vnc.html и ссылка на него перед </head>.
# grep после sed обрывает сборку, если вставка не удалась.
COPY clip.mjs /usr/share/novnc/clip.mjs
RUN sed -i 's#</head>#<script type="module" src="clip.mjs"></script>\n</head>#' /usr/share/novnc/vnc.html \
 && grep -q clip.mjs /usr/share/novnc/vnc.html

# Конфигурация примера с заказом покупателя.
ADD example-config.tar.gz /opt/example/
COPY start.sh steps.sh /usr/local/bin/
RUN chmod 0755 /usr/local/bin/start.sh /usr/local/bin/steps.sh

ENV LANG=ru_RU.UTF-8 LC_ALL=ru_RU.UTF-8 DISPLAY=:99 HOME=/home/onec NO_AT_BRIDGE=1
# Старт под root только ради установки 1С, start.sh сразу переходит на onec.
WORKDIR /home/onec
ENTRYPOINT ["/usr/local/bin/start.sh"]
