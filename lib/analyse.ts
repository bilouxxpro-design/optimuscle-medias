import "server-only";
import dns from "node:dns/promises"; import fs from "node:fs"; import path from "node:path"; import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { DOSSIER } from "./sources"; import { hote, PLATEFORME } from "./texte"; import { METIERS } from "./metiers"; import type { Controle, Rapport } from "./types";
export class AnalyseImpossible extends Error {}
export const captures = (user: string) => { const d = path.join(/* turbopackIgnore: true */ DOSSIER, "captures", user); fs.mkdirSync(d, { recursive: true }); return d; };
async function navigateur(): Promise<Browser> {
  const u = new URL(process.env.NAVIGATEUR || "http://127.0.0.1:9222"); try { const { address } = await dns.lookup(u.hostname, { family: 4 }); return await puppeteer.connect({ browserURL: `http://${address}:${u.port}`, defaultViewport: null, protocolTimeout: 30000 }); } catch { throw new AnalyseImpossible("Le navigateur d'analyse ne répond pas. Réessaie dans une minute."); }
}
/** Ce que la page montre vraiment, mesuré dans un vrai navigateur */
function relever(mots: string[]) {
  const vus = (e: Element) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== "hidden" && s.display !== "none" && +s.opacity > 0.1; };
  const norm = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(), H = innerHeight, corps = document.body?.innerText ?? "", T = norm(corps);
  const lum = (c: number[]) => { const [r, g, b] = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }, rgb = (s: string) => (s.match(/[\d.]+/g) ?? []).map(Number);
  let car = 0, petits = 0, peuLisibles = 0, juges = 0; const polices = new Set<string>(); const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(), i = 0; n && i < 4000; n = w.nextNode(), i++) {
    const t = (n.textContent ?? "").trim(), e = n.parentElement; if (t.length < 2 || !e || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(e.tagName) || !vus(e)) continue; const s = getComputedStyle(e), f = parseFloat(s.fontSize); car += t.length; if (f < 13) petits += t.length; polices.add(s.fontFamily.split(",")[0].replace(/["']/g, "").trim());
    let p: Element | null = e, fond: number[] | null = null; while (p) { const c = getComputedStyle(p); if (c.backgroundImage !== "none") { fond = null; break; } const b = rgb(c.backgroundColor); if (b.length >= 3 && (b[3] ?? 1) > 0.95) { fond = b; break; } p = p.parentElement; if (!p) fond = [255, 255, 255]; }
    const tx = rgb(s.color); if (fond && tx.length >= 3 && (tx[3] ?? 1) > 0.95) { const a = lum(tx.slice(0, 3)), b = lum(fond.slice(0, 3)), k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); juges += t.length; if (k < 3.5) peuLisibles += t.length; }
  }
  const act = [...document.querySelectorAll<HTMLElement>("a,button,input[type=submit]")].filter(vus), txt = (e: HTMLElement) => norm(e.innerText || (e as HTMLInputElement).value || e.getAttribute("aria-label") || ""), VERBE = /(appel|contact|devis|reserv|rendez|rdv|command|achet|demand|ecri|itineraire|prendre|inscri|essai|estimat)/;
  const bout = act.filter(e => VERBE.test(txt(e)) || /^(tel|mailto|sms):/.test((e as HTMLAnchorElement).href ?? "")), imgs = [...document.images].filter(vus), gr = imgs.filter(i => i.getBoundingClientRect().width > 120), minis = act.filter(e => { const r = e.getBoundingClientRect(); return r.height < 32 && r.width < 200 && getComputedStyle(e).display !== "inline"; });
  const an = [...corps.matchAll(/(?:©|copyright)[^\d]{0,30}(?:(?:19|20)\d\d\s*[-–]\s*)?((?:19|20)\d\d)/gi)].map(m => +m[1]);
  return {
    titre: document.title.trim(), description: document.querySelector<HTMLMetaElement>('meta[name="description"]')?.content?.trim() ?? "", vue: /width\s*=\s*device-width/.test(document.querySelector<HTMLMetaElement>('meta[name="viewport"]')?.content ?? ""),
    deborde: Math.max(document.documentElement.scrollWidth, document.body?.scrollWidth ?? 0) - innerWidth, car, petits, juges, peuLisibles, polices: polices.size, h1: document.querySelectorAll("h1").length, titres: document.querySelectorAll("h2,h3").length,
    mots: corps.split(/\s+/).filter(x => x.length > 1).length, haut: bout.filter(e => { const r = e.getBoundingClientRect(); return r.top < H && r.bottom > 0; }).length, boutons: bout.length, actions: act.length, minis: minis.length,
    tel: !!document.querySelector('a[href^="tel:"]'), telTexte: /(?:\+33|0)\s?[1-9](?:[\s.\-]?\d{2}){4}/.test(corps), ecrire: !!document.querySelector('a[href^="mailto:"],form textarea') || act.some(e => /contact/.test(txt(e))), adresse: /\b\d{5}\b/.test(corps), horaires: /(lundi|mardi|mercredi|samedi|horaires|\d{1,2}\s?h\s?(\d\d)?\s?[-–à])/i.test(corps),
    prix: /\d\s?(€|euros)/i.test(corps), services: /(service|prestation|tarif|carte|menu|savoir-faire|realisation|produit|nos |galerie)/.test(T), metier: mots.filter(m => T.includes(m)).length, grandes: gr.length, cassees: imgs.filter(i => i.complete && !i.naturalWidth && i.src).length, fondImage: [...document.querySelectorAll("section,div,header")].slice(0, 400).some(e => vus(e) && /url\(/.test(getComputedStyle(e).backgroundImage) && e.getBoundingClientRect().width > 300),
    annee: an.length ? Math.max(...an) : 0, vieux: !!document.querySelector("font,marquee,center,frameset,embed[type*=flash]") || document.querySelectorAll("table table").length > 1, defi: /(verify you are human|checking your browser|verification que vous etes humain|just a moment|acces refuse|access denied|enable javascript and cookies)/.test(T.slice(0, 1500)), attente: /(site en construction|en maintenance|bientot disponible|coming soon|domaine est (a vendre|reserve))/.test(T.slice(0, 1500)) && corps.length < 1500,
  };
}
type Releve = ReturnType<typeof relever>;
async function visite(b: Browser, url: string, tel: boolean, mots: string[], photo: string) {
  const ctx = await b.createBrowserContext(); try {
    const p: Page = await ctx.newPage(); await p.setViewport(tel ? { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1.5 } : { width: 1366, height: 860 });
    await p.setUserAgent({ userAgent: tel ? "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1" : "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36" }); await p.setExtraHTTPHeaders({ "accept-language": "fr-FR,fr;q=0.9" });
    p.on("dialog", d => void d.dismiss().catch(() => {})); const cdp = await p.createCDPSession(); await cdp.send("Network.enable"); let poids = 0; cdp.on("Network.loadingFinished", e => { poids += e.encodedDataLength; });
    await p.evaluateOnNewDocument(() => { (window as any).__lcp = 0; try { new PerformanceObserver(l => { for (const e of l.getEntries()) (window as any).__lcp = e.startTime; }).observe({ type: "largest-contentful-paint", buffered: true }); } catch {} });
    const r = await p.goto(url, { waitUntil: "load", timeout: 25000 }).catch((e: Error) => { if (/timeout/i.test(e.message)) return "lent" as const; throw e; }); await new Promise(x => setTimeout(x, 1500));
    const v: Releve = await p.evaluate(relever, mots), t = await p.evaluate(() => { const n = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming; return { lcp: (window as any).__lcp as number, fin: n?.loadEventEnd || performance.now(), dcl: n?.domContentLoadedEventEnd || 0 }; });
    await p.screenshot({ path: photo as `${string}.jpeg`, type: "jpeg", quality: 72 });
    return { v, statut: r === "lent" || !r ? 0 : r.status(), lent: r === "lent", url: p.url(), ms: Math.round(r === "lent" ? 25000 : t.lcp || t.fin), ko: Math.round(poids / 1024) };
  } finally { await ctx.close().catch(() => {}); }
}
const G = globalThis as unknown as { anal?: Promise<unknown> };
/** Une seule analyse à la fois : le serveur est petit */
export function analyser(url: string, categorie: string, user: string, id: string): Promise<Rapport> { const f = () => faire(url, categorie, user, id), p = (G.anal ?? Promise.resolve()).then(f, f); G.anal = p.catch(() => {}); return p; }
async function faire(url: string, categorie: string, user: string, id: string): Promise<Rapport> {
  const mots = [...(METIERS[categorie]?.services ?? []), METIERS[categorie]?.un ?? ""].flatMap(s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/[^a-z]+/)).filter(x => x.length > 4), d = captures(user), b = await navigateur();
  try {
    let m, o; const M = path.join(d, id + "-m.jpeg"), D = path.join(d, id + "-d.jpeg");
    try { m = await visite(b, url, true, mots, M); o = await visite(b, m.url, false, mots, D); } catch (e) { const t = String((e as Error).message); throw new AnalyseImpossible(/net::ERR_(NAME|CONNECTION|ADDRESS|TUNNEL|EMPTY|TIMED|PROXY)/.test(t) ? "Le site ne répond pas." : /ERR_CERT|ERR_SSL/.test(t) ? "Le certificat de sécurité du site n'est pas valable : les visiteurs voient une alerte." : "La page n'a pas pu être lue."); }
    const base = { le: new Date().toISOString(), url: m.url, captures: true, mesures: { chargement_ms: m.ms, poids_ko: m.ko, mots: m.v.mots, police_min: 0 } };
    if (PLATEFORME.test(hote(m.url))) return { ...base, score: null, controles: [], bloque: "L'adresse renvoie vers une plateforme, pas vers un site à lui." };
    if (m.v.defi || [401, 403, 429, 503].includes(m.statut)) return { ...base, score: null, controles: [], bloque: "Le site bloque les visites automatiques. Regarde-le toi-même et classe-le à la main." };
    if (m.statut >= 400) throw new AnalyseImpossible(`Le site affiche une erreur (${m.statut}).`);
    const c = noter(m.v, o.v, m); if (m.v.attente) return { ...base, score: 10, controles: [{ theme: "Contenu", points: 0, max: 100, constat: "La page dit que le site est en construction ou indisponible.", conseil: "Mettre en ligne un vrai site, même simple." }] };
    return { ...base, controles: c, score: Math.round(c.reduce((a, x) => a + x.points, 0)) };
  } finally { await b.disconnect(); }
}
/** Barème sur 100. Chaque ligne vient d'une mesure ; « Design » note des indices visibles, pas le goût. */
export function noter(m: Releve, o: Releve, x: { ms: number; ko: number; url: string; lent: boolean }): Controle[] {
  const C: Controle[] = [], n = (theme: string, max: number, points: number, constat: string, conseil?: string) => C.push({ theme, max, points: Math.max(0, Math.min(max, Math.round(points))), constat, ...(points < max && conseil ? { conseil } : {}) });
  n("Mobile", 8, m.vue ? 8 : 0, m.vue ? "La page est réglée pour les téléphones." : "La page n'est pas prévue pour les téléphones : elle s'affiche en tout petit.", "Refaire la page pour qu'elle s'adapte à l'écran du téléphone.");
  n("Mobile", 8, m.deborde <= 4 ? 8 : m.deborde <= 40 ? 4 : 0, m.deborde <= 4 ? "Rien ne dépasse de l'écran." : `Le contenu dépasse de l'écran de ${Math.round(m.deborde)} pixels : il faut glisser sur le côté.`, "Supprimer ce qui dépasse.");
  const mini = m.actions ? m.minis / m.actions : 0; n("Mobile", 4, mini < 0.25 ? 4 : mini < 0.5 ? 2 : 0, mini < 0.25 ? "Les boutons sont assez grands pour le doigt." : "Beaucoup de boutons sont trop petits pour le doigt.", "Agrandir les boutons et les liens du menu.");
  const s = (x.ms / 1000).toFixed(1).replace(".", ","); n("Vitesse", 8, x.lent ? 0 : x.ms <= 1800 ? 8 : x.ms <= 3000 ? 6 : x.ms <= 5000 ? 3 : 0, x.lent ? "La page n'a pas fini de charger en 25 secondes." : `Le contenu principal apparaît en ${s} s (mesuré depuis notre serveur).`, "Alléger les images et retirer les modules inutiles.");
  const mo = (x.ko / 1024).toFixed(1).replace(".", ","); n("Vitesse", 7, x.ko <= 1800 ? 7 : x.ko <= 4000 ? 4 : x.ko <= 8000 ? 2 : 0, `La page pèse ${mo} Mo.`, "Compresser les photos : une page légère s'ouvre mieux en 4G.");
  const pt = m.car ? m.petits / m.car : 1; n("Lisibilité", 6, pt < 0.1 ? 6 : pt < 0.35 ? 3 : 0, pt < 0.1 ? "Le texte a une taille confortable sur téléphone." : `${Math.round(pt * 100)} % du texte est trop petit sur téléphone.`, "Passer les textes à 16 pixels.");
  const pl = m.juges ? m.peuLisibles / m.juges : 0; n("Lisibilité", 6, pl < 0.08 ? 6 : pl < 0.25 ? 3 : 0, pl < 0.08 ? "Le texte se détache bien du fond." : `${Math.round(pl * 100)} % du texte se lit mal sur son fond.`, "Augmenter le contraste entre le texte et le fond.");
  n("Lisibilité", 3, m.h1 && m.titres ? 3 : m.h1 || m.titres ? 1 : 0, m.h1 && m.titres ? "La page est découpée avec de vrais titres." : "La page manque de titres clairs.", "Ajouter un grand titre et des sous-titres.");
  n("Design", 4, o.grandes >= 3 ? 4 : o.grandes || o.fondImage ? 2 : 0, o.grandes >= 3 ? "La page montre plusieurs photos." : o.grandes || o.fondImage ? "Peu de photos." : "Aucune grande photo.", "Montrer le lieu, l'équipe et les réalisations en photo.");
  n("Design", 3, o.cassees ? 0 : 3, o.cassees ? o.cassees > 1 ? `${o.cassees} images ne s'affichent pas.` : "Une image ne s'affiche pas." : "Toutes les images s'affichent.", "Remplacer les images manquantes.");
  const an = new Date().getFullYear(), vieux = o.vieux || (o.annee > 0 && o.annee < an - 3); n("Design", 3, vieux ? 0 : o.polices > 5 ? 1 : 3, o.vieux ? "La page utilise des techniques d'avant 2010." : o.annee > 0 && o.annee < an - 3 ? `Le bas de page indique encore ${o.annee}.` : o.polices > 5 ? `${o.polices} polices différentes : l'ensemble manque d'unité.` : "Pas de signe d'abandon visible.", "Moderniser l'apparence et mettre les dates à jour.");
  n("Services", 4, m.mots >= 150 ? 4 : m.mots >= 60 ? 2 : 0, m.mots >= 150 ? "La page donne assez d'informations." : `Seulement ${m.mots} mots sur l'accueil.`, "Expliquer ce que fait le commerce, pour qui et où.");
  n("Services", 3, m.services ? 3 : 0, m.services ? "Les services ou produits sont annoncés." : "Les services ne sont pas présentés clairement.", "Ajouter une liste des services.");
  n("Services", 3, m.metier || m.prix ? 3 : 0, m.metier || m.prix ? "On comprend vite le métier." : "On ne comprend pas tout de suite le métier.", "Dire le métier et la ville dès la première phrase.");
  n("Contact", 6, m.tel ? 6 : m.telTexte ? 3 : 0, m.tel ? "On peut appeler en touchant le numéro." : m.telTexte ? "Le numéro est écrit, mais on ne peut pas le toucher pour appeler." : "Aucun numéro visible sur l'accueil.", "Mettre un bouton « Appeler » qui lance l'appel.");
  n("Contact", 5, m.ecrire ? 5 : 0, m.ecrire ? "On peut écrire facilement." : "Pas de moyen simple d'écrire.", "Ajouter un formulaire ou une adresse e-mail.");
  n("Contact", 4, (m.adresse ? 2 : 0) + (m.horaires ? 2 : 0), m.adresse && m.horaires ? "L'adresse et les horaires sont visibles." : m.adresse ? "Les horaires manquent sur l'accueil." : m.horaires ? "L'adresse manque sur l'accueil." : "Ni adresse ni horaires sur l'accueil.", "Afficher l'adresse et les horaires dès l'accueil.");
  n("Appels à l'action", 5, m.haut ? 5 : 0, m.haut ? "Un bouton utile est visible dès l'ouverture." : "Aucun bouton pour appeler, réserver ou demander un devis sur le premier écran.", "Placer un bouton principal en haut de page.");
  n("Appels à l'action", 3, m.boutons >= 2 ? 3 : m.boutons ? 1 : 0, m.boutons >= 2 ? "Le visiteur est guidé plusieurs fois dans la page." : "Presque rien ne pousse le visiteur à agir.", "Répéter le bouton principal plus bas.");
  const h = x.url.startsWith("https:"); n("Expérience et Google", 3, h ? 3 : 0, h ? "La connexion est sécurisée." : "Le navigateur affiche « Non sécurisé ».", "Activer le cadenas (HTTPS), c'est gratuit.");
  n("Expérience et Google", 4, (m.titre.length >= 10 ? 2 : 0) + (m.description.length >= 40 ? 2 : 0), m.titre.length >= 10 && m.description.length >= 40 ? "Le titre et la description pour Google sont remplis." : m.titre.length >= 10 ? "La description affichée par Google manque." : "Le titre affiché par Google est vide ou trop court.", "Écrire un titre et une description avec le métier et la ville.");
  return C;
}
