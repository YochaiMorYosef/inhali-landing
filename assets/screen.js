/* Live "dose ring" display drawn onto every Lollipop screen on the page (illustrative demo). */
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // scale the 771x470 device boxes to their containers
  document.querySelectorAll(".dev[data-fit]").forEach(function (dev) {
    var box = dev.dataset.fit === "stage" ? dev.closest(".stage") : dev.parentElement;
    var k = dev.dataset.fit === "stage" ? 0.96 : 1;
    function fit() { dev.style.setProperty("--s", (box.clientWidth * k / 771).toFixed(4)); }
    new ResizeObserver(fit).observe(box); fit();
  });

  function Screen(cv, phase) {
    var S = { t: 0, flow: 0, ph: phase, dose: 0, doneT: 0, relLeft: 0, prevIn: false, rel: false, manual: false, holding: false, lastTouch: -99 };
    var x = cv.getContext("2d");
    function step(dt) {
      S.t += dt;
      if (!S.manual) { S.ph = (S.ph + dt / 3.4) % 1; S.flow = Math.sin(2 * Math.PI * S.ph); }
      else {
        S.flow += ((S.holding ? 1 : -0.8) - S.flow) * Math.min(1, dt / 0.22);
        if (!S.holding && S.t - S.lastTouch > 4) { S.manual = false; S.ph = 0.75; }
      }
      var inh = S.flow > 0.12;
      if (inh && !S.prevIn) S.relLeft = 1.1;
      S.prevIn = inh; S.rel = false;
      if (S.doneT > 0) { S.doneT -= dt; if (S.doneT <= 0) S.dose = 0; }
      else if (inh && S.relLeft > 0) { S.relLeft -= dt; S.rel = true; S.dose = Math.min(1, S.dose + dt / 6.6); if (S.dose >= 1) S.doneT = 2.6; }
      if (!inh) S.relLeft = 0;
    }
    function txt(s, px, y, size, col, w) { x.shadowBlur = 0; x.fillStyle = col; x.font = (w || 600) + " " + size + "px Poppins, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(s, px, y); }
    function draw() {
      x.setTransform(2, 0, 0, 2, 0, 0); x.clearRect(0, 0, 300, 300);
      var T = "#43E6D6", K = "#FF5E8A", cx = 150, cy = 150, R = 112, pulse = Math.max(0, S.flow);
      x.shadowBlur = 0; x.fillStyle = "rgba(67,230,214," + (0.06 + pulse * 0.16).toFixed(3) + ")";
      x.beginPath(); x.arc(cx, cy, 62 + pulse * 22, 0, 6.283); x.fill();
      x.lineCap = "round"; x.lineWidth = 18;
      x.strokeStyle = "rgba(67,230,214,.14)"; x.beginPath(); x.arc(cx, cy, R, 0, 6.283); x.stroke();
      var a0 = -Math.PI / 2, a1 = a0 + Math.max(0.001, S.dose) * Math.PI * 2;
      x.shadowColor = S.rel ? K : T; x.shadowBlur = 18; x.strokeStyle = S.rel ? K : T;
      x.beginPath(); x.arc(cx, cy, R, a0, a1); x.stroke();
      if (S.doneT > 0) {
        txt("✓", cx, cy - 10, 74, T, 700);
        txt("DOSE COMPLETE", cx, cy + 52, 17, "#CFEDEA", 600);
      } else {
        txt("AEROSOL", cx, cy - 56, 17, "#9FD8D2", 600);
        txt(Math.round(S.dose * 100) + "%", cx, cy + 4, 64, "#FFFFFF", 700);
        txt(S.rel ? "● RELEASING" : (S.flow > 0.12 ? "INHALE" : "BREATHE IN"), cx, cy + 56, 15, S.rel ? K : "#6E8C90", 700);
      }
    }
    var running = false, last = 0, visible = false;
    function frame(now) {
      if (!running) return;
      step(Math.min(0.05, (now - last) / 1000 || 0.016)); last = now; draw();
      requestAnimationFrame(frame);
    }
    function sync() {
      var want = visible && (!reduce || S.manual);
      if (want && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
      if (!want) running = false;
    }
    for (var i = 0; i < 120; i++) step(1 / 60);
    draw();
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; sync(); }, { threshold: 0.1 }).observe(cv.closest(".dev"));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
    return {
      down: function () { S.holding = true; S.manual = true; S.lastTouch = S.t; sync(); },
      up: function () { if (!S.holding) return false; S.holding = false; S.lastTouch = S.t; return true; }
    };
  }

  var screens = [];
  document.querySelectorAll("canvas.js-screen").forEach(function (cv, i) { screens.push({ cv: cv, s: Screen(cv, i ? 0.75 : 0.25) }); });

  // the product-section device is interactive
  var hit = document.getElementById("devHit"), hint = document.getElementById("devHint");
  var main = screens.filter(function (o) { return o.cv.id === "devScreen"; })[0];
  if (hit && main) {
    var down = function (e) { if (e && e.preventDefault) e.preventDefault(); main.s.down(); hint.classList.add("on"); };
    var up = function () { if (main.s.up()) hint.classList.remove("on"); };
    hit.addEventListener("pointerdown", function (e) { if (hit.setPointerCapture) hit.setPointerCapture(e.pointerId); down(e); });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (ev) { hit.addEventListener(ev, up); });
    hit.addEventListener("keydown", function (e) { if ((e.key === " " || e.key === "Enter") && !e.repeat) down(e); });
    hit.addEventListener("keyup", function (e) { if (e.key === " " || e.key === "Enter") up(); });
    hit.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  }
})();
