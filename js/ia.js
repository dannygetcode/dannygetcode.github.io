/* Gráficas de la sección "IA en el trabajo". SVG hecho a mano, sin librerías.
   Las cifras de la figura 1 vienen de los artículos citados; las de las figuras 2 a 4, de window.AEI. */
(function () {
  const t = window.t, fmt = window.fmtNum, NS = "http://www.w3.org/2000/svg";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

  function el(parent, tag, attrs, text) {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    parent.appendChild(n);
    return n;
  }
  function onView(node, fn) {
    if (!node) return;
    const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { fn(); io.disconnect(); } }, { threshold: 0.3 });
    io.observe(node);
  }
  // Anima atributos numéricos de 0 al valor final.
  function grow(items, dur = 900) {
    if (reduced) { items.forEach(f => f(1)); return; }
    const t0 = performance.now();
    (function step(now) {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      items.forEach(f => f(e));
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }
  const pct = (v, d = 1) => (v > 0 ? "+" : v < 0 ? "−" : "") + fmt(Math.abs(v), Number.isInteger(v) ? 0 : d);

  // ---------- Figura 1: experimentos ----------
  function fig1() {
    const svg = document.getElementById("fig-exp");
    if (!svg) return;
    const A = [
      { s: "Peng et al. 2023", d: t("programadores, GitHub Copilot", "developers, GitHub Copilot"), v: -55.8, ref: 4 },
      { s: "Noy y Zhang 2023".replace(" y ", t(" y ", " & ")), d: t("escritura profesional, ChatGPT", "professional writing, ChatGPT"), v: -40, ref: 2 },
      { s: "Dell'Acqua et al. 2023", d: t("consultores BCG, GPT-4", "BCG consultants, GPT-4"), v: -25.1, ref: 3 },
      { s: "Becker et al. (METR) 2025", d: t("expertos en sus repos, Cursor + Claude", "experts in own repos, Cursor + Claude"), v: 19, ref: 5, bad: true },
    ];
    const B = [
      { s: "Brynjolfsson et al. 2025", d: t("soporte, agentes novatos: casos por hora", "support, novice agents: cases per hour"), v: 34, ref: 1 },
      { s: "Brynjolfsson et al. 2025", d: t("soporte, todos: casos por hora", "support, all agents: cases per hour"), v: 14, ref: 1 },
      { s: t("Noy y Zhang 2023", "Noy & Zhang 2023"), d: t("calidad del texto", "writing quality"), v: 18, ref: 2 },
      { s: "Dell'Acqua et al. 2023", d: t("tareas completadas", "tasks completed"), v: 12.2, ref: 3 },
      { s: "Dell'Acqua et al. 2023", d: t("aciertos fuera de la frontera (puntos)", "correct outside the frontier (points)"), v: -19, ref: 3, bad: true, pp: true },
    ];
    const LX = 300, X0 = 330, X1 = 740, MIN = -60, MAX = 40;
    const sx = v => X0 + (v - MIN) / (MAX - MIN) * (X1 - X0);
    const zero = sx(0);
    const anim = [];

    function panel(rows, y0, title, axisNote) {
      el(svg, "text", { x: 0, y: y0, class: "f-title" }, title);
      el(svg, "text", { x: X1, y: y0, class: "f-note", "text-anchor": "end" }, axisNote);
      const top = y0 + 16, rowH = 40;
      const bottom = top + rows.length * rowH;
      [-60, -40, -20, 0, 20, 40].forEach(v => {
        el(svg, "line", { x1: sx(v), x2: sx(v), y1: top, y2: bottom, class: v === 0 ? "f-zero" : "f-grid" });
        el(svg, "text", { x: sx(v), y: bottom + 14, class: "f-tick", "text-anchor": "middle" }, (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v) + (v === 0 ? "" : " %"));
      });
      rows.forEach((r, i) => {
        const y = top + i * rowH + 8;
        el(svg, "text", { x: 0, y: y + 10, class: "f-label" }, r.s);
        el(svg, "text", { x: 0, y: y + 25, class: "f-sub" }, r.d + "  [" + r.ref + "]");
        const good = !r.bad;
        const rect = el(svg, "rect", { x: zero, y, height: 22, width: 0, rx: 3, class: good ? "f-bar-good" : "f-bar-bad" });
        const lab = el(svg, "text", { y: y + 15, class: "f-val", "text-anchor": r.v < 0 ? "end" : "start" }, "");
        const end = sx(r.v);
        anim.push(e => {
          const x = zero + (end - zero) * e;
          rect.setAttribute("x", Math.min(zero, x));
          rect.setAttribute("width", Math.abs(x - zero));
          lab.setAttribute("x", r.v < 0 ? x - 6 : x + 6);
          lab.textContent = e > 0.6 ? pct(r.v) + (r.pp ? " pp" : " %") : "";
        });
      });
      return bottom + 30;
    }
    let y = panel(A, 14, t("A. Cambio en el tiempo de la tarea", "A. Change in task time"), t("← más rápido · más lento →", "← faster · slower →"));
    y = panel(B, y + 18, t("B. Cambio en productividad, calidad o aciertos", "B. Change in output, quality or accuracy"), t("← peor · mejor →", "← worse · better →"));
    svg.setAttribute("viewBox", `0 0 760 ${y}`);
    onView(svg, () => grow(anim, 1100));
  }

  // ---------- Figura 2: dispersión por país ----------
  const LABELS = {
    COL: "Colombia", USA: t("EE. UU.", "US"), ISR: "Israel", IND: "India", MEX: t("México", "Mexico"),
    DEU: t("Alemania", "Germany"), NGA: "Nigeria",
  };
  const LATAM = new Set(["COL", "MEX", "BRA", "ARG", "CHL", "PER", "ECU", "VEN", "URY", "CRI", "BOL", "PRY", "PAN", "GTM", "DOM", "SLV", "HND", "NIC"]);

  function fig2() {
    const svg = document.getElementById("fig-paises"), D = window.AEI;
    if (!svg || !D) return;
    const L = 56, R = 548, T = 14, B = 366;
    const xs = D.paises.map(p => Math.log10(p[2])), ys = D.paises.map(p => Math.log10(p[3]));
    const xmin = Math.floor(Math.min(...xs) * 2) / 2, xmax = Math.ceil(Math.max(...xs) * 2) / 2;
    const ymin = Math.floor(Math.min(...ys)), ymax = Math.ceil(Math.max(...ys));
    const sx = v => L + (Math.log10(v) - xmin) / (xmax - xmin) * (R - L);
    const sy = v => B - (Math.log10(v) - ymin) / (ymax - ymin) * (B - T);

    for (let e = Math.ceil(xmin); e <= Math.floor(xmax); e++) {
      const v = Math.pow(10, e);
      el(svg, "line", { x1: sx(v), x2: sx(v), y1: T, y2: B, class: "f-grid" });
      el(svg, "text", { x: sx(v), y: B + 16, class: "f-tick", "text-anchor": "middle" }, fmt(v / 1000) + t(" mil", "k"));
    }
    for (let e = ymin; e <= ymax; e++) {
      const v = Math.pow(10, e);
      el(svg, "line", { x1: L, x2: R, y1: sy(v), y2: sy(v), class: e === 0 ? "f-zero" : "f-grid" });
      el(svg, "text", { x: L - 8, y: sy(v) + 4, class: "f-tick", "text-anchor": "end" }, fmt(v, e < 0 ? -e : 0));
    }
    el(svg, "text", { x: (L + R) / 2, y: B + 38, class: "f-axis", "text-anchor": "middle" }, t("PIB por persona en edad de trabajar (USD, log)", "GDP per working-age person (USD, log)"));
    el(svg, "text", { x: -((T + B) / 2), y: 14, class: "f-axis", "text-anchor": "middle", transform: "rotate(-90)" }, t("Índice de uso por persona (log)", "Usage per capita index (log)"));
    el(svg, "text", { x: R - 4, y: sy(1) + 14, class: "f-note", "text-anchor": "end" }, t("1 = uso proporcional a su población", "1 = usage in line with population"));

    // recta de tendencia en logaritmos naturales
    const { a, b, r, n } = D.tendencia;
    const gx0 = Math.pow(10, xmin), gx1 = Math.pow(10, xmax);
    const fy = g => Math.exp(a + b * Math.log(g));
    const line = el(svg, "line", { x1: sx(gx0), y1: sy(fy(gx0)), x2: sx(gx0), y2: sy(fy(gx0)), class: "f-trend" });
    el(svg, "text", { x: R - 4, y: B - 8, class: "f-note", "text-anchor": "end" }, `${t("pendiente", "slope")} ${fmt(b, 2)} · r = ${fmt(r, 2)} · n = ${n}`);

    const dots = [];
    const order = D.paises.slice().sort((p, q) => (p[0] === "COL") - (q[0] === "COL"));
    order.forEach(p => {
      const [iso, name, gdp, aui] = p;
      const isCol = iso === "COL", isLat = LATAM.has(iso);
      const c = el(svg, "circle", { cx: sx(gdp), cy: sy(aui), r: 0, class: isCol ? "f-dot-col" : isLat ? "f-dot-lat" : "f-dot" });
      el(c, "title", {}, `${LABELS[iso] || name}: ${t("índice", "index")} ${fmt(aui, 2)} · ${t("PIB", "GDP")} ${fmt(gdp)} USD`);
      dots.push({ c, r: isCol ? 7 : isLat ? 4.5 : 3.5 });
      if (LABELS[iso]) {
        el(svg, "text", { x: sx(gdp) + (isCol ? -10 : 6), y: sy(aui) + (isCol ? -10 : 3), class: isCol ? "f-lab-col" : "f-lab", "text-anchor": isCol ? "end" : "start" }, LABELS[iso]);
      }
    });
    const legend = [[t("Colombia", "Colombia"), "f-dot-col"], [t("Latinoamérica", "Latin America"), "f-dot-lat"], [t("Otros países", "Other countries"), "f-dot"]];
    legend.forEach(([txt, cls], i) => {
      el(svg, "circle", { cx: L + 12, cy: B - 52 + i * 16, r: 4.5, class: cls });
      el(svg, "text", { x: L + 22, y: B - 48 + i * 16, class: "f-tick" }, txt);
    });

    onView(svg, () => grow([
      e => { line.setAttribute("x2", sx(gx0 * Math.pow(gx1 / gx0, e))); line.setAttribute("y2", sy(fy(gx0 * Math.pow(gx1 / gx0, e)))); },
      ...dots.map((d, i) => e => d.c.setAttribute("r", Math.max(0, Math.min(1, e * 1.6 - (i / dots.length) * 0.6)) * d.r)),
    ], 1600));

    const col = D.colombia;
    const setT = (id, v) => { const n = document.getElementById(id); if (n) n.textContent = v; };
    setT("col-aui", fmt(col.aui, 2)); setT("col-pred", fmt(col.predicho, 2)); setT("col-ratio", fmt(col.razon, 2));
  }

  // ---------- Figura 3: ocupaciones ----------
  const OCC = {
    "Computer and Mathematical": ["Computación y matemáticas", "Computer & mathematical"],
    "Educational Instruction and Library": ["Educación y bibliotecas", "Education & library"],
    "Arts, Design, Entertainment, Sports, and Media": ["Artes, diseño y medios", "Arts, design & media"],
    "Office and Administrative Support": ["Apoyo administrativo", "Office & admin support"],
    "Life, Physical, and Social Science": ["Ciencias naturales y sociales", "Life, physical & social science"],
    "Business and Financial Operations": ["Negocios y finanzas", "Business & financial ops"],
    "Management": ["Dirección y gerencia", "Management"],
    "Healthcare Practitioners and Technical": ["Profesionales de la salud", "Healthcare practitioners"],
  };
  function fig3() {
    const svg = document.getElementById("fig-ocup"), D = window.AEI;
    if (!svg || !D) return;
    const rows = D.ocupaciones, L = 200, R = 520, T = 10, H = 38;
    const max = 40, sx = v => L + v / max * (R - L);
    [0, 10, 20, 30, 40].forEach(v => {
      el(svg, "line", { x1: sx(v), x2: sx(v), y1: T, y2: T + rows.length * H, class: v ? "f-grid" : "f-zero" });
      el(svg, "text", { x: sx(v), y: T + rows.length * H + 16, class: "f-tick", "text-anchor": "middle" }, v + " %");
    });
    const anim = [];
    rows.forEach(([name, v], i) => {
      const y = T + i * H + 8;
      const lab = OCC[name] ? (window.LANG === "en" ? OCC[name][1] : OCC[name][0]) : name;
      el(svg, "text", { x: L - 10, y: y + 15, class: "f-label-sm", "text-anchor": "end" }, lab);
      const rect = el(svg, "rect", { x: L, y, height: 22, width: 0, rx: 3, class: i === 0 ? "f-bar-accent" : "f-bar-neutral" });
      const val = el(svg, "text", { y: y + 15, class: "f-val" }, "");
      anim.push(e => { const w = (sx(v) - L) * e; rect.setAttribute("width", w); val.setAttribute("x", L + w + 6); val.textContent = fmt(v * e, 1) + " %"; });
    });
    svg.setAttribute("viewBox", `0 0 560 ${T + rows.length * H + 28}`);
    onView(svg, () => grow(anim, 1000));
  }

  // ---------- Figura 4: colaboración Colombia vs mundo ----------
  function fig4() {
    const svg = document.getElementById("fig-colab"), D = window.AEI;
    if (!svg || !D) return;
    const cats = [
      ["directive", t("Directiva", "Directive")], ["task iteration", t("Iteración", "Task iteration")],
      ["learning", t("Aprendizaje", "Learning")], ["feedback loop", t("Retroalim.", "Feedback loop")], ["validation", t("Validación", "Validation")],
    ];
    const L = 44, R = 548, T = 30, B = 300, max = 45;
    const sy = v => B - v / max * (B - T);
    [0, 15, 30, 45].forEach(v => {
      el(svg, "line", { x1: L, x2: R, y1: sy(v), y2: sy(v), class: v ? "f-grid" : "f-zero" });
      el(svg, "text", { x: L - 8, y: sy(v) + 4, class: "f-tick", "text-anchor": "end" }, v + " %");
    });
    const gw = (R - L) / cats.length, bw = 30, anim = [];
    cats.forEach(([k, lab], i) => {
      const cx = L + gw * i + gw / 2;
      [["COL", "f-bar-accent", -bw - 2], ["GLOBAL", "f-bar-neutral", 2]].forEach(([geo, cls, off]) => {
        const v = D.colaboracion[geo][k] || 0;
        const rect = el(svg, "rect", { x: cx + off, width: bw, y: B, height: 0, rx: 3, class: cls });
        el(rect, "title", {}, `${geo === "COL" ? "Colombia" : t("Mundo", "World")} · ${lab}: ${fmt(v, 1)} %`);
        const val = el(svg, "text", { x: cx + off + bw / 2, y: B - 4, class: "f-val-sm", "text-anchor": "middle" }, "");
        anim.push(e => { const h = (B - sy(v)) * e; rect.setAttribute("y", B - h); rect.setAttribute("height", h); val.setAttribute("y", B - h - 5); val.textContent = e > 0.5 ? fmt(v, 1) : ""; });
      });
      el(svg, "text", { x: cx, y: B + 18, class: "f-tick", "text-anchor": "middle" }, lab);
    });
    el(svg, "rect", { x: L + 4, y: 6, width: 12, height: 12, rx: 2, class: "f-bar-accent" });
    el(svg, "text", { x: L + 22, y: 16, class: "f-tick" }, "Colombia");
    el(svg, "rect", { x: L + 104, y: 6, width: 12, height: 12, rx: 2, class: "f-bar-neutral" });
    el(svg, "text", { x: L + 122, y: 16, class: "f-tick" }, t("Mundo", "World"));
    el(svg, "text", { x: R, y: 16, class: "f-note", "text-anchor": "end" }, t("% de conversaciones", "% of conversations"));
    onView(svg, () => grow(anim, 1000));
  }

  fig1(); fig2(); fig3(); fig4();
})();
