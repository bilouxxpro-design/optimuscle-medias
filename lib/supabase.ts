import "server-only"; import crypto from "node:crypto";
import { createServerClient } from "@supabase/ssr"; import { createClient, type SupabaseClient } from "@supabase/supabase-js"; import { cookies } from "next/headers"; import { cache } from "react"; import { redirect } from "next/navigation";
import { REGLAGES, type Reglages } from "./types";
const URL_ = process.env.SUPABASE_URL || "http://interne", ANON = process.env.SUPABASE_ANON_KEY || "x";
/** Après des heures sans visite, la base garde une heure périmée et refuse les jetons neufs (« issued at future »), parfois longtemps.
 *  On lui présente donc le même jeton sans sa date de création, après avoir contrôlé ici sa signature et sa fin de validité. */
function sansDate(h: Headers) {
  const S = process.env.JWT_SECRET, a = h.get("authorization")?.replace(/^Bearer /i, "").split("."); if (!S || a?.length !== 3) return;
  const signe = (t: string) => crypto.createHmac("sha256", S).update(t).digest(), lu = Buffer.from(a[2], "base64url"), vrai = signe(`${a[0]}.${a[1]}`); if (lu.length !== vrai.length || !crypto.timingSafeEqual(lu, vrai)) return;
  const { iat, ...x } = JSON.parse(Buffer.from(a[1], "base64url").toString()) as { iat?: number; exp?: number }; if (!iat || !x.exp || x.exp * 1000 < Date.now()) return;
  const t = [{ alg: "HS256", typ: "JWT" }, x].map(o => Buffer.from(JSON.stringify(o)).toString("base64url")).join("."); h.set("authorization", `Bearer ${t}.${signe(t).toString("base64url")}`);
}
/** Sur ton serveur, connexion et données sont deux services ; sur supabase.com, une seule adresse suffit. */
const chemin: typeof fetch = async (u, o) => {
  let s = String(u instanceof Request ? u.url : u); const A = process.env.SUPABASE_AUTH_URL, R = process.env.SUPABASE_REST_URL;
  if (A) s = s.replace(`${URL_}/auth/v1`, A); if (R) s = s.replace(`${URL_}/rest/v1`, R); 
  if (R && s.startsWith(R)) { const h = new Headers(o?.headers ?? (u instanceof Request ? u.headers : undefined)); sansDate(h); o = { ...o, headers: h }; }
  for (let i = 0; ; i++) {
    const r = await fetch(s, { ...o, cache: "no-store" }); if (r.status !== 401 || !R || !s.startsWith(R) || i > 6) return r;
    if (!(await r.clone().text()).includes("issued at future")) return r; console.log("horloge de la base en retard, essai", i + 1); await new Promise(k => setTimeout(k, 300 * (i + 1)));
  }
};
export const COOKIE = { path: "/prospection", httpOnly: true, sameSite: "lax" as const, secure: (process.env.ORIGINE ?? "").startsWith("https"), maxAge: 400 * 86400 };
export const APPAREIL = "pr-appareil";
export async function base(): Promise<SupabaseClient> {
  const c = await cookies();
  return createServerClient(URL_, ANON, { global: { fetch: chemin }, cookieOptions: { ...COOKIE, name: "pr" }, cookies: { getAll: () => c.getAll(), setAll: l => { try { l.forEach(x => c.set(x.name, x.value, { ...x.options, ...COOKIE, ...(x.value ? {} : { maxAge: 0 }) })); } catch { /* page en lecture : proxy.ts renouvelle la session */ } } } }) as unknown as SupabaseClient;
}
export const service = () => createClient(URL_, process.env.SUPABASE_SERVICE_KEY || "x", { global: { fetch: chemin }, auth: { persistSession: false, autoRefreshToken: false } });
export const moi = cache(async () => { const b = await base(), { data } = await b.auth.getUser(); return data.user ? { b, id: data.user.id, email: data.user.email ?? "" } : null; });
export async function exige() { const m = await moi(); if (!m) redirect("/connexion"); return m; }
export const mesReglages = cache(async (): Promise<Reglages> => { const m = await exige(), { data } = await m.b.from("reglages").select("signature,accent,prix_site,relance_jours,objectif_jour,ville").maybeSingle(); return { ...REGLAGES, ...(data ?? {}), prix_site: Number(data?.prix_site ?? REGLAGES.prix_site) }; });
export { chemin };
