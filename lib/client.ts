export const BASE = "/prospection";
/** Appel au serveur : renvoie toujours une phrase claire en cas d'échec */
export async function api<T>(chemin: string, corps?: unknown): Promise<T> {
  let r: Response; try { r = await fetch(BASE + "/api/" + chemin, corps === undefined ? {} : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corps) }); } catch { throw new Error("Pas de connexion internet."); } const j = await r.json().catch(() => null); if (!r.ok) throw new Error(j?.erreur ?? "Le serveur ne répond pas. Réessaie."); return j as T;
}
