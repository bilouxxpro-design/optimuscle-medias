// Le Central : animations, menu du téléphone, horaires du jour, carte Google à la demande.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calme = matchMedia("(prefers-reduced-motion: reduce)").matches, racine = document.documentElement;
if (calme) racine.classList.add("fixe");

// Une photo qui ne charge plus est remplacée par une autre photo du restaurant
$$("img[data-secours]").forEach(i => {
  const change = () => { if (!i.dataset.secours) return; i.removeAttribute("srcset"); i.src = i.dataset.secours; i.dataset.secours = ""; i.classList.add("secours"); };
  i.addEventListener("error", change); if (i.complete && !i.naturalWidth && i.currentSrc) change();
});

// Menu du téléphone
const burger = $(".burger"), menu = o => { racine.classList.toggle("ouvert", o); burger.setAttribute("aria-expanded", o); };
burger.addEventListener("click", () => menu(!racine.classList.contains("ouvert")));
$$("#menu a").forEach(a => a.addEventListener("click", () => menu(false)));
addEventListener("keydown", e => { if (e.key === "Escape" && racine.classList.contains("ouvert")) { menu(false); burger.focus(); } });

// Horaires : le jour en cours, à l'heure de Sochaux
const jour = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "Europe/Paris" }).format(new Date()));
const ligne = $(`.heures [data-j="${jour}"]`), auj = $(".auj");
if (ligne) { ligne.classList.add("ce"); const h = ligne.cells[1].textContent; auj.textContent = h === "Fermé" ? "Aujourd’hui : fermé" : `Aujourd’hui : ${h}`; auj.hidden = false; }

// La carte Google ne se charge qu'après un clic (cookies)
$("[data-plan]").addEventListener("click", e => { const f = document.createElement("iframe"); f.src = e.currentTarget.dataset.plan; f.title = "Carte Google : Le Central, Sochaux"; e.currentTarget.parentElement.append(f); });

// La présentation de Laurette s'éclaire mot à mot
const dit = $(".dit"), mots = calme ? [] : dit.textContent.trim().split(/\s+/).map(m => Object.assign(document.createElement("span"), { textContent: m }));
if (mots.length) { dit.textContent = ""; mots.forEach(m => dit.append(m, " ")); }

const tete = $(".tete"), barre = $(".barre"), accueil = $(".accueil"), grande = $(".accueil .tourne"), section = $(".jour"), douces = $$(".douce"), rondes = $$(".ronde .assiette"), vue = $(".vue");
const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), doux = t => t * t * (3 - 2 * t);
let place = null, demande = 0;
function dessine() {
  demande = 0;
  const h = innerHeight, y = scrollY;
  tete.classList.toggle("colle", y > accueil.offsetTop + 10);
  const bas = accueil.getBoundingClientRect().bottom; barre.classList.toggle("la", bas < h * .55);
  const s = section.getBoundingClientRect(), pied = $(".pied").getBoundingClientRect().top;
  tete.classList.toggle("nuit", (s.top < 40 && s.bottom > 40) || pied < 40);
  if (calme) return;
  if (bas > 0) grande.style.transform = `rotate(${(-y * .045).toFixed(2)}deg)`;
  const d = dit.getBoundingClientRect(), p = borne((h * .85 - d.top) / (d.height + h * .3)) * mots.length;
  mots.forEach((m, i) => (m.style.opacity = i < p ? 1 : .18));
  const v = vue.getBoundingClientRect(); if (v.top < h && v.bottom > 0) { const k = doux(borne(1 - v.top / h * 1.3)), m = (1 - k) * Math.min(innerWidth * .05, 80); vue.style.clipPath = `inset(0 ${m.toFixed(1)}px)`; }
  // Les assiettes roulent : la rotation suit exactement la distance parcourue
  douces.forEach(a => { const t = a.getBoundingClientRect().top; if (t < h * 1.2 && t > -h) a.firstElementChild.style.transform = `rotate(${(-y * .05).toFixed(2)}deg)`; });
  if (s.top < h && s.bottom > 0) {
    const but = borne(-s.top / (s.height - h)) * (rondes.length - 1) * 1.08; place = place === null ? but : place + (but - place) * .16;
    const q = Math.min(place, rondes.length - 1), base = Math.floor(q), av = base + doux(borne((q - base - .18) / .64)), large = innerWidth > 900, t = rondes[0].offsetWidth, pas = large ? h * 1.02 : Math.max(innerWidth, t) * 1.05;
    rondes.forEach((r, i) => { const dx = (i - av) * pas; r.style.visibility = Math.abs(dx) > pas * .999 ? "hidden" : ""; r.style.transform = large ? `translateY(${dx.toFixed(1)}px)` : `translateX(${dx.toFixed(1)}px)`; r.firstElementChild.style.transform = `rotate(${(dx / (t / 2) * 57.3).toFixed(2)}deg)`; });
    if (Math.abs(but - place) > .002) planifie();
  } else place = null;
}
function planifie() { if (!demande) demande = requestAnimationFrame(dessine); }
addEventListener("scroll", planifie, { passive: true }); addEventListener("resize", planifie); dessine();
