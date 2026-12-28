import { autorise, erreur, uuid } from "@/lib/garde"; import { CLE_GOOGLE, compter, lireCles, MAX_GOOGLE } from "@/lib/coffre"; import { memeNom } from "@/lib/texte"; import type { Prospect } from "@/lib/types";
const G = process.env.API_GOOGLE || "https://places.googleapis.com/v1";
/** Note Google : lue à la demande, affichée, jamais enregistrée (règle de Google). Bloqué avant la fin du quota gratuit. */
export async function POST(q: Request) {
  const { m, non } = await autorise(q); if (!m) return non; const x = await q.json().catch(() => null); if (!uuid(x?.id)) return erreur("Demande incorrecte."); const { data } = await m.b.from("prospects").select("id,nom,ville,cp,adresse,lat,lon,place_id").eq("id", x.id).maybeSingle(), p = data as Prospect | null; if (!p) return erreur("Ce prospect n'existe plus.", 404);
  const { google } = await lireCles(m.id); if (!google) return erreur("Ajoute d'abord ta clé Google dans Réglages."); if (!(await compter(m.id, CLE_GOOGLE(), MAX_GOOGLE))) return erreur("Limite gratuite du mois atteinte : je m'arrête là pour que Google ne te facture rien.", 429);
  const F = "id,displayName,rating,userRatingCount,googleMapsUri", h = { "X-Goog-Api-Key": google, "content-type": "application/json" };
  try {
    const r = p.place_id ? await fetch(`${G}/places/${encodeURIComponent(p.place_id)}?languageCode=fr`, { headers: { ...h, "X-Goog-FieldMask": F }, signal: AbortSignal.timeout(12000) }) : await fetch(`${G}/places:searchText`, { method: "POST", headers: { ...h, "X-Goog-FieldMask": F.split(",").map(k => "places." + k).join(",") }, signal: AbortSignal.timeout(12000), body: JSON.stringify({ textQuery: [p.nom, p.adresse, p.cp, p.ville].filter(Boolean).join(" "), languageCode: "fr", regionCode: "FR", pageSize: 3, ...(p.lat != null && p.lon != null ? { locationBias: { circle: { center: { latitude: p.lat, longitude: p.lon }, radius: 1000 } } } : {}) }) });
    const j = await r.json(); if (!r.ok) return erreur(r.status === 403 || r.status === 400 ? "Google refuse la clé. Vérifie dans Google Cloud que « Places API (New) » est activée." : "Google ne répond pas. Réessaie.", 502);
    const l = p.place_id ? j : (j.places ?? []).find((y: { displayName?: { text?: string } }) => memeNom(y.displayName?.text, p.nom)); if (!l) return Response.json({ rien: true }); if (!p.place_id) await m.b.from("prospects").update({ place_id: l.id }).eq("id", p.id);
    return Response.json({ nom: l.displayName?.text ?? "", note: l.rating ?? null, avis: l.userRatingCount ?? 0, lien: l.googleMapsUri ?? "" });
  } catch { return erreur("Google ne répond pas. Réessaie.", 502); }
}
