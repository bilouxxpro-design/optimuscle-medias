// Petit serveur de l'outil de prospection : infos des commerces, vérification des sites, envoi des mails et SMS.
// Aucun secret dans ce fichier : le mot de passe et les accès sont saisis dans l'outil et gardés dans /donnees.
import http from "node:http";import https from "node:https";import fs from "node:fs";import path from "node:path";import crypto from "node:crypto";import dns from "node:dns";import net from "node:net";import zlib from "node:zlib";
import nodemailer from "nodemailer";
import {asyncBufferFromUrl,parquetMetadataAsync,parquetReadObjects} from "hyparquet";import {compressors} from "hyparquet-compressors";

const DIR=process.env.DONNEES||"/donnees",PORT=+process.env.PORT||8080,CLE=process.env.CLE_INSTALL||"",ORIGINE=process.env.ORIGINE||"https://nacre.optimuscle.tech",TEST=process.env.TEST==="1";
fs.mkdirSync(path.join(DIR,"zones"),{recursive:true});
const lire=(f,d)=>{try{return JSON.parse(fs.readFileSync(path.join(DIR,f),"utf8"))}catch{return d}};
const ecrire=(f,o)=>{const p=path.join(DIR,f);fs.writeFileSync(p+".tmp",JSON.stringify(o),{mode:0o600});fs.renameSync(p+".tmp",p)};
let C=lire("config.json",{}),J=lire("envois.json",[]),V=lire("sites2.json",{}),G=lire("google.json",{});
class Err extends Error{constructor(m,s=400){super(m);this.s=s}}
const auj=()=>new Date().toISOString().slice(0,10),mois=()=>auj().slice(0,7);
const plat=t=>String(t||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();

/* ---------- connexion ---------- */
const hache=(m,sel=crypto.randomBytes(16).toString("hex"))=>new Promise((ok,ko)=>crypto.scrypt(m,sel,64,(e,b)=>e?ko(e):ok(sel+":"+b.toString("hex"))));
const egal=(a,b)=>{const x=crypto.createHash("sha256").update(String(a)).digest(),y=crypto.createHash("sha256").update(String(b)).digest();return crypto.timingSafeEqual(x,y)};
let rates=[];
const frein=()=>{const n=Date.now();rates=rates.filter(t=>n-t<9e5);if(rates.length>=10)throw new Err("Trop d'essais. Attends un quart d'heure.",429)};
const jeton=()=>{const f=Date.now()+60*864e5,s=crypto.createHmac("sha256",C.sel).update(f+"."+C.mdp).digest("hex");return f+"."+s};
const connecte=q=>{const m=/(?:^|; )outil=(\d+)\.([0-9a-f]{64})/.exec(q.headers.cookie||"");if(!m||!C.mdp||+m[1]<Date.now())return false;return egal(m[2],crypto.createHmac("sha256",C.sel).update(m[1]+"."+C.mdp).digest("hex"))};
const cookie=v=>`outil=${v}; Path=/api-outil; HttpOnly; SameSite=Strict; Max-Age=${v?5184000:0}${TEST?"":"; Secure"}`;

/* ---------- commerces : Overture Maps, données ouvertes ---------- */
const S3="https://overturemaps-us-west-2.s3.amazonaws.com/";
let IDX=lire("index.json",null),idxEnCours=null;
async function index(){
  if(IDX&&Date.now()-IDX.fait<35*864e5)return IDX;
  if(!idxEnCours)idxEnCours=(async()=>{
    const v=[...(await (await fetch(S3+"?list-type=2&delimiter=/&prefix=release/")).text()).matchAll(/<Prefix>release\/([\d.-]+)\/<\/Prefix>/g)].map(m=>m[1]).sort().at(-1);
    const x=await (await fetch(`${S3}?list-type=2&prefix=release/${v}/theme=places/type=place/`)).text();
    const F=[...x.matchAll(/<Key>([^<]+\.parquet)<\/Key>.*?<Size>(\d+)/gs)].map(m=>({k:m[1],s:+m[2]}));if(!F.length)throw Error("Overture vide");
    const g=[];for(const [i,f] of F.entries()){const m=await parquetMetadataAsync(await asyncBufferFromUrl({url:S3+f.k,byteLength:f.s}));let r=0;
      for(const q of m.row_groups){const n=Number(q.num_rows),s=c=>q.columns.find(z=>z.meta_data.path_in_schema.join(".")==="bbox."+c).meta_data.statistics;
        const b=[s("xmin").min_value,s("ymin").min_value,s("xmin").max_value,s("ymin").max_value];if(b[0]<10&&b[2]>-6&&b[1]<52&&b[3]>41)g.push([i,r,r+n,...b]);r+=n}}
    IDX={fait:Date.now(),v,F,g};ecrire("index.json",IDX);return IDX})().finally(()=>idxEnCours=null);
  try{return await idxEnCours}catch(e){if(IDX)return IDX;throw e}}
let file=Promise.resolve();const enFile=f=>file=file.then(f,f); // une lecture lourde à la fois
const PAS=.2;
async function zone(x,y){const f=path.join(DIR,"zones",`${x}_${y}.gz`);
  try{const s=fs.statSync(f);if(Date.now()-s.mtimeMs<35*864e5)return JSON.parse(zlib.gunzipSync(fs.readFileSync(f)))}catch{}
  return enFile(async()=>{const I=await index(),b=[x*PAS,y*PAS,(x+1)*PAS,(y+1)*PAS],O=[];const par={};
    for(const g of I.g)if(g[3]<b[2]&&g[5]>b[0]&&g[4]<b[3]&&g[6]>b[1])(par[g[0]]??=[]).push(g);
    for(const i in par){const f=I.F[i],buf=await asyncBufferFromUrl({url:S3+f.k,byteLength:f.s}),metadata=await parquetMetadataAsync(buf);
      for(const[,a,z]of par[i]){const o={file:buf,metadata,compressors},bb=await parquetReadObjects({...o,columns:["bbox"],rowStart:a,rowEnd:z}),n=[];bb.forEach((r,j)=>{const q=r.bbox;if(q.xmin>=b[0]&&q.xmin<b[2]&&q.ymin>=b[1]&&q.ymin<b[3])n.push(j)});if(!n.length)continue;
        const R=await parquetReadObjects({...o,useOffsetIndex:true,columns:["names","taxonomy","websites","socials","emails","phones","addresses","confidence","operating_status","brand","bbox"],rowStart:a+n[0],rowEnd:a+n.at(-1)+1});
        for(const j of n){const r=R[j-n[0]],d=r.addresses?.[0]||{};if(!r.names?.primary||(d.country&&d.country!=="FR"))continue;
          O.push({n:r.names.primary,t:r.taxonomy?.primary||"",w:r.websites?.[0]||"",f:(r.socials||[]).find(u=>/facebook|instagram/.test(u))||"",m:r.emails?.[0]||"",p:r.phones?.[0]||"",a:d.freeform||"",v:d.locality||"",z:d.postcode||"",c:Math.round((r.confidence||0)*100),x:/closed/.test(r.operating_status||"")?1:0,b:r.brand?.names?.primary||"",la:r.bbox.ymin,lo:r.bbox.xmin})}}}
    fs.writeFileSync(f,zlib.gzipSync(JSON.stringify(O)));return O})}
async function lieux({lat,lon,km}){lat=+lat;lon=+lon;km=Math.min(30,Math.max(1,+km||8));if(!(lat>41&&lat<51.6&&lon>-5.5&&lon<9.8))throw new Err("Zone hors de France.");
  const dy=km/111.2,dx=km/(111.2*Math.cos(lat*Math.PI/180)),L=[];for(let x=Math.floor((lon-dx)/PAS);x<=Math.floor((lon+dx)/PAS);x++)for(let y=Math.floor((lat-dy)/PAS);y<=Math.floor((lat+dy)/PAS);y++)L.push([x,y]);
  const O=[];for(const z of L)for(const o of await zone(...z)){if(Math.hypot((o.lo-lon)/dx,(o.la-lat)/dy)<=1.05)O.push(o)}return O}

/* ---------- a-t-il un site ? on essaie les adresses probables et on lit la page ---------- */
const prive=ip=>{if(net.isIPv6(ip)){const m=/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip);return m?prive(m[1]):!/^[23]/.test(ip)||/^2002:/i.test(ip)}const[a,b]=ip.split(".").map(Number);return a===0||a===10||a===127||a>=224||(a===100&&b>=64&&b<128)||(a===169&&b===254)||(a===172&&b>=16&&b<32)||(a===192&&(b===168||b===0))||(a===198&&(b===18||b===19))};
// l'adresse est contrôlée au moment même de la connexion : jamais vers le réseau interne du serveur
const chercheIP=(h,o,cb)=>dns.lookup(h,{all:true},(e,L)=>{if(e)return cb(e);if(!TEST&&L.some(x=>prive(x.address)))return cb(Error("adresse interdite"));o.all?cb(null,L):cb(null,L[0].address,L[0].family)});
function page(u,n=0){return new Promise(ok=>{let U;try{U=new URL(u)}catch{return ok({ko:"adresse"})}
  if(!/^https?:$/.test(U.protocol)||(!TEST&&(U.port||net.isIP(U.hostname.replace(/[\[\]]/g,"")))))return ok({ko:"adresse"});
  const q=(U.protocol==="https:"?https:http).get(U,{lookup:chercheIP,timeout:7000,headers:{"user-agent":"Mozilla/5.0 (compatible; verification-de-site)","accept":"text/html","accept-language":"fr"}},r=>{
    if(r.statusCode>=300&&r.statusCode<400&&r.headers.location){r.resume();if(n>=4)return ok({ko:"boucle"});let s;try{s=new URL(r.headers.location,U).href}catch{return ok({ko:"adresse"})}return page(s,n+1).then(ok)}
    let t="",k=0;r.setEncoding("utf8");const fin=()=>ok({s:r.statusCode,u:U.href,t});r.on("data",d=>{t+=d;k+=d.length;if(k>4e5){r.destroy();fin()}});r.on("end",fin);r.on("error",fin)});
  const g=setTimeout(()=>q.destroy(Error("delai")),12000);q.on("timeout",()=>q.destroy(Error("delai")));q.on("error",e=>ok({ko:e.code||e.message}));q.on("close",()=>clearTimeout(g))})}
