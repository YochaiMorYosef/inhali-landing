/* Contact form: validation, UTM / ExitValley attribution, insert-only submit to Supabase. */
(function () {
  var ENDPOINT = "https://roqmetazwwewvmegxjub.supabase.co/rest/v1/inhali_inquiries";
  var KEY = "sb_publishable_Y_FhTmk_mjDguJtV1S1Jaw_v4-uPGnp"; // publishable key: insert-only access via RLS

  var MSG = {
    en: {
      name: "Please enter your full name.",
      email: "Please enter a valid email address.",
      phone: "Please enter a valid phone number.",
      consent: "Please confirm so we can contact you.",
      sending: "Sending…",
      ok: "Thank you! Your message reached the founding team. We’ll be in touch soon.",
      fail: "Something went wrong. Please try again, or email oron@inhalimed.com."
    },
    he: {
      name: "נא למלא שם מלא.",
      email: "נא להזין כתובת מייל תקינה.",
      phone: "נא להזין מספר טלפון תקין.",
      consent: "נא לאשר כדי שנוכל ליצור איתך קשר.",
      sending: "שולח…",
      ok: "תודה! ההודעה הגיעה לצוות המייסדים. נחזור אליך בקרוב.",
      fail: "משהו השתבש. נסו שוב, או כתבו ל-oron@inhalimed.com."
    }
  };
  function t(k) { return MSG[document.documentElement.lang === "he" ? "he" : "en"][k]; }

  /* ---- attribution: keep the first-touch UTM values for the session ---- */
  var UTM = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"];
  var attr = {};
  try { attr = JSON.parse(sessionStorage.getItem("inhali-attr") || "{}"); } catch (e) {}
  var qs = new URLSearchParams(location.search);
  if (UTM.some(function (k) { return qs.get(k); }) || !attr.referrer) {
    UTM.forEach(function (k) { var v = qs.get(k); if (v) attr[k] = v.slice(0, 150); });
    if (!attr.referrer && document.referrer) attr.referrer = document.referrer.slice(0, 480);
    try { sessionStorage.setItem("inhali-attr", JSON.stringify(attr)); } catch (e) {}
  }
  function isExitValley() {
    var s = [attr.utm_source, attr.utm_medium, attr.utm_campaign, attr.referrer, qs.get("ref")].join(" ").toLowerCase();
    return /exit\s*valley|exitvalley/.test(s);
  }

  /* ---- form ---- */
  var form = document.getElementById("leadForm");
  if (!form) return;
  var msg = document.getElementById("leadMsg");
  var btn = form.querySelector(".lead__btn");

  function setErr(name, text) {
    var el = form.querySelector('[data-err="' + name + '"]');
    var input = form.elements[name];
    if (el) el.textContent = text || "";
    if (input && input.setAttribute) input.setAttribute("aria-invalid", text ? "true" : "false");
  }
  function validate() {
    var ok = true, f = form.elements;
    var name = f.full_name.value.trim(), email = f.email.value.trim(), phone = f.phone.value.trim();
    setErr("full_name", name.length < 2 ? t("name") : ""); if (name.length < 2) ok = false;
    var em = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
    setErr("email", em ? "" : t("email")); if (!em) ok = false;
    var ph = !phone || /^[+()\-.\s\d]{6,40}$/.test(phone);
    setErr("phone", ph ? "" : t("phone")); if (!ph) ok = false;
    setErr("consent", f.consent.checked ? "" : t("consent")); if (!f.consent.checked) ok = false;
    return ok;
  }
  ["full_name", "email", "phone"].forEach(function (n) {
    form.elements[n].addEventListener("blur", function () { if (this.value) validate(); });
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    msg.className = "lead__msg"; msg.textContent = "";
    if (!validate()) { var bad = form.querySelector('[aria-invalid="true"]'); if (bad) bad.focus(); return; }
    if (form.elements.website.value) { done(); return; } // honeypot: silently drop bots

    var f = form.elements;
    var body = {
      full_name: f.full_name.value.trim(),
      email: f.email.value.trim(),
      phone: f.phone.value.trim() || null,
      interest: f.interest.value || null,
      consent: true,
      lang: document.documentElement.lang === "he" ? "he" : "en",
      page: (location.pathname + location.hash).slice(0, 300),
      referrer: attr.referrer || null,
      source_exitvalley: isExitValley()
    };
    UTM.forEach(function (k) { body[k] = attr[k] || null; });

    btn.disabled = true; msg.textContent = t("sending");
    fetch(ENDPOINT, {
      method: "POST",
      headers: { "apikey": KEY, "Content-Type": "application/json", "Prefer": "return=minimal" },
      body: JSON.stringify(body)
    }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      done();
    }).catch(function () {
      btn.disabled = false;
      msg.className = "lead__msg is-err"; msg.textContent = t("fail");
    });
  });
  function done() {
    form.reset(); btn.disabled = false;
    form.classList.add("is-sent");
    msg.className = "lead__msg is-ok"; msg.textContent = t("ok");
  }

  /* ---- floating "Let's Talk" button (mobile) ---- */
  var fab = document.getElementById("talkFab");
  var hero = document.querySelector(".hero"), contact = document.getElementById("contact");
  if (fab && "IntersectionObserver" in window) {
    var heroVis = true, contactVis = false;
    function upd() { fab.classList.toggle("is-on", !heroVis && !contactVis); }
    new IntersectionObserver(function (es) { heroVis = es[0].isIntersecting; upd(); }).observe(hero);
    new IntersectionObserver(function (es) { contactVis = es[0].isIntersecting; upd(); }, { threshold: 0.05 }).observe(contact);
  }
})();
