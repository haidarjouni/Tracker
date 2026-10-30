#!/bin/sh
set -eu

# Mounts can hide image dependencies. Always synchronize from the current lockfile.
npm ci --no-audit --no-fund

if [ -n "${TRACKER_HOST:-}" ]; then
  export EXPO_PACKAGER_PROXY_URL="http://${TRACKER_HOST}:8081"
fi

if [ "${TRACKER_POLLING:-0}" = "1" ]; then
  export CHOKIDAR_USEPOLLING=true
  export CHOKIDAR_INTERVAL=1000
fi

exec "$@"
