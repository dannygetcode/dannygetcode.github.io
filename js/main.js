/* Interacciones de la página: apariciones, contadores, widgets de cada caso y la mascota. */
(function () {
  const { S, draw, palette, wag, blink } = window.Sprites;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const t = window.t, fmt = window.fmtNum;

  // Ejecuta fn cada vez que el elemento entra en pantalla (o una sola vez).
  function onView(el, fn, { once = false, threshold = 0.35 } = {}) {
    if (!el) return;
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { fn(true); if (once) io.disconnect(); } else if (!once) fn(false);
    }), { threshold });
    io.observe(el);
  }

  // ---------- Nav y apariciones ----------
  const nav = $(".nav");
  addEventListener("scroll", () => nav.classList.toggle("scrolled", scrollY > 8), { passive: true });

  $$(".reveal").forEach((el, i) => {
    el.style.transitionDelay = (i % 4) * 70 + "ms";
    onView(el, () => el.classList.add("in"), { once: true, threshold: 0.12 });
  });

  // ---------- Contadores ----------
  $$("[data-count]").forEach(el => onView(el, () => {
    const target = parseFloat(el.dataset.count), dec = +(el.dataset.decimals || 0), suf = el.dataset.suffix || "";
    if (reduced) { el.textContent = fmt(target, dec) + suf; return; }
    const t0 = performance.now(), dur = 1400;
    (function step(now) {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(target * e, dec) + suf;
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }, { once: true, threshold: 0.6 }));

  // ---------- Caso 1: Logit con los coeficientes de la monografía ----------
  const MODEL = {
    2019: { c: -13.35, b: { li: 0.0278, edad: 0.4295, edad2: -0.0043, edu: 0.5895, formal: 0.2908, boyaca: -0.0405, tolima: -0.1417, meta: -0.8924 } },
    2024: { c: -8.6034, b: { li: 0.105, edad: 0.1612, edad2: -0.0015, edu: 0.7894, formal: 0.2122, boyaca: -0.7768, tolima: -0.1863, meta: -0.3741 } },
  };
  const LOG_ING = { 2019: { bogota: 13.76, boyaca: 13.01, tolima: 13.57, meta: 13.72 }, 2024: { bogota: 13.76, boyaca: 13.72, tolima: 14.12, meta: 14.19 } };
  const TASA = { 2019: { bogota: 0.092, boyaca: 0.077, tolima: 0.074, meta: 0.032 }, 2024: { bogota: 0.076, boyaca: 0.03, tolima: 0.055, meta: 0.045 } };
  const NOMBRE = t(
    { bogota: "Bogotá", boyaca: "la cabecera de Boyacá", tolima: "la cabecera de Tolima", meta: "la cabecera del Meta" },
    { bogota: "Bogotá", boyaca: "urban Boyacá", tolima: "urban Tolima", meta: "urban Meta" });

  const lg = $("#logit");
  if (lg) {
    let year = 2024;
    const waffle = $("#lg-waffle");
    for (let i = 0; i < 100; i++) waffle.appendChild(document.createElement("i"));
    const cells = $$("i", waffle);
    let shown = 0;

    function compute() {
      const terr = $("#lg-terr").value, edad = +$("#lg-edad").value;
      const m = MODEL[year], b = m.b;
      let z = m.c + b.li * LOG_ING[year][terr] + b.edad * edad + b.edad2 * edad * edad
        + b.edu * ($("#lg-edu").checked ? 1 : 0) + b.formal * ($("#lg-formal").checked ? 1 : 0);
      if (terr !== "bogota") z += b[terr];
      const p = 1 / (1 + Math.exp(-z));
      $("#lg-edad-v").textContent = edad;
      animateNumber(p * 100);
      const n = Math.round(p * 100);
      cells.forEach((c, i) => {
        c.style.transitionDelay = reduced ? "0ms" : Math.abs(i - n) * 6 + "ms";
        c.classList.toggle("on", i < n);
      });
      $("#lg-txt").textContent = t(
        `probabilidad estimada de tener crédito hipotecario activo. Tasa observada en ${NOMBRE[terr]} (${year}): ${fmt(TASA[year][terr] * 100, 1)} %.`,
        `estimated probability of holding an active mortgage. Observed rate in ${NOMBRE[terr]} (${year}): ${fmt(TASA[year][terr] * 100, 1)}%.`);
    }
    function animateNumber(target) {
      const from = shown, t0 = performance.now(), el = $("#lg-p");
      (function step(now) {
        const k = reduced ? 1 : Math.min(1, (now - t0) / 450);
        shown = from + (target - from) * (1 - Math.pow(1 - k, 3));
        el.textContent = fmt(shown, 1) + t(" %", "%");
        if (k < 1) requestAnimationFrame(step);
      })(t0);
    }
    $$(".seg button", lg).forEach(btn => btn.addEventListener("click", () => {
      year = +btn.dataset.year;
      $$(".seg button", lg).forEach(b => b.classList.toggle("on", b === btn));
      compute();
    }));
    ["#lg-terr", "#lg-edad", "#lg-edu", "#lg-formal"].forEach(s => $(s).addEventListener("input", compute));
    compute();
  }

  // ---------- Caso 2: recorrido de una solicitud ----------
  const pipe = $("#pipeline");
  if (pipe) {
    const steps = $$(".pipe-steps li", pipe), out = $("#pipe-a");
    let running = false, inView = false;
    async function run() {
      if (running) return;
      running = true;
      while (inView) {
        out.innerHTML = "";
        steps.forEach(s => s.classList.remove("on", "done"));
        for (let i = 0; i < steps.length && inView; i++) {
          steps[i].classList.add("on");
          await sleep(reduced ? 200 : 900);
          if (i < steps.length - 1) steps[i].classList.replace("on", "done");
        }
        if (!inView) break;
        out.innerHTML = t('La facturación de consultorías creció <span class="num-bad">21 %</span> entre 2025 y 2026.', 'Consulting revenue grew <span class="num-bad">21%</span> from 2025 to 2026.');
        await sleep(1300);
        out.innerHTML = t('La facturación de consultorías creció <span class="num-ok">18,4 %</span> entre 2025 y 2026.'
          + '<span class="pipe-note">validador: «21 %» no coincide con el contrato de datos → texto regenerado</span>',
          'Consulting revenue grew <span class="num-ok">18.4%</span> from 2025 to 2026.'
          + '<span class="pipe-note">validator: "21%" does not match the data contract → text regenerated</span>');
        steps[steps.length - 1].classList.replace("on", "done");
        await sleep(4200);
      }
      running = false;
    }
    onView(pipe, v => { inView = v; if (v) run(); }, { threshold: 0.4 });
  }

  // ---------- Caso 3: PM10, promedio móvil de 24 h ----------
  const svg = $("#pm10-svg");
  if (svg) {
    const NS = "http://www.w3.org/2000/svg";
    const el = (tag, attrs, parent = svg) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); parent.appendChild(n); return n; };
    // serie simulada con semilla fija: ciclo diario + episodio de contaminación
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const HRS = 24 * 8, hourly = [];
    let walk = 0;
    for (let h = 0; h < HRS; h++) {
      walk = walk * 0.9 + (rnd() - 0.5) * 18;
      const day = h / 24;
      const episode = 95 * Math.exp(-Math.pow((day - 4.6) / 1.1, 2));
      const diurnal = 18 * Math.sin(((h % 24) - 8) / 24 * Math.PI * 2);
      hourly.push(Math.max(8, 48 + diurnal + episode + walk));
    }
    const avg = hourly.map((_, i) => i < 23 ? null : hourly.slice(i - 23, i + 1).reduce((a, b) => a + b, 0) / 24);

    const L = 42, R = 510, T = 12, B = 248, YMAX = 240;
    const x = i => L + (i / (HRS - 1)) * (R - L);
    const y = v => B - (v / YMAX) * (B - T);
    el("rect", { x: L, y: y(YMAX), width: R - L, height: y(155) - y(YMAX), class: "band-prev" });
    el("text", { x: R - 4, y: y(155) - 6, "text-anchor": "end" }).textContent = t("prevención ≥ 155", "prevention ≥ 155");
    [0, 50, 100, 150, 200].forEach(v => {
      el("line", { x1: L, x2: R, y1: y(v), y2: y(v), class: "grid" });
      el("text", { x: L - 8, y: y(v) + 4, "text-anchor": "end" }).textContent = v;
    });
    for (let d = 0; d <= 8; d++) el("text", { x: L + d * 24 / (HRS - 1) * (R - L), y: B + 18, "text-anchor": "middle" }).textContent = d < 8 ? t("día ", "day ") + (d + 1) : "";
    const path = arr => arr.map((v, i) => v == null ? null : `${x(i).toFixed(1)},${y(v).toFixed(1)}`).filter(Boolean).map((p, i) => (i ? "L" : "M") + p).join("");
    const pHour = el("path", { d: path(hourly), class: "hour" });
    el("line", { x1: L, x2: R, y1: y(75), y2: y(75), class: "lim" });
    el("text", { x: L + 6, y: y(75) - 6 }).textContent = "75 µg/m³";
    const pAvg = el("path", { d: path(avg), class: "avg" });
    const dot = el("circle", { r: 5, class: "cursor", cx: -20, cy: -20 });
    const flag = el("text", { class: "flag", x: -200, y: -200, fill: "var(--clay)" });

    const lenH = pHour.getTotalLength(), lenA = pAvg.getTotalLength();
    pHour.style.strokeDasharray = lenH; pAvg.style.strokeDasharray = lenA;
    const firstOver = avg.findIndex(v => v != null && v > 75);
    const maxAvg = Math.max(...avg.filter(v => v != null));
    let raf = null;
    function play() {
      cancelAnimationFrame(raf);
      const t0 = performance.now(), dur = reduced ? 1 : 4200;
      flag.textContent = "";
      (function step(now) {
        const k = Math.min(1, (now - t0) / dur);
        pHour.style.strokeDashoffset = lenH * (1 - Math.min(1, k * 1.15));
        pAvg.style.strokeDashoffset = lenA * (1 - k);
        const pt = pAvg.getPointAtLength(lenA * k);
        dot.setAttribute("cx", pt.x); dot.setAttribute("cy", pt.y);
        const xi = (pt.x - L) / (R - L) * (HRS - 1);
        if (firstOver > 0 && xi >= firstOver && !flag.textContent) {
          flag.textContent = t("supera 75 → evaluar nivel", "above 75 → assess level");
          flag.setAttribute("x", Math.min(pt.x + 8, R - 170)); flag.setAttribute("y", pt.y - 14);
        }
        if (k < 1) raf = requestAnimationFrame(step);
        else {
          flag.textContent = t(`máx. promedio 24 h: ${fmt(maxAvg, 0)} µg/m³`, `max 24 h average: ${fmt(maxAvg, 0)} µg/m³`);
          flag.setAttribute("x", R - 230); flag.setAttribute("y", y(maxAvg) - 12);
        }
      })(t0);
    }
    onView(svg, v => { if (v) play(); }, { threshold: 0.5 });
  }

  // ---------- Caso 4: chat que no inventa ----------
  const log = $("#chat-log");
  if (log) {
    const SCRIPT_ES = [
      { who: "user", html: "¿Qué necesito para pagar el impuesto predial?" },
      { who: "bot", html: 'Necesitas la cédula catastral del predio o el número de la factura<span class="cite">1</span>. Si pagas antes de la fecha del calendario tributario tienes descuento<span class="cite">2</span>.', sources: ["1 · Guía del predial §2", "2 · Calendario tributario §1"] },
      { who: "user", html: "¿Quién gana el partido del domingo?" },
      { who: "bot", nope: true, html: "No tengo esa información en los documentos de la alcaldía. Para otros temas puedes usar la línea de atención ciudadana.", sources: ["sin fuentes · no se llamó al modelo"] },
    ];
    const SCRIPT_EN = [
      { who: "user", html: "What do I need to pay my property tax?" },
      { who: "bot", html: "You need the property&#39;s cadastral ID or the bill number<span class=\"cite\">1</span>. Paying before the date in the tax calendar gets you a discount<span class=\"cite\">2</span>.", sources: ["1 · Property tax guide §2", "2 · Tax calendar §1"] },
      { who: "user", html: "Who wins Sunday&#39;s match?" },
      { who: "bot", nope: true, html: "I don&#39;t have that information in the city&#39;s documents. For other topics you can use the citizen help line.", sources: ["no sources · model not called"] },
    ];
    const SCRIPT = t(SCRIPT_ES, SCRIPT_EN);
    let running = false, inView = false;
    function bubble(m) {
      const d = document.createElement("div");
      d.className = "msg " + (m.who === "user" ? "msg-user" : "msg-bot") + (m.nope ? " nope" : "");
      d.innerHTML = m.html;
      if (m.sources) {
        const s = document.createElement("div"); s.className = "sources";
        m.sources.forEach(t => { const c = document.createElement("span"); c.className = "src"; c.textContent = t; s.appendChild(c); });
        d.appendChild(s);
      }
      log.appendChild(d);
    }
    async function run() {
      if (running) return;
      running = true;
      while (inView) {
        log.innerHTML = "";
        for (const m of SCRIPT) {
          if (!inView) break;
          if (m.who === "bot") {
            const t = document.createElement("div");
            t.className = "msg msg-bot typing"; t.innerHTML = "<i></i><i></i><i></i>";
            log.appendChild(t);
            await sleep(reduced ? 100 : 1100);
            t.remove();
          }
          bubble(m);
          await sleep(reduced ? 200 : 1300);
        }
        await sleep(4500);
      }
      running = false;
    }
    onView(log, v => { inView = v; if (v) run(); }, { threshold: 0.4 });
  }

  // ---------- Iconos pixelados ----------
  $$("canvas[data-sprite]").forEach(c => {
    const ctx = c.getContext("2d");
    draw(ctx, S[c.dataset.sprite], 0, 0, 4, palette({ K: window.Sprites.cssVar("--ink", "#1F1E1C"), W: window.Sprites.cssVar("--card", "#FFFDF8") }));
  });

  // ---------- Lula y Maya ----------
  const dogs = $("#dogs");
  if (dogs) {
    const ctx = dogs.getContext("2d");
    const pLula = palette();
    const pMaya = palette({ R: "#E58AB0", G: "#B98A55", B: "#3F4A57", b: "#64717F" });
    let tick = 0;
    function drawDogs() {
      ctx.clearRect(0, 0, dogs.width, dogs.height);
      ctx.fillStyle = window.Sprites.cssVar("--line", "#DCD4C3");
      ctx.fillRect(0, 112, dogs.width, 3);
      let a = S.LULA_STAND, b = S.LULA_STAND;
      if (!reduced) {
        if (tick % 2) a = wag(a);
        if (tick % 3 === 0) b = wag(b);
        if (tick % 17 === 0) a = blink(a);
        if (tick % 23 === 5) b = blink(b);
      }
      draw(ctx, a, 40, 112 - 56 - (tick % 12 === 0 && !reduced ? 6 : 0), 4, pLula);
      draw(ctx, b, 200, 112 - 56, 4, pMaya, true);
      // corazón entre las dos
      const hy = 30 + (reduced ? 0 : Math.sin(tick / 2) * 4);
      draw(ctx, [".CC.CC.", "CCCCCCC", "CCCCCCC", ".CCCCC.", "..CCC..", "...C..."], 146, hy, 4, { C: window.Sprites.cssVar("--clay", "#D97757") });
      ctx.font = "600 11px JetBrains Mono, monospace";
      ctx.fillStyle = window.Sprites.cssVar("--ink-3", "#8C8677");
      ctx.fillText("Lula", 62, 12); ctx.fillText("Maya", 226, 12);
    }
    drawDogs();
    let timer = null;
    onView(dogs, v => {
      clearInterval(timer);
      if (v && !reduced) timer = setInterval(() => { tick++; drawDogs(); }, 280);
    }, { threshold: 0.2 });
  }

  // ---------- Mascota flotante ----------
  const buddy = $("#buddy-canvas"), bubbleEl = $("#buddy-bubble");
  if (buddy) {
    const ctx = buddy.getContext("2d");
    const pal = palette();
    let frameN = 0, hideTimer = null, current = "";
    const LINES_EN = {
      hero: "Hi! I'm Lula. Press space and Maya and I will go for a run.",
      hipotecario: "Move the age slider: in the model it matters more than income.",
      motor: "Here the AI writes, but every number comes from the engine.",
      pm10: "One station claimed to be in Tunja. Daniel caught it in time.",
      chat: "If it doesn't know, it says so. Same as me with the ball.",
      trabajo: "The boring parts get done well too.",
      ia: "No jokes here: every figure has a source.",
      otros: "More projects. Daniel doesn't sit still.",
      fuera: "That's me! The one next to me is Maya.",
      contacto: "Write to him. I'll guard the house.",
    };
    const LINES_ES = {
      hero: "¡Hola! Soy Lula. Pulsa espacio y salimos a trotar con Maya.",
      ia: "Aquí no hay chistes: cada cifra tiene su fuente.",
      hipotecario: "Mueve la edad: en el modelo pesa más que el ingreso. Curioso, ¿no?",
      motor: "Aquí la IA redacta, pero cada número lo pone el motor.",
      pm10: "Una estación decía estar en Tunja. Daniel la pilló a tiempo.",
      chat: "Si no sabe, lo dice. Yo hago lo mismo con la pelota.",
      trabajo: "Lo aburrido también se hace bien.",
      otros: "Más proyectos. Daniel no se queda quieto.",
      fuera: "¡Esa soy yo! La de al lado es Maya.",
      contacto: "Escríbele. Yo cuido la casa.",
    };
    const LINES = t(LINES_ES, LINES_EN);
    const BARKS = t(["¡Guau!", "¡Guau guau!", "¿Jugamos?", "Arf. Eso es un sí.", "*mueve la cola*"], ["Woof!", "Woof woof!", "Wanna play?", "Arf. That's a yes.", "*wags tail*"]);
    function say(text, ms = 5200) {
      bubbleEl.textContent = text;
      bubbleEl.classList.add("show");
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => bubbleEl.classList.remove("show"), innerWidth < 600 ? Math.min(ms, 3000) : ms);
    }
    function paint() {
      ctx.clearRect(0, 0, 80, 56);
      let rows = S.LULA_STAND;
      if (!reduced && Math.floor(frameN / 2) % 2) rows = wag(rows);
      if (frameN % 26 === 0) rows = blink(rows);
      draw(ctx, rows, 0, 0, 4, pal);
    }
    paint();
    if (!reduced) setInterval(() => { frameN++; paint(); }, 160);

    function hop() {
      buddy.classList.remove("hop"); void buddy.offsetWidth; buddy.classList.add("hop");
      say(BARKS[Math.floor(Math.random() * BARKS.length)], 2200);
    }
    buddy.addEventListener("click", hop);
    buddy.addEventListener("keydown", e => { if (e.key === "Enter") hop(); });

    const io = new IntersectionObserver(es => {
      es.forEach(e => {
        const key = e.target.dataset.mascot;
        if (e.isIntersecting && key !== current) { current = key; say(LINES[key]); }
      });
    }, { rootMargin: "-45% 0px -50% 0px", threshold: 0 });
    $$("[data-mascot]").forEach(s => io.observe(s));

    document.addEventListener("lula:crash", e => {
      const { meters, cause, best } = e.detail;
      say(meters >= best && meters > 0
        ? t(`¡Récord! ${meters} m antes de ${cause}.`, `New best! ${meters} m before ${cause}.`)
        : t(`Auch, ${cause}. ${meters} m. ¿Otra?`, `Ouch, ${cause}. ${meters} m. Again?`), 3500);
    });
    document.addEventListener("lula:start", () => say(t("¡Vamos! 🐾", "Let's go! 🐾"), 1500));
  }
})();
