import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js"; import type { Statut, Trouve } from "./types"; import { chiffres } from "./texte";
/** Même règle que la base (fonction cle_texte) : elle décide ce qu'est un doublon */
const cle = (t: string) => t.toLowerCase().replace(/œ/g, "oe").replace(/æ/g, "ae").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
export async function toutLire<T>(f: (de: number, a: number) => PromiseLike<{ data: unknown; error: unknown }>): Promise<T[]> { const R: T[] = []; for (let i = 0; i < 50; i++) { const { data, error } = await f(i * 1000, i * 1000 + 999); if (error) throw error; const l = (data ?? []) as T[]; R.push(...l); if (l.length < 1000) break; } return R; }
export async function marquer(b: SupabaseClient, L: Trouve[]) {
  type P = { id: string; statut: Statut; siret: string; tel_cle: string | null; email: string; nom_cle: string; ville_cle: string }; const P = await toutLire<P>((d, a) => b.from("prospects").select("id,statut,siret,tel_cle,email,nom_cle,ville_cle").order("id").range(d, a)), M = new Map<string, P>();
  for (const p of P) { if (p.siret) M.set("s" + p.siret, p); if (p.tel_cle) M.set("t" + p.tel_cle, p); if (p.email) M.set("e" + p.email.toLowerCase(), p); M.set(`n${p.nom_cle}|${p.ville_cle}`, p); if (!p.ville_cle) M.set("n" + p.nom_cle, p); }
  for (const c of L) { const n = cle(c.nom), p = (c.siret && M.get("s" + c.siret)) || (c.tel && M.get("t" + chiffres(c.tel))) || (c.email && M.get("e" + c.email)) || M.get(`n${n}|${cle(c.ville)}`) || M.get("n" + n); if (p) c.deja = { id: p.id, statut: p.statut }; } return L;
}
