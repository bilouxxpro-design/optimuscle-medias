import "server-only";
import http from "node:http"; import https from "node:https"; import dns from "node:dns"; import net from "node:net"; import crypto from "node:crypto"; import fs from "node:fs"; import path from "node:path";
import { DOSSIER } from "./sources"; import { FOURNISSEUR, hote, PLATEFORME } from "./texte";
const OUVERT = process.env.RESEAU_LOCAL === "1"; // essais sur ma machine seulement
/** Adresse interne au serveur ou au réseau privé : jamais visitée */
export const interne = (ip: string): boolean => {
  if (net.isIPv6(ip)) { const m = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip); return m ? interne(m[1]) : !/^[23]/.test(ip) || /^2002:/i.test(ip) || /^2001:0?:/i.test(ip); }
  const [a, b] = ip.split(".").map(Number); return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b < 128) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b < 32) || (a === 192 && (b === 168 || b === 0)) || (a === 198 && (b === 18 || b === 19));
};
/** Résolution contrôlée au moment même de la connexion */
export const resout: net.LookupFunction = (h, o, cb) => { dns.lookup(h, { all: true }, (e, L) => { if (e) return cb(e, "", 4); if (!OUVERT && (!L.length || L.some(x => interne(x.address)))) return cb(new Error("adresse interdite"), "", 4); (o as { all?: boolean }).all ? (cb as any)(null, L) : cb(null, L[0].address, L[0].family); }); };
export const portOk = (p: string | number) => OUVERT || ["", "80", "443"].includes(String(p));

export type Page = { ko?: string; s?: number; u?: string; t?: string };
export function page(u: string, n = 0): Promise<Page> {
  return new Promise(ok => {
    let U: URL; try { U = new URL(u); } catch { return ok({ ko: "adresse" }); }
    if (!/^https?:$/.test(U.protocol) || !portOk(U.port) || (!OUVERT && net.isIP(U.hostname.replace(/[[\]]/g, "")))) return ok({ ko: "adresse" });
    const q = (U.protocol === "https:" ? https : http).get(U, { lookup: resout, timeout: 7000, headers: { "user-agent": "Mozilla/5.0 (compatible; verification-de-site)", accept: "text/html", "accept-language": "fr" } }, r => {
      if (r.statusCode! >= 300 && r.statusCode! < 400 && r.headers.location) { r.resume(); if (n >= 4) return ok({ ko: "boucle" }); let s; try { s = new URL(r.headers.location, U).href; } catch { return ok({ ko: "adresse" }); } return void page(s, n + 1).then(ok); }
      let t = ""; r.setEncoding("utf8"); const fin = () => ok({ s: r.statusCode, u: U.href, t }); r.on("data", d => { t += d; if (t.length > 4e5) { r.destroy(); fin(); } }); r.on("end", fin); r.on("error", fin);
    });
    const g = setTimeout(() => q.destroy(new Error("delai")), 12000); q.on("timeout", () => q.destroy(new Error("delai"))); q.on("error", (e: NodeJS.ErrnoException) => ok({ ko: e.code || e.message })); q.on("close", () => clearTimeout(g));
  });
}

