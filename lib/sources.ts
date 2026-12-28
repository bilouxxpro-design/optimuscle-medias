import "server-only";
import fs from "node:fs"; import path from "node:path"; import zlib from "node:zlib";
import { asyncBufferFromUrl, parquetMetadataAsync, parquetReadObjects } from "hyparquet"; import { compressors } from "hyparquet-compressors";
import { METIERS } from "./metiers"; import { beau, courriel, distance, horaires, hote, lienSur, memeNom, norm, tel, vraiSite } from "./texte";
import { potentiel } from "./potentiel"; import type { Trouve } from "./types";

export const DOSSIER = process.env.DONNEES || "/donnees";
const GEO = process.env.API_GEO || "https://geo.api.gouv.fr", REG = process.env.API_REGISTRE || "https://recherche-entreprises.api.gouv.fr", OSM = process.env.API_OSM || "https://public.opendatasoft.com";
const pause = (ms: number) => new Promise(r => setTimeout(r, ms));
export class ErreurSource extends Error {}
async function json(u: string, essais = 3): Promise<any> {
  for (let i = 1; ; i++) {
    let s = 0;
    try { const r = await fetch(u, { signal: AbortSignal.timeout(20000), headers: { accept: "application/json" }, cache: "no-store" }); if (r.ok) return await r.json(); s = r.status; } catch { s = 0; }
    if (i >= essais || (s && s < 500 && s !== 429)) throw new ErreurSource(s ? `réponse ${s}` : "pas de réponse");
    await pause(1000 * i);
  }
}

/* ---------- lieux ---------- */
export type Lieu = { nom: string; cp: string; lat: number; lon: number; insee: string; dep: string };
export async function lieux(q: string): Promise<Lieu[]> {
  q = q.trim(); if (q.length < 2) return [];
  const j = await json(`${GEO}/communes?${/^\d{5}$/.test(q) ? "codePostal" : "nom"}=${encodeURIComponent(q)}&fields=nom,code,centre,codesPostaux,codeDepartement&boost=population&limit=6`);
  return (j as any[]).filter(x => x.centre).map(x => ({ nom: x.nom, cp: /^\d{5}$/.test(q) ? q : (x.codesPostaux?.[0] ?? ""), lat: x.centre.coordinates[1], lon: x.centre.coordinates[0], insee: x.code, dep: x.codeDepartement }));
}

