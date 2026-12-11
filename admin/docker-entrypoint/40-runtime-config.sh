#!/bin/sh
set -eu
: "${CUSTOMER_APP_URL:=http://localhost:5273}"
export CUSTOMER_APP_URL
envsubst '${CUSTOMER_APP_URL}' \
  < /usr/share/nginx/html/runtime-config.js.template \
  > /usr/share/nginx/html/runtime-config.js
