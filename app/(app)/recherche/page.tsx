import type { Metadata } from "next"; import { mesReglages } from "@/lib/supabase"; import { Recherche } from "@/components/recherche"; import { Titre } from "@/components/ui";
export const metadata: Metadata = { title: "Recherche" };
export default async function Page() { const g = await mesReglages(); return <><Titre titre="Recherche" texte="Trouve les commerces et vois tout de suite qui n'a pas de site." /><Recherche ville={g.ville} /></>; }
