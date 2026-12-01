/* Carrusel de diapositivas con fotos sincronizadas, y los widgets de cada diapositiva. */
(function () {
  const t = window.t, fmt = window.fmtNum;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const BASE = document.documentElement.dataset.base || "";

  // ---------- Fotos ----------
  const PHOTOS = [
    { k: "graduacion", cap: t("Grado de Economía, UPTC, 2026", "Economics graduation, UPTC, 2026"), pos: "50% 30%" },
    { k: "auditorio", cap: t("Charlas académicas", "Academic talks"), pos: "50% 50%" },
    { k: "uniandes", cap: t("Universidad de los Andes, Bogotá", "Universidad de los Andes, Bogotá"), pos: "60% 55%" },
    { k: "campus", cap: t("Espacios verdes", "Green spaces"), pos: "50% 50%" },
    { k: "lula-maya", cap: t("Lula y Maya", "Lula and Maya"), pos: "30% 55%" },
  ];
  const imgsBox = $("#stage-imgs"), dotsBox = $("#stage-dots"), capEl = $("#stage-cap");
  let photoIdx = -1;
  PHOTOS.forEach((p, i) => {
    const img = document.createElement("img");
    img.src = `${BASE}assets/img/${p.k}.webp`;
    img.alt = p.cap;
    img.style.objectPosition = p.pos;
    img.decoding = "async";
    if (i > 0) img.loading = "lazy";
    imgsBox.appendChild(img);
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("aria-label", p.cap);
    b.addEventListener("click", () => { showPhoto(i); restartAuto(); });
    dotsBox.appendChild(b);
  });
  const imgs = $$("img", imgsBox), dots = $$("button", dotsBox);
  function showPhoto(i) {
    if (i === photoIdx || i < 0) return;
    photoIdx = i;
    imgs.forEach((im, j) => { im.classList.toggle("on", j === i); if (j === i) im.loading = "eager"; });
    dots.forEach((d, j) => d.classList.toggle("on", j === i));
    capEl.textContent = PHOTOS[i].cap;
  }
  // En la portada las fotos rotan solas; en las demás diapositivas siguen al contenido.
  let auto = null;
  function restartAuto() {
    clearInterval(auto);
    if (reduced || current !== 0) return;
    auto = setInterval(() => showPhoto((photoIdx + 1) % PHOTOS.length), 6000);
  }

  // ---------- Diapositivas ----------
  const box = $("#slides");
  const slides = $$(".slide"), N = slides.length;
  const count = $("#count"), prev = $("#prev"), next = $("#next"), nextTitle = $("#next-title");
  const ticksBox = $("#ticks");
  slides.forEach(() => ticksBox.appendChild(document.createElement("i")));
  const ticks = $$("i", ticksBox);
  const pad = n => String(n).padStart(2, "0");
  const titleOf = s => (s.querySelector("h1, h2") || {}).textContent || "";
  const tabs = $$(".tabs a");
  const entered = new Set();
  let current = -1;

  function indexOf(id) { return slides.findIndex(s => s.id === id); }
  function go(i, push = true) {
    i = Math.max(0, Math.min(N - 1, i));
    if (i === current) return;
    slides.forEach((s, j) => {
      s.classList.toggle("on", j === i);
      s.classList.toggle("past", j < i);
      s.setAttribute("aria-hidden", j === i ? "false" : "true");
      s.inert = j !== i;
    });
    current = i;
    const s = slides[i];
    s.scrollTop = 0;
    box.scrollLeft = 0;   // el salto del ancla (#id) puede desplazar el contenedor
    showPhoto(PHOTOS.findIndex(p => p.k === s.dataset.photo));
    tabs.forEach(a => a.classList.toggle("on", a.dataset.group === s.dataset.group));
    ticks.forEach((k, j) => { k.classList.toggle("done", j < i); k.classList.toggle("on", j === i); });
    count.textContent = `${pad(i + 1)} / ${pad(N)}`;
    nextTitle.textContent = i < N - 1 ? titleOf(slides[i + 1]) : "";
    prev.disabled = i === 0;
    next.disabled = i === N - 1;
    if (push) history.replaceState(null, "", "#" + s.id);
    onEnter(s.id);
    restartAuto();
  }

  prev.addEventListener("click", () => go(current - 1));
  next.addEventListener("click", () => go(current + 1));
  $$("[data-go]").forEach(a => a.addEventListener("click", e => {
    const i = indexOf(a.dataset.go);
    if (i >= 0) { e.preventDefault(); go(i); }
  }));
  window.addEventListener("hashchange", () => { const i = indexOf(location.hash.slice(1)); if (i >= 0) go(i, false); });
  box.addEventListener("scroll", () => { if (box.scrollLeft) box.scrollLeft = 0; });

  document.addEventListener("keydown", e => {
    const tag = (document.activeElement && document.activeElement.tagName) || "";
    if (["INPUT", "SELECT", "TEXTAREA"].includes(tag)) return;
    if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); go(current + 1); }
    if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); go(current - 1); }
    if (e.key === "Home") go(0);
    if (e.key === "End") go(N - 1);
  });

  // Deslizar con el dedo
  let sx0 = null, sy0 = null;
  box.addEventListener("touchstart", e => { sx0 = e.touches[0].clientX; sy0 = e.touches[0].clientY; }, { passive: true });
  box.addEventListener("touchend", e => {
    if (sx0 == null) return;
    const dx = e.changedTouches[0].clientX - sx0, dy = e.changedTouches[0].clientY - sy0;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4 && !(e.target.closest && e.target.closest("input[type=range]"))) go(current + (dx < 0 ? 1 : -1));
    sx0 = null;
  });

  // Rueda del ratón: cambia de diapositiva solo cuando la actual no tiene más contenido que desplazar.
  let wheelLock = 0;
  box.addEventListener("wheel", e => {
    if (Math.abs(e.deltaY) < 30 || Date.now() < wheelLock) return;
    const s = slides[current];
    const atBottom = s.scrollTop + s.clientHeight >= s.scrollHeight - 2, atTop = s.scrollTop <= 0;
    if (e.deltaY > 0 && atBottom) { wheelLock = Date.now() + 800; go(current + 1); }
    else if (e.deltaY < 0 && atTop) { wheelLock = Date.now() + 800; go(current - 1); }
  }, { passive: true });

  // ---------- Al entrar a cada diapositiva ----------
  function onEnter(id) {
    const first = !entered.has(id);
    entered.add(id);
    if (id === "ciumb") runFlow();
    if (id === "pm10" && first) drawPM10();
    if (id === "mikhailai") runChat();
    if (id === "ia-estudios" && first && window.IA) window.IA.figExp();
    if (id === "ia-colombia" && first && window.IA) window.IA.figPaises();
    if (id === "lula-maya") startDogs(); else stopDogs();
  }

  // ---------- Calculadora Logit (coeficientes de la Tabla 9.1 de la monografía) ----------
  const MODEL = {
    2019: { c: -13.35, b: { li: 0.0278, edad: 0.4295, edad2: -0.0043, edu: 0.5895, formal: 0.2908, boyaca: -0.0405, tolima: -0.1417, meta: -0.8924 } },
    2024: { c: -8.6034, b: { li: 0.105, edad: 0.1612, edad2: -0.0015, edu: 0.7894, formal: 0.2122, boyaca: -0.7768, tolima: -0.1863, meta: -0.3741 } },
  };
  const LOG_ING = { 2019: { bogota: 13.76, boyaca: 13.01, tolima: 13.57, meta: 13.72 }, 2024: { bogota: 13.76, boyaca: 13.72, tolima: 14.12, meta: 14.19 } };
  const TASA = { 2019: { bogota: 0.092, boyaca: 0.077, tolima: 0.074, meta: 0.032 }, 2024: { bogota: 0.076, boyaca: 0.03, tolima: 0.055, meta: 0.045 } };
  const lg = $("#logit");
  if (lg) {
    let year = 2024, shown = 0;
    const pEl = $("#lg-p"), txt = $("#lg-txt");
    function compute() {
      const terr = $("#lg-terr").value, edad = +$("#lg-edad").value, m = MODEL[year], b = m.b;
      let z = m.c + b.li * LOG_ING[year][terr] + b.edad * edad + b.edad2 * edad * edad
        + b.edu * ($("#lg-edu").checked ? 1 : 0) + b.formal * ($("#lg-formal").checked ? 1 : 0);
      if (terr !== "bogota") z += b[terr];
      const p = 100 / (1 + Math.exp(-z));
      $("#lg-edad-v").textContent = edad;
      txt.textContent = t(`probabilidad estimada. Tasa observada en ${year}: ${fmt(TASA[year][terr] * 100, 1)} %`,
                          `estimated probability. Observed rate in ${year}: ${fmt(TASA[year][terr] * 100, 1)}%`);
      const from = shown, t0 = performance.now();
      (function step(now) {
        const k = reduced ? 1 : Math.min(1, (now - t0) / 400);
        shown = from + (p - from) * (1 - Math.pow(1 - k, 3));
        pEl.textContent = fmt(shown, 1) + t(" %", "%");
        if (k < 1) requestAnimationFrame(step);
      })(t0);
    }
    $$(".seg button", lg).forEach(btn => btn.addEventListener("click", () => {
      year = +btn.dataset.year;
      $$(".seg button", lg).forEach(x => x.classList.toggle("on", x === btn));
      compute();
    }));
    ["#lg-terr", "#lg-edad", "#lg-edu", "#lg-formal"].forEach(s => $(s).addEventListener("input", compute));
    compute();
  }

  // ---------- Flujo del motor CIUMB ----------
  let flowRun = 0;
  async function runFlow() {
    const run = ++flowRun, items = $$("#flow li");
    items.forEach(li => li.classList.remove("on"));
    for (const li of items) {
      await sleep(reduced ? 0 : 450);
      if (run !== flowRun) return;
      li.classList.add("on");
    }
  }

  // ---------- PM10: serie ilustrativa con promedio móvil de 24 h ----------
  function drawPM10() {
    const svg = $("#pm10-svg");
    if (!svg) return;
    const NS = "http://www.w3.org/2000/svg";
    const el = (tag, a) => { const n = document.createElementNS(NS, tag); for (const k in a) n.setAttribute(k, a[k]); svg.appendChild(n); return n; };
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const H = 24 * 8, hourly = [];
    let walk = 0;
    for (let h = 0; h < H; h++) {
      walk = walk * 0.9 + (rnd() - 0.5) * 18;
      const day = h / 24;
      hourly.push(Math.max(8, 48 + 18 * Math.sin(((h % 24) - 8) / 24 * Math.PI * 2) + 95 * Math.exp(-Math.pow((day - 4.6) / 1.1, 2)) + walk));
    }
    const avg = hourly.map((_, i) => i < 23 ? null : hourly.slice(i - 23, i + 1).reduce((a, b) => a + b, 0) / 24);
    const L = 34, R = 512, T = 8, B = 168, YMAX = 220;
    const x = i => L + i / (H - 1) * (R - L), y = v => B - v / YMAX * (B - T);
    [0, 100, 200].forEach(v => { el("line", { x1: L, x2: R, y1: y(v), y2: y(v), class: "grid" }); const tx = el("text", { x: L - 6, y: y(v) + 4, "text-anchor": "end" }); tx.textContent = v; });
    for (let d = 0; d < 8; d++) { const tx = el("text", { x: x(d * 24 + 12), y: B + 16, "text-anchor": "middle" }); tx.textContent = t("día ", "day ") + (d + 1); }
    const path = arr => arr.map((v, i) => v == null ? null : `${x(i).toFixed(1)},${y(v).toFixed(1)}`).filter(Boolean).map((p, i) => (i ? "L" : "M") + p).join("");
    const ph = el("path", { d: path(hourly), class: "hour" });
    el("line", { x1: L, x2: R, y1: y(75), y2: y(75), class: "lim" });
    const pa = el("path", { d: path(avg), class: "avg" });
    [ph, pa].forEach(p => { const len = p.getTotalLength(); p.style.strokeDasharray = len; p.style.strokeDashoffset = reduced ? 0 : len; });
    if (!reduced) {
      const t0 = performance.now();
      (function step(now) {
        const k = Math.min(1, (now - t0) / 2600);
        [ph, pa].forEach(p => (p.style.strokeDashoffset = p.getTotalLength() * (1 - k)));
        if (k < 1) requestAnimationFrame(step);
      })(t0);
    }
  }

  // ---------- Chat de MikhailAI ----------
  const SCRIPT = t([
    { who: "user", html: "¿Qué necesito para pagar el impuesto predial?" },
    { who: "bot", html: 'Necesitas la cédula catastral o el número de la factura<span class="cite">1</span>. Si pagas antes de la fecha del calendario tributario tienes descuento<span class="cite">2</span>.', src: "1 · Guía del predial §2   2 · Calendario tributario §1" },
    { who: "user", html: "¿Quién gana el partido del domingo?" },
    { who: "bot", nope: true, html: "No tengo esa información en los documentos de la alcaldía.", src: "sin fuentes · no se llamó al modelo" },
  ], [
    { who: "user", html: "What do I need to pay my property tax?" },
    { who: "bot", html: 'You need the cadastral ID or the bill number<span class="cite">1</span>. Paying before the date in the tax calendar gets you a discount<span class="cite">2</span>.', src: "1 · Property tax guide §2   2 · Tax calendar §1" },
    { who: "user", html: "Who wins Sunday&#39;s match?" },
    { who: "bot", nope: true, html: "I don&#39;t have that information in the city&#39;s documents.", src: "no sources · model not called" },
  ]);
  let chatRun = 0;
  async function runChat() {
    const run = ++chatRun, log = $("#chat-log");
    if (!log) return;
    log.innerHTML = "";
    for (const m of SCRIPT) {
      await sleep(reduced ? 0 : m.who === "bot" ? 900 : 500);
      if (run !== chatRun) return;
      const d = document.createElement("div");
      d.className = "msg " + (m.who === "user" ? "msg-user" : "msg-bot") + (m.nope ? " nope" : "");
      d.innerHTML = m.html + (m.src ? `<br><span class="src">${m.src}</span>` : "");
      log.appendChild(d);
    }
  }

  // ---------- Lula y Maya en pixel art ----------
  const dogsCanvas = $("#dogs");
  let dogsTimer = null, tick = 0;
  function drawDogs() {
    if (!dogsCanvas || !window.Sprites) return;
    const { S, draw, palette, wag, blink } = window.Sprites;
    const ctx = dogsCanvas.getContext("2d");
    ctx.clearRect(0, 0, dogsCanvas.width, dogsCanvas.height);
    // pasto
    ctx.fillStyle = "#cfe3d7";
    ctx.fillRect(0, 100, dogsCanvas.width, 10);
    ctx.fillStyle = "#1f6b4e";
    for (let gx = 6; gx < dogsCanvas.width; gx += 22) { ctx.fillRect(gx, 94, 3, 6); ctx.fillRect(gx + 4, 96, 3, 4); }
    // Lula: manto dorado claro. Maya: negro y fuego, con arnés naranja.
    const lula = palette({ R: "#a8741a", G: "#c08a4e", B: "#c9a46a", b: "#dcc08f", K: "#1d1d1b", P: "#e58a8a" });
    const maya = palette({ R: "#e8632b", G: "#b07a45", B: "#2e3540", b: "#4a5361", K: "#111", P: "#e58a8a" });
    let a = S.LULA_STAND, b = S.LULA_STAND;
    if (!reduced) {
      if (tick % 2) a = wag(a);
      if (tick % 3 === 0) b = wag(b);
      if (tick % 17 === 0) a = blink(a);
      if (tick % 23 === 5) b = blink(b);
    }
    draw(ctx, a, 40, 44, 4, lula);
    draw(ctx, b, 240, 44, 4, maya, true);
    ctx.font = "500 12px IBM Plex Mono, monospace";
    ctx.fillStyle = "#4b5563";
    ctx.fillText("Lula", 70, 34);
    ctx.fillText("Maya", 266, 34);
  }
  function startDogs() { drawDogs(); clearInterval(dogsTimer); if (!reduced) dogsTimer = setInterval(() => { tick++; drawDogs(); }, 300); }
  function stopDogs() { clearInterval(dogsTimer); }
  drawDogs();

  // ---------- Arranque ----------
  const start = indexOf(location.hash.slice(1));
  go(start >= 0 ? start : 0, false);
})();
