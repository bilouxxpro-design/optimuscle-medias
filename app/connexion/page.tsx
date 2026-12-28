import type { Metadata } from "next"; import { Acces } from "@/components/acces"; import { Logo } from "@/components/cadre";
export const metadata: Metadata = { title: "Connexion" };
export default async function Page({ searchParams }: { searchParams: Promise<{ cle?: string }> }) { const { cle } = await searchParams; return <main className="grid min-h-dvh place-items-center px-4 py-10"><div className="entre w-full max-w-sm"><div className="mb-6 flex items-center gap-2.5 text-lg font-semibold tracking-tight"><Logo />Prospection</div><Acces cle={cle ?? ""} /></div></main>; }
