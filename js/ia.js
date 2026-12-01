/* Gráficas de la sección de IA, en SVG hecho a mano.
   Figura de experimentos: cifras de los artículos citados en la diapositiva.
   Dispersión por país: window.AEI (Anthropic Economic Index, ver README). */
(function () {
  const t = window.t, fmt = window.fmtNum, NS = "http://www.w3.org/2000/svg";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function el(parent, tag, attrs, text) {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    parent.appendChild(n);
    return n;
  }
  function grow(items, dur) {
    if (reduced) { items.forEach(f => f(1)); return; }
    const t0 = performance.now();
    (function step(now) {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      items.forEach(f => f(e));
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }
  const sign = v => (v > 0 ? "+" : v < 0 ? "−" : "");
  const pct = v => sign(v) + fmt(Math.abs(v), Number.isInteger(v) ? 0 : 1);

  // ---------- Experimentos ----------
  function figExp() {
    const svg = document.getElementById("fig-exp");
    if (!svg) return;
    svg.innerHTML = "";
    const A = [
      { s: "Peng et al. 2023", d: t("programadores con GitHub Copilot", "developers with GitHub Copilot"), v: -55.8 },
      { s: t("Noy y Zhang 2023", "Noy & Zhang 2023"), d: t("escritura profesional con ChatGPT", "professional writing with ChatGPT"), v: -40 },
      { s: "Dell'Acqua et al. 2023", d: t("consultores de BCG con GPT-4", "BCG consultants with GPT-4"), v: -25.1 },
      { s: "Becker et al. 2025 (METR)", d: t("expertos en sus propios repositorios", "experts in their own repositories"), v: 19, bad: true },
    ];
    const B = [
      { s: "Brynjolfsson et al. 2025", d: t("soporte, agentes novatos", "support, novice agents"), v: 34 },
      { s: "Brynjolfsson et al. 2025", d: t("soporte, todos los agentes", "support, all agents"), v: 14 },
      { s: t("Noy y Zhang 2023", "Noy & Zhang 2023"), d: t("calidad del texto", "writing quality"), v: 18 },
      { s: "Dell'Acqua et al. 2023", d: t("tareas completadas", "tasks completed"), v: 12.2 },
      { s: "Dell'Acqua et al. 2023", d: t("aciertos fuera de la frontera", "accuracy outside the frontier"), v: -19, bad: true, pp: true },
    ];
    const X0 = 330, X1 = 740, MIN = -60, MAX = 40, ROW = 31;
    const sx = v => X0 + (v - MIN) / (MAX - MIN) * (X1 - X0);
    const zero = sx(0), anim = [];

    function panel(rows, y0, title, note) {
      el(svg, "text", { x: 0, y: y0, class: "f-title" }, title);
      el(svg, "text", { x: X1, y: y0, class: "f-note", "text-anchor": "end" }, note);
      const top = y0 + 12, bottom = top + rows.length * ROW;
      [-60, -40, -20, 0, 20, 40].forEach(v => {
        el(svg, "line", { x1: sx(v), x2: sx(v), y1: top, y2: bottom, class: v ? "f-grid" : "f-zero" });
        el(svg, "text", { x: sx(v), y: bottom + 14, class: "f-tick", "text-anchor": "middle" }, sign(v) + Math.abs(v) + (v ? " %" : ""));
      });
      rows.forEach((r, i) => {
        const y = top + i * ROW + 6;
        el(svg, "text", { x: 0, y: y + 9, class: "f-label" }, r.s);
        el(svg, "text", { x: 0, y: y + 22, class: "f-sub" }, r.d);
        const rect = el(svg, "rect", { x: zero, y, height: 19, width: 0, rx: 3, class: r.bad ? "f-bar-bad" : "f-bar-good" });
        const lab = el(svg, "text", { y: y + 14, class: "f-val", "text-anchor": r.v < 0 ? "end" : "start" }, "");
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
    let y = panel(A, 12, t("Cambio en el tiempo de la tarea", "Change in task time"), t("← más rápido · más lento →", "← faster · slower →"));
    y = panel(B, y + 10, t("Cambio en productividad, calidad o aciertos", "Change in output, quality or accuracy"), t("← peor · mejor →", "← worse · better →"));
    svg.setAttribute("viewBox", `0 0 760 ${y - 8}`);
    grow(anim, 1000);
  }

  // ---------- Dispersión por país ----------
  const LABELS = { COL: "Colombia", USA: t("EE. UU.", "US"), ISR: "Israel", IND: "India", MEX: t("México", "Mexico"), DEU: t("Alemania", "Germany"), NGA: "Nigeria" };
  const LATAM = new Set(["COL", "MEX", "BRA", "ARG", "CHL", "PER", "ECU", "VEN", "URY", "CRI", "BOL", "PRY", "PAN", "GTM", "DOM", "SLV", "HND", "NIC"]);

  function figPaises() {
    const svg = document.getElementById("fig-paises"), D = window.AEI;
    if (!svg || !D) return;
    svg.innerHTML = "";
    const L = 52, R = 548, T = 10, B = 282;
    const xs = D.paises.map(p => Math.log10(p[2])), ys = D.paises.map(p => Math.log10(p[3]));
    const xmin = Math.floor(Math.min(...xs) * 2) / 2, xmax = Math.ceil(Math.max(...xs) * 2) / 2;
    const ymin = Math.floor(Math.min(...ys)), ymax = Math.ceil(Math.max(...ys));
    const sx = v => L + (Math.log10(v) - xmin) / (xmax - xmin) * (R - L);
    const sy = v => B - (Math.log10(v) - ymin) / (ymax - ymin) * (B - T);

    for (let e = Math.ceil(xmin); e <= Math.floor(xmax); e++) {
      const v = Math.pow(10, e);
      el(svg, "line", { x1: sx(v), x2: sx(v), y1: T, y2: B, class: "f-grid" });
      el(svg, "text", { x: sx(v), y: B + 15, class: "f-tick", "text-anchor": "middle" }, fmt(v / 1000) + t(" mil", "k"));
    }
    for (let e = ymin; e <= ymax; e++) {
      const v = Math.pow(10, e);
      el(svg, "line", { x1: L, x2: R, y1: sy(v), y2: sy(v), class: e === 0 ? "f-zero" : "f-grid" });
      el(svg, "text", { x: L - 8, y: sy(v) + 4, class: "f-tick", "text-anchor": "end" }, fmt(v, e < 0 ? -e : 0));
    }
    el(svg, "text", { x: (L + R) / 2, y: B + 34, class: "f-axis", "text-anchor": "middle" }, t("PIB por persona en edad de trabajar (USD)", "GDP per working-age person (USD)"));
    el(svg, "text", { x: -((T + B) / 2), y: 12, class: "f-axis", "text-anchor": "middle", transform: "rotate(-90)" }, t("Índice de uso por persona", "Usage per capita index"));

    const { a, b, r, n } = D.tendencia;
    const g0 = Math.pow(10, xmin), g1 = Math.pow(10, xmax), fy = g => Math.exp(a + b * Math.log(g));
    const line = el(svg, "line", { x1: sx(g0), y1: sy(fy(g0)), x2: sx(g0), y2: sy(fy(g0)), class: "f-trend" });
    el(svg, "text", { x: R - 4, y: B - 8, class: "f-note", "text-anchor": "end" }, `${t("pendiente", "slope")} ${fmt(b, 2)} · r = ${fmt(r, 2)} · n = ${n}`);

    const dots = [];
    D.paises.slice().sort((p, q) => (p[0] === "COL") - (q[0] === "COL")).forEach(p => {
      const [iso, name, gdp, aui] = p, isCol = iso === "COL", isLat = LATAM.has(iso);
      const c = el(svg, "circle", { cx: sx(gdp), cy: sy(aui), r: 0, class: isCol ? "f-dot-col" : isLat ? "f-dot-lat" : "f-dot" });
      el(c, "title", {}, `${LABELS[iso] || name}: ${t("índice", "index")} ${fmt(aui, 2)} · ${t("PIB", "GDP")} ${fmt(gdp)} USD`);
      dots.push({ c, r: isCol ? 7 : isLat ? 4.5 : 3.5 });
      if (LABELS[iso]) el(svg, "text", { x: sx(gdp) + (isCol ? -10 : 6), y: sy(aui) + (isCol ? -10 : 3), class: isCol ? "f-lab-col" : "f-lab", "text-anchor": isCol ? "end" : "start" }, LABELS[iso]);
    });
    [["Colombia", "f-dot-col"], [t("Latinoamérica", "Latin America"), "f-dot-lat"], [t("Otros países", "Other countries"), "f-dot"]].forEach(([txt, cls], i) => {
      el(svg, "circle", { cx: L + 12, cy: T + 12 + i * 16, r: 4.5, class: cls });
      el(svg, "text", { x: L + 22, y: T + 16 + i * 16, class: "f-tick" }, txt);
    });
    grow([
      e => { const g = g0 * Math.pow(g1 / g0, e); line.setAttribute("x2", sx(g)); line.setAttribute("y2", sy(fy(g))); },
      ...dots.map((d, i) => e => d.c.setAttribute("r", Math.max(0, Math.min(1, e * 1.6 - (i / dots.length) * 0.6)) * d.r)),
    ], 1400);

    const C = D.colombia, set = (id, v) => { const x = document.getElementById(id); if (x) x.textContent = v; };
    set("col-aui", fmt(C.aui, 2)); set("col-pred", fmt(C.predicho, 2)); set("col-ratio", fmt(C.razon, 2));
  }

  window.IA = { figExp, figPaises };
})();
