/* Sprites en pixel art dibujados a mano. Cada letra es un color; "." es transparente. */
(function () {
  const W = 20;
  const pad = (rows, w) => rows.map(r => r.padEnd(w, "."));

  // Lula: yorkie de lado, mirando a la derecha. Cabeza dorada, manto azul acero, moño.
  const BODY = [
    "...........RR..G",
    "..........RRRRGG",
    ".........GGRRGGG",
    "........GGGGGGGG",
    "........GGGGGKGGG",
    "........GGGGGGGGGG",
    ".B.....GGGGGGGGGGKK",
    "BB....BBGGGGGGGPP",
    ".BBBBBBBBBBGGGG",
    ".BBBBBBBBBBBGG",
    ".bBBBBBBBBBBB",
    ".bbbbbbbbbbbbb",
  ];
  const LEGS = {
    runA: ["..G.G......G.G", "..G..G....G...G"],
    runB: ["...GG.....GG", "...G.G....G.G"],
    jump: [".GG.........GG", ".............."],
    stand: ["..G..G.....G..G", "..G..G.....G..G"],
  };
  const lula = legs => pad(BODY.concat(LEGS[legs]), W);

  // Variante: cola en otra posición (para mover la cola) y ojo cerrado (parpadeo).
  function wag(rows) {
    const r = rows.slice();
    r[6] = "B" + "." + r[6].slice(2);
    r[7] = ".B" + r[7].slice(2);
    return r;
  }
  function blink(rows) {
    const r = rows.slice();
    r[4] = r[4].replace("K", "G");
    return r;
  }

  const S = {
    LULA_RUN_A: lula("runA"),
    LULA_RUN_B: lula("runB"),
    LULA_JUMP: lula("jump"),
    LULA_STAND: lula("stand"),
    BUG: pad([
      "..K....K..",
      "...K..K...",
      "..EEEEEE..",
      ".EEWEEWEE.",
      "KEEKEEKEEK",
      ".EEEEEEEE.",
      "K.EEEEEE.K",
      ".K......K.",
    ], 10),
    BONE: pad([
      "WW.....WW",
      "WWWWWWWWW",
      "WWWWWWWWW",
      "WW.....WW",
    ], 9),
    SHOE: pad([
      "............",
      "............",
      "....KKK.....",
      "....KWWK....",
      "....KWWKK...",
      "...KCCCCKK..",
      "..KCCCCCCCK.",
      ".KCCCWCWCCCK",
      ".KCCCCCCCCCK",
      ".KKKKKKKKKKK",
      ".KWWWWWWWWWK",
      "..KKKKKKKKK.",
    ], 12),
    BOOK: pad([
      "............",
      "..KKKKKKKK..",
      ".KCCCCCCCWK.",
      ".KCWWWWCCWK.",
      ".KCCCCCCCWK.",
      ".KCWWWCCCWK.",
      ".KCCCCCCCWK.",
      ".KCCCCCCCWK.",
      ".KCCCCCCCWK.",
      ".KKKKKKKKWK.",
      "..KWWWWWWWK.",
      "..KKKKKKKK..",
    ], 12),
    PAD: pad([
      "............",
      "............",
      "............",
      "..KKKKKKKK..",
      ".KAAAAAAAAK.",
      "KAAWAAAACAAK",
      "KAWWWAACACAK",
      "KAAWAAAACAAK",
      "KAAAAAAAAAAK",
      ".KAAKKKKAAK.",
      "..KK....KK..",
      "............",
    ], 12),
  };

  function cssVar(name, fallback) {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  }

  function palette(overrides) {
    const base = {
      R: cssVar("--clay", "#D97757"),
      G: "#C9965B",
      B: "#56687A",
      b: "#7B8C9C",
      K: "#1F1E1C",
      W: "#FFFDF8",
      P: "#E58A8A",
      E: cssVar("--green", "#6F8650"),
      C: cssVar("--clay", "#D97757"),
      A: cssVar("--blue", "#5F8FC0"),
    };
    return Object.assign(base, overrides || {});
  }

  function draw(ctx, rows, x, y, px, pal, flip) {
    for (let j = 0; j < rows.length; j++) {
      const row = rows[j];
      for (let i = 0; i < row.length; i++) {
        const c = row[i];
        if (c === ".") continue;
        const col = pal[c];
        if (!col) continue;
        ctx.fillStyle = col;
        const xi = flip ? row.length - 1 - i : i;
        ctx.fillRect(Math.round(x + xi * px), Math.round(y + j * px), px, px);
      }
    }
  }

  window.Sprites = { S, draw, palette, wag, blink, cssVar, W };
})();
