# Web personal de Daniel Barragán

Sitio: https://dannygetcode.github.io

Página personal con cuatro proyectos contados como casos de estudio (problema, datos, método, resultado y lo que aprendí), un minijuego en el que Lula y Maya, mis yorkies, salen a trotar, una sección con evidencia sobre IA y productividad, y una mascota que comenta cada sección.

## Qué tiene

- **Minijuego** en canvas: corredor infinito con salto variable, bugs y nubes de PM10 como obstáculos, huesos que suman metros y récord guardado en el navegador.
- **Calculadora Logit** con los coeficientes reales de la monografía sobre crédito hipotecario (DANE, ECV 2019 y 2024).
- **Animaciones por caso**: el recorrido de una solicitud en el motor de informes del CIUMB, el promedio móvil de 24 h de PM10 frente a la norma y una conversación del asistente RAG que dice «no sé».
- **Sección «IA en el trabajo»**: gráficas hechas a mano en SVG con cifras de experimentos publicados (Brynjolfsson et al., Noy y Zhang, Dell'Acqua et al., Peng et al., METR) y del Anthropic Economic Index. Las referencias completas están en la página.
- **Versión en inglés** en `/en/`.
- Modo claro y oscuro según el sistema, y respeto por `prefers-reduced-motion`.

## Datos del Anthropic Economic Index

`js/data-aei.js` sale del archivo `release_2025_09_15/data/output/aei_enriched_claude_ai_2025-08-04_to_2025-08-11.csv` del dataset [Anthropic/EconomicIndex](https://huggingface.co/datasets/Anthropic/EconomicIndex) (Claude.ai Free y Pro, 4 al 11 de agosto de 2025). Para la dispersión se usan los países con al menos 200 conversaciones (114) y una regresión MCO de log(índice de uso) sobre log(PIB por persona en edad de trabajar): pendiente 0,69, r = 0,84.

## Estructura

```
index.html        contenido
css/styles.css    estilos
en/index.html     versión en inglés
js/i18n.js        idioma de la página
js/sprites.js     sprites en pixel art (Lula, Maya, bugs, iconos)
js/game.js        minijuego
js/data-aei.js    datos del Anthropic Economic Index
js/ia.js          gráficas de la sección de IA
js/main.js        widgets, apariciones y mascota
assets/           favicon
```

Sin frameworks ni build. Para verlo en local:

```bash
python -m http.server 8000
```

y abrir <http://localhost:8000>.