/* ---------- Overture Maps (données ouvertes), lu par zones gardées 35 jours ---------- */
const S3 = process.env.API_OVERTURE || "https://overturemaps-us-west-2.s3.amazonaws.com/", PAS = 0.2, AGE = 35 * 864e5;
type Ov = { n: string; t: string; w: string; f: string; i: string; m: string; p: string; a: string; v: string; z: string; c: number; x: number; b: string; la: number; lo: number };
type Index = { fait: number; v: string; F: { k: string; s: number }[]; g: number[][] };
const G = globalThis as unknown as { ov?: { idx?: Index; cours?: Promise<Index>; file: Promise<unknown> } }; const O = (G.ov ??= { file: Promise.resolve() });
const rep = (d: string) => { const p = path.join(/* turbopackIgnore: true */ DOSSIER, d); fs.mkdirSync(p, { recursive: true }); return p; };
async function index(): Promise<Index> {
  const f = path.join(rep("zones"), "index.json"); O.idx ??= (() => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return undefined; } })();
  if (O.idx && Date.now() - O.idx.fait < AGE) return O.idx;
  O.cours ??= (async () => {
    const v = [...(await (await fetch(S3 + "?list-type=2&delimiter=/&prefix=release/")).text()).matchAll(/<Prefix>release\/([\d.-]+)\/<\/Prefix>/g)].map(x => x[1]).sort().at(-1);
    const x = await (await fetch(`${S3}?list-type=2&prefix=release/${v}/theme=places/type=place/`)).text();
    const F = [...x.matchAll(/<Key>([^<]+\.parquet)<\/Key>.*?<Size>(\d+)/gs)].map(y => ({ k: y[1], s: +y[2] })); if (!v || !F.length) throw new ErreurSource("Overture vide");
    const g: number[][] = [];
    for (const [i, y] of F.entries()) {
      const md = await parquetMetadataAsync(await asyncBufferFromUrl({ url: S3 + y.k, byteLength: y.s })); let r = 0;
      for (const q of md.row_groups) {
        const n = Number(q.num_rows), s = (c: string) => q.columns.find(z => z.meta_data!.path_in_schema.join(".") === "bbox." + c)!.meta_data!.statistics!;
        const b = [s("xmin").min_value, s("ymin").min_value, s("xmax").max_value ?? s("xmin").max_value, s("ymax").max_value ?? s("ymin").max_value].map(Number);
        if (b[0] < 10 && b[2] > -6 && b[1] < 52 && b[3] > 41) g.push([i, r, r + n, ...b]); r += n;
      }
    }
    const I = { fait: Date.now(), v, F, g }; fs.writeFileSync(f, JSON.stringify(I)); return I;
  })().finally(() => { O.cours = undefined; });
  try { return (O.idx = await O.cours); } catch (e) { if (O.idx) return O.idx; throw e; }
}
/** Une lecture lourde à la fois, pour ménager la mémoire du serveur */
const enFile = <T,>(f: () => Promise<T>): Promise<T> => { const p = O.file.then(f, f); O.file = p.catch(() => {}); return p; };
async function zone(x: number, y: number): Promise<Ov[]> {
  const f = path.join(rep("zones"), `v2_${x}_${y}.gz`), lu = () => { try { if (Date.now() - fs.statSync(f).mtimeMs < AGE) return JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString()) as Ov[]; } catch {} };
  const deja = lu(); if (deja) return deja;
  return enFile(async () => {
    const la = lu(); if (la) return la;
    const I = await index(), b = [x * PAS, y * PAS, (x + 1) * PAS, (y + 1) * PAS], R: Ov[] = [], par: Record<number, number[][]> = {};
    for (const g of I.g) if (g[3] < b[2] && g[5] >= b[0] && g[4] < b[3] && g[6] >= b[1]) (par[g[0]] ??= []).push(g);
    for (const i in par) {
      const file = await asyncBufferFromUrl({ url: S3 + I.F[i].k, byteLength: I.F[i].s }), metadata = await parquetMetadataAsync(file);
      for (const [, a, z] of par[i]) {
        const o = { file, metadata, compressors }, bb: any[] = await parquetReadObjects({ ...o, columns: ["bbox"], rowStart: a, rowEnd: z }), n: number[] = [];
        bb.forEach((r, j) => { const q = r.bbox; if (q.xmin >= b[0] && q.xmin < b[2] && q.ymin >= b[1] && q.ymin < b[3]) n.push(j); }); if (!n.length) continue;
        const L: any[] = await parquetReadObjects({ ...o, useOffsetIndex: true, columns: ["names", "taxonomy", "websites", "socials", "emails", "phones", "addresses", "confidence", "operating_status", "brand", "bbox"], rowStart: a + n[0], rowEnd: a + n.at(-1)! + 1 });
        for (const j of n) {
          const r = L[j - n[0]], d = r.addresses?.[0] ?? {}, so: string[] = r.socials ?? []; if (!r.names?.primary || (d.country && d.country !== "FR")) continue;
          R.push({ n: r.names.primary, t: r.taxonomy?.primary ?? "", w: r.websites?.[0] ?? "", f: so.find(u => /facebook/.test(u)) ?? "", i: so.find(u => /instagram/.test(u)) ?? "", m: r.emails?.[0] ?? "", p: r.phones?.[0] ?? "", a: d.freeform ?? "", v: d.locality ?? "", z: d.postcode ?? "", c: Math.round((r.confidence ?? 0) * 100), x: /closed/.test(r.operating_status ?? "") ? 1 : 0, b: r.brand?.names?.primary ?? "", la: r.bbox.ymin, lo: r.bbox.xmin });
        }
      }
    }
    fs.writeFileSync(f, zlib.gzipSync(JSON.stringify(R))); return R;
  });
}
export async function overture(lat: number, lon: number, km: number): Promise<Ov[]> {
  const dy = km / 111.2, dx = km / (111.2 * Math.cos((lat * Math.PI) / 180)), R: Ov[] = [];
  for (let x = Math.floor((lon - dx) / PAS); x <= Math.floor((lon + dx) / PAS); x++) for (let y = Math.floor((lat - dy) / PAS); y <= Math.floor((lat + dy) / PAS); y++) for (const o of await zone(x, y)) if (Math.hypot((o.lo - lon) / dx, (o.la - lat) / dy) <= 1.05) R.push(o);
  return R;
}

