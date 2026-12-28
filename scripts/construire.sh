#!/bin/sh
# Construit l'application prête à lancer dans .next/standalone
set -e
cd "$(dirname "$0")/.."; rm -rf .next; npx next build; S=.next/standalone
rm -rf $S/app $S/components $S/lib $S/scripts $S/base $S/*.ts $S/*.mjs $S/tsconfig* $S/package-lock.json
cp -r .next/static $S/.next/static; du -sh $S