/* ---------- Ce commerce a-t-il un site ? ---------- */
const GENERIC = new Set("le la les l un une du de des d et a au aux en sur chez sarl sas sasu eurl ei ets etablissement etablissements entreprise monsieur madame mr mme".split(" "));
const METIER = new Set("boulangerie patisserie boucherie charcuterie traiteur garage auto automobile automobiles coiffure coiffeur salon barber barbershop institut beaute restaurant pizzeria pizza snack kebab burger cafe bar brasserie fleuriste fleurs electricite electricien plomberie plombier chauffage peinture carrelage menuiserie toiture couverture maconnerie paysage paysagiste pneu pneus renovation batiment services service artisan maison artisanale hotel gite photo photographe optique ecole".split(" "));
const mots = (t: string) => t.replace(/œ/gi, "oe").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
function essais(nom: string, ville: string): string[] {
  const m = mots(nom).filter(x => !GENERIC.has(x)), v = mots(ville).join("-"), propre = m.filter(x => !METIER.has(x)), B = new Set<string>(), add = (a: string[]) => { if (a.length) { B.add(a.join("-")); B.add(a.join("")); } };
  add(m); add(mots(nom)); if (v) add([...m, v]); if (propre.length) { if (propre.join("").length >= 5) add(propre); if (v) add([...propre, v]); }
  return [...B].filter(x => x.length >= 5 && x.length <= 50).slice(0, 12).flatMap(x => [x + ".fr", x + ".com"]);
}
const brut = (h: string) => mots(h.replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/gi, " ")).join(" ");
/** Une page n'est la sienne que si son numéro, ou son nom et sa ville, y figurent */
function reconnu(p: Page, c: Cible): boolean {
  const nu = p.t!.replace(/[\s.\-()\u00a0]|&nbsp;/g, ""), d = c.tel.replace(/\D/g, "").replace(/^33/, "0"); if (d.length === 10 && (nu.includes(d) || nu.includes("+33" + d.slice(1)) || nu.includes("+330" + d.slice(1)))) return true;
  const T = ` ${brut(p.t!)} `; if (/domaine? (est )?a vendre|domain (is )?for sale|sedo|buy this domain|domain parking/.test(T.slice(0, 3000))) return false;
  const propre = mots(c.nom).filter(x => x.length > 2 && !GENERIC.has(x) && !METIER.has(x)), v = mots(c.ville).join(" "); return !!propre.length && v.length > 2 && propre.every(x => T.includes(` ${x} `)) && T.includes(v);
}
const resol = new dns.promises.Resolver({ timeout: 2500, tries: 2 });
const existe = (h: string) => (OUVERT ? new Promise<boolean>(ok => dns.lookup(h, e => ok(!e))) : resol.resolve4(h).then(L => !L.some(interne), () => false));
export type Cible = { nom: string; ville: string; tel: string; site: string; email: string };
export type Verdict = { etat: "a_analyser" | "panne" | "aucun" | "inconnu"; site: string };
type Cache = Record<string, { d: number; r: Verdict }>;
const g = globalThis as unknown as { sites?: Cache; sitesT?: NodeJS.Timeout }, F = () => path.join(/* turbopackIgnore: true */ DOSSIER, "sites.json");
const cache = (): Cache => (g.sites ??= (() => { try { return JSON.parse(fs.readFileSync(F(), "utf8")); } catch { return {} as Cache; } })() as Cache);
export async function verifier(x: Cible, force = false): Promise<Verdict> {
  const c = { nom: String(x.nom ?? "").slice(0, 160), ville: String(x.ville ?? "").slice(0, 80), tel: String(x.tel ?? "").slice(0, 30), site: String(x.site ?? "").slice(0, 300), email: String(x.email ?? "").slice(0, 120) }; if (!c.nom) return { etat: "inconnu", site: "" };
  const V = cache(), k = crypto.createHash("sha1").update(JSON.stringify(c)).digest("hex"), v = V[k]; if (!force && v && Date.now() - v.d < 14 * 864e5) return v.r;
  let r: Verdict | null = null, mort = "";
  if (hote(c.site)) {
    const u = /^https?:/i.test(c.site) ? c.site : "https://" + c.site; let p = await page(u); if (p.ko && u.startsWith("https:")) p = await page(u.replace("https:", "http:")); const h = hote(p.u ?? "");
    if (p.ko === "ENOTFOUND" || [404, 410].includes(p.s ?? 0) || /(^|\.)google\.\w+$/.test(h)) mort = u; else if (!PLATEFORME.test(h)) r = { etat: "a_analyser", site: p.u ?? u };
  }
  if (!r) {
    const E = essais(c.nom, c.ville), dm = /@([a-z0-9.-]+\.[a-z]{2,})$/i.exec(c.email)?.[1]?.toLowerCase(); if (dm && !/^(gmail|orange|wanadoo|hotmail|outlook|live|yahoo|free|sfr|laposte|icloud|neuf|bbox|msn|aol|gmx|me|numericable|club-internet)\./.test(dm)) E.unshift(dm);
    for (const h of (await Promise.all(E.map(async h => ((await existe(h)) ? h : "")))).filter(Boolean)) { let p = await page("https://" + h); if (p.ko) p = await page("http://" + h); if (p.ko || (p.s ?? 0) >= 400 || !p.t) continue; const f = hote(p.u); if (PLATEFORME.test(f) || FOURNISSEUR.test(f)) continue; if (reconnu(p, c)) { r = { etat: "a_analyser", site: p.u! }; break; } }
  }
  r ??= mort ? { etat: "panne", site: mort } : { etat: "aucun", site: "" };
  V[k] = { d: Date.now(), r }; clearTimeout(g.sitesT); g.sitesT = setTimeout(() => { g.sites = Object.fromEntries(Object.entries(V as Cache).filter(e => Date.now() - e[1].d < 14 * 864e5).slice(-30000)); try { fs.writeFileSync(F(), JSON.stringify(g.sites)); } catch {} }, 3000); return r;
}
