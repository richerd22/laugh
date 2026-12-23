(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var all = function (sel, root) { return [].slice.call((root || document).querySelectorAll(sel)); };
  var norm = function (s) { return (s || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase(); };
  function readJSON(id) { try { return JSON.parse($(id).textContent); } catch (e) { return null; } }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }

  /* theme: system by default, remembered per viewer */
  var tb = $("theme-btn"), root = document.documentElement;
  function isDark() { var t = root.dataset.theme; return t ? t === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches; }
  function label() { if (tb) tb.textContent = isDark() ? "House lights" : "Lights down"; }
  if (tb) { label(); tb.addEventListener("click", function () { var n = isDark() ? "light" : "dark"; root.dataset.theme = n; store("laugh-theme", n); label(); }); }

  /* reading progress */
  var pr = $("progress");
  if (pr) window.addEventListener("scroll", function () {
    var h = document.documentElement, max = h.scrollHeight - h.clientHeight;
    pr.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + "%";
  }, { passive: true });

  /* footnotes: hover or focus shows the source title */
  all("sup.fn a").forEach(function (a) {
    var li = $("src-" + a.dataset.n); if (li) a.title = li.textContent.trim();
  });

  /* chip groups + search filter helper */
  function filter(input, chipsSel, items, attrS, attrK) {
    var q = $(input), k = "", chips = all(chipsSel);
    function go() {
      var t = norm(q ? q.value.trim() : ""), n = 0;
      items.forEach(function (el) {
        var m = (!t || norm(el.dataset[attrS] || el.textContent).indexOf(t) > -1) && (!k || el.dataset[attrK] === k);
        el.classList.toggle("hide", !m); if (m) n++;
      });
      return n;
    }
    chips.forEach(function (b) { b.addEventListener("click", function () { k = b.dataset[attrK]; chips.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); after(go()); }); });
    var cnt = null, after = function (n) { if (cnt) cnt.textContent = n + " of " + items.length; };
    if (q) q.addEventListener("input", function () { after(go()); });
    return function (c) { cnt = c; after(go()); };
  }
  [["si", "#sitcoms"], ["ro", "#rooms"], ["st", "#studies"], ["la", "#laughs"]].forEach(function (t) {
    var rows = all("#" + t[0] + "-list tr");
    if (rows.length) filter(t[0] + "-q", t[1] + " .chips button", rows, "s", "k")($(t[0] + "-cnt"));
  });
  var gl = all("#gl-list li");
  if (gl.length) filter("gl-q", "#glossary .chips button", gl, "s", "x")(null);
  var tl = all("#tl-list li");
  if (tl.length) filter(null, "#timeline .chips button", tl, "s", "era")(null);

  /* canned laughter: six tins, sixty seats. Every voice, clap and face is made here; nothing is a recording. */
  var lf = $("lf");
  if (lf) {
    var cv = $("lf-cv"), g = cv.getContext("2d"), W = 960, H = 560, txt = $("lf-txt"), rg = $("lf-n"), cans = [].slice.call(lf.querySelectorAll(".lf-can"));
    var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches, ac = null, bus = null, live = [], bank = {}, raf = 0, t0 = 0, end = 0, act = -1, ppl = [], N = 60;
    function rnd(s) { s = Math.sin(s * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }
    /* name, sung vowel (three formants), notes of pitch, syllables, gap, breath, level */
    var KIND = [
      {n: "Titter", f: [340, 2250, 3000], p: 1.35, k: [3, 5], gap: .15, br: .5, v: .5, sp: .5},
      {n: "Chuckle", f: [560, 1650, 2500], p: .95, k: [4, 6], gap: .19, br: .34, v: .75, sp: .55},
      {n: "Belly laugh", f: [800, 1240, 2600], p: 1.12, k: [8, 11], gap: .205, br: .3, v: 1, sp: .5},
      {n: "Howl", f: [860, 1350, 2750], p: 1.55, k: [15, 20], gap: .178, br: .36, v: 1.05, sp: .7},
      {n: "Aww", f: [560, 880, 2500], p: 1.05, k: [1, 1], gap: 1.5, br: .1, v: .46, sp: .22},
      {n: "Applause", v: 1, sp: .9}
    ];
    for (var i = 0; i < N; i++) {
      var row = i % 5, col = Math.floor(i / 5), sc = .62 + row * .13;
      ppl.push({row: row, x: W / 2 + (col - 5.5 + (row % 2 ? .5 : 0) - .25) * 78 * sc * 1.1, y: 178 + row * 66 + row * row * 5, s: sc, ord: rnd(i + 3), sk: ["#f3c9a5", "#d99b6c", "#8d5a3b", "#5f3a26", "#f7d9bf", "#b87848"][Math.floor(rnd(i + 40) * 6)], hr: ["#2a1712", "#5a2f18", "#b5702a", "#e2c072", "#8c8580", "#151318"][Math.floor(rnd(i + 80) * 6)], st: Math.floor(rnd(i + 120) * 5), sh: ["#2f6b4a", "#e9b93c", "#2b5d86", "#f1e4c6", "#7a3f86", "#dd7440"][Math.floor(rnd(i + 160) * 6)], gl: rnd(i + 200) > .78, pit: rnd(i + 240), a: 0, d: 0, r: 1});
    }
    var order = ppl.slice().sort(function (a, b) { return a.ord - b.ord; });
    function audio() { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); var c = ac.createDynamicsCompressor(); c.threshold.value = -16; c.ratio.value = 5; c.attack.value = .004; c.release.value = .2; bus = ac.createGain(); bus.gain.value = 1.5; bus.connect(c); var o = ac.createGain(); o.gain.value = 2.6; c.connect(o); o.connect(ac.destination); } if (ac.state !== "running") ac.resume(); }
    /* one person: a pulse train and some breath through three resonators, chopped into syllables */
    function voice(k, v) {
      var K = KIND[k], R = 22050, male = v % 2, base = (male ? 128 : 226) * (1 + rnd(v + 5) * .35) * K.p, fs = K.f.map(function (f) { return f * (male ? .9 : 1.08) * (.95 + rnd(v + f) * .1); }), n = K.k[0] + Math.floor(rnd(v + 9) * (K.k[1] - K.k[0] + 1)), gap = K.gap * (.86 + rnd(v + 14) * .3), len = Math.floor(R * (n * gap + .35)), b = ac.createBuffer(1, len, R), d = b.getChannelData(0), ph = 0, z = [[0, 0], [0, 0], [0, 0]], aw = k === 4, whoop = k === 3 && rnd(v + 21) > .5, top = 0, bw = [90, 130, 190], am = [1, .62, .25], q = 0;
      for (var i = 0; i < len; i++) {
        var t = i / R, sy = Math.min(n - 1, Math.floor(t / gap)), u = (t - sy * gap) / gap, fade = Math.pow(1 - sy / n, .55), hz, e, h;
        if (aw) { e = Math.min(1, u * 9) * Math.pow(Math.max(0, 1 - u), .7); h = .05; hz = base * (1.16 - .42 * u + .05 * Math.sin(u * 3)); }
        else { e = u < .26 ? 0 : Math.exp(-(u - .26) * 4.6) * Math.min(1, (u - .26) * 16) * fade; h = (u < .3 ? Math.sin(u / .3 * Math.PI) : .22 * (1 - u)) * fade; hz = base * (1.22 - .34 * sy / n) * (1.1 - .26 * u) * (sy === 0 && whoop ? 1.5 - u * .3 : 1); }
        if (t > n * gap) { e = 0; h = 0; }
        hz *= 1 + .012 * Math.sin(t * 71 + v) + .01 * (Math.random() - .5); ph += hz / R; if (ph >= 1) ph -= 1;
        var gp = ph < .55 ? Math.sin(Math.PI * ph / .55) : 0, src = (gp - q) * 3.2 * e + (Math.random() * 2 - 1) * h * K.br * .5, y = 0; q = gp;
        for (var j = 0; j < 3; j++) { var r = Math.exp(-Math.PI * bw[j] / R), o = 2 * r * Math.cos(2 * Math.PI * fs[j] / R) * z[j][0] - r * r * z[j][1] + src * (1 - r) * 2.4; z[j][1] = z[j][0]; z[j][0] = o; y += o * am[j]; }
        d[i] = y; if (Math.abs(y) > top) top = Math.abs(y);
      }
      for (i = 0; i < len; i++) d[i] *= .5 / (top || 1);
      return {b: b, n: n, gap: gap, d: n * gap};
    }
    function claps(v) {
      var R = 22050, dur = 3.4 + rnd(v) * 1.4, len = Math.floor(R * dur), b = ac.createBuffer(1, len, R), d = b.getChannelData(0), hz = 3.6 + rnd(v + 2) * 1.7, t = rnd(v + 4) * .2, f = 900 + rnd(v + 6) * 1200, c = 2 * Math.cos(2 * Math.PI * f / R) * .93, z1, z2;
      while (t < dur - .1) { z1 = z2 = 0; var s = Math.floor(t * R), l = Math.min(1, t * 2.2) * Math.min(1, (dur - t) / 1.3) * (.7 + Math.random() * .3); for (var i = 0; i < 900 && s + i < len; i++) { var o = c * z1 - .8649 * z2 + (Math.random() * 2 - 1) * Math.exp(-i / 90); z2 = z1; z1 = o; d[s + i] += o * .16 * l; } t += (1 + (Math.random() - .5) * .16) / hz; }
      return {b: b, n: dur * hz, gap: 1 / hz, d: dur};
    }
    function hush() { if (!ac) return; var t = ac.currentTime; live.forEach(function (e) { e.gain.cancelScheduledValues(t); e.gain.setTargetAtTime(0, t, .04); }); live = []; }
    function crowd() { return order.slice(0, +rg.value); }
    function open(k) {
      audio(); hush(); var K = KIND[k], who = crowd(), m = who.length, now = ac.currentTime + .03; t0 = performance.now() + 30; end = 0; act = k; ppl.forEach(function (p) { p.d = 0; });
      if (!bank[k]) { bank[k] = []; for (var v = 0; v < 10; v++) bank[k].push(k === 5 ? claps(v * 7 + 1) : voice(k, v)); }
      who.forEach(function (p, i) {
        var s = bank[k][Math.floor(p.pit * 10) % 10], r = .93 + rnd(i + 300) * .14, dl = m === 1 ? 0 : Math.pow(Math.random(), 1.6) * K.sp, e = ac.createGain(), n = ac.createBufferSource(), pn = ac.createStereoPanner ? ac.createStereoPanner() : null;
        n.buffer = s.b; n.playbackRate.value = r; e.gain.value = K.v * (k === 5 ? 1.1 : .95) / Math.pow(m, .58) * (.6 + rnd(i + 340) * .5) * (m === 1 ? k === 5 ? .4 : .8 : 1); n.connect(e); if (pn) { pn.pan.value = (p.x / W - .5) * 1.3; e.connect(pn); pn.connect(bus); } else e.connect(bus); n.start(now + dl); live.push(e);
        p.a = dl; p.d = s.d / r; p.g = s.gap / r; end = Math.max(end, dl + p.d);
      });
      var one = m === 1, w = K.n; txt.textContent = w + ", " + m + (one ? " person." : " people."); cans.forEach(function (c, i) { c.classList.toggle("on", i === k); }); kick();
    }
    function rr(x, y, w, h, r, c) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); g.fillStyle = c; g.fill(); }
    function person(p, on, t) {
      var L = t - p.a, busy = on && act > -1 && p.d && L > 0 && L < p.d, u = busy ? (L % p.g) / p.g : 0, clap = act === 5, m = busy ? (clap ? .28 : act === 4 ? .5 : (calm ? .7 : .35 + .65 * Math.sin(Math.min(1, u * 1.25) * Math.PI))) * [.35, .55, 1, 1.15, .7, .5][act] : 0, hop = busy && !calm ? -Math.abs(Math.sin(u * Math.PI)) * [2, 4, 9, 13, 0, 3][act] : 0, tilt = busy && !calm && act > 1 && act < 4 ? Math.sin(L * 3 + p.pit * 9) * .13 : busy && act === 4 ? (p.pit - .5) * .5 : 0;
      g.save(); g.translate(p.x, p.y); g.scale(p.s, p.s); rr(-37, -4, 74, 96, 16, "#8f1712"); rr(-31, 3, 62, 84, 12, "#b3201a");
      if (on) {
        g.translate(0, hop); rr(-31, 30, 62, 70, 20, p.sh); g.rotate(tilt); if (p.st === 1) { g.fillStyle = p.hr; g.beginPath(); g.ellipse(0, 8, 31, 36, 0, 0, 7); g.fill(); } g.fillStyle = p.sk; g.beginPath(); g.ellipse(0, 3, 24, 28, 0, 0, 7); g.fill();
        g.fillStyle = p.hr; g.beginPath(); if (p.st === 0) g.ellipse(0, -13, 26, 17, 0, Math.PI, 0); else if (p.st === 1) g.ellipse(0, -9, 26, 21, 0, Math.PI, 0); else if (p.st === 2) { g.arc(-15, -18, 13, 0, 7); g.arc(0, -25, 14, 0, 7); g.arc(15, -18, 13, 0, 7); } else if (p.st === 3) { g.ellipse(0, -11, 25, 18, 0, Math.PI, 0); g.arc(0, -34, 11, 0, 7); } else g.ellipse(0, -20, 15, 7, 0, 0, 7); g.fill();
        g.strokeStyle = g.fillStyle = "#1c0d0a"; g.lineWidth = 2.6; g.lineCap = "round"; [-9, 9].forEach(function (x) { g.beginPath(); if (m > .3 && !clap) { g.arc(x, 1, 4.6, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } else { g.arc(x, -1, 2.5, 0, 7); g.fill(); } }); if (p.gl) { g.lineWidth = 1.8; [-9, 9].forEach(function (x) { g.beginPath(); g.arc(x, -1, 7.5, 0, 7); g.stroke(); }); }
        if (m > .05) { g.fillStyle = "#4a0d0c"; g.beginPath(); if (act === 4) g.ellipse(0, 15, 4 + m * 4, 4 + m * 7, 0, 0, 7); else { g.moveTo(-6 - m * 7, 11); g.quadraticCurveTo(0, 9, 6 + m * 7, 11); g.quadraticCurveTo(5 + m * 5, 14 + m * 15, 0, 14 + m * 15); g.quadraticCurveTo(-5 - m * 5, 14 + m * 15, -6 - m * 7, 11); } g.fill(); if (m > .5 && act !== 4) { g.fillStyle = "#fff"; g.fillRect(-5 - m * 3, 11, 10 + m * 6, 3.4); } }
        else { g.lineWidth = 2.4; g.beginPath(); g.moveTo(-6, 14); g.quadraticCurveTo(0, 14 + (p.pit > .5 ? 2 : -1.5), 6, 14); g.stroke(); }
        g.rotate(-tilt); if (busy && clap) { var ap = calm ? 5 : 4 + Math.abs(Math.cos(u * Math.PI)) * 13; g.fillStyle = p.sk; g.beginPath(); g.ellipse(-ap, 45, 8, 13, .3, 0, 7); g.ellipse(ap, 45, 8, 13, -.3, 0, 7); g.fill(); }
      }
      g.restore();
    }
    function draw() {
      var t = act > -1 ? (performance.now() - t0) / 1000 : 0, busy = act > -1 && t < end, on = crowd(), lit = busy && act === 5, i, s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, "#2b0a08"); s.addColorStop(1, "#4b100d"); g.fillStyle = s; g.fillRect(0, 0, W, H);
      g.fillStyle = "rgba(255,220,150,.05)"; [150, 480, 810].forEach(function (x) { g.beginPath(); g.moveTo(x - 14, 0); g.lineTo(x + 14, 0); g.lineTo(x + 190, H); g.lineTo(x - 190, H); g.fill(); });
      if (lit) { var gl = g.createRadialGradient(480, 58, 40, 480, 58, 330); gl.addColorStop(0, "rgba(255,212,94,.5)"); gl.addColorStop(1, "rgba(255,212,94,0)"); g.fillStyle = gl; g.fillRect(150, 0, 660, 300); }
      rr(290, 22, 380, 76, 10, "#120504"); rr(298, 30, 364, 60, 6, lit ? "#ffd45e" : "#35110e"); g.fillStyle = lit ? "#8f1712" : "#6b2a24"; g.font = '400 40px Chango,"Cooper Black",sans-serif'; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("APPLAUSE", 480, 62);
      for (var r = 0; r < 5; r++) for (i = r; i < N; i += 5) person(ppl[i], on.indexOf(ppl[i]) > -1, t);
      if (!busy && act > -1) { act = -1; cans.forEach(function (c) { c.classList.remove("on"); }); }
      return busy;
    }
    function step() { raf = 0; if (draw()) kick(); }
    function kick() { if (!raf && !document.hidden) raf = requestAnimationFrame(step); }
    cans.forEach(function (c, i) { c.addEventListener("click", function () { try { open(i); } catch (e) {} }); });
    rg.addEventListener("input", function () { $("lf-c").textContent = rg.value; kick(); });
    document.addEventListener("visibilitychange", function () { if (document.hidden) { hush(); act = -1; cans.forEach(function (c) { c.classList.remove("on"); }); } kick(); });
    kick(); if (document.fonts && document.fonts.load) document.fonts.load("40px Chango").then(kick, kick);
  }
  /* quiz */
  var qd = readJSON("quiz-data"), qz = $("quiz");
  if (qd && qz) {
    var score = 0, done = 0;
    qd.forEach(function (q, i) {
      var d = document.createElement("div"); d.className = "q";
      d.innerHTML = "<p><b>" + (i + 1) + ".</b> " + q.q.replace(/</g, "&lt;") + "</p>";
      q.options.forEach(function (o, j) {
        var b = document.createElement("button"); b.type = "button"; b.textContent = o;
        b.addEventListener("click", function () {
          if (d.dataset.done) return; d.dataset.done = 1; done++;
          if (j === q.answer) { score++; b.classList.add("right"); } else { b.classList.add("wrong"); d.querySelectorAll("button")[q.answer].classList.add("right"); }
          var w = document.createElement("p"); w.className = "why";
          w.innerHTML = q.why.replace(/</g, "&lt;") + (q.section ? ' <a href="/' + q.section + '/">Read more</a>' : "") + (done === qd.length ? " <b>Score: " + score + " of " + qd.length + ".</b>" : "");
          d.appendChild(w);
        });
        d.appendChild(b);
      });
      qz.appendChild(d);
    });
  }
})();
