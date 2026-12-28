import { autorise, erreur } from "@/lib/garde"; import { chercher, ErreurSource, type Lieu } from "@/lib/sources"; import { marquer } from "@/lib/deja";
export const maxDuration = 300;
/** Une ligne par étape, puis le résultat : la page montre où en est la recherche. */
export async function POST(q: Request) {
  const { m, non } = await autorise(q); if (!m) return non; const x = await q.json().catch(() => null); if (!x) return erreur("Demande incorrecte.");
  const l = x.lieu, lieu: Lieu | null = l && Number.isFinite(l.lat) && Number.isFinite(l.lon) ? { nom: String(l.nom), cp: String(l.cp), lat: +l.lat, lon: +l.lon, insee: String(l.insee), dep: String(l.dep).replace(/[^0-9AB]/gi, "") } : null, e = new TextEncoder();
  const s = new ReadableStream({ async start(c) {
    const dis = (o: object) => { try { c.enqueue(e.encode(JSON.stringify(o) + "\n")); } catch {} }, bat = setInterval(() => dis({}), 10000);
    try { const r = await chercher({ lieu, km: +x.km || 10, cats: Array.isArray(x.cats) ? x.cats.map(String).slice(0, 12) : [], nom: String(x.nom ?? ""), page: +x.page || 1 }, t => dis({ etape: t })); await marquer(m.b, r.liste); dis({ fini: r }); }
    catch (z) { console.error("recherche", (z as Error).message); dis({ erreur: z instanceof ErreurSource ? (z.message.length > 20 ? z.message : `Un annuaire ne répond pas (${z.message}). Réessaie dans une minute.`) : "La recherche n'a pas abouti. Réessaie." }); }
    clearInterval(bat); try { c.close(); } catch {}
  } });
  return new Response(s, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store, no-transform", "x-accel-buffering": "no" } });
}
