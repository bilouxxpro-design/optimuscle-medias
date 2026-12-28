import type { Metadata } from "next"; import { exige, mesReglages } from "@/lib/supabase"; import { branche } from "@/lib/coffre"; import { ReglagesVue } from "@/components/reglages";
export const metadata: Metadata = { title: "Réglages" };
export default async function Page() { const { id, email } = await exige(); return <ReglagesVue g={await mesReglages()} br={await branche(id)} email={email} />; }
