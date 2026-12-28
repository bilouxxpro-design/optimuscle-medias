import { autorise, erreur, uuid } from "@/lib/garde"; import { analyser, AnalyseImpossible } from "@/lib/analyse"; import { verifier } from "@/lib/reseau"; import { potentiel } from "@/lib/potentiel"; import type { Prospect, Rapport, SiteEtat } from "@/lib/types";
export const maxDuration = 180;
export async function POST(q: Request) {
  const { m, non } = await autorise(q); if (!m) return non; const x = await q.json().catch(() => null); if (!uuid(x?.id)) return erreur("Demande incorrecte.");
  const { data } = await m.b.from("prospects").select("*").eq("id", x.id).maybeSingle(), p = data as Prospect | null; if (!p) return erreur("Ce prospect n'existe plus.", 404);
  const garde = async (site_etat: SiteEtat, site: string, rapport: Rapport | null) => { const c = { ...p, site_etat, site }, o = potentiel(c, rapport); const { error } = await m.b.from("prospects").update({ site_etat, site, rapport, score_site: rapport?.score ?? null, ...o, ...(p.statut === "a_analyser" && site_etat !== "inconnu" ? { statut: "a_contacter" } : {}) }).eq("id", p.id); if (error) throw error; await m.b.from("activites").insert({ prospect_id: p.id, type: "analyse", contenu: rapport?.score != null ? `Site noté ${rapport.score} sur 100` : rapport?.bloque ?? (site_etat === "aucun" ? "Aucun site trouvé" : site_etat === "panne" ? "Le site ne s'ouvre plus" : "Site trouvé") }); return Response.json({ site_etat, score: rapport?.score ?? null }); };
  try {
    let site = p.site; if (!site) { const v = await verifier({ nom: p.nom, ville: p.ville, tel: p.tel, site: "", email: p.email }, true); if (!v.site) return await garde("aucun", "", null); site = v.site; }
    try { const r = await analyser(site, p.categorie, m.id, p.id); return await garde(r.score == null ? (p.site_etat === "inconnu" ? "a_analyser" : p.site_etat) : r.score >= 75 ? "pro" : "ameliorer", site, r); }
    catch (e) { if (!(e instanceof AnalyseImpossible)) throw e; const v = await verifier({ nom: p.nom, ville: p.ville, tel: p.tel, site, email: p.email }, true); if (v.etat === "panne") return await garde("panne", site, null); return erreur(e.message, 502); }
  } catch (e) { console.error("analyse", (e as Error).message); return erreur("L'analyse n'a pas abouti. Réessaie dans une minute.", 500); }
}
