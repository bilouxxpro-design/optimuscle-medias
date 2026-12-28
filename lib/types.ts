export const STATUTS = ["nouveau", "a_analyser", "a_contacter", "contacte", "en_attente", "interesse", "devis", "gagne", "refuse"] as const;
export type Statut = (typeof STATUTS)[number];
export type SiteEtat = "aucun" | "panne" | "ameliorer" | "pro" | "a_analyser" | "inconnu";
export type Reseaux = { facebook?: string; instagram?: string; autre?: string };
export type Raison = { points: number; texte: string };

export type Commerce = {
  nom: string; categorie: string; adresse: string; cp: string; ville: string; lat: number | null; lon: number | null;
  tel: string; email: string; site: string; reseaux: Reseaux; horaires: string; siret: string; reseau: string;
  societe: boolean | null; salaries: boolean | null; cree_entreprise: string | null; sources: string[];
  site_etat: SiteEtat; potentiel: number; raisons: Raison[];
};
/** Un résultat de recherche, pas encore enregistré */
export type Trouve = Commerce & { cle: string; km: number | null; verifie: boolean; deja?: { id: string; statut: Statut } };

export type Controle = { theme: string; points: number; max: number; constat: string; conseil?: string };
export type Rapport = {
  le: string; url: string; score: number | null; bloque?: string; controles: Controle[]; captures: boolean;
  mesures: { chargement_ms: number; poids_ko: number; mots: number; police_min: number };
};
export type Prospect = Commerce & {
  id: string; statut: Statut; rapport: Rapport | null; score_site: number | null; montant: number;
  textes: Partial<Record<TypeTexte, { texte: string; ia: boolean; le: string }>>; place_id: string;
  contacte_le: string | null; dernier_contact: string | null; canal: string; nb_contacts: number;
  repondu_le: string | null; gagne_le: string | null; cree_le: string; maj_le: string;
};
export type Activite = { id: number; type: "ajout" | "statut" | "note" | "message" | "reponse" | "analyse" | "rappel"; contenu: string; detail: Record<string, string>; cree_le: string; prospect_id: string };
export type Rappel = { id: string; prospect_id: string; titre: string; echeance: string; relance: boolean; fait_le: string | null };
export type Reglages = { signature: string; accent: "violet" | "bleu"; prix_site: number; relance_jours: number; objectif_jour: number; ville: string };
export type Branche = { gmail: string; ia: boolean; google: boolean; google_reste: number; mails_jour: number };
export type TypeTexte = "sms" | "email" | "instagram" | "relance" | "faiblesses" | "arguments" | "proposition";
export const REGLAGES: Reglages = { signature: "Bilal, CIVILAB", accent: "violet", prix_site: 250, relance_jours: 3, objectif_jour: 10, ville: "Montbéliard" };
