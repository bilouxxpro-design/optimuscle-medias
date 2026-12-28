/** Métiers cherchés : codes officiels (NAF), OpenStreetMap et Overture Maps. `maquette` = modèle de site déjà prêt. */
export type Metier = { nom: string; un: string; groupe: string; naf: string[]; osm: string[]; ov: RegExp; valeur?: 1 | 2; maquette?: string; services: string[]; client: string };
const m = (nom: string, un: string, groupe: string, naf: string[], osm: string[], ov: RegExp, services: string[], client: string, o: Partial<Metier> = {}): Metier => ({ nom, un, groupe, naf, osm, ov, services, client, ...o });
const B = "Bâtiment et artisans", T = "Restauration", C = "Commerces", S = "Beauté et services", A = "Auto et moto", H = "Santé, sport, hébergement";
export const METIERS: Record<string, Metier> = {
  coiffeur: m("Coiffeurs, barbiers", "coiffeur", S, ["96.02A"], ["hairdresser"], /hair|barber/, ["Coupes et couleurs", "Barbe"], "prendre rendez-vous", { maquette: "coiffeur" }),
  beaute: m("Instituts de beauté", "institut de beauté", S, ["96.02B"], ["beauty"], /beauty_salon|nail_salon|skin_care|^spa|day_spa|esthetic|waxing|eyelash|massage/, ["Soins du visage", "Manucure", "Épilation"], "réserver un soin", { maquette: "beaute" }),
  toiletteur: m("Toiletteurs", "toiletteur", S, ["96.09Z"], ["pet_grooming"], /pet_groom/, ["Bain", "Tonte", "Coupe aux ciseaux"], "prendre rendez-vous", { maquette: "toiletteur" }),
  pressing: m("Pressings, retouches", "pressing", S, ["96.01B", "95.23Z", "95.29Z"], ["dry_cleaning", "laundry", "tailor", "shoemaker"], /dry_clean|laundr|tailor|sewing_alter|shoe_repair/, ["Nettoyage", "Retouches", "Repassage"], "connaître les délais et les prix"),
  photographe: m("Photographes", "photographe", S, ["74.20Z"], ["photo", "photographer"], /photograph/, ["Mariages", "Portraits", "Entreprises"], "voir les photos et demander un devis"),
  autoecole: m("Auto-écoles", "auto-école", A, ["85.53Z"], [], /driving_school/, ["Permis B", "Conduite accompagnée", "Code"], "comparer les formules et s'inscrire", { valeur: 1 }),
  restaurant: m("Restaurants", "restaurant", T, ["56.10A"], ["restaurant"], /^(?!.*(fast_food|pizza|kebab|burger|sandwich)).*(restaurant|brasserie|bistro|steakhouse|creperie)/, ["La carte", "Menu du jour", "Groupes"], "voir la carte et réserver", { valeur: 1, maquette: "restaurant" }),
  snack: m("Snacks, pizzas, burgers", "snack", T, ["56.10C"], ["fast_food"], /fast_food|pizza|kebab|burger|sandwich|food_truck|taco/, ["Burgers", "Pizzas", "À emporter"], "voir la carte et commander", { maquette: "snack" }),
  cafe: m("Cafés, bars", "café", T, ["56.30Z"], ["cafe", "bar", "pub"], /^(bar|pub|bar_tabac|cafe|coffee_shop|wine_bar|tea_room)$/, ["Boissons", "En-cas", "Terrasse"], "voir les horaires et les soirées", { maquette: "cafe" }),
  traiteur: m("Traiteurs", "traiteur", T, ["56.21Z"], ["caterer"], /cater/, ["Mariages", "Entreprises", "Buffets"], "demander un devis", { valeur: 1 }),
  boulangerie: m("Boulangeries, pâtisseries", "boulangerie", C, ["10.71C", "10.71D"], ["bakery", "pastry"], /baker|patisser|pastry/, ["Pains", "Pâtisseries", "Gâteaux sur commande"], "commander un gâteau", { maquette: "boulangerie" }),
  boucher: m("Boucheries, charcuteries", "boucherie", C, ["47.22Z", "10.13B"], ["butcher", "deli"], /butcher|delicatessen/, ["Viandes", "Charcuterie", "Plateaux"], "commander un plateau", { maquette: "boucher" }),
  epicerie: m("Épiceries, supérettes", "épicerie", C, ["47.11B", "47.11C", "47.11D"], ["convenience", "supermarket"], /grocery|supermarket|convenience/, ["Produits frais", "Produits locaux"], "voir les horaires et les produits", { maquette: "epicerie" }),
  caviste: m("Cavistes, fromagers", "caviste", C, ["47.25Z", "47.29Z"], ["wine", "alcohol", "cheese"], /wine_store|liquor|beer.*store|cheese_shop/, ["Sélection", "Coffrets", "Dégustations"], "trouver une idée cadeau"),
  fleuriste: m("Fleuristes", "fleuriste", C, ["47.76Z"], ["florist"], /florist|flower/, ["Bouquets", "Mariages", "Deuil"], "commander un bouquet", { maquette: "fleuriste" }),
  vetements: m("Vêtements, chaussures", "boutique de vêtements", C, ["47.71Z", "47.72A"], ["clothes", "shoes", "boutique"], /clothing|shoe_store|boutique|fashion/, ["Nouveautés", "Marques"], "voir les nouveautés"),
  maroquinerie: m("Maroquinerie, bijoux", "boutique", C, ["47.72B", "47.77Z"], ["bag", "leather", "jewelry"], /leather|luggage|handbag|jewelry_store|watch_store/, ["Collections", "Réparations"], "voir les collections", { maquette: "maroquinerie" }),
  decoration: m("Déco, meubles, cadeaux", "boutique de décoration", C, ["47.59A", "47.59B", "47.78C"], ["furniture", "interior_decoration", "gift"], /furniture_store|home_decor|gift_shop|home_goods/, ["Meubles", "Décoration", "Cadeaux"], "voir les produits avant de se déplacer"),
  garage: m("Garages automobiles", "garage", A, ["45.20A", "45.20B"], ["car_repair", "tyres"], /automotive_repair|automotive_service|tire_|auto_body|auto_glass|auto_electric/, ["Révision", "Freins et pneus", "Diagnostic", "Carrosserie"], "demander un devis", { valeur: 2, maquette: "garage" }),
  vehicules: m("Vente de voitures et motos", "vendeur de véhicules", A, ["45.11Z", "45.40Z"], ["car", "motorcycle"], /car_dealer|used_car|motorcycle_(dealer|repair)/, ["Véhicules en vente", "Reprise", "Financement"], "voir les véhicules disponibles", { valeur: 2, maquette: "garage" }),
  taxi: m("Taxis, VTC", "taxi", A, ["49.32Z"], [], /taxi|private_transport|limo/, ["Gares et aéroports", "Trajets médicaux"], "réserver une course"),
  electricien: m("Électriciens", "électricien", B, ["43.21A"], ["electrician"], /^electrician/, ["Dépannage", "Tableau électrique", "Rénovation"], "trouver un dépannage", { valeur: 2, maquette: "electricien" }),
  plombier: m("Plombiers, chauffagistes", "plombier", B, ["43.22A", "43.22B"], ["plumber", "hvac"], /plumb|hvac|heating/, ["Dépannage", "Salle de bain", "Chauffage"], "trouver un dépannage", { valeur: 2, maquette: "plombier" }),
  peintre: m("Peintres, façadiers", "peintre", B, ["43.34Z"], ["painter"], /^(house_)?paint(ing|er)/, ["Intérieur", "Façade"], "demander un devis", { valeur: 2, maquette: "peintre" }),
  carreleur: m("Carreleurs, sols", "carreleur", B, ["43.33Z"], ["tiler", "floorer"], /tiling|flooring_contractor/, ["Sols", "Salle de bain", "Terrasses"], "demander un devis", { valeur: 2, maquette: "carreleur" }),
  platrier: m("Plâtriers, plaquistes", "plaquiste", B, ["43.31Z"], ["plasterer"], /plaster|drywall|insulation_/, ["Cloisons", "Isolation", "Faux plafonds"], "demander un devis", { valeur: 2, maquette: "peintre" }),
  menuisier: m("Menuisiers", "menuisier", B, ["43.32A", "43.32B"], ["carpenter", "joiner"], /carpenter|cabinet_maker|windows_install|door_/, ["Portes et fenêtres", "Escaliers", "Sur mesure"], "voir les réalisations", { valeur: 2, maquette: "menuisier" }),
  couvreur: m("Couvreurs, charpentiers", "couvreur", B, ["43.91A", "43.91B"], ["roofer"], /roof|gutter/, ["Toiture", "Charpente", "Gouttières"], "demander un devis", { valeur: 2, maquette: "couvreur" }),
  macon: m("Maçons", "maçon", B, ["43.99C", "41.20A"], ["mason", "stonemason"], /mason|concrete|^contractor$|home_builder/, ["Murs et dalles", "Extension", "Rénovation"], "voir les chantiers et demander un devis", { valeur: 2, maquette: "macon" }),
  paysagiste: m("Paysagistes", "paysagiste", B, ["81.30Z"], ["gardener"], /landscap|gardener|tree_service/, ["Création de jardin", "Tailles", "Terrasses"], "voir les jardins réalisés", { valeur: 2, maquette: "paysagiste" }),
  serrurier: m("Serruriers, métalliers", "serrurier", B, ["43.32B", "25.12Z"], ["locksmith", "metal_construction"], /locksmith|metal_fabricat|iron_work/, ["Dépannage", "Portails", "Métallerie"], "trouver un dépannage", { valeur: 2, maquette: "menuisier" }),
  nettoyage: m("Nettoyage", "entreprise de nettoyage", B, ["81.21Z", "81.22Z"], ["cleaning"], /cleaning_service|janitor|window_washing/, ["Bureaux", "Vitres", "Fin de chantier"], "demander un devis", { valeur: 1 }),
  demenageur: m("Déménageurs", "déménageur", B, ["49.42Z"], [], /^mover|moving_/, ["Déménagement", "Garde-meuble"], "demander un devis", { valeur: 1 }),
  sport: m("Sport, danse, bien-être", "salle de sport", H, ["93.13Z", "85.51Z"], ["sports"], /gym|fitness|yoga|dance_school|martial_arts|pilates/, ["Planning", "Tarifs", "Séance d'essai"], "voir le planning et s'inscrire", { valeur: 1 }),
  hebergement: m("Hôtels, gîtes, chambres d'hôtes", "hébergement", H, ["55.10Z", "55.20Z"], [], /^hotel|bed_and_breakfast|holiday_rental|cottage|guest_house|inn$/, ["Chambres", "Tarifs", "Réservation"], "réserver sans passer par une plateforme", { valeur: 2 }),
  optique: m("Opticiens", "opticien", H, ["47.78A"], ["optician"], /optician|eyewear/, ["Montures", "Examen de vue"], "prendre rendez-vous", { valeur: 1 }),
};
export const GROUPES: Record<string, string[]> = {};
for (const [k, x] of Object.entries(METIERS)) (GROUPES[x.groupe] ??= []).push(k);
export const nomMetier = (k: string) => METIERS[k]?.nom ?? "Autre activité";
export const unMetier = (k: string) => METIERS[k]?.un ?? "commerce";
