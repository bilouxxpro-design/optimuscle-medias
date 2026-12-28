import "server-only";
import crypto from "node:crypto"; import { service } from "./supabase"; import type { Branche } from "./types";
/** Clés et mots de passe d'application : chiffrés (AES-256-GCM), jamais renvoyés au navigateur. */
export type Cles = { gmail?: string; gmail_mdp?: string; ia?: string; google?: string };
const K = () => { const k = Buffer.from(process.env.CLE_CHIFFRE ?? "", "hex"); if (k.length !== 32) throw new Error("CLE_CHIFFRE absente ou incorrecte"); return k; };
const ferme = (o: object) => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv("aes-256-gcm", K(), iv), d = Buffer.concat([c.update(JSON.stringify(o), "utf8"), c.final()]); return Buffer.concat([iv, c.getAuthTag(), d]).toString("base64"); };
const ouvre = (s: string) => { const b = Buffer.from(s, "base64"), d = crypto.createDecipheriv("aes-256-gcm", K(), b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28)); return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8")) as Cles; };
export async function lireCles(user: string): Promise<Cles> { const { data } = await service().from("cles").select("donnees").eq("user_id", user).maybeSingle(); try { return data ? ouvre(data.donnees) : {}; } catch { return {}; } }
export async function garderCles(user: string, x: Cles) { const n = { ...(await lireCles(user)), ...x }; for (const k in n) if (!n[k as keyof Cles]) delete n[k as keyof Cles]; const { error } = await service().from("cles").upsert({ user_id: user, donnees: ferme(n), maj_le: new Date().toISOString() }); if (error) throw error; }
const jour = () => new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });
export const CLE_MAIL = () => "mail-" + jour(), CLE_GOOGLE = () => "google-" + jour().slice(0, 7), MAX_MAIL = 40, MAX_GOOGLE = 900;
/** Compteur infranchissable, même avec deux onglets ouverts */
export async function compter(user: string, cle: string, max: number) { const { data, error } = await service().rpc("compter", { p_user: user, p_cle: cle, p_max: max }); if (error) throw error; return data as boolean; }
export async function branche(user: string): Promise<Branche> { const c = await lireCles(user), { data } = await service().from("compteurs").select("cle,n").eq("user_id", user).in("cle", [CLE_MAIL(), CLE_GOOGLE()]), n = (k: string) => data?.find(x => x.cle === k)?.n ?? 0; return { gmail: c.gmail_mdp ? (c.gmail ?? "") : "", ia: !!c.ia, google: !!c.google, google_reste: MAX_GOOGLE - n(CLE_GOOGLE()), mails_jour: n(CLE_MAIL()) }; }
