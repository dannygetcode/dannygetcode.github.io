/* Minijuego: Lula sale a trotar. Corredor infinito en canvas, sin librerías. */
(function () {
  const { S, draw, palette, wag, blink, cssVar } = window.Sprites;
  const canvas = document.getElementById("game");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const bestEl = document.getElementById("game-best");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const PX = 3;                       // tamaño de pixel de los sprites
  const LULA_W = 20 * PX, LULA_H = 14 * PX;
  const GRAVITY = 2600, JUMP_V = -820;
  let W = 600, H = 230, GROUND = H - 34, dpr = 1;

  let colors = {}, pal = palette();
  function readColors() {
    colors = {
      ink: cssVar("--ink", "#1F1E1C"), ink3: cssVar("--ink-3", "#8C8677"),
      line: cssVar("--line", "#DCD4C3"), bg2: cssVar("--bg-2", "#ECE7DA"),
      card: cssVar("--card", "#FFFDF8"), clay: cssVar("--clay", "#D97757"),
      green: cssVar("--green", "#6F8650"),
    };
    pal = palette();
    pal.W = colors.card === "#FFFDF8" ? "#FFFFFF" : "#F1EEE7";
  }
  readColors();
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", readColors);

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = canvas.getBoundingClientRect();
    W = Math.max(280, r.width); H = r.height || 230; GROUND = H - 34;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    if (state !== "run") { if (lula) lula.y = GROUND - LULA_H; render(0); }
  }

  // ---- Estado ----
  let state = "idle";                 // idle | run | over
  let lula, obstacles, bones, floaters, speed, dist, nextSpawn, t, overAt, milestoneIdx, toast;
  let best = +localStorage.getItem("lula-best") || 0;
  let holding = false, visible = true;
  const T = window.t || ((es) => es);
  const RECORD = T("récord", "best");
  // Quién corre adelante. La otra la sigue y repite sus saltos con retraso.
  const DOGS = {
    lula: { name: "Lula", pal: () => palette() },
    maya: { name: "Maya", pal: () => palette({ R: "#E58AB0", G: "#B98A55", B: "#3F4A57", b: "#64717F" }) },
  };
  let leaderKey = localStorage.getItem("lula-leader") === "maya" ? "maya" : "lula";
  const followerKey = () => (leaderKey === "lula" ? "maya" : "lula");
  const LEAD_X = 78, FOLLOW_X = 22, GAP = LEAD_X - FOLLOW_X;
  let history = [], runTime = 0;
  const MILESTONES = () => [
    [100, T("Calentando motores…", "Warming up…")],
    [500, T("Medio kilómetro.", "Half a kilometer.")],
    [1000, T(`1 km. ${DOGS[leaderKey].name} ni jadea.`, `1 km. ${DOGS[leaderKey].name} isn't even panting.`)],
    [2000, T("2 km. Esto ya es un trote serio.", "2 km. Now this is a real run.")],
    [5000, T("¡5K! Récord de la casa.", "5K! House record.")],
  ];
  bestEl.textContent = `${RECORD} ${best} m`;

  function reset() {
    lula = { x: LEAD_X, y: GROUND - LULA_H, vy: 0, onGround: true };
    obstacles = []; bones = []; floaters = []; history = []; runTime = 0;
    speed = 330; dist = 0; nextSpawn = 520; t = 0; milestoneIdx = 0; toast = null;
  }
  reset();

  // Selector de perra
  document.querySelectorAll("[data-dog]").forEach(btn => {
    btn.classList.toggle("on", btn.dataset.dog === leaderKey);
    btn.addEventListener("click", () => {
      leaderKey = btn.dataset.dog;
      localStorage.setItem("lula-leader", leaderKey);
      document.querySelectorAll("[data-dog]").forEach(b => b.classList.toggle("on", b === btn));
      if (state !== "run") render(0);
      canvas.focus({ preventScroll: true });
    });
  });

  // Altura de la que sigue: la de la líder hace GAP/speed segundos.
  function followerY() {
    const target = runTime - GAP / speed;
    for (let i = history.length - 1; i >= 0; i--) if (history[i][0] <= target) return history[i];
    return [0, GROUND - LULA_H, true];
  }

  // ---- Entradas ----
  function press() {
    if (state === "idle") { state = "run"; document.dispatchEvent(new CustomEvent("lula:start")); }
    else if (state === "over") {
      if (performance.now() - overAt < 450) return;
      reset(); state = "run"; document.dispatchEvent(new CustomEvent("lula:start"));
    }
    holding = true;
    if (lula.onGround) { lula.vy = JUMP_V; lula.onGround = false; }
  }
  function release() {
    holding = false;
    if (lula.vy < -300) lula.vy *= 0.55;   // salto corto si sueltas pronto
  }
  function gameInView() {
    const r = canvas.getBoundingClientRect();
    const vis = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
    return vis > r.height * 0.6;
  }
  const isJumpKey = e => e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW";
  window.addEventListener("keydown", e => {
    if (!isJumpKey(e) || e.repeat) { if (isJumpKey(e) && (gameInView() || document.activeElement === canvas)) e.preventDefault(); return; }
    const tag = (document.activeElement && document.activeElement.tagName) || "";
    if (["INPUT", "SELECT", "TEXTAREA", "BUTTON", "A"].includes(tag)) return;
    if (document.activeElement === canvas || gameInView()) { e.preventDefault(); press(); }
  });
  window.addEventListener("keyup", e => { if (isJumpKey(e)) release(); });
  canvas.addEventListener("pointerdown", e => { e.preventDefault(); canvas.focus({ preventScroll: true }); press(); });
  window.addEventListener("pointerup", release);

  // ---- Generación ----
  function spawn() {
    const roll = Math.random();
    const x = W + 20;
    if (roll < 0.5) {
      obstacles.push({ type: "bug", x, w: 10 * PX, h: 8 * PX });
      if (speed > 480 && Math.random() < 0.35) obstacles.push({ type: "bug", x: x + 10 * PX + 4, w: 10 * PX, h: 8 * PX });
    } else {
      const w = 44 + Math.random() * 24;
      obstacles.push({ type: "cloud", x, w, h: 30 + Math.random() * 8, seed: Math.random() * 10 });
    }
    if (Math.random() < 0.45) bones.push({ x: x + 140 + Math.random() * 120, y: GROUND - 92 - Math.random() * 30, got: false });
    nextSpawn = speed * (0.85 + Math.random() * 0.9) + 120;
  }

  const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  // ---- Bucle ----
  let last = 0;
  function frame(now) {
    const dt = Math.min(0.033, (now - last) / 1000 || 0);
    last = now;
    if (state === "run" && visible) update(dt);
    if (visible) render(dt);
    requestAnimationFrame(frame);
  }

  function update(dt) {
    t += dt; runTime += dt;
    speed = Math.min(780, speed + 9 * dt);
    const dx = speed * dt;
    dist += dx / 40;

    // física
    lula.vy += GRAVITY * dt * (holding && lula.vy < 0 ? 0.62 : 1);
    lula.y += lula.vy * dt;
    if (lula.y >= GROUND - LULA_H) { lula.y = GROUND - LULA_H; lula.vy = 0; lula.onGround = true; }
    history.push([runTime, lula.y, lula.onGround]);
    if (history.length > 240) history.shift();

    nextSpawn -= dx;
    if (nextSpawn <= 0) spawn();
    obstacles.forEach(o => (o.x -= dx));
    bones.forEach(b => (b.x -= dx));
    obstacles = obstacles.filter(o => o.x + o.w > -10);
    bones = bones.filter(b => b.x > -40 && !b.got);
    floaters.forEach(f => { f.y -= 30 * dt; f.life -= dt; });
    floaters = floaters.filter(f => f.life > 0);

    const box = { x: lula.x + 8, y: lula.y + 8, w: LULA_W - 16, h: LULA_H - 10 };
    for (const o of obstacles) {
      const ob = { x: o.x + 4, y: GROUND - o.h + 4, w: o.w - 8, h: o.h - 4 };
      if (hit(box, ob)) return crash(o);
    }
    for (const b of bones) {
      if (hit(box, { x: b.x, y: b.y, w: 27, h: 12 })) {
        b.got = true; dist += 25;
        floaters.push({ x: b.x, y: b.y, life: 0.9, text: "+25 m" });
      }
    }
    const m = MILESTONES()[milestoneIdx];
    if (m && dist >= m[0]) { toast = { text: m[1], life: 2.2 }; milestoneIdx++; }
    if (toast) { toast.life -= dt; if (toast.life <= 0) toast = null; }
  }

  function crash(o) {
    state = "over"; overAt = performance.now();
    const meters = Math.floor(dist);
    if (meters > best) { best = meters; localStorage.setItem("lula-best", best); bestEl.textContent = `${RECORD} ${best} m`; }
    lastCause = o.type === "bug" ? T("un bug", "a bug") : T("una nube de PM10", "a PM10 cloud");
    document.dispatchEvent(new CustomEvent("lula:crash", { detail: { meters, cause: lastCause, best, dog: DOGS[leaderKey].name } }));
  }
  let lastCause = "";

  // ---- Dibujo ----
  let scroll = 0;
  function render(dt) {
    if (state === "run") scroll += speed * dt;
    else if (state === "idle" && !reduced) scroll += 18 * dt;
    ctx.clearRect(0, 0, W, H);

    // cerros de Boyacá (parallax)
    hills(0.12, GROUND - 64, 34, colors.bg2, 0.004);
    hills(0.3, GROUND - 30, 22, colors.line, 0.007);

    // nubes de fondo
    ctx.fillStyle = colors.bg2;
    for (let i = 0; i < 4; i++) {
      const cx = ((i * 230 - scroll * 0.08) % (W + 200) + W + 200) % (W + 200) - 100;
      const cy = 30 + (i % 2) * 26;
      roundRect(cx, cy, 64, 14, 7); roundRect(cx + 16, cy - 8, 34, 14, 7);
    }

    // suelo
    ctx.fillStyle = colors.ink;
    ctx.fillRect(0, GROUND, W, 2);
    ctx.fillStyle = colors.ink3;
    for (let i = 0; i < W / 28 + 2; i++) {
      const x = ((i * 28 - scroll) % (W + 56) + W + 56) % (W + 56) - 28;
      ctx.fillRect(x, GROUND + 8 + (i % 3) * 6, 6 + (i % 2) * 6, 2);
    }

    // huesos
    bones.forEach(b => draw(ctx, S.BONE, b.x, b.y + Math.sin((b.x + scroll) / 30) * 3, 3, { W: colors.clay }));

    // obstáculos
    obstacles.forEach(o => {
      if (o.type === "bug") {
        const wiggle = state === "run" ? Math.round(Math.sin(scroll / 9 + o.x) ) : 0;
        draw(ctx, S.BUG, o.x, GROUND - o.h + wiggle, PX, pal);
      } else cloud(o);
    });

    // Lula y Maya: primero la que sigue (atrás), luego la que guía
    const now = performance.now();
    function dogRows(onGround, phase) {
      if (state === "idle") {
        let r = S.LULA_STAND;
        if (!reduced && Math.floor((now + phase) / 260) % 2) r = wag(r);
        if (Math.floor((now + phase * 3) / 120) % 30 === 0) r = blink(r);
        return r;
      }
      if (state === "over") return blink(S.LULA_STAND);
      if (!onGround) return S.LULA_JUMP;
      return Math.floor((scroll + phase) / 40) % 2 ? S.LULA_RUN_A : S.LULA_RUN_B;
    }
    const f = state === "run" ? followerY() : [0, GROUND - LULA_H, true];
    const fb = state === "run" && f[2] ? (Math.floor((scroll + 20) / 40) % 2) * -2 : 0;
    draw(ctx, dogRows(f[2], 20), FOLLOW_X, f[1] + fb, PX, DOGS[followerKey()].pal());
    const bounce = state === "run" && lula.onGround ? (Math.floor(scroll / 40) % 2) * -2 : 0;
    draw(ctx, dogRows(lula.onGround, 0), lula.x, lula.y + bounce, PX, DOGS[leaderKey].pal());

    // polvo al correr
    if (state === "run" && lula.onGround) {
      ctx.fillStyle = colors.ink3;
      const p = (scroll / 6) % 12;
      ctx.fillRect(FOLLOW_X - 4 - p, GROUND - 4, 3, 3);
      ctx.fillRect(FOLLOW_X - 12 - p * 1.5, GROUND - 8, 2, 2);
    }

    // textos flotantes
    ctx.font = "600 12px JetBrains Mono, monospace";
    floaters.forEach(f => { ctx.globalAlpha = Math.max(0, f.life); ctx.fillStyle = colors.clay; ctx.fillText(f.text, f.x, f.y); });
    ctx.globalAlpha = 1;

    // HUD
    ctx.textAlign = "right";
    ctx.fillStyle = colors.ink;
    ctx.font = "600 14px JetBrains Mono, monospace";
    ctx.fillText(String(Math.floor(dist)).padStart(5, "0") + " m", W - 16, 26);
    ctx.textAlign = "left";
    if (toast) {
      ctx.globalAlpha = Math.min(1, toast.life * 2);
      ctx.fillStyle = colors.clay;
      ctx.fillText(toast.text, 16, 26);
      ctx.globalAlpha = 1;
    }

    const narrow = W < 460;
    const nm = DOGS[leaderKey].name, m = Math.floor(dist);
    if (state === "idle") centerText(
      narrow ? T("Toca para salir a trotar", "Tap to go for a run") : T("Pulsa espacio o toca para salir a trotar", "Press space or tap to go for a run"),
      narrow ? T("salta bugs y nubes de PM10", "jump bugs and PM10 clouds") : T("Salta bugs y nubes de PM10 · recoge huesos", "Jump bugs and PM10 clouds · grab bones"));
    if (state === "over") centerText(
      narrow ? T(`Tropezó con ${lastCause} · ${m} m`, `Tripped on ${lastCause} · ${m} m`) : T(`${nm} tropezó con ${lastCause} · ${m} m`, `${nm} tripped on ${lastCause} · ${m} m`),
      narrow ? T("toca para volver a salir", "tap to run again") : T("Espacio o toque para volver a salir", "Space or tap to run again"));
  }

  function centerText(a, b) {
    const fs = W < 460 ? 15 : 17;
    ctx.font = `500 ${fs}px Fraunces, Georgia, serif`;
    const w = Math.min(W - 16, Math.max(ctx.measureText(a).width, W < 460 ? 200 : 280) + 36);
    ctx.fillStyle = colors.card;
    ctx.globalAlpha = 0.92;
    roundRect(W / 2 - w / 2, H * 0.36 - 26, w, 58, 12);
    ctx.globalAlpha = 1;
    ctx.textAlign = "center";
    ctx.fillStyle = colors.ink;
    ctx.fillText(a, W / 2, H * 0.36);
    ctx.fillStyle = colors.ink3;
    ctx.font = "12px JetBrains Mono, monospace";
    ctx.fillText(b, W / 2, H * 0.36 + 22);
    ctx.textAlign = "left";
  }

  function hills(par, base, amp, color, freq) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, GROUND);
    for (let x = 0; x <= W; x += 8) {
      const u = (x + scroll * par) * freq;
      const y = base - (Math.sin(u) * 0.6 + Math.sin(u * 2.3 + 1) * 0.3 + 0.9) * amp * 0.6;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, GROUND);
    ctx.closePath();
    ctx.fill();
  }

  function cloud(o) {
    const top = GROUND - o.h;
    ctx.fillStyle = colors.ink3;
    ctx.globalAlpha = 0.85;
    const r = o.h / 2.4;
    circle(o.x + r, GROUND - r, r);
    circle(o.x + o.w / 2, top + r * 0.9, r * 1.05);
    circle(o.x + o.w - r, GROUND - r * 1.1, r * 1.1);
    ctx.fillRect(o.x + r * 0.6, GROUND - r, o.w - r * 1.2, r);
    ctx.globalAlpha = 1;
    ctx.fillStyle = colors.card;
    ctx.font = "600 9px JetBrains Mono, monospace";
    ctx.textAlign = "center";
    ctx.fillText("PM10", o.x + o.w / 2, GROUND - o.h * 0.38);
    ctx.textAlign = "left";
  }
  function circle(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
  function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); ctx.fill(); }

  // pausa cuando no se ve
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { threshold: 0 }).observe(canvas);
  document.addEventListener("visibilitychange", () => { if (document.hidden && state === "run") holding = false; });

  window.addEventListener("resize", resize);
  resize();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => render(0));
  requestAnimationFrame(t0 => { last = t0; requestAnimationFrame(frame); });
})();
