import "server-only";
import crypto from "node:crypto"; import { cookies, headers } from "next/headers";
import { APPAREIL, base, COOKIE, service } from "./supabase";
/* L'outil n'a pas de mot de passe : on entre avec un lien personnel secret, puis l'appareil est reconnu. */
const E = globalThis as unknown as { essais?: Map<string, number[]> }, essais: Map<string, number[]> = (E.essais ??= new Map());
const CLE = () => process.env.CLE_INSTALL ?? "", h = (x: string) => crypto.createHash("sha256").update(x).digest(), pareil = (a: string, b: string) => crypto.timingSafeEqual(h(a), h(b));
/** Ce que garde l'appareil : une empreinte de la clé, jamais la clé. Changer la clé oublie tous les appareils. */
const empreinte = () => crypto.createHmac("sha256", CLE()).update("appareil").digest("hex");
export const lien = () => `${process.env.ORIGINE ?? ""}/prospection/ouvrir/${CLE()}`;
export type Souci = "lien" | "trop" | "panne";
export async function ouvrir(cle: string): Promise<Souci | null> {
  const c = await cookies(), auto = cle === "auto", k = (await headers()).get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "local", l = (essais.get(k) ?? []).filter(t => Date.now() - t < 9e5); if (CLE().length < 5) return "lien";
  if (auto) { if (!pareil(c.get(APPAREIL)?.value ?? "", empreinte())) { c.set(APPAREIL, "", { ...COOKIE, maxAge: 0 }); return "lien"; } }
  else { if (l.length >= 8) return "trop"; if (!pareil(cle, CLE())) { if (essais.size > 5000) essais.clear(); essais.set(k, [...l, Date.now()]); return "lien"; } essais.delete(k); }
  // Plusieurs essais : si deux onglets s'ouvrent en même temps, le second annule le jeton du premier
  for (let i = 0; i < 3; i++) try {
    const A = service().auth.admin, L = await A.listUsers({ perPage: 2 }); if (L.error) throw L.error; let email = L.data.users[0]?.email;
    if (!email) { email = "moi@prospection.local"; const n = await A.createUser({ email, email_confirm: true }); if (n.error) throw n.error; }
    const g = await A.generateLink({ type: "magiclink", email }); if (g.error) throw g.error;
    const s = await (await base()).auth.verifyOtp({ type: "magiclink", token_hash: g.data.properties.hashed_token }); if (s.error) throw s.error;
    c.set(APPAREIL, empreinte(), COOKIE); return null;
  } catch (e) { console.error("ouverture, essai", i + 1, (e as Error).message); await new Promise(r => setTimeout(r, 400 * (i + 1))); }
  return "panne";
}
