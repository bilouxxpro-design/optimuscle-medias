export const norm = (t: unknown) => String(t ?? "").replace(/œ/gi, "oe").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\b(sarl|sas|sasu|eurl|eirl|ei|ets|etablissements?|monsieur|madame|mr|mme|la|le|les|l|de|du|des|d|et)\b/g, " ").replace(/\s+/g, " ").trim();
const colle = (t: unknown) => norm(t).replace(/ /g, "");
/** Deux noms désignent le même commerce : l'un contient l'autre, mots de liaison mis à part */
export const memeNom = (a: unknown, b: unknown) => { const x = colle(a), y = colle(b); return x.length > 3 && y.length > 3 && (x.includes(y) || y.includes(x)); };
export const chiffres = (t: unknown) => String(t ?? "").replace(/\D/g, "").replace(/^(0033|33)(?=[1-9]\d{8}$)/, "0").replace(/^330/, "0");
export const tel = (t: unknown) => { const d = chiffres(String(t ?? "").split(/[;/]/)[0]); return /^0[1-9]\d{8}$/.test(d) ? d.replace(/(\d\d)(?=\d)/g, "$1 ") : ""; };
export const mobile = (t: unknown) => /^0[67]\d{8}$/.test(chiffres(t));
export const international = (t: unknown) => "33" + chiffres(t).slice(1);
export const courriel = (t: unknown) => { const x = String(t ?? "").trim().split(/[;, ]/)[0]; return /^[^\s@<>"()]+@[^\s@<>"()]+\.[a-z]{2,}$/i.test(x) ? x.toLowerCase() : ""; };
export const hote = (u: unknown) => { try { const s = String(u ?? ""); return s ? new URL(/^https?:\/\//i.test(s) ? s : "https://" + s).hostname.replace(/^www\./, "") : ""; } catch { return ""; } };
export const lienSur = (u: unknown) => { const s = String(u ?? "").trim(); if (!s) return ""; try { const x = new URL(/^https?:\/\//i.test(s) ? s : "https://" + s); return /^https?:$/.test(x.protocol) && x.hostname.includes(".") ? x.href : ""; } catch { return ""; } };
export const PLATEFORME = /(^|\.)(facebook|instagram|tiktok|linkedin|planity|treatwell|pagesjaunes|tripadvisor|ubereats|deliveroo|just-eat|google|linktr|wikipedia|youtube|twitter|x|doctolib|mappy|yelp|thefork|lafourchette|foursquare|kiute|balinea|flexybeauty|business|booking|airbnb)\.(com|fr|ee|org|site|be)$/i;
/** Le site d'un fournisseur n'est pas le site du commerce */
export const FOURNISSEUR = /(^|\.)(banette|baguepi|festivaldespains|rondedespains|campaillette|copaline)\.(fr|com)$/i;
export const vraiSite = (u: unknown) => { const l = lienSur(u), h = hote(l); return l && h && !PLATEFORME.test(h) && !FOURNISSEUR.test(h) ? l : ""; };
export const distance = (a: number, b: number, c: number, d: number) => { const r = Math.PI / 180, x = (d - b) * r * Math.cos(((a + c) / 2) * r), y = (c - a) * r; return 6371 * Math.hypot(x, y); };
export const beau = (t: unknown) => { const s = String(t ?? "").trim(); return s !== s.toUpperCase() ? s : s.toLowerCase().replace(/(^|[\s'’\-(])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()).replace(/ (De|Du|Des|La|Le|Les|Et|Au|Aux|En|Sur|Sous|L'|D')(?=[ \p{L}])/gu, x => x.toLowerCase()); };
export const echappe = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const J: Record<string, string> = { Mo: "Lun", Tu: "Mar", We: "Mer", Th: "Jeu", Fr: "Ven", Sa: "Sam", Su: "Dim" };
const heures = (h: string) => h.replace(/0?(\d{1,2}):(\d\d)/g, (_, b, c) => b + "h" + (c === "00" ? "" : c));
/** « Mo-Sa 06:30-19:00 » devient « Lun-Sam 6h30-19h ». Trop compliqué : rien, plutôt qu'une erreur. */
export function horaires(t: unknown): string {
  const o: string[] = [];
  for (let x of String(t ?? "").replace(/,\s*(?=(Mo|Tu|We|Th|Fr|Sa|Su)\b[^;]*\d\d:)/g, ";").split(";")) {
    x = x.trim(); if (!x || /^(PH|SH)\b/.test(x)) continue;
    const m = /^((?:Mo|Tu|We|Th|Fr|Sa|Su)(?:\s*[-,]\s*(?:Mo|Tu|We|Th|Fr|Sa|Su|PH))*)\s+(off|closed|\d\d?:\d\d\s*-\s*\d\d:\d\d(?:\s*,\s*\d\d?:\d\d\s*-\s*\d\d:\d\d)*)$/.exec(x); if (!m) return "";
    o.push(m[1].replace(/\s*,\s*PH/, "").replace(/\s/g, "").replace(/[A-Z][a-z]/g, d => J[d] ?? d).replace(/,/g, ", ") + " " + (/off|closed/.test(m[2]) ? "fermé" : m[2].replace(/\s/g, "").split(",").map(heures).join(" et ")));
  }
  return o.join(" ; ");
}
export const euros = (n: number) => n.toLocaleString("fr-FR", { maximumFractionDigits: 0 }) + " €";
export const jourCourt = (d: string) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short", timeZone: "Europe/Paris" });
/** « aujourd'hui », « hier », « il y a 3 jours », « dans 2 jours » */
export function relatif(d: string, maintenant = new Date()): string {
  const j = (x: Date) => Date.parse(x.toLocaleDateString("en-CA", { timeZone: "Europe/Paris" })), n = Math.round((j(new Date(d)) - j(maintenant)) / 864e5);
  return n === 0 ? "aujourd'hui" : n === -1 ? "hier" : n === 1 ? "demain" : n < 0 ? (n > -30 ? `il y a ${-n} jours` : `le ${jourCourt(d)}`) : n < 30 ? `dans ${n} jours` : `le ${jourCourt(d)}`;
}