/* ---------- OpenStreetMap ---------- */
const oq = (s: string) => `"${s.replace(/["\\]/g, " ")}"`;
async function osm(lat: number, lon: number, km: number, types: string[], nom = ""): Promise<any[]> {
  const w = [`within_distance(meta_geo_point, geom'POINT(${lon} ${lat})', ${km}km)`]; if (types.length) w.push(`type in (${types.map(oq).join(",")})`); if (nom) w.push(`search(name, ${oq(nom)})`);
  if (!types.length && !nom) return [];
  let o: any[] = [], n = 1;
  while (o.length < n && o.length < 1000) { const j = await json(`${OSM}/api/explore/v2.1/catalog/datasets/osm-france-shop-craft-office/records?limit=100&offset=${o.length}&where=${encodeURIComponent(w.join(" and "))}`); n = j.total_count; if (!j.results?.length) break; o = o.concat(j.results); }
  return o;
}
/* ---------- Registre officiel des entreprises ---------- */
async function registre(u: string, pages: number, dit?: (p: number, n: number) => void): Promise<{ o: any[]; tot: number }> {
  let o: any[] = [], p = 1, max = 1, tot = 0;
  do { const j = await json(`${REG}${u}&per_page=25&page=${p}`); o = o.concat(j.results ?? []); tot = j.total_results; max = Math.min(j.total_pages || 1, pages); dit?.(p, max); p++; await pause(170); } while (p <= max);
  return { o, tot };
}

