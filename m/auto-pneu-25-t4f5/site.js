/* Site garage — comportements. Les contenus se modifient dans modifier-ici.js. */
(function () {
  "use strict";
  var C = window.GARAGE || {};
  var doc = document.documentElement;
  doc.classList.add("js");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var isSet = function (v) { return typeof v === "string" && v.trim() !== "" && v.indexOf("[") === -1; };
  var hours = Array.isArray(C.horaires) ? C.horaires.filter(Boolean) : [];

  /* ---------- 1. Contenus ---------- */
  var values = {
    nom: C.nom, ville: C.ville, telephone: C.telephone, email: C.email,
    adresse: C.adresse, codePostal: C.codePostal, horaire1: C.horaireCourt || (hours[0] ? hours[0].split(" — ")[0] : "")
  };
  $$("[data-k]").forEach(function (el) {
    var v = values[el.getAttribute("data-k")];
    if (typeof v === "string" && v.trim() !== "") el.textContent = v;
  });
  if (C.nom) {
    $$("[data-k-aria]").forEach(function (el) { el.setAttribute("aria-label", C.nom + ", retour à l'accueil"); });
    document.title = document.title.replace(/\[NOM DU GARAGE\]/g, C.nom);
  }
  if (C.ville) document.title = document.title.replace(/\[VILLE\]/g, C.ville);
  var hoursEl = $("#hours");
  if (hoursEl && hours.length) {
    hoursEl.textContent = "";
    hours.forEach(function (h, i) {
      if (i) hoursEl.appendChild(document.createElement("br"));
      hoursEl.appendChild(document.createTextNode(h));
    });
  }
  var telHref = isSet(C.telephone) ? "tel:" + C.telephone.replace(/[^\d+]/g, "") : null;
  $$("[data-tel]").forEach(function (a) { if (telHref) a.href = telHref; });
  $$("[data-mail]").forEach(function (a) { if (isSet(C.email)) a.href = "mailto:" + C.email.trim(); });
  var place = [C.nom, C.adresse, C.codePostal, C.ville].filter(isSet).join(" ");
  var mapsDir = place ? "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(place) : "https://www.google.com/maps";
  $$("[data-maps]").forEach(function (a) { a.href = mapsDir; });
  var gLink = $("#gLink");
  if (gLink) gLink.href = isSet(C.lienFicheGoogle) ? C.lienFicheGoogle : (place ? "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(place) : "https://www.google.com/maps");
  var yr = $("#yr"); if (yr) yr.textContent = new Date().getFullYear();

  /* Mode démonstration */
  if (C.demo === false) doc.classList.add("no-demo");
  var demo = $("#demo");
  var setDemoH = function () { doc.style.setProperty("--demo-h", (demo && C.demo !== false ? demo.offsetHeight : 0) + "px"); };
  setDemoH();

  /* ---------- 2. Prestations ---------- */
  var hidden = Array.isArray(C.masquer) ? C.masquer : [];
  var select = $("#f-svc");
  $$(".svc").forEach(function (card) {
    var key = card.getAttribute("data-service");
    if (hidden.indexOf(key) !== -1) { card.classList.add("hide"); return; }
    var o = document.createElement("option");
    o.value = card.getAttribute("data-label");
    o.textContent = o.value;
    select.appendChild(o);
    card.addEventListener("click", function () { select.value = o.value; select.closest(".f").classList.remove("bad"); });
  });
  var other = document.createElement("option");
  other.value = "Autre demande"; other.textContent = "Autre demande";
  select.appendChild(other);

  /* ---------- 3. Avis (vrais avis uniquement) ---------- */
  var cards = $("#revCards");
  var avis = Array.isArray(C.avis) ? C.avis.filter(function (a) { return a && a.texte; }) : [];
  if (avis.length) {
    avis.slice(0, 3).forEach(function (a, i) {
      var art = document.createElement("blockquote");
      art.className = "rev rv" + (i ? " rv-d" + i : "");
      var q = document.createElement("q"); q.textContent = a.texte;
      var f = document.createElement("footer");
      var b = document.createElement("b"); b.textContent = a.auteur || "Client Google";
      f.appendChild(b);
      f.appendChild(document.createTextNode(" · Avis Google" + (a.date ? ", " + a.date : "")));
      art.appendChild(q); art.appendChild(f); cards.appendChild(art);
    });
  } else if (C.demo !== false) {
    for (var s = 1; s <= 3; s++) {
      var d = document.createElement("div");
      d.className = "rev slot rv" + (s > 1 ? " rv-d" + (s - 1) : "");
      d.setAttribute("aria-label", "Emplacement réservé à un avis Google vérifié");
      d.innerHTML = '<div class="slot-top"><div class="stars" aria-hidden="true">' +
        new Array(6).join('<svg viewBox="0 0 24 24"><path d="m12 2 3 7 7 .6-5.3 4.7 1.6 7.2L12 17.8 5.7 21.5l1.6-7.2L2 9.6 9 9z"/></svg>') +
        '</div><span class="slot-tag">Emplacement avis Google ' + s + '</span></div><div class="slot-lines" aria-hidden="true"><i></i><i></i><i></i></div>';
      cards.appendChild(d);
    }
  } else { cards.style.display = "none"; }
  var gNote = $("#gNote"), gCount = $("#gCount");
  if (C.noteGoogle) { gNote.textContent = C.noteGoogle; gCount.textContent = "Note Google · " + (C.nombreAvis || "") + " avis"; }
  else if (C.demo === false) { $("#gscore").style.display = "none"; }

  /* ---------- 4. Données structurées (seulement avec de vraies infos) ---------- */
  if ([C.nom, C.telephone, C.adresse, C.ville].every(isSet)) {
    var ld = {
      "@context": "https://schema.org", "@type": "AutoRepair", name: C.nom, telephone: C.telephone,
      address: { "@type": "PostalAddress", streetAddress: C.adresse, postalCode: isSet(C.codePostal) ? C.codePostal : undefined, addressLocality: C.ville, addressCountry: "FR" },
      email: isSet(C.email) ? C.email : undefined, url: isSet(C.adresseSite) ? C.adresseSite : undefined,
      image: isSet(C.adresseSite) ? C.adresseSite.replace(/\/$/, "") + "/share.jpg" : undefined
    };
    var sc = document.createElement("script");
    sc.type = "application/ld+json"; sc.textContent = JSON.stringify(ld);
    document.head.appendChild(sc);
  }

  /* ---------- 5. Navigation ---------- */
  var nav = $("#nav"), progress = $(".progress"), mbar = $("#mbar"), hero = $(".hero"), contact = $("#contact");
  var contactVisible = false, ticking = false;
  function onScroll() {
    var y = window.scrollY, h = doc.scrollHeight - innerHeight;
    nav.classList.toggle("solid", y > 40);
    progress.style.transform = "scaleX(" + (h > 0 ? y / h : 0) + ")";
    mbar.classList.toggle("show", y > hero.offsetHeight * 0.6 && !contactVisible);
    ticking = false;
  }
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  var links = $$(".menu .lnk");
  if ("IntersectionObserver" in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.target === contact) { contactVisible = e.isIntersecting; onScroll(); }
        if (!e.isIntersecting) return;
        var id = "#" + e.target.id;
        links.forEach(function (l) { l.setAttribute("aria-current", l.getAttribute("href") === id ? "true" : "false"); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    ["top", "prestations", "garage", "galerie", "contact"].forEach(function (id) { var el = document.getElementById(id); if (el) spy.observe(el); });
  }

  /* Menu mobile */
  var burger = $(".burger"), drawer = $("#drawer");
  function setMenu(open) {
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
    drawer.classList.toggle("open", open);
    drawer.setAttribute("aria-hidden", String(!open));
    document.body.classList.toggle("lock", open);
    nav.classList.toggle("solid", open || window.scrollY > 40);
    if (open) { var first = $("a", drawer); setTimeout(function () { first.focus(); }, 300); }
  }
  burger.addEventListener("click", function () { setMenu(burger.getAttribute("aria-expanded") !== "true"); });
  $$("a", drawer).forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && drawer.classList.contains("open")) { setMenu(false); burger.focus(); } });
  window.addEventListener("resize", function () { if (innerWidth > 1100 && drawer.classList.contains("open")) setMenu(false); setDemoH(); drawGauge(); });

  /* ---------- 6. Apparitions au défilement ---------- */
  var rv = $$(".rv, .unveil");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.08 });
    rv.forEach(function (el) { io.observe(el); });
    $$(".rv").forEach(function (el) { if (el.closest(".rev-cards")) io.observe(el); });
  } else { rv.forEach(function (el) { el.classList.add("in"); }); $$(".rev-cards .rv").forEach(function (el) { el.classList.add("in"); }); }

  /* ---------- 7. Compte-tours du hero ---------- */
  var gSvg = $("#gaugeSvg"), needle = $(".gauge .needle");
  function drawGauge() {
    if (!gSvg) return;
    var w = gSvg.clientWidth || innerWidth, step = innerWidth < 720 ? 12 : 16, n = Math.floor(w / step), out = "";
    gSvg.setAttribute("viewBox", "0 0 " + w + " 46");
    for (var i = 0; i <= n; i++) {
      var x = i * step + 0.5, major = i % 10 === 0, red = i > n * 0.82;
      out += '<line x1="' + x + '" x2="' + x + '" y1="0" y2="' + (major ? 18 : 8) + '" stroke="' + (red ? "#ff4f1f" : "rgba(238,235,228," + (major ? ".55" : ".22") + ")") + '" stroke-width="1"/>';
      if (major && innerWidth >= 720) out += '<text x="' + (x + 5) + '" y="30" fill="rgba(238,235,228,.4)" font-size="10" font-family="Inter Tight, sans-serif">' + i / 10 + "</text>";
    }
    gSvg.innerHTML = out;
    needle.style.setProperty("--g", Math.round(w * 0.62) + "px");
  }
  drawGauge();

  /* Cadran décoratif de la section « Pourquoi » */
  var dial = $("#dial");
  if (dial) {
    var g = "", cx = 200, cy = 200;
    for (var t = 0; t <= 80; t++) {
      var a = (-225 + t * (270 / 80)) * Math.PI / 180, maj = t % 10 === 0, r1 = maj ? 150 : 160, r2 = 172;
      g += '<line x1="' + (cx + r1 * Math.cos(a)).toFixed(1) + '" y1="' + (cy + r1 * Math.sin(a)).toFixed(1) + '" x2="' + (cx + r2 * Math.cos(a)).toFixed(1) + '" y2="' + (cy + r2 * Math.sin(a)).toFixed(1) + '" stroke="' + (t > 64 ? "#ff4f1f" : "rgba(238,235,228,.28)") + '" stroke-width="' + (maj ? 1.6 : .8) + '"/>';
      if (maj) g += '<text x="' + (cx + 128 * Math.cos(a)).toFixed(1) + '" y="' + (cy + 128 * Math.sin(a) + 4).toFixed(1) + '" text-anchor="middle" fill="rgba(238,235,228,.3)" font-size="13" font-family="Archivo, sans-serif" font-weight="700">' + t / 10 + "</text>";
    }
    g += '<circle cx="200" cy="200" r="186" fill="none" stroke="rgba(238,235,228,.1)"/><circle cx="200" cy="200" r="6" fill="#ff4f1f"/>';
    g += '<line x1="200" y1="200" x2="' + (cx + 140 * Math.cos(-20 * Math.PI / 180)).toFixed(1) + '" y2="' + (cy + 140 * Math.sin(-20 * Math.PI / 180)).toFixed(1) + '" stroke="#ff4f1f" stroke-width="2" stroke-linecap="round"/>';
    dial.innerHTML = g;
  }

  /* ---------- 8. Galerie ---------- */
  var gal = $$("#gal button"), lb = $("#lb"), lbImg = $("#lbImg"), lbI = $("#lbI"), lastFocus = null, cur = 0;
  $("#lbN").textContent = String(gal.length).padStart(2, "0");
  function show(i) {
    cur = (i + gal.length) % gal.length;
    var img = $("img", gal[cur]);
    lbImg.classList.add("swap");
    setTimeout(function () {
      lbImg.src = img.currentSrc || img.src; lbImg.alt = img.alt;
      lbI.textContent = String(cur + 1).padStart(2, "0");
      lbImg.classList.remove("swap");
    }, reduce ? 0 : 160);
  }
  function openLb(i) {
    lastFocus = document.activeElement; show(i);
    lb.classList.add("open"); lb.setAttribute("aria-hidden", "false");
    document.body.classList.add("lock"); $("#lbClose").focus();
  }
  function closeLb() {
    lb.classList.remove("open"); lb.setAttribute("aria-hidden", "true");
    document.body.classList.remove("lock"); if (lastFocus) lastFocus.focus();
  }
  gal.forEach(function (b, i) { b.addEventListener("click", function () { openLb(i); }); });
  $("#lbClose").addEventListener("click", closeLb);
  $("#lbPrev").addEventListener("click", function () { show(cur - 1); });
  $("#lbNext").addEventListener("click", function () { show(cur + 1); });
  lb.addEventListener("click", function (e) { if (e.target === lb || e.target.classList.contains("lb-stage")) closeLb(); });
  document.addEventListener("keydown", function (e) {
    if (!lb.classList.contains("open")) return;
    if (e.key === "Escape") closeLb();
    else if (e.key === "ArrowRight") show(cur + 1);
    else if (e.key === "ArrowLeft") show(cur - 1);
    else if (e.key === "Tab") {
      var f = $$("button", lb), first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  var tx = null;
  lb.addEventListener("touchstart", function (e) { tx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener("touchend", function (e) {
    if (tx === null) return; var dx = e.changedTouches[0].clientX - tx;
    if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1)); tx = null;
  });

  /* ---------- 9. Formulaire (aucun envoi simulé) ---------- */
  var form = $("#rdv"), status = $("#status"), send = $("#send");
  function field(id) { return $("#" + id); }
  function mark(el, bad) { var w = el.closest(".f") || el.closest(".consent"); w.classList.toggle("bad", bad); el.setAttribute("aria-invalid", String(bad)); return bad; }
  function validate() {
    var bad = false, first = null;
    var checks = [
      [field("f-nom"), function (v) { return v.trim().length < 2; }],
      [field("f-tel"), function (v) { return v.replace(/\D/g, "").length < 10; }],
      [field("f-mail"), function (v) { return v.trim() !== "" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()); }],
      [field("f-svc"), function (v) { return v === ""; }]
    ];
    checks.forEach(function (c) { if (mark(c[0], c[1](c[0].value))) { bad = true; first = first || c[0]; } });
    var ok = field("f-ok");
    if (mark(ok, !ok.checked)) { bad = true; first = first || ok; }
    if (first) first.focus();
    return !bad;
  }
  ["f-nom", "f-tel", "f-mail", "f-svc", "f-ok"].forEach(function (id) {
    var el = field(id);
    el.setAttribute("aria-describedby", { "f-nom": "e-nom", "f-tel": "e-tel", "f-mail": "e-mail", "f-svc": "e-svc" }[id] || "");
    el.addEventListener(id === "f-svc" || id === "f-ok" ? "change" : "input", function () { mark(el, false); });
  });
  function say(html, ok) { status.className = "status" + (ok ? " ok" : ""); status.innerHTML = html; }
  var callLine = telHref ? ' <a href="' + telHref + '">Appeler le ' + C.telephone + "</a>" : "";
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (form._gotcha && form._gotcha.value) return;
    if (!validate()) { say("Vérifiez les champs signalés en rouge."); return; }
    var data = new FormData(form); data.delete("_gotcha");
    if (isSet(C.formulaireAdresse)) {
      send.disabled = true; say("Envoi en cours…");
      fetch(C.formulaireAdresse, { method: "POST", body: data, headers: { Accept: "application/json" } })
        .then(function (r) {
          if (!r.ok) throw new Error(r.status);
          form.reset(); say("Demande bien reçue par le garage. Nous vous recontactons pour confirmer le rendez-vous.", true);
        })
        .catch(function () { say("L'envoi n'a pas abouti. Réessayez ou appelez-nous directement." + callLine); })
        .then(function () { send.disabled = false; });
    } else if (isSet(C.email)) {
      var body = ["Nom : " + data.get("nom"), "Téléphone : " + data.get("telephone"), "E-mail : " + (data.get("email") || "-"),
        "Véhicule : " + (data.get("vehicule") || "-"), "Prestation : " + data.get("prestation"), "", data.get("message") || ""].join("\n");
      window.location.href = "mailto:" + C.email.trim() + "?subject=" + encodeURIComponent("Demande de rendez-vous : " + data.get("prestation")) + "&body=" + encodeURIComponent(body);
      say("Votre messagerie s'ouvre avec la demande pré-remplie. Elle ne part qu'une fois que vous cliquez sur « Envoyer » dans votre messagerie." + callLine);
    } else {
      say("Maquette : ce formulaire sera relié à la boîte de réception du garage à la mise en ligne. Aucune demande n'a été envoyée." + callLine);
    }
  });

  /* ---------- 10. Lancement ---------- */
  var heroImg = $(".hero-bg img");
  function go() { requestAnimationFrame(function () { document.body.classList.add("loaded"); }); }
  if (heroImg.complete) go(); else { heroImg.addEventListener("load", go); heroImg.addEventListener("error", go); setTimeout(go, 1800); }
})();
