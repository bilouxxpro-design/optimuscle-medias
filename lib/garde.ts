import "server-only";
import { NextResponse } from "next/server"; import { moi } from "./supabase"; import type { Commerce, Trouve } from "./types"; import { STATUTS } from "./types"; import { METIERS } from "./metiers"; import { chiffres, courriel, lienSur, tel } from "./texte"; import { potentiel } from "./potentiel";
export const erreur = (e: string, status = 400) => NextResponse.json({ erreur: e }, { status });
/** Personne connectée, et requête venue de l'outil lui-même */
export async function autorise(q: Request) {
  const o = q.headers.get("origin"), h = q.headers.get("x-forwarded-host") ?? q.headers.get("host"); if (q.method !== "GET" && (!o || !URL.canParse(o) || new URL(o).host !== h)) return { m: null, non: erreur("Demande refusée.", 403) };
  const m = await moi(); return m ? { m, non: null } : { m: null, non: erreur("Ta session est finie. Reconnecte-toi.", 401) };
}
export const uuid = (x: unknown): x is string => typeof x === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(x);
const s = (x: unknown, n: number) => String(x ?? "").replace(/[\u0000-\u0008\u000b-\u001f]/g, " ").trim().slice(0, n), nb = (x: unknown) => (typeof x === "number" && Number.isFinite(x) ? x : null), bo = (x: unknown) => (typeof x === "boolean" ? x : null);
/** Rien n'entre dans la base sans être nettoyé ici */
export function propre(x: Partial<Trouve>): Omit<Commerce, never> {
  const r = x.reseaux ?? {}, site = lienSur(x.site), e = x.site_etat, c = { nom: s(x.nom, 160), categorie: Object.hasOwn(METIERS, String(x.categorie)) ? String(x.categorie) : "autre", adresse: s(x.adresse, 200), cp: s(x.cp, 10), ville: s(x.ville, 80), lat: nb(x.lat), lon: nb(x.lon), tel: tel(x.tel) || s(x.tel, 30), email: courriel(x.email), site: site.slice(0, 400),
    reseaux: Object.fromEntries((["facebook", "instagram", "autre"] as const).flatMap(k => { const l = lienSur(r[k]); return l ? [[k, l.slice(0, 400)]] : []; })), horaires: s(x.horaires, 300), siret: /^\d{14}$/.test(chiffres(x.siret)) ? chiffres(x.siret) : "", reseau: s(x.reseau, 80), societe: bo(x.societe), salaries: bo(x.salaries), cree_entreprise: /^\d{4}-\d\d-\d\d$/.test(String(x.cree_entreprise)) ? String(x.cree_entreprise) : null, sources: (Array.isArray(x.sources) ? x.sources : []).slice(0, 6).map(y => s(y, 60)),
    site_etat: (e && ["aucun", "panne", "ameliorer", "pro", "a_analyser", "inconnu"].includes(e) ? e : site ? "a_analyser" : "inconnu") as Commerce["site_etat"] };
  return { ...c, ...potentiel(c) };
}
export const statutOk = (x: unknown): x is (typeof STATUTS)[number] => STATUTS.includes(x as never);
