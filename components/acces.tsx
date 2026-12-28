"use client";
import { useActionState, useState } from "react"; import { Eye, EyeOff } from "lucide-react"; import { entrer, installer } from "@/lib/actions"; import { Bouton, Champ } from "./ui";
export function Acces({ cle }: { cle: string }) {
  const [r, f, va] = useActionState(cle ? installer : entrer, null), [vu, setVu] = useState(false), [email, setEmail] = useState(""), t = vu ? "text" : "password";
  return <form action={f} className="carte space-y-4 p-5 sm:p-6"><div><h1 className="text-xl font-semibold tracking-tight">{cle ? "Choisis ton mot de passe" : "Connexion"}</h1><p className="mt-1 text-doux">{cle ? "Une seule fois. Il protège tes prospects." : "Ton espace privé."}</p></div><input type="hidden" name="cle" value={cle} />
    <Champ nom="E-mail"><input className="champ" name="email" type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} /></Champ>
    <Champ nom="Mot de passe" aide={cle ? "10 caractères au moins." : undefined}><span className="relative block"><input className="champ !pr-12" name="mdp" type={t} minLength={cle ? 10 : undefined} autoComplete={cle ? "new-password" : "current-password"} required /><button type="button" onClick={() => setVu(!vu)} aria-label={vu ? "Cacher le mot de passe" : "Voir le mot de passe"} className="absolute inset-y-0 right-0 grid w-11 place-items-center text-doux hover:text-clair">{vu ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button></span></Champ>
    {cle && <Champ nom="Le même, encore une fois"><input className="champ" name="mdp2" type={t} autoComplete="new-password" required /></Champ>}
    {r && !r.ok && <p role="alert" className="rounded-lg bg-rouge/10 px-3 py-2 text-rouge">{r.erreur}</p>}<Bouton type="submit" v="plein" charge={va} className="w-full">{cle ? "Créer mon accès" : "Se connecter"}</Bouton>{!cle && <p className="text-xs text-doux">Mot de passe oublié ? Rouvre ton lien d'installation.</p>}</form>;
}
