# Web personal de Daniel Barragán

Sitio: https://dannygetcode.github.io

Página personal con cuatro proyectos contados como casos de estudio (problema, datos, método, resultado y lo que aprendí), un minijuego en el que Lula, mi yorkie, sale a trotar, y una mascota que comenta cada sección.

## Qué tiene

- **Minijuego** en canvas: corredor infinito con salto variable, bugs y nubes de PM10 como obstáculos, huesos que suman metros y récord guardado en el navegador.
- **Calculadora Logit** con los coeficientes reales de la monografía sobre crédito hipotecario (DANE, ECV 2019 y 2024).
- **Animaciones por caso**: el recorrido de una solicitud en el motor de informes del CIUMB, el promedio móvil de 24 h de PM10 frente a la norma y una conversación del asistente RAG que dice «no sé».
- Modo claro y oscuro según el sistema, y respeto por `prefers-reduced-motion`.

## Estructura

```
index.html        contenido
css/styles.css    estilos
js/sprites.js     sprites en pixel art (Lula, Maya, bugs, iconos)
js/game.js        minijuego
js/main.js        widgets, apariciones y mascota
assets/           favicon
```

Sin frameworks ni build. Para verlo en local:

```bash
python -m http.server 8000
```

y abrir <http://localhost:8000>.
