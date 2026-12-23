#!/usr/bin/env bash
set -euo pipefail

IMAGE="lscr.io/linuxserver/chrome:latest"
NAME="cloud-browser"

mkdir -p /opt/cloud-browser/config/chrome-profile /opt/cloud-browser/config/Downloads
chown -R 1000:1000 /opt/cloud-browser/config
chmod 755 /opt/cloud-browser/cdp_forward.py /opt/cloud-browser/custom-cont-init.d/10-cdp-and-clean.sh

if docker inspect "$NAME" >/dev/null 2>&1; then
  state="$(docker inspect -f '{{.State.Running}}' "$NAME")"
  if [[ "$state" != "true" ]]; then
    docker start "$NAME" >/dev/null
  fi
  exit 0
fi

docker run -d \
  --name "$NAME" \
  --label log-cleanup.keep=true \
  --shm-size=2g \
  --restart=no \
  --security-opt seccomp=unconfined \
  -e PUID=1000 \
  -e PGID=1000 \
  -e TZ=Asia/Shanghai \
  -e LANG=zh_CN.UTF-8 \
  -e TITLE="Cloud Browser" \
  -e START_DOCKER=false \
  -e RESTART_APP=true \
  -e SELKIES_ENABLE_BASIC_AUTH=false \
  -e CHROME_CLI="--user-data-dir=/config/chrome-profile --remote-debugging-port=9222 --lang=zh-CN --no-default-browser-check --disable-dev-shm-usage" \
  -p 127.0.0.1:19224:3000 \
  -p 127.0.0.1:19223:19223 \
  -v /opt/cloud-browser/config:/config \
  -v /opt/cloud-browser/custom-cont-init.d:/custom-cont-init.d:ro \
  -v /opt/cloud-browser/cdp_forward.py:/opt/cdp_forward.py:ro \
  "$IMAGE" >/dev/null