const vide = (): Trouve => ({ cle: "", nom: "", categorie: "autre", adresse: "", cp: "", ville: "", lat: null, lon: null, tel: "", email: "", site: "", reseaux: {}, horaires: "", siret: "", reseau: "", societe: null, salaries: null, cree_entreprise: null, sources: [], site_etat: "inconnu", potentiel: 0, raisons: [], km: null, verifie: false });
const source = (c: Trouve, s: string) => { if (!c.sources.includes(s)) c.sources.push(s); };
const rue = (a: string) => { const m = /^\s*(\d+)\s*(?:bis|ter|b|t)?,?\s+([^,]+)/i.exec(a); if (!m) return ""; const w = norm(m[2]).split(" ").filter(x => x.length > 2 && !/^(rue|avenue|ave|place|route|boulevard|impasse|chemin|allee|faubourg|fbg|\d{5})$/.test(x)); return w.length ? m[1] + w.at(-1) : ""; };
const proche = (c: Trouve, la: number, lo: number, km: number) => c.lat != null && c.lon != null && distance(c.lat, c.lon, la, lo) < km;
/** On complète seulement ce qui manque, sans jamais remplacer */
function complete(c: Trouve, w: Ov) {
  c.tel ||= tel(w.p); c.email ||= courriel(w.m); c.site ||= vraiSite(w.w);
  c.reseaux = { ...(w.f && { facebook: lienSur(w.f) }), ...(w.i && { instagram: lienSur(w.i) }), ...c.reseaux }; const p = lienSur(w.w); if (p && !vraiSite(w.w)) { const h = hote(p); if (/facebook/.test(h)) c.reseaux.facebook ||= p; else if (/instagram/.test(h)) c.reseaux.instagram ||= p; else c.reseaux.autre ||= p; }
  if (!c.adresse && w.a) c.adresse = beau(w.a); c.cp ||= w.z; c.ville ||= beau(w.v); c.reseau ||= w.b; source(c, "Overture Maps");
}
const categorieDe = (cats: string[], f: (k: string) => boolean) => cats.find(f) ?? "autre";
/** Réunit les trois annuaires en une seule liste, sans doublon. Les entreprises qui refusent la prospection sont retirées. */
function fusion(S: any[], Q: any[], W: Ov[], cats: string[], centre: { lat: number; lon: number } | null, km: number, nom: string): { liste: Trouve[]; refus: number } {
  const L: Trouve[] = [], parS = new Map<string, Trouve>(), non: { s: string; n: string; la: number; lo: number }[] = [], toutes = Object.keys(METIERS), villes = new Map<string, string>(); let refus = 0;
  for (const o of Q) if (o.meta_name_com) villes.set(norm(o.meta_name_com), o.meta_name_com);
  for (const s of S) {
    if (s.etat_administratif !== "A") continue;
    const liste = s.matching_etablissements?.length ? s.matching_etablissements : s.siege ? [s.siege] : [];
    for (const t of liste) {
      const naf = t.activite_principale ?? s.activite_principale, cat = categorieDe(cats.length ? cats : toutes, k => METIERS[k].naf.includes(naf));
      if (t.etat_administratif !== "A" || (cats.length && cat === "autre")) continue;
      const par = (String(s.nom_complet).match(/\(([^()]+)\)\s*$/) ?? [])[1], ens = t.liste_enseignes?.[0] || t.nom_commercial || par || s.nom_raison_sociale || s.nom_complet, la = +t.latitude, lo = +t.longitude;
      if (s.opposition_diffusion_commerciale || (s.statut_diffusion && s.statut_diffusion !== "O") || (t.statut_diffusion_etablissement && t.statut_diffusion_etablissement !== "O")) { refus++; non.push({ s: t.siret, n: ens, la, lo }); continue; }
      if (parS.has(t.siret)) continue;
      const ville = villes.get(norm(t.libelle_commune)) ?? beau(t.libelle_commune), brut = String(t.adresse ?? ""), i = brut.lastIndexOf(` ${t.code_postal} `);
      const c: Trouve = { ...vide(), cle: t.siret, siret: t.siret, categorie: cat, nom: beau(ens).slice(0, 160), adresse: beau(i > 0 ? brut.slice(0, i) : ""), cp: t.code_postal ?? "", ville, lat: Number.isFinite(la) && t.latitude ? la : null, lon: Number.isFinite(lo) && t.longitude ? lo : null, cree_entreprise: t.date_creation || s.date_creation || null, societe: !String(s.nature_juridique).startsWith("1"), salaries: t.caractere_employeur === "O", sources: ["Registre des entreprises"] };
      parS.set(t.siret, c); L.push(c);
    }
  }
  const interdit = (n: string, la: number, lo: number, s = "") => non.some(x => (s && x.s === s) || (memeNom(x.n, n) && distance(x.la, x.lo, la, lo) < 0.35)), prisO = new Set<Trouve>();
  for (const o of Q) {
    if (!o.name || !o.meta_geo_point) continue; const { lat: la, lon: lo } = o.meta_geo_point, sir = String(o.siret ?? "").replace(/\D/g, "").slice(0, 14); if (interdit(o.name, la, lo, sir)) continue;
    let c = parS.get(sir) ?? L.find(x => !prisO.has(x) && memeNom(x.nom, o.name) && proche(x, la, lo, 0.35));
    if (!c) { c = { ...vide(), cle: "osm-" + o.meta_osm_id, siret: /^\d{14}$/.test(sir) ? sir : "", categorie: categorieDe(cats.length ? cats : toutes, k => METIERS[k].osm.includes(o.type)), nom: String(o.name).slice(0, 160), ville: o.meta_name_com ?? "", lat: la, lon: lo }; L.push(c); }
    prisO.add(c); c.nom = String(o.name).slice(0, 160); c.tel = tel(o.phone) || c.tel; c.email = courriel(o.email) || c.email; c.site = vraiSite(o.website) || c.site; c.horaires = horaires(o.opening_hours); c.reseau = o.brand || c.reseau;
    if (o.facebook) c.reseaux.facebook = lienSur(o.facebook); source(c, "OpenStreetMap");
  }
  const pr = W.filter(w => !w.x), pris = new Set<Ov>();
  for (const c of L) {
    let w = pr.filter(x => !pris.has(x) && memeNom(c.nom, x.n) && proche(c, x.la, x.lo, 0.35)).sort((a, b) => b.c - a.c)[0];
    if (!w && rue(c.adresse) && METIERS[c.categorie]) { const q = pr.filter(x => !pris.has(x) && METIERS[c.categorie].ov.test(x.t) && rue(x.a) === rue(c.adresse) && proche(c, x.la, x.lo, 0.5)); if (q.length === 1) { w = q[0]; if (!prisO.has(c)) c.nom = w.n.slice(0, 160); } }
    if (w) { pris.add(w); complete(c, w); }
  }
  const tels = new Set(L.map(c => c.tel).filter(Boolean));
  for (const w of pr) {
    if (pris.has(w) || w.c < 60 || !centre || distance(centre.lat, centre.lon, w.la, w.lo) > km) continue;
    const cat = categorieDe(cats.length ? cats : toutes, k => METIERS[k].ov.test(w.t)); if ((cats.length || !nom) && cat === "autre") continue; if (nom && !memeNom(w.n, nom)) continue;
    const t = tel(w.p); if (norm(w.n).length < 2 || interdit(w.n, w.la, w.lo) || (t && tels.has(t)) || L.some(c => memeNom(c.nom, w.n) && proche(c, w.la, w.lo, 0.35))) continue;
    const c: Trouve = { ...vide(), cle: `ov-${norm(w.n).slice(0, 30)}-${w.la.toFixed(4)}-${w.lo.toFixed(4)}`, categorie: cat, nom: w.n.slice(0, 160), lat: w.la, lon: w.lo }; complete(c, w); if (c.tel) tels.add(c.tel); L.push(c);
  }
  for (const c of L) { if (centre && c.lat != null && c.lon != null) c.km = Math.round(distance(centre.lat, centre.lon, c.lat, c.lon) * 10) / 10; if (c.site) c.site_etat = "a_analyser"; Object.assign(c, potentiel(c)); }
  return { liste: centre ? L.filter(c => c.km == null || c.km <= km * 1.05) : L, refus };
}

