"use client";
import { Bouton, Vide } from "@/components/ui"; import { TriangleAlert } from "lucide-react";
export default function Erreur({ reset }: { reset: () => void }) { return <div className="carte"><Vide icone={<TriangleAlert />} titre="Cette page n'a pas pu s'ouvrir" texte="Tes données sont intactes. La base met parfois quelques secondes à répondre."><Bouton v="plein" onClick={() => { reset(); location.reload(); }}>Réessayer</Bouton></Vide></div>; }
