#!/bin/sh
# Construit l'application puis fabrique prod.tgz, le paquet que le serveur télécharge.
set -e
cd "$(dirname "$0")/.."
npx next build
S=.next/standalone
cp -r .next/static $S/.next/
mkdir -p $S/scripts $S/base
cp scripts/preparer-base.mjs $S/scripts/
cp base/*.sql $S/base/
# pg sert seulement à préparer la base : il n'est pas suivi par Next
for m in pg pg-cloudflare pg-connection-string pg-int8 pg-pool pg-protocol pg-types pgpass postgres-array postgres-bytea postgres-date postgres-interval split2 xtend; do
  if [ -d node_modules/$m ]; then cp -r node_modules/$m $S/node_modules/; fi
done
tar czf prod.tgz --exclude='./node_modules/@img' --exclude='./node_modules/sharp' --exclude='./app' --exclude='./components' --exclude='./lib' --exclude='./*.tgz' -C $S .
ls -l prod.tgz