export type Demande = { lieu: Lieu | null; km: number; cats: string[]; nom: string; page: number };
export type Reponse = { liste: Trouve[]; avis: string[]; total: number; suite: boolean };
export async function chercher(d: Demande, dit: (t: string) => void): Promise<Reponse> {
  const cats = d.cats.filter(k => Object.hasOwn(METIERS, k)), nom = d.nom.trim().slice(0, 80), naf = [...new Set(cats.flatMap(k => METIERS[k].naf))], types = [...new Set(cats.flatMap(k => METIERS[k].osm))], avis: string[] = [];
  if (!d.lieu) {
    // Toute la France : le registre officiel, page par page ; téléphone et site sont complétés ensuite, commerce par commerce
    if (!nom && !naf.length) throw new ErreurSource("Pour chercher dans toute la France, choisis un métier ou un nom.");
    dit("Je lis le registre des entreprises…"); const p = Math.min(400, Math.max(1, d.page));
    const j = await json(`${REG}/search?${nom ? `q=${encodeURIComponent(nom)}&` : ""}${naf.length ? `activite_principale=${naf.join(",")}&` : ""}etat_administratif=A&per_page=25&page=${p}`), x = fusion(j.results ?? [], [], [], cats, null, 0, nom);
    if (x.refus) avis.push(x.refus > 1 ? `${x.refus} entreprises retirées : elles refusent la prospection.` : "1 entreprise retirée : elle refuse la prospection.");
    return { liste: x.liste, avis, total: j.total_results ?? 0, suite: p < Math.min(400, j.total_pages ?? 1) };
  }
  const { lat, lon } = d.lieu, km = Math.min(50, Math.max(1, d.km)); if (!nom && !naf.length) throw new ErreurSource("Choisis au moins un métier, ou écris un nom.");
  dit("Je lis les annuaires…");
  const [a, b, c] = await Promise.allSettled([
    nom ? registre(`/search?q=${encodeURIComponent(nom)}&departement=${d.lieu.dep}&etat_administratif=A${naf.length ? `&activite_principale=${naf.join(",")}` : ""}`, 3) : registre(`/near_point?lat=${lat}&long=${lon}&radius=${km}&activite_principale=${naf.join(",")}`, 24, (p, n) => dit(`Registre des entreprises : page ${p} sur ${n}…`)),
    osm(lat, lon, km, types, nom), overture(lat, lon, km),
  ]);
  if (a.status === "rejected" && b.status === "rejected" && c.status === "rejected") throw new ErreurSource("Les annuaires ne répondent pas. Réessaie dans une minute.");
  dit("Je réunis les informations et je retire les doublons…");
  const x = fusion(a.status === "fulfilled" ? a.value.o : [], b.status === "fulfilled" ? b.value : [], c.status === "fulfilled" ? c.value : [], cats, { lat, lon }, km, nom);
  if (a.status === "rejected") avis.push("Le registre officiel ne répond pas : l'activité des commerces n'est pas vérifiée."); else if (!nom && a.value.tot > a.value.o.length) avis.push(`Zone très dense : ${a.value.o.length} entreprises lues sur ${a.value.tot}. Réduis le rayon ou choisis un seul métier pour tout voir.`);
  if (b.status === "rejected") avis.push("OpenStreetMap ne répond pas : il peut manquer des horaires et des numéros."); if (c.status === "rejected") avis.push("Overture Maps ne répond pas : il peut manquer des numéros et des sites.");
  if (x.refus) avis.push(x.refus > 1 ? `${x.refus} entreprises retirées : elles refusent la prospection.` : "1 entreprise retirée : elle refuse la prospection.");
  x.liste.sort((p, q) => q.potentiel - p.potentiel || (p.km ?? 0) - (q.km ?? 0)); return { liste: x.liste, avis, total: x.liste.length, suite: false };
}
/** Complète un commerce connu (téléphone, site, adresse, horaires) à partir de sa position ou de sa ville */
export async function completer<T extends Partial<Trouve> & { nom: string }>(c: T): Promise<Partial<Trouve>> {
  let lat = c.lat ?? null, lon = c.lon ?? null, km = 0.5; if (lat == null || lon == null) { const l = c.ville ? (await lieux(c.cp || c.ville))[0] : null; if (!l) return {}; lat = l.lat; lon = l.lon; km = 8; }
  const x: Trouve = { ...vide(), ...c, reseaux: { ...(c.reseaux ?? {}) }, sources: [...(c.sources ?? [])] } as Trouve;
  const [a, b] = await Promise.allSettled([overture(lat, lon, km), osm(lat, lon, km, [], c.nom)]);
  if (b.status === "fulfilled") { const o = b.value.find(o => memeNom(o.name, c.nom)); if (o) { x.tel ||= tel(o.phone); x.email ||= courriel(o.email); x.site ||= vraiSite(o.website); x.horaires ||= horaires(o.opening_hours); if (o.facebook) x.reseaux.facebook ||= lienSur(o.facebook); x.reseau ||= o.brand ?? ""; source(x, "OpenStreetMap"); } }
  if (a.status === "fulfilled") { const w = a.value.filter(w => !w.x && memeNom(w.n, c.nom)).sort((p, q) => q.c - p.c)[0]; if (w) { complete(x, w); x.lat ??= w.la; x.lon ??= w.lo; } }
  return { tel: x.tel, email: x.email, site: x.site, horaires: x.horaires, adresse: x.adresse, cp: x.cp, ville: x.ville, reseaux: x.reseaux, reseau: x.reseau, sources: x.sources, lat: x.lat, lon: x.lon };
}
