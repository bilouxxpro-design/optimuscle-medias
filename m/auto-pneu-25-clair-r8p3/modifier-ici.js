/* =====================================================================
   MODIFIER ICI : toutes les informations du garage sont dans ce fichier.
   ---------------------------------------------------------------------
   Règles simples :
   - Changez uniquement le texte ENTRE les guillemets "comme ceci".
   - Ne supprimez pas les virgules en fin de ligne.
   - Tant qu'une valeur contient des crochets [COMME CECI], le site la
     considère comme « à remplacer » (pas de lien d'appel, pas de données
     Google). Remplacez-la par la vraie information.
   - Après modification : enregistrez, puis rouvrez index.html.
   ===================================================================== */

window.GARAGE = {

  /* ---------- 1. MODE DÉMONSTRATION ----------
     true  = bandeau « Site de démonstration » visible + emplacements d'avis
     false = site officiel (seulement après validation écrite du garage)   */
  demo: false,

  /* ---------- 2. IDENTITÉ ---------- */
  nom: "Auto Pneu 25",
  ville: "Exincourt",

  /* ---------- 3. CONTACT ---------- */
  telephone: "06 49 85 53 81",          // ex. "03 81 00 00 00"
  email: "",                  // ex. "contact@garage.fr"
  adresse: "6 rue du Tissage",              // ex. "12 rue des Artisans"
  codePostal: "25400",       // ex. "25400"
  // Horaires : une ligne par période, affichées telles quelles.
  horaires: [
    "Lundi au samedi : 9h–12h / 14h–18h",
    "Dimanche : fermé",
  ],
  // Lien de la fiche Google du garage (bouton « Voir les avis »).
  // Laisser "" : le site fabrique automatiquement une recherche Google Maps.
  horaireCourt: "9h–12h · 14h–18h",  // affiché en haut du site
  lienFicheGoogle: "https://www.google.com/maps/place/Auto+Pneu+25/@47.4925405,6.8304851,17z/data=!3m1!4b1!4m6!3m5!1s0x47921175445346bd:0xd988ab075e29c125!8m2!3d47.4925405!4d6.8304851!16s%2Fg%2F11lmj35400",

  /* ---------- 4. FORMULAIRE DE RENDEZ-VOUS ----------
     Pour recevoir les demandes par e-mail sans serveur :
     1. Créer un formulaire gratuit sur https://formspree.io (ou Web3Forms).
     2. Coller ici l'adresse fournie, ex. "https://formspree.io/f/abcdwxyz".
     Tant que c'est vide : le bouton ouvre la messagerie du visiteur avec la
     demande pré-remplie (si l'e-mail du garage est renseigné), sinon il
     affiche le numéro à appeler. Aucun envoi n'est jamais simulé.          */
  formulaireAdresse: "",

  /* ---------- 5. PRESTATIONS À MASQUER ----------
     Mettre ici les prestations que le garage ne propose PAS.
     Noms possibles : "revision", "diagnostic", "mecanique", "freinage",
     "pneus", "climatisation", "vidange", "controle"
     ex. masquer: ["climatisation", "controle"],                          */
  masquer: [],

  /* ---------- 6. AVIS GOOGLE (recopier les VRAIS avis uniquement) ----------
     Laisser la note vide tant qu'elle n'est pas relevée sur la fiche.       */
  noteGoogle: "5,0",                    // ex. "4,8"
  nombreAvis: "96",                    // ex. "126"
  avis: [
    { auteur: "Tony D.", date: "", texte: "Il conseille, montre les pneus avant le montage et demande toujours l'autorisation avant d'ouvrir ou d'entrer dans le véhicule." },
    { auteur: "Brahim F.", date: "", texte: "Montage de 4 pneus en 20 pouces sur mon Range Rover Evoque. Prix très correct et service au top !" },
    { auteur: "Walid E.", date: "", texte: "Un accueil au top par un vrai pro qui connaît son métier. Les pneus sont de bonne qualité et le prix est vraiment correct." },
  ],

  /* ---------- 7. LIEN DU SITE (une fois en ligne) ---------- */
  adresseSite: "",                   // ex. "https://www.garage-exemple.fr"
};
