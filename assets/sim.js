/* Breath-synced dosing simulator (illustrative, not clinical data). */
(function () {
  var root = document.getElementById("sim");
  if (!root) return;
  var cv = document.getElementById("simCanvas");
  var ctx = cv.getContext("2d");
  var elLung = document.getElementById("simLung"), elLungBar = document.getElementById("simLungBar");
  var elLost = document.getElementById("simLost"), elLostBar = document.getElementById("simLostBar");
  var elRate = document.getElementById("simRate"), elRateOut = document.getElementById("simRateOut");
  var elIrr = document.getElementById("simIrr"), elHold = document.getElementById("simHold");
  var elStatus = document.getElementById("simStatus");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var TXT = {
    en: { inhale: "Inhale", exhale: "Exhale", sensorOn: "Sensor: inhale detected · releasing", sensorOff: "Sensor: waiting for inhale",
          puff: "Manual puff", auto: "Auto breathing. Press and hold the button to breathe yourself.", manual: "You are breathing. Release to exhale." },
    he: { inhale: "שאיפה", exhale: "נשיפה", sensorOn: "חיישן: זוהתה שאיפה · משחרר", sensorOff: "חיישן: ממתין לשאיפה",
          puff: "לחיצה ידנית", auto: "נשימה אוטומטית. לחצו והחזיקו את הכפתור כדי לנשום בעצמכם.", manual: "אתם נושמים. שחררו כדי לנשוף." }
  };
  function T(k) { var l = document.documentElement.lang === "he" ? "he" : "en"; return TXT[l][k]; }

  var C = { teal: "#13B3AA", tealD: "#0B7F7E", coral: "#F0507A", ink: "#0E2A33", muted: "#8A9BA1", line: "#E8E1DC", waste: "#B9B2AD" };

  /* ---- state ---- */
  var mode = "lolli";          // "lolli" | "std"
  var t = 0, flow = 0, phase = 0, period = 3;
  var manual = false, holding = false, lastTouch = -99;
  var hist = [];               // {t, f, e, good}
  var WIN = 8;                 // seconds shown
  var emitted = 0, delivered = 0, shownLung = 0, shownLost = 0;
  var lolliLeft = 0, inhaleStart = false, prevInhale = false;
  var stdNext = 1.2, stdLeft = 0;
  var parts = [];
  var THR = 0.12;

  function rate() { return +elRate.value; }
  function resetStats() { emitted = 0; delivered = 0; }

  /* ---- simulation step ---- */
  function step(dt) {
    t += dt;
    var base = 60 / rate();
    if (!manual) {
      // auto breathing: sine with optional child-like irregularity
      phase += dt / period;
      if (phase >= 1) {
        phase -= 1;
        period = elIrr.checked ? base * (0.65 + Math.random() * 0.8) : base;
      }
      var amp = elIrr.checked ? 0.75 + 0.25 * Math.sin(t * 0.9) : 1;
      flow = Math.sin(2 * Math.PI * phase) * amp;
    } else {
      var target = holding ? 1 : -0.8;
      flow += (target - flow) * Math.min(1, dt / 0.22);
      if (!holding && t - lastTouch > 5) { manual = false; phase = 0.5; period = base; status(); }
    }

    var inhaling = flow > THR;
    var e = 0, good = false;

    if (mode === "lolli") {
      // sensor detects onset of inhalation and meters the dose into the breath
      if (inhaling && !prevInhale) lolliLeft = 0.55 * (manual ? 1.6 : period / 2) + 0.05;
      if (inhaling && lolliLeft > 0) { e = 1; lolliLeft -= dt; }
      if (!inhaling) lolliLeft = 0;
    } else {
      // standard inhaler: puff timing is up to the patient, often off the breath
      if (t >= stdNext) { stdLeft = 0.35; stdNext = t + base * (0.7 + Math.random() * 1.3); }
      if (stdLeft > 0) { e = 2.4; stdLeft -= dt; }
    }
    prevInhale = inhaling;

    if (e > 0) {
      var depth = Math.min(1, Math.max(0, flow));
      var eff = inhaling ? (mode === "lolli" ? 0.30 + 0.08 * depth : 0.21 + 0.07 * depth) : 0.02;
      good = inhaling;
      // decay so the gauges respond to changes
      var k = Math.exp(-dt / 25); emitted *= k; delivered *= k;
      emitted += e * dt; delivered += e * dt * eff;
      if (!reduce && Math.random() < e * dt * 22) spawn(good);
    }

    hist.push({ t: t, f: flow, e: e, good: good });
    while (hist.length && hist[0].t < t - WIN - 0.5) hist.shift();
  }

  function spawn(good) {
    parts.push({ x: 0.9 + Math.random() * 0.04, y: 0.86, vx: -0.02 - Math.random() * 0.05, vy: -(0.25 + Math.random() * 0.35), life: 1, good: good, r: 1.2 + Math.random() * 2 });
  }

  /* ---- drawing ---- */
  var W = 0, H = 0, dpr = 1;
  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }
  var ro = new ResizeObserver(resize); ro.observe(cv);

  function draw() {
    if (!W) return;
    var rtl = document.documentElement.dir === "rtl";
    ctx.clearRect(0, 0, W, H);
    var padT = 26, strip = 22, padB = strip + 10, plotH = H - padT - padB, mid = padT + plotH / 2, A = plotH * 0.42;
    var xNow = W * 0.92;
    function X(tt) { return xNow - (t - tt) / WIN * (xNow - 8); }
    function Y(f) { return mid - f * A; }

    // grid
    ctx.strokeStyle = C.line; ctx.lineWidth = 1;
    for (var s = Math.ceil(t - WIN); s <= t; s++) { var gx = Math.round(X(s)) + 0.5; ctx.beginPath(); ctx.moveTo(gx, padT); ctx.lineTo(gx, padT + plotH); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(0, Math.round(mid) + 0.5); ctx.lineTo(W, Math.round(mid) + 0.5); ctx.strokeStyle = "#D9D1CB"; ctx.stroke();

    if (hist.length > 1) {
      // inhale fill
      ctx.save(); ctx.beginPath(); ctx.rect(0, padT - 4, W, mid - padT + 4); ctx.clip();
      ctx.beginPath(); ctx.moveTo(X(hist[0].t), mid);
      for (var i = 0; i < hist.length; i++) ctx.lineTo(X(hist[i].t), Y(hist[i].f));
      ctx.lineTo(X(hist[hist.length - 1].t), mid); ctx.closePath();
      var g = ctx.createLinearGradient(0, padT, 0, mid); g.addColorStop(0, "rgba(19,179,170,.32)"); g.addColorStop(1, "rgba(19,179,170,.04)");
      ctx.fillStyle = g; ctx.fill(); ctx.restore();
      // exhale fill
      ctx.save(); ctx.beginPath(); ctx.rect(0, mid, W, plotH / 2 + 4); ctx.clip();
      ctx.beginPath(); ctx.moveTo(X(hist[0].t), mid);
      for (i = 0; i < hist.length; i++) ctx.lineTo(X(hist[i].t), Y(hist[i].f));
      ctx.lineTo(X(hist[hist.length - 1].t), mid); ctx.closePath();
      ctx.fillStyle = "rgba(138,155,161,.12)"; ctx.fill(); ctx.restore();
      // line
      ctx.beginPath();
      for (i = 0; i < hist.length; i++) { var px = X(hist[i].t), py = Y(hist[i].f); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
      ctx.strokeStyle = C.tealD; ctx.lineWidth = 2.5; ctx.lineJoin = "round"; ctx.stroke();

      // dose strip
      var sy = H - strip - 4;
      ctx.fillStyle = "#F4EFEB"; roundRect(0, sy, W, strip, 6); ctx.fill();
      for (i = 1; i < hist.length; i++) {
        var hcur = hist[i]; if (!hcur.e) continue;
        var x0 = X(hist[i - 1].t), x1 = X(hcur.t), bh = Math.min(strip - 6, (strip - 6) * hcur.e / 2.4 + 6);
        ctx.fillStyle = hcur.good ? C.coral : C.waste;
        ctx.fillRect(x0, sy + strip - 3 - bh, Math.max(1, x1 - x0 + 0.6), bh);
        // shade the plot where medicine is released off-breath
        if (!hcur.good) { ctx.fillStyle = "rgba(185,178,173,.18)"; ctx.fillRect(x0, padT, Math.max(1, x1 - x0 + 0.6), plotH); }
      }
    }

    // particles
    for (var p = 0; p < parts.length; p++) {
      var q = parts[p];
      ctx.globalAlpha = Math.max(0, q.life) * 0.85;
      ctx.fillStyle = q.good ? C.coral : C.waste;
      ctx.beginPath(); ctx.arc(q.x * W, padT + q.y * (H - padT), q.r, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // now marker
    var cy = Y(flow);
    ctx.beginPath(); ctx.arc(xNow, cy, 9, 0, 6.283); ctx.fillStyle = "rgba(19,179,170,.18)"; ctx.fill();
    ctx.beginPath(); ctx.arc(xNow, cy, 4.5, 0, 6.283); ctx.fillStyle = C.tealD; ctx.fill();

    // labels
    ctx.font = "600 11px " + getComputedStyle(document.body).fontFamily;
    ctx.fillStyle = C.muted; ctx.textBaseline = "middle";
    ctx.textAlign = rtl ? "right" : "left";
    var lx = rtl ? W - 8 : 8;
    ctx.fillText("▲ " + T("inhale"), lx, padT + 8);
    ctx.fillText("▼ " + T("exhale"), lx, padT + plotH - 8);
    // sensor chip
    var on = mode === "lolli" ? (flow > THR && lolliLeft > 0) : stdLeft > 0;
    var label = mode === "lolli" ? (on ? T("sensorOn") : T("sensorOff")) : (on ? T("puff") : "");
    if (label) {
      ctx.font = "600 11px " + getComputedStyle(document.body).fontFamily;
      var tw = ctx.measureText(label).width + 22, cx0 = rtl ? 6 : W - tw - 6;
      ctx.fillStyle = on ? (mode === "lolli" ? "rgba(240,80,122,.12)" : "rgba(185,178,173,.25)") : "rgba(14,42,51,.05)";
      roundRect(cx0, 2, tw, 20, 10); ctx.fill();
      ctx.fillStyle = on ? (mode === "lolli" ? C.coral : "#6f6a66") : C.muted;
      ctx.beginPath(); ctx.arc(cx0 + 10, 12, 3, 0, 6.283); ctx.fill();
      ctx.textAlign = "left"; ctx.fillText(label, cx0 + 17, 12.5);
    }
  }
  function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

  function gauges(dt) {
    var lung = emitted > 0.05 ? delivered / emitted * 100 : 0;
    var lost = emitted > 0.05 ? 100 - lung : 0;
    var k = Math.min(1, dt * 3);
    shownLung += (lung - shownLung) * k; shownLost += (lost - shownLost) * k;
    elLung.textContent = Math.round(shownLung) + "%";
    elLost.textContent = Math.round(shownLost) + "%";
    elLungBar.style.width = shownLung + "%";
    elLostBar.style.width = shownLost + "%";
  }

  function status() { elStatus.textContent = manual ? T("manual") : T("auto"); }

  /* ---- loop ---- */
  var running = false, last = 0, visible = false;
  function frame(now) {
    if (!running) return;
    var dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    step(dt);
    for (var i = parts.length - 1; i >= 0; i--) {
      var q = parts[i]; q.x += q.vx * dt; q.y += q.vy * dt; q.vy *= 0.99; q.life -= dt * 0.9;
      if (q.life <= 0 || q.y < 0) parts.splice(i, 1);
    }
    draw(); gauges(dt);
    requestAnimationFrame(frame);
  }
  function start() { if (running) return; running = true; last = performance.now(); requestAnimationFrame(frame); }
  function stop() { running = false; }
  function sync() { (visible && (!reduce || manual)) ? start() : stop(); }

  // prefill so the chart is never empty
  for (var i = 0; i < WIN * 60; i++) step(1 / 60);
  shownLung = emitted ? delivered / emitted * 100 : 0; shownLost = 100 - shownLung;

  new IntersectionObserver(function (en) { visible = en[0].isIntersecting; sync(); }, { threshold: 0.05 }).observe(root);

  /* ---- controls ---- */
  root.querySelectorAll("[data-mode]").forEach(function (b) {
    b.addEventListener("click", function () {
      mode = b.dataset.mode;
      root.querySelectorAll("[data-mode]").forEach(function (x) { x.classList.toggle("is-on", x === b); x.setAttribute("aria-pressed", x === b); });
      root.classList.toggle("is-std", mode === "std");
      resetStats(); hist = []; parts = []; stdNext = t + 0.8;
      for (var j = 0; j < WIN * 60; j++) step(1 / 60);
      shownLung = emitted ? delivered / emitted * 100 : 0; shownLost = 100 - shownLung;
      draw(); gauges(1);
    });
  });
  elRate.addEventListener("input", function () { elRateOut.textContent = elRate.value; if (!elIrr.checked) period = 60 / rate(); });
  elIrr.addEventListener("change", function () { if (!elIrr.checked) period = 60 / rate(); });

  function press(e) { if (e) e.preventDefault(); manual = true; holding = true; lastTouch = t; elHold.classList.add("is-down"); status(); sync(); }
  function release() { if (!holding) return; holding = false; lastTouch = t; elHold.classList.remove("is-down"); status(); }
  elHold.addEventListener("pointerdown", function (e) { elHold.setPointerCapture && elHold.setPointerCapture(e.pointerId); press(e); });
  elHold.addEventListener("pointerup", release);
  elHold.addEventListener("pointercancel", release);
  elHold.addEventListener("lostpointercapture", release);
  elHold.addEventListener("keydown", function (e) { if ((e.key === " " || e.key === "Enter") && !e.repeat) press(e); });
  elHold.addEventListener("keyup", function (e) { if (e.key === " " || e.key === "Enter") release(); });
  elHold.addEventListener("contextmenu", function (e) { e.preventDefault(); });

  document.getElementById("langToggle").addEventListener("click", function () { setTimeout(function () { status(); draw(); }, 0); });
  status(); resize(); gauges(1);
})();
