import { Cadre, type Court } from "@/components/cadre"; import { exige, mesReglages } from "@/lib/supabase"; import { toutLire } from "@/lib/deja"; import { finJour } from "@/lib/dates";
export default async function App({ children }: { children: React.ReactNode }) {
  const { b } = await exige(), [g, liste, r] = await Promise.all([mesReglages(), toutLire<Court>((d, a) => b.from("prospects").select("id,nom,ville,categorie,statut,tel").order("maj_le", { ascending: false }).order("id").range(d, a)), b.from("rappels").select("id", { count: "exact", head: true }).is("fait_le", null).lte("echeance", finJour())]);
  return <div data-accent={g.accent}><Cadre du={r.count ?? 0} liste={liste}>{children}</Cadre></div>;
}
