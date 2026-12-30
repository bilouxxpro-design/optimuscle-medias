import { createServerClient } from "@supabase/ssr"; import { NextResponse, type NextRequest } from "next/server";
/** Renouvelle la session à chaque page ; un appareil déjà reconnu rouvre la sienne tout seul ; les autres doivent ouvrir le lien personnel. */
export async function proxy(q: NextRequest) {
  let r = NextResponse.next({ request: q }); const U = process.env.SUPABASE_URL || "http://interne", A = process.env.SUPABASE_AUTH_URL;
  const opt = { path: "/prospection", httpOnly: true, sameSite: "lax" as const, secure: (process.env.ORIGINE ?? "").startsWith("https"), maxAge: 400 * 86400 };
  const b = createServerClient(U, process.env.SUPABASE_ANON_KEY || "x", { cookieOptions: { ...opt, name: "pr" }, global: { fetch: (u, o) => fetch(A ? String(u instanceof Request ? u.url : u).replace(`${U}/auth/v1`, A) : u, { ...o, cache: "no-store" }) }, cookies: { getAll: () => q.cookies.getAll(), setAll: l => { l.forEach(x => q.cookies.set(x.name, x.value)); r = NextResponse.next({ request: q }); l.forEach(x => r.cookies.set(x.name, x.value, { ...x.options, ...opt, ...(x.value ? {} : { maxAge: 0 }) })); } } });
  const { data } = await b.auth.getUser(), p = q.nextUrl.pathname, libre = p === "/connexion" || p.startsWith("/v/") || p.startsWith("/ouvrir/");
  if (!data.user && !libre) { if (p.startsWith("/api/")) return NextResponse.json({ erreur: "Recharge la page, puis réessaie." }, { status: 401 }); const u = q.nextUrl.clone(); if (q.cookies.get("pr-appareil")?.value) { u.pathname = "/ouvrir/auto"; u.search = p === "/" ? "" : `?vers=${encodeURIComponent(p)}`; } else { u.pathname = "/connexion"; u.search = ""; } return NextResponse.redirect(u); }
  if (data.user && p === "/connexion") { const u = q.nextUrl.clone(); u.pathname = "/"; u.search = ""; return NextResponse.redirect(u); }
  return r;
}
export const config = { matcher: ["/((?!_next/static|_next/image|icon.svg).*)"] };
