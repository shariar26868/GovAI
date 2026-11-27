#!/bin/sh
# One-time bootstrap: issue the first free Let's Encrypt certificate, then
# switch nginx over to the TLS config. Run from the repo root on the VPS,
# after `docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d`
# with DOMAIN and LETSENCRYPT_EMAIL set in .env.
set -eu

COMPOSE="docker compose -f docker-compose.yml -f docker-compose.prod.yml"

: "${DOMAIN:?Set DOMAIN in .env}"
: "${LETSENCRYPT_EMAIL:?Set LETSENCRYPT_EMAIL in .env}"

echo "Requesting certificate for ${DOMAIN}..."
$COMPOSE run --rm certbot certonly \
    --webroot -w /var/www/certbot \
    -d "${DOMAIN}" \
    --email "${LETSENCRYPT_EMAIL}" \
    --agree-tos --no-eff-email

echo "Certificate issued. Switching nginx to the TLS config..."
$COMPOSE restart nginx

echo "Done. ${DOMAIN} should now serve HTTPS."
