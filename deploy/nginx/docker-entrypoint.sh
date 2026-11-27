#!/bin/sh
set -eu

: "${DOMAIN:?Set DOMAIN in .env}"

CONF_SOURCE=/etc/nginx/templates/edge.conf.template
if [ ! -f "/etc/letsencrypt/live/${DOMAIN}/fullchain.pem" ]; then
    CONF_SOURCE=/etc/nginx/templates/edge.bootstrap.conf.template
fi

envsubst '${DOMAIN}' < "$CONF_SOURCE" > /etc/nginx/conf.d/default.conf

exec nginx -g "daemon off;"
