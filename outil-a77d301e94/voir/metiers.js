/* Les métiers : codes d'activité (naf), types de commerce (osm), textes et couleurs du site.
   btp:true = métier où un seul client rapporte beaucoup, le prix conseillé est plus haut. */
window.METIERS = {
  coiffeur:   {nom:"Coiffeur, barbier", titre:"Salon de coiffure", osm:["hairdresser"], naf:["96.02A"], pal:"rose", bouton:"Prendre rendez-vous", accroche:"Votre coupe, sans attendre.", services:["Coupe femme","Coupe homme","Couleur","Brushing","Barbe"]},
  beaute:     {nom:"Institut de beauté", titre:"Institut de beauté", osm:["beauty"], naf:["96.02B"], pal:"rose", bouton:"Prendre rendez-vous", accroche:"Un moment rien que pour vous.", services:["Soin du visage","Épilation","Manucure","Modelage","Maquillage"]},
  restaurant: {nom:"Restaurant", titre:"Restaurant", osm:["restaurant"], naf:["56.10A"], pal:"terre", bouton:"Réserver une table", accroche:"Installez-vous, on s'occupe du reste.", services:["Sur place","À emporter","Menu du jour","Repas de groupe"]},
  snack:      {nom:"Snack, burger, pizza", titre:"Restauration rapide", osm:["fast_food"], naf:["56.10C"], pal:"nuit", bouton:"Commander", accroche:"Bon, chaud, et vite prêt.", services:["Burgers","Menus","Sur place","À emporter"]},
  boulangerie:{nom:"Boulangerie, pâtisserie", titre:"Boulangerie", osm:["bakery","pastry"], naf:["10.71C","10.71D"], pal:"terre", bouton:"Commander", accroche:"Le bon pain, tous les matins.", services:["Pains","Viennoiseries","Pâtisseries","Gâteaux sur commande"]},
  boucher:    {nom:"Boucherie", titre:"Boucherie", osm:["butcher","deli"], naf:["47.22Z"], pal:"terre", bouton:"Commander", accroche:"La viande, conseillée par votre boucher.", services:["Bœuf","Volaille","Charcuterie","Plateaux sur commande"]},
  cafe:       {nom:"Café, bar", titre:"Café et bar", osm:["cafe","bar"], naf:["56.30Z"], pal:"foret", bouton:"Nous appeler", accroche:"Votre table vous attend.", services:["Cafés","Boissons fraîches","En-cas","Terrasse"]},
  fleuriste:  {nom:"Fleuriste", titre:"Fleuriste", osm:["florist"], naf:["47.76Z"], pal:"foret", bouton:"Commander un bouquet", accroche:"Des fleurs pour chaque occasion.", services:["Bouquets","Mariage","Deuil","Plantes"]},
  garage:     {nom:"Garage automobile", titre:"Garage automobile", osm:["car_repair","tyres"], naf:["45.20A","45.20B"], btp:true, pal:"terre", bouton:"Appeler le garage", accroche:"Votre voiture entre de bonnes mains.", services:["Révision et vidange","Freins","Pneus","Diagnostic","Carrosserie"]},
  electricien:{nom:"Électricien", titre:"Électricien", osm:["electrician"], naf:["43.21A"], btp:true, pal:"terre", bouton:"Demander un devis", accroche:"L'électricité, faite proprement.", services:["Dépannage","Tableau électrique","Éclairage","Rénovation"]},
  plombier:   {nom:"Plombier, chauffagiste", titre:"Plombier chauffagiste", osm:["plumber","hvac"], naf:["43.22A","43.22B"], btp:true, pal:"foret", bouton:"Demander un devis", accroche:"L'eau et la chaleur, sans souci.", services:["Dépannage","Salle de bain","Chauffage","Chauffe-eau"]},
  peintre:    {nom:"Peintre", titre:"Peintre en bâtiment", osm:["painter"], naf:["43.34Z"], btp:true, pal:"terre", bouton:"Demander un devis", accroche:"Changez d'ambiance, gardez vos murs.", services:["Peinture intérieure","Façade","Papier peint","Enduits"]},
  carreleur:  {nom:"Carreleur", titre:"Carreleur", osm:["tiler"], naf:["43.33Z"], btp:true, pal:"terre", bouton:"Demander un devis", accroche:"Un sol net, posé pour durer.", services:["Sols","Murs","Salle de bain","Terrasse"]},
  menuisier:  {nom:"Menuisier", titre:"Menuisier", osm:["carpenter","joiner"], naf:["43.32A"], btp:true, pal:"terre", bouton:"Demander un devis", accroche:"Le bois, à vos mesures.", services:["Portes et fenêtres","Escaliers","Meubles sur mesure","Terrasses"]},
  couvreur:   {nom:"Couvreur", titre:"Couvreur", osm:["roofer"], naf:["43.91B"], btp:true, pal:"foret", bouton:"Demander un devis", accroche:"Un toit solide, l'esprit tranquille.", services:["Toiture","Réparation de fuite","Gouttières","Nettoyage"]},
  macon:      {nom:"Maçon", titre:"Maçonnerie", osm:["mason","stonemason"], naf:["43.99C"], btp:true, pal:"terre", bouton:"Demander un devis", accroche:"Du solide, dès la première pierre.", services:["Murs","Dalles","Extension","Rénovation"]},
  paysagiste: {nom:"Paysagiste", titre:"Paysagiste", osm:["gardener"], naf:["81.30Z"], btp:true, pal:"foret", bouton:"Demander un devis", accroche:"Un jardin dont on profite.", services:["Création de jardin","Taille de haies","Tonte","Allées et terrasses"]}
};
window.PALETTES = {
  terre: {nom:"Terre cuite", bg:"#f6f0e7", fond2:"#eadfd1", ink:"#2b211c", mute:"#6b5a4f", acc:"#a34a26", sur:"#fffaf3"},
  rose:  {nom:"Rose poudré", bg:"#fbf5f1", fond2:"#f0dcd3", ink:"#33231f", mute:"#76605a", acc:"#94493f", sur:"#fffaf7"},
  foret: {nom:"Vert jardin", bg:"#f3f2e9", fond2:"#dfe2d0", ink:"#1f2a22", mute:"#57635a", acc:"#33593f", sur:"#fbfbf4"},
  nuit:  {nom:"Nuit", bg:"#17130f", fond2:"#261f19", ink:"#f7efe4", mute:"#b9aa9a", acc:"#e58a52", sur:"#17130f"}
};
/* Le lien d'une maquette contient toutes ses infos : rien à publier commerce par commerce. */
window.LIEN = {
  champs:["metier","nom","ville","tel","adresse","pal","accroche","services","horaires","email"],
  code(o){const m=METIERS[o.metier]||{},d={pal:m.pal,accroche:m.accroche,services:(m.services||[]).join("|")};
    const a=this.champs.map(k=>{const v=String(o[k]||"").trim();return v===d[k]?"":v});while(a.length&&!a[a.length-1])a.pop();
    let s="";new TextEncoder().encode(a.join("\t")).forEach(b=>s+=String.fromCharCode(b));
    return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")},
  lit(h){try{const s=atob(h.replace(/-/g,"+").replace(/_/g,"/"));const a=new TextDecoder().decode(Uint8Array.from(s,c=>c.charCodeAt(0))).split("\t");
    const o={};this.champs.forEach((k,i)=>o[k]=(a[i]||"").slice(0,400));if(!Object.hasOwn(METIERS,o.metier)||!o.nom)return null;
    const m=METIERS[o.metier];if(!Object.hasOwn(PALETTES,o.pal))o.pal=m.pal;o.accroche=o.accroche||m.accroche;o.services=o.services||m.services.join("|");return o}catch(e){return null}}
};
