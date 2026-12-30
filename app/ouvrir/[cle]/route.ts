import { ouvrir } from "@/lib/acces";
/** Le lien personnel : ouvre l'outil directement. « auto » rouvre la session d'un appareil déjà reconnu. */
export async function GET(q: Request, { params }: { params: Promise<{ cle: string }> }) {
  const { cle } = await params, souci = await ouvrir(cle), v = new URL(q.url).searchParams.get("vers") ?? "", vers = /^(\/[\w-]+)+$/.test(v) ? v : "";
  return new Response(null, { status: 302, headers: { location: "/prospection" + (souci ? `/connexion?souci=${souci}` : vers), "cache-control": "no-store", "referrer-policy": "no-referrer" } });
}
