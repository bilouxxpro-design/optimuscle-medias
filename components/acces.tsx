"use client";
import { useState } from "react"; import { Bouton, Champ } from "./ui";
const SOUCI: Record<string, string> = { lien: "Ce lien n'est pas le bon. Copie-le en entier.", trop: "Trop d'essais. Attends 15 minutes.", panne: "L'outil ne répond pas. Réessaie dans une minute." };
export function Acces({ souci }: { souci: string }) {
  const [err, setErr] = useState(SOUCI[souci] ?? ""), [va, setVa] = useState(false);
  return <form onSubmit={e => { e.preventDefault(); const cle = String(new FormData(e.currentTarget).get("lien")).trim().match(/(?:ouvrir\/|cle=|^)([\w-]+)\/?$/)?.[1]; if (!cle) return setErr(SOUCI.lien); setVa(true); location.assign(`/prospection/ouvrir/${cle}`); }} className="carte space-y-4 p-5 sm:p-6">
    <div><h1 className="text-xl font-semibold tracking-tight">Ouvre ton lien personnel</h1><p className="mt-1 text-doux">Pas de mot de passe : ton lien ouvre l'outil et cet appareil est reconnu ensuite.</p></div>
    <Champ nom="Ou colle ton lien ici"><input className="champ" name="lien" autoComplete="off" autoCapitalize="none" spellCheck={false} required /></Champ>
    {err && <p role="alert" className="rounded-lg bg-rouge/10 px-3 py-2 text-rouge">{err}</p>}<Bouton type="submit" v="plein" charge={va} className="w-full">Ouvrir</Bouton></form>;
}
