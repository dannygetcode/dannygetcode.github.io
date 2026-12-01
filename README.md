# Web personal de Daniel Barragán

Sitio: https://dannygetcode.github.io (versión en inglés en `/en/`)

Página personal en dos paneles: a la izquierda, fotos en carrusel; a la derecha, el contenido en diapositivas. No hay desplazamiento vertical de página: se avanza con las flechas, el teclado, la rueda del ratón o deslizando con el dedo.

## Contenido

- Portada y cuatro proyectos: crédito hipotecario (con una calculadora Logit que usa los coeficientes de la monografía), motor de informes del CIUMB, vigilancia de PM10 en Sogamoso-Nobsa y el asistente MikhailAI.
- Tres diapositivas sobre IA en el trabajo: resultados de experimentos publicados, la posición de Colombia en el Anthropic Economic Index y un aviso sobre manejo de datos.
- Dos diapositivas personales con Lula y Maya en pixel art, y contacto.

## Datos del Anthropic Economic Index

`js/data-aei.js` sale del archivo `release_2025_09_15/data/output/aei_enriched_claude_ai_2025-08-04_to_2025-08-11.csv` del dataset [Anthropic/EconomicIndex](https://huggingface.co/datasets/Anthropic/EconomicIndex) (Claude.ai Free y Pro, 4 al 11 de agosto de 2025). La dispersión usa los 114 países con al menos 200 conversaciones y una regresión MCO de log(índice de uso) sobre log(PIB por persona en edad de trabajar): pendiente 0,69, r = 0,84.

## Fotos

Las fotos de `assets/img/` se redimensionaron y se guardaron sin metadatos EXIF.

## Estructura

```
index.html        contenido en español
en/index.html     contenido en inglés
css/styles.css    estilos
js/i18n.js        idioma de la página
js/sprites.js     sprites en pixel art de Lula y Maya
js/data-aei.js    datos del Anthropic Economic Index
js/ia.js          gráficas de la sección de IA
js/main.js        carrusel, fotos y widgets
assets/           favicon y fotos
```

Sin frameworks ni build. Para verlo en local:

```bash
python -m http.server 8000
```

y abrir <http://localhost:8000>.
