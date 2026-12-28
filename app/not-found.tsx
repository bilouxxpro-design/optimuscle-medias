import Link from "next/link";
export default function Absent() { return <main className="grid min-h-dvh place-items-center p-6 text-center"><div><h1 className="text-xl font-semibold">Cette page n'existe pas</h1><p className="mt-1 text-doux">Le prospect a peut-être été supprimé.</p><Link href="/prospects" className="bt bt-bord mt-5">Voir mes prospects</Link></div></main>; }
