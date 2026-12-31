import "server-only";
import { createClient } from "@supabase/supabase-js"; import { chemin, service } from "./supabase"; import { chercher } from "./sources"; import { verifier } from "./reseau"; import { analyser } from "./analyse"; import { METIERS } from "./metiers";
/** Contrôle après une mise en ligne (variable CONTROLE="lat,lon,km,metier") : écrit seulement des totaux dans les journaux. */
export async function controle(c: string) {
  const [lat, lon, km, cat] = c.split(","), t = Date.now(), dit = (...x: unknown[]) => console.log("CONTROLE", `${Math.round((Date.now() - t) / 1000)}s`, ...x);
  try {
    // Un compte d'essai, retiré aussitôt : il prouve que connexion, base et anti-doublons marchent ensemble
    const A = service().auth.admin, email = `controle-${t}@example.com`, password = crypto.randomUUID(), u = await A.createUser({ email, password, email_confirm: true }); if (u.error) throw u.error;
    try {
      const b = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_ANON_KEY!, { global: { fetch: chemin }, auth: { persistSession: false } }), s = await b.auth.signInWithPassword({ email, password }), r = await b.rpc("ajouter_prospects", { lignes: [{ nom: "Essai" }, { nom: "Essai" }] });
      dit("connexion", !s.error, "base", JSON.stringify(r.data ? { ajoutes: r.data.ids.length, doublons: r.data.doublons } : r.error));
    } finally { await A.deleteUser(u.data.user.id); }
    // Le même parcours qu'un téléphone, par les vraies pages : lien personnel, accueil, recherche. Rien n'est ajouté.
    const U = `http://127.0.0.1:${process.env.PORT}/prospection`, o = await fetch(`${U}/ouvrir/${process.env.CLE_INSTALL}`, { redirect: "manual" }), cookie = o.headers.getSetCookie().map(x => x.split(";")[0]).join("; "); dit("lien", o.status, o.headers.get("location"));
    for (const p of ["", "/journee", "/recherche", "/prospects", "/reglages"]) { const r = await fetch(U + p, { headers: { cookie }, redirect: "manual" }), h = await r.text(); dit("page", p || "/", r.status, /pas pu s.ouvrir|ne répond pas/.test(h.replace(/<script[\s\S]*?<\/script>/g, "")) ? "ERREUR" : "ok"); }
    { const r = await fetch(`${U}/api/recherche`, { method: "POST", headers: { cookie, origin: `http://127.0.0.1:${process.env.PORT}`, "content-type": "application/json" }, body: JSON.stringify({ lieu: { nom: "", cp: "", insee: "", dep: "25", lat: +lat, lon: +lon }, km: 10, cats: ["garage", "coiffeur", "restaurant"], nom: "", page: 1 }) }), l = (await r.text()).trim().split("\n").pop()!, j = JSON.parse(l); dit("recherche en un appui", r.status, j.fini ? `${j.fini.liste.length} commerces` : l.slice(0, 200)); }
    const { liste, avis } = await chercher({ lieu: { nom: "", cp: "", insee: "", dep: "25", lat: +lat, lon: +lon }, km: +km, cats: [METIERS[cat] ? cat : "boulangerie"], nom: "", page: 1 }, e => dit(e));
    dit(liste.length, "commerces ;", liste.filter(x => x.tel).length, "avec téléphone ;", liste.filter(x => x.email).length, "avec e-mail ;", liste.filter(x => x.horaires).length, "avec horaires ;", avis.join(" "));
    const L = [...liste], V: { etat: string; site: string }[] = []; await Promise.all(Array.from({ length: 12 }, async () => { for (let x; (x = L.pop()); ) V.push(await verifier(x)); }));
    const n = (e: string) => V.filter(x => x.etat === e).length; dit("sans site", n("aucun"), "avec site", n("a_analyser"), "en panne", n("panne"));
    for (const x of V.filter(x => x.etat === "a_analyser").slice(0, 5)) try { const r = await analyser(x.site, cat, "controle", "essai"); dit("analyse", r.score, r.bloque ?? "", JSON.stringify(r.mesures), r.controles.filter(k => k.points < k.max).length, "défauts"); } catch (e) { dit("analyse impossible :", (e as Error).message); }
    dit("fini");
  } catch (e) { dit("ÉCHEC", (e as Error).message ?? e); }
}
