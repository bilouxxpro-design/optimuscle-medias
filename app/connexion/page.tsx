import type { Metadata } from "next"; import { redirect } from "next/navigation"; import { Acces } from "@/components/acces"; import { Logo } from "@/components/cadre";
export const metadata: Metadata = { title: "Ouvrir" };
export default async function Page({ searchParams }: { searchParams: Promise<{ cle?: string; souci?: string }> }) {
  const { cle, souci } = await searchParams; if (cle) redirect(`/ouvrir/${encodeURIComponent(String(cle))}`);
  return <main className="grid min-h-dvh place-items-center px-4 py-10"><div className="entre w-full max-w-sm"><div className="mb-6 flex items-center gap-2.5 text-lg font-semibold tracking-tight"><Logo />Prospection</div><Acces souci={souci ?? ""} /></div></main>;
}