const resol=new dns.promises.Resolver({timeout:2500,tries:2});
const existe=h=>TEST?new Promise(ok=>dns.lookup(h,e=>ok(!e))):resol.resolve4(h).then(L=>!L.some(prive),()=>false);
const RESEAU=/(^|\.)(facebook|instagram|tiktok|linkedin|planity|treatwell|pagesjaunes|tripadvisor|ubereats|deliveroo|just-eat|google|linktr|wikipedia|youtube|twitter|x|doctolib|mappy|yelp|thefork|lafourchette|fr\.foursquare|foursquare|kiute|balinea|flexybeauty|business\.site)\.(com|fr|ee|org|site|be)$/i;
// le site d'un fournisseur ou d'une enseigne de farine n'est pas le site du commerce
const FOURNISSEUR=/(^|\.)(banette|baguepi|festivaldespains|rondedespains|campaillette|copaline)\.(fr|com)$/i;
const GENERIC=new Set("le la les l un une du de des d et a au aux en sur chez sarl sas sasu eurl ei ets etablissement etablissements entreprise monsieur madame mr mme".split(" "));
const METIER=new Set("boulangerie patisserie boucherie charcuterie traiteur garage auto automobile automobiles coiffure coiffeur salon barber barbershop institut beaute restaurant pizzeria pizza snack kebab burger cafe bar brasserie fleuriste fleurs electricite electricien plomberie plombier chauffage peinture carrelage menuiserie toiture couverture maconnerie paysage paysagiste pneu pneus renovation batiment services service artisan maison artisanale".split(" "));
const mots=t=>plat(t).replace(/['’]/g," ").split(/[^a-z0-9]+/).filter(Boolean);
function essais(nom,ville){const m=mots(nom).filter(x=>!GENERIC.has(x)),tous=mots(nom),v=mots(ville).join("-"),propre=m.filter(x=>!METIER.has(x)),B=new Set;
  const add=a=>{if(a.length){B.add(a.join("-"));B.add(a.join(""))}};add(m);add(tous);if(v){add([...m,v])}
  if(propre.length){if(propre.join("").length>=5)add(propre);if(v)add([...propre,v]);}
  return[...B].filter(x=>x.length>=5&&x.length<=50).slice(0,12).flatMap(x=>[x+".fr",x+".com"])}
const texte=h=>plat(h.replace(/<(script|style)[\s\S]*?<\/\1>/gi," ").replace(/<[^>]+>/g," ").replace(/&[a-z#0-9]+;/gi," "));
function reconnu(p,{nom,ville,tel}){const brut=p.t.replace(/[\s.\-()\u00a0]|&nbsp;/g,""),d=String(tel||"").replace(/\D/g,"").replace(/^33/,"0");
  if(d.length===10&&(brut.includes(d)||brut.includes("+33"+d.slice(1))||brut.includes("+330"+d.slice(1))))return"numero";
  const T=texte(p.t),propre=mots(nom).filter(x=>x.length>2&&!GENERIC.has(x)&&!METIER.has(x)),cle=propre;const v=mots(ville).filter(x=>x.length>2);
  if(/domaine? (est )?a vendre|domain (is )?for sale|parking|sedo|buy this domain/.test(T.slice(0,3000)))return"";
  return cle.length&&v.length&&cle.every(x=>T.includes(x))&&T.replace(/-/g," ").includes(v.join(" "))?"nom":""}
async function verifie(c){const o={nom:String(c.nom||"").slice(0,120),ville:String(c.ville||"").slice(0,80),tel:String(c.tel||"").slice(0,30),site:String(c.site||"").slice(0,300),email:String(c.email||"").slice(0,120)};if(!o.nom)return{etat:"non"};
  const k=crypto.createHash("sha1").update(JSON.stringify(o)).digest("hex"),x=V[k];if(x&&Date.now()-x.d<14*864e5)return x.r;
  let r=null;
  if(o.site&&/\./.test(o.site)){const u=/^https?:/i.test(o.site)?o.site:"https://"+o.site;let h="";try{h=new URL(u).hostname}catch{}
    if(h&&!RESEAU.test(h)&&!FOURNISSEUR.test(h)){let p=await page(u);if(p.ko&&u.startsWith("https:"))p=await page(u.replace("https:","http:"));
      let fh="";try{fh=new URL(p.u).hostname}catch{}if(p.ko==="ENOTFOUND"||[404,410].includes(p.s)||/(^|\.)google\.\w+$/.test(fh))o.mort=u;else if(RESEAU.test(fh))o.page=p.u;else r={etat:"oui",site:p.u||u,par:"annuaire"}}
    else if(h&&!FOURNISSEUR.test(h))o.page=u}
  if(!r){const E=essais(o.nom,o.ville),dm=/@([a-z0-9.-]+\.[a-z]{2,})$/i.exec(o.email)?.[1];if(dm&&!/gmail|orange|wanadoo|hotmail|outlook|live|yahoo|free|sfr|laposte|icloud|neuf|bbox|msn|aol|gmx|me\.com|numericable/i.test(dm))E.unshift(dm.toLowerCase());
    const ici=(await Promise.all(E.map(async h=>await existe(h)?h:null))).filter(Boolean);
    for(const h of ici){let p=await page("https://"+h);if(p.ko)p=await page("http://"+h);if(p.ko||p.s>=400||!p.t)continue;let fh="";try{fh=new URL(p.u).hostname}catch{}if(RESEAU.test(fh))continue;const q=h===dm?"email":reconnu(p,o);if(q){r={etat:"oui",site:p.u,par:q};break}}}
  if(!r)r=o.mort?{etat:"panne",site:o.mort}:{etat:"non",...(o.page?{page:o.page}:{})};
  V[k]={d:Date.now(),r};clearTimeout(verifie.t);verifie.t=setTimeout(()=>{const m=Object.entries(V).filter(e=>Date.now()-e[1].d<14*864e5).slice(-20000);V=Object.fromEntries(m);ecrire("sites2.json",V)},3000);return r}
async function verifier(L){if(!Array.isArray(L)||L.length>12)throw new Err("Liste trop longue.");return Promise.all(L.map(c=>verifie(c).catch(()=>({etat:"?"}))))}

/* ---------- Google (facultatif) : bloqué à 900 demandes par mois, sous la part gratuite de 1 000 ---------- */
const MAXG=900;
async function google({q,lat,lon,km}){if(!C.google)throw new Err("Google n'est pas branché.");if((G[mois()]||0)>=MAXG)throw new Err("La part gratuite de Google est utilisée pour ce mois.",429);
  G={[mois()]:(G[mois()]||0)+1};ecrire("google.json",G);
  const b={textQuery:String(q||"").slice(0,200),languageCode:"fr",regionCode:"FR",pageSize:1};if(+lat&&+lon)b.locationBias={circle:{center:{latitude:+lat,longitude:+lon},radius:Math.min(50000,(+km||1)*1000)}};
  const r=await fetch("https://places.googleapis.com/v1/places:searchText",{method:"POST",signal:AbortSignal.timeout(12000),headers:{"content-type":"application/json","x-goog-api-key":C.google,"x-goog-fieldmask":"places.displayName,places.formattedAddress,places.location,places.nationalPhoneNumber,places.websiteUri,places.regularOpeningHours.weekdayDescriptions,places.businessStatus,places.googleMapsUri"},body:JSON.stringify(b)});
  const j=await r.json().catch(()=>({}));if(!r.ok)throw new Err("Google refuse : "+String(j.error?.message||r.status).slice(0,200),502);
  const p=j.places?.[0];return p?{nom:p.displayName?.text,adresse:p.formattedAddress,lat:p.location?.latitude,lon:p.location?.longitude,tel:p.nationalPhoneNumber||"",site:p.websiteUri||"",horaires:p.regularOpeningHours?.weekdayDescriptions||null,ferme:p.businessStatus==="CLOSED_PERMANENTLY",fiche:p.googleMapsUri}:{}}

/* ---------- envois ---------- */
// un lien court vers la maquette : un SMS avec un lien de 250 caractères fait peur et coûte plusieurs SMS
let L=lire("liens.json",{});
const court=t=>t.replace(new RegExp(ORIGINE.replace(/\W/g,"\\$&")+"/m/voir/#([\\w%.~-]{10,1500})","g"),(a,x)=>{const k=crypto.createHash("sha256").update(x).digest("base64url").replace(/[-_]/g,"").slice(0,7);if(L[k]!==x){L[k]=x;ecrire("liens.json",L)}return ORIGINE+"/v/"+k});
const MAXJ=40,mailOK=m=>/^[^\s@<>,;:"()]+@[^\s@<>,;:"()]+\.[a-z]{2,}$/i.test(m);
const poste=()=>nodemailer.createTransport({host:process.env.SMTP_HOTE||"smtp.gmail.com",port:+process.env.SMTP_PORT||465,secure:!TEST,auth:{user:C.gmail,pass:C.gmailmdp},connectionTimeout:12000,greetingTimeout:12000,socketTimeout:20000});
const SMS=process.env.SMS_URL||"https://api.sms-gate.app/3rdparty/v1/messages";
async function smsAppel(corps,id=""){const r=await fetch(SMS+(id?"/"+encodeURIComponent(id):""),{method:corps?"POST":"GET",signal:AbortSignal.timeout(15000),headers:{authorization:"Basic "+Buffer.from(C.smsid+":"+C.smsmdp).toString("base64"),"content-type":"application/json"},body:corps?JSON.stringify(corps):undefined});
  const j=await r.json().catch(()=>({}));if(r.status===401||r.status===403)throw new Err("Identifiants SMS refusés. Vérifie-les dans Réglages.",502);if(!r.ok)throw new Err("L'application SMS répond : "+String(j.message||r.status).slice(0,150),502);return j}
const encours=new Set;
async function envoyer({canal,a,objet,texte,relance}){texte=court(String(texte||"").trim());if(texte.length<10||texte.length>3000)throw new Err("Message vide ou trop long.");let dest;
  if(canal==="mail"){dest=String(a||"").trim().toLowerCase();if(!mailOK(dest))throw new Err("Adresse e-mail incorrecte.");if(!C.gmail||!C.gmailmdp)throw new Err("Branche d'abord ton Gmail dans Réglages.")}
  else if(canal==="sms"){const d=String(a||"").replace(/\D/g,"").replace(/^0033/,"33").replace(/^0/,"33");if(!/^33[67]\d{8}$/.test(d))throw new Err("Ce n'est pas un numéro de portable français.");dest="+"+d;if(!C.smsid||!C.smsmdp)throw new Err("Branche d'abord ton téléphone dans Réglages.")}
  else throw new Err("Canal inconnu.");
  const deja=J.filter(x=>x.a===dest);if(encours.has(dest))throw new Err("Envoi déjà en cours.",409);
  if(deja.length&&!relance)throw new Err(`Déjà contacté le ${deja.at(-1).d.slice(0,10).split("-").reverse().join("/")}. Choisis « Relance » pour lui réécrire.`,409);
  if(deja.length>=2)throw new Err("Déjà contacté deux fois : on s'arrête là.",409);
  if(deja.length&&Date.now()-new Date(deja.at(-1).d)<864e5)throw new Err("Contacté il y a moins d'un jour : attends demain.",409);
  if(J.filter(x=>x.d.slice(0,10)===auj()).length>=MAXJ)throw new Err(`${MAXJ} messages aujourd'hui, c'est la limite pour ne pas passer en spam. Reprends demain.`,429);
  encours.add(dest);try{let id="";
    if(canal==="mail"){try{const r=await poste().sendMail({from:{name:C.expediteur||"CIVILAB",address:C.gmail},to:dest,subject:String(objet||"Un aperçu de site").replace(/[\r\n]+/g," ").slice(0,150),text:texte});id=r.messageId}catch(e){throw new Err(e.code==="EAUTH"?"Gmail refuse la connexion. Refais le mot de passe d'application dans Réglages.":"Le mail n'est pas parti : "+String(e.message).slice(0,150),502)}}
    else id=(await smsAppel({textMessage:{text:texte},phoneNumbers:[dest]})).id||"";
    J.push({d:new Date().toISOString(),c:canal,a:dest,id});ecrire("envois.json",J);return{ok:true,id}}finally{encours.delete(dest)}}
const etat=()=>({gmail:C.gmailmdp?C.gmail:"",expediteur:C.expediteur||"",sms:!!C.smsmdp,google:!!C.google,googleRestant:C.google?Math.max(0,MAXG-(G[mois()]||0)):0,aujourdhui:J.filter(x=>x.d.slice(0,10)===auj()).length,max:MAXJ});
async function reglages(b){const n={...C},t=(k,m)=>{if(typeof b[k]==="string")n[k]=b[k].trim().slice(0,m)};
  if("expediteur"in b)t("expediteur",80);
  if("gmail"in b){t("gmail",120);n.gmailmdp=String(b.gmailmdp||"").replace(/\s/g,"").slice(0,64);if(n.gmail&&!mailOK(n.gmail))throw new Err("Adresse Gmail incorrecte.");if(n.gmail){const g=C;C=n;try{await poste().verify()}catch(e){C=g;throw new Err(e.code==="EAUTH"?"Gmail refuse. Il faut le mot de passe d'application (16 lettres), pas ton mot de passe habituel.":"Gmail ne répond pas : "+String(e.message).slice(0,120))}C=g}else n.gmailmdp=""}
  if("smsid"in b){t("smsid",80);n.smsmdp=String(b.smsmdp||"").trim().slice(0,120);if(n.smsid){const g=C;C=n;try{await smsAppel(null)}catch(e){if(/refusés/.test(e.message)||!(e instanceof Err)){C=g;throw e instanceof Err?e:new Err("Le service SMS ne répond pas.")}}C=g}else n.smsmdp=""}
  if("google"in b)t("google",80);
  C=n;ecrire("config.json",C);return etat()}

/* ---------- serveur ---------- */
const corps=q=>new Promise((ok,ko)=>{let t="";q.setEncoding("utf8");q.on("data",d=>{t+=d;if(t.length>6e4){ko(new Err("Trop gros.",413));q.destroy()}});q.on("end",()=>{try{ok(t?JSON.parse(t):{})}catch{ko(new Err("Format incorrect."))}});q.on("error",ko)});
const srv=http.createServer(async(q,r)=>{const dit=(s,o,h={})=>{let b=JSON.stringify(o);const z=b.length>2000&&/gzip/.test(q.headers["accept-encoding"]||"");if(z)b=zlib.gzipSync(b);r.writeHead(s,{"content-type":"application/json; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff",...(z?{"content-encoding":"gzip"}:{}),...h});r.end(b)};
  try{const p=new URL(q.url,"http://x").pathname.replace(/^\/api-outil/,"");
    const v=q.method==="GET"&&/^\/v\/(\w{5,9})$/.exec(p);if(v){const x=Object.hasOwn(L,v[1])?L[v[1]]:"";r.writeHead(302,{location:"/m/voir/"+(x?"#"+x:""),"cache-control":"no-store","x-robots-tag":"noindex"});return r.end()}
    if(p==="/etat"&&q.method==="GET")return dit(200,connecte(q)?{connecte:true,...etat()}:{connecte:false,neuf:!C.mdp});
    if(q.method!=="POST")throw new Err("Introuvable.",404);
    if(q.headers.origin!==ORIGINE||!/^application\/json/.test(q.headers["content-type"]||""))throw new Err("Refusé.",403);
    const b=await corps(q);
    if(p==="/debut"){frein();if(C.mdp)throw new Err("Le mot de passe existe déjà.",409);if(!CLE||!egal(b.cle||"",CLE)){rates.push(Date.now());throw new Err("Ce lien d'installation n'est pas le bon.",403)}
      if(String(b.mdp||"").length<10)throw new Err("Il faut au moins 10 caractères.");C={...C,mdp:await hache(String(b.mdp)),sel:crypto.randomBytes(32).toString("hex")};ecrire("config.json",C);return dit(200,{connecte:true,...etat()},{"set-cookie":cookie(jeton())})}
    if(p==="/entrer"){frein();const[s]=String(C.mdp||"").split(":");if(!C.mdp||!egal(await hache(String(b.mdp||""),s),C.mdp)){rates.push(Date.now());throw new Err("Mot de passe incorrect.",403)}return dit(200,{connecte:true,...etat()},{"set-cookie":cookie(jeton())})}
    if(!connecte(q))throw new Err("Connecte-toi.",401);
    if(p==="/sortir")return dit(200,{},{"set-cookie":cookie("")});
    const f={"/court":()=>({lien:court(String(b.lien||"").slice(0,1700))}),"/lieux":()=>lieux(b),"/verifier":()=>verifier(b.liste),"/google":()=>google(b),"/envoyer":()=>envoyer(b),"/reglages":()=>reglages(b),"/sms":async()=>{if(!C.smsid)throw new Err("SMS non branché.");const x=await smsAppel(null,String(b.id||"").slice(0,80));return{etat:x.state||"",erreur:x.recipients?.[0]?.error||""}}}[p];
    if(!f)throw new Err("Introuvable.",404);dit(200,await f())
  }catch(e){if(!(e instanceof Err))console.error(q.url,e.message);if(!r.headersSent)dit(e instanceof Err?e.s:500,{erreur:e instanceof Err?e.message:"Le serveur a eu un souci. Réessaie."})}});
srv.requestTimeout=120000;srv.listen(PORT,()=>console.log("pret",PORT));
// contrôle au démarrage (facultatif) : CONTROLE="47.51,6.8,4,bakery" écrit dans le journal ce que la vérification trouve
async function controle(){const[lat,lon,km,t]=process.env.CONTROLE.split(","),d=Date.now(),B=(await lieux({lat,lon,km})).filter(x=>x.t===t).slice(0,48),N={};console.log("controle",B.length,Date.now()-d,"ms");
  for(let i=0;i<B.length;i+=8){const p=B.slice(i,i+8),r=await verifier(p.map(x=>({nom:x.n,ville:x.v,tel:x.p,site:x.w,email:x.m})));r.forEach((x,j)=>{N[x.etat]=(N[x.etat]||0)+1;console.log("controle",x.etat,"|",p[j].n,"|",p[j].w||"-","|",x.site||"",x.par||"")})}console.log("controle fini",JSON.stringify(N),Date.now()-d,"ms",Math.round(process.memoryUsage().rss/1e6),"Mo")}
if(!TEST)index().then(i=>{console.log("index",i.v,i.g.length);return process.env.CONTROLE&&controle()}).catch(e=>console.error("index",e.message));
