#!/bin/sh
set -eu
: "${ADMIN_APP_URL:=http://localhost:4300}"
export ADMIN_APP_URL
envsubst '${ADMIN_APP_URL}' \
  < /usr/share/nginx/html/runtime-config.js.template \
  > /usr/share/nginx/html/runtime-config.js
