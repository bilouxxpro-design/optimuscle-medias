import { METIERS } from "./metiers";
import { mobile, tel } from "./texte";
import type { Commerce, Raison, Rapport } from "./types";
/** Note de potentiel sur 100. Règle simple, visible, la même pour tous : chaque point a sa raison. */
export function potentiel(c: Pick<Commerce, "site_etat" | "tel" | "email" | "categorie" | "societe" | "salaries" | "cree_entreprise" | "reseau" | "reseaux">, rapport?: Rapport | null): { potentiel: number; raisons: Raison[] } {
  const r: Raison[] = [], ajoute = (points: number, texte: string) => r.push({ points, texte });
  const mob = rapport?.controles.find(x => x.theme === "Mobile"), s = rapport?.score;
  switch (c.site_etat) {
    case "aucun": ajoute(50, "Aucun site internet trouvé"); break;
    case "panne": ajoute(50, "Son site ne s'ouvre plus"); break;
    case "ameliorer": if (s != null && s < 50) ajoute(40, `Site faible : ${s} sur 100`); else ajoute(28, `Site à améliorer${s != null ? ` : ${s} sur 100` : ""}`); break;
    case "pro": ajoute(4, "Site déjà professionnel"); break;
    default: ajoute(15, c.site_etat === "a_analyser" ? "A un site, pas encore analysé" : "Présence sur internet pas encore vérifiée");
  }
  if (c.site_etat === "ameliorer" && mob && mob.points < mob.max / 2) ajoute(7, "Site mal adapté au téléphone");
  if (mobile(c.tel)) ajoute(15, "Portable public : SMS possible"); else if (tel(c.tel)) ajoute(8, "Téléphone fixe public");
  if (c.email) ajoute(8, "E-mail public");
  if (!c.tel && !c.email) ajoute(-10, "Aucun moyen de contact public trouvé");
  const v = METIERS[c.categorie]?.valeur;
  if (v === 2) ajoute(12, "Métier où un seul client rapporte beaucoup"); else if (v === 1) ajoute(7, "Métier où un client de plus compte");
  if (c.reseaux?.facebook || c.reseaux?.instagram) ajoute(5, "Actif sur les réseaux, sans vitrine à lui");
  if (c.salaries) ajoute(5, "A des salariés");
  if (c.cree_entreprise) { const ans = (Date.now() - Date.parse(c.cree_entreprise)) / 3155e7; if (ans < 1) ajoute(8, "Vient d'ouvrir : a besoin de se faire connaître"); else if (ans > 5) ajoute(4, "Installé depuis plus de 5 ans"); }
  if (c.reseau) ajoute(-30, `Fait partie d'un réseau (${c.reseau}) : la décision se prend souvent ailleurs`);
  if (c.site_etat === "pro" || (c.site_etat !== "aucun" && c.site_etat !== "panne")) { const i = r.findIndex(x => x.texte.startsWith("Actif sur")); if (i >= 0) r.splice(i, 1); }
  return { potentiel: Math.max(0, Math.min(100, r.reduce((a, x) => a + x.points, 0))), raisons: r };
}
export const niveau = (n: number) => (n >= 70 ? "Fort" : n >= 45 ? "Moyen" : "Faible");
/** Rang des trois familles demandées, dérivé de l'état du site */
export const famille = (e: string) => (e === "aucun" || e === "panne" ? "Aucun site" : e === "ameliorer" ? "Site à améliorer" : e === "pro" ? "Site professionnel" : "À analyser");
