(function () {
  // Set the live ExitValley campaign URL here once it exists.
  var EXITVALLEY_URL = "https://www.exitvalley.com/";
  var ev = document.getElementById("evLink");
  if (ev) ev.href = EXITVALLEY_URL;

  /* ---------- i18n ---------- */
  var HE = window.I18N_HE || {};
  var EN = {};
  document.querySelectorAll("[data-i18n]").forEach(function (el) { EN[el.dataset.i18n] = el.textContent; });
  document.querySelectorAll("[data-i18n-html]").forEach(function (el) { EN[el.dataset.i18nHtml] = el.innerHTML; });

  function setLang(lang) {
    var dict = lang === "he" ? HE : EN;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "he" ? "rtl" : "ltr";
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var v = dict[el.dataset.i18n]; if (v != null) el.textContent = v;
    });
    document.querySelectorAll("[data-i18n-html]").forEach(function (el) {
      var v = dict[el.dataset.i18nHtml]; if (v != null) el.innerHTML = v;
    });
    try { localStorage.setItem("inhali-lang", lang); } catch (e) {}
  }

  var params = new URLSearchParams(location.search);
  var saved = null;
  try { saved = localStorage.getItem("inhali-lang"); } catch (e) {}
  var initial = params.get("lang") || saved || "en";
  if (initial === "he") setLang("he");

  document.getElementById("langToggle").addEventListener("click", function () {
    setLang(document.documentElement.lang === "he" ? "en" : "he");
  });

  /* ---------- nav ---------- */
  var nav = document.getElementById("nav");
  function onScroll() { nav.classList.toggle("is-solid", window.scrollY > 20); }
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

  /* ---------- reveal + counters ---------- */
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function countUp(el) {
    var to = parseFloat(el.dataset.to), start = null, dur = 1400;
    if (reduce) { el.textContent = to; return; }
    function step(t) {
      if (!start) start = t;
      var p = Math.min((t - start) / dur, 1), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(to * e);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      en.target.classList.add("in");
      en.target.querySelectorAll(".count").forEach(countUp);
      io.unobserve(en.target);
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
  document.querySelectorAll(".reveal").forEach(function (el) { io.observe(el); });

  /* ---------- color swatches ---------- */
  var img = document.getElementById("deviceImg");
  document.querySelectorAll(".sw").forEach(function (b) {
    b.addEventListener("click", function () {
      document.querySelectorAll(".sw").forEach(function (x) { x.classList.remove("is-on"); });
      b.classList.add("is-on");
      img.classList.add("swap");
      setTimeout(function () { img.src = b.dataset.src; img.onload = function () { img.classList.remove("swap"); }; }, 250);
    });
  });

  /* ---------- hero loop & film modal ---------- */
  var loop = document.querySelector(".film__loop");
  if (reduce && loop) loop.pause();
  var modal = document.getElementById("filmModal");
  var film = document.getElementById("filmVideo");
  function openFilm() {
    if (typeof modal.showModal === "function") modal.showModal(); else modal.setAttribute("open", "");
    if (loop) loop.pause();
    film.currentTime = 0;
    var p = film.play(); if (p && p.catch) p.catch(function () {});
  }
  function closeFilm() { film.pause(); if (modal.open) modal.close(); }
  document.querySelectorAll(".js-film").forEach(function (b) { b.addEventListener("click", openFilm); });
  document.getElementById("filmClose").addEventListener("click", closeFilm);
  modal.addEventListener("click", function (e) { if (e.target === modal) closeFilm(); });
  modal.addEventListener("close", function () { film.pause(); if (loop && !reduce) loop.play().catch(function () {}); });
})();
