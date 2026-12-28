import { autorise } from "@/lib/garde"; import { lieux } from "@/lib/sources";
export async function GET(q: Request) { const { m, non } = await autorise(q); if (!m) return non; try { return Response.json(await lieux((new URL(q.url).searchParams.get("q") ?? "").slice(0, 60))); } catch { return Response.json({ erreur: "La liste des villes ne répond pas. Réessaie." }, { status: 502 }); } }
