import { METIERS } from "./metiers"; import type { Prospect } from "./types";
/** Aperçu de site déjà prêt : toutes ses infos tiennent dans l'adresse, rien n'est publié commerce par commerce. */
export function maquette(p: Pick<Prospect, "nom" | "categorie" | "ville" | "tel" | "adresse" | "cp" | "horaires" | "email">): string {
  const k = METIERS[p.categorie]?.maquette; if (!k) return "";
  const a = [k, p.nom, p.ville, p.tel, [p.adresse, [p.cp, p.ville].filter(Boolean).join(" ")].filter(Boolean).join(", "), "", "", "", p.horaires, p.email].map(x => String(x ?? "").replace(/\t/g, " ").trim()); while (a.length && !a.at(-1)) a.pop();
  let s = ""; new TextEncoder().encode(a.join("\t")).forEach(b => (s += String.fromCharCode(b))); return "/m/voir/#" + btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
