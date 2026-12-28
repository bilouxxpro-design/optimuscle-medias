import { createServerClient } from "@supabase/ssr"; import { NextResponse, type NextRequest } from "next/server";
/** Renouvelle la session à chaque page ; sans session, direction l'écran de connexion. */
export async function proxy(q: NextRequest) {
  let r = NextResponse.next({ request: q }); const U = process.env.SUPABASE_URL || "http://interne", A = process.env.SUPABASE_AUTH_URL;
  const opt = { path: "/prospection", httpOnly: true, sameSite: "lax" as const, secure: (process.env.ORIGINE ?? "").startsWith("https"), maxAge: 60 * 86400, name: "pr" };
  const b = createServerClient(U, process.env.SUPABASE_ANON_KEY || "x", { cookieOptions: opt, global: { fetch: (u, o) => fetch(A ? String(u instanceof Request ? u.url : u).replace(`${U}/auth/v1`, A) : u, { ...o, cache: "no-store" }) }, cookies: { getAll: () => q.cookies.getAll(), setAll: l => { l.forEach(x => q.cookies.set(x.name, x.value)); r = NextResponse.next({ request: q }); l.forEach(x => r.cookies.set(x.name, x.value, { ...x.options, ...opt, ...(x.value ? {} : { maxAge: 0 }) })); } } });
  const { data } = await b.auth.getUser(), p = q.nextUrl.pathname, libre = p === "/connexion" || p.startsWith("/v/") || p.startsWith("/api/acces");
  if (!data.user && !libre) { if (p.startsWith("/api/")) return NextResponse.json({ erreur: "Ta session est finie. Reconnecte-toi." }, { status: 401 }); const u = q.nextUrl.clone(); u.pathname = "/connexion"; u.search = ""; return NextResponse.redirect(u); }
  if (data.user && p === "/connexion") { const u = q.nextUrl.clone(); u.pathname = "/"; u.search = ""; return NextResponse.redirect(u); }
  return r;
}
export const config = { matcher: ["/((?!_next/static|_next/image|icon.svg).*)"] };
