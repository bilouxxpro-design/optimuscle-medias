# Prospection
Next.js, React, TypeScript, Tailwind, Supabase (hébergé soi-même ou supabase.com).
- `lib/` : recherche (registre, OpenStreetMap, Overture), vérification et analyse des sites, potentiel, messages, IA, envoi
- `app/` et `components/` : écrans
- `base/` : tables, règles de sécurité (chacun ne voit que ses lignes), anti-doublons
- `scripts/emballer.sh` : construit `prod.tgz`, téléchargé par `compose.yaml` au commit `VERSION`

Aucune donnée de prospect ni aucun secret dans ce dossier.
