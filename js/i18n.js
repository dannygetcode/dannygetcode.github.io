/* Idioma de la página: se toma de <html lang>. t(es, en) devuelve el texto que toca. */
(function () {
  const lang = (document.documentElement.lang || "es").slice(0, 2);
  window.LANG = lang;
  window.t = (es, en) => (lang === "en" ? en : es);
  window.fmtNum = (n, d = 0) => n.toLocaleString(lang === "en" ? "en-US" : "es-CO", { minimumFractionDigits: d, maximumFractionDigits: d });
})();
