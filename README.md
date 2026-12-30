# DDL Schema Forge

Validador defensivo de sentencias SQL `CREATE TABLE` y visualizador interactivo de relaciones en formato SVG, diseñado con arquitectura modular sin dependencias externas.

## Características principales

- **Parser SQL defensivo:** Soporta comentarios (`--` y `/* */`), claves primarias en línea o a nivel de tabla, claves foráneas y tolerancia ante entradas vacías o malformadas.
- **Motor de diagnóstico:** Detecta tablas sin `PRIMARY KEY`, claves foráneas huérfanas, columnas o tablas duplicadas y posibles incompatibilidades de tipos entre relaciones.
- **Mapa de relaciones SVG:** Renderiza tarjetas de tablas en una cuadrícula simétrica con conectores curvos y etiquetas `PK` / `FK`.
- **Exportación técnica:** Genera documentación en Markdown (`schema-doc.md`) y reportes estructurados en JSON (`schema-report.json`) con sello interno de integridad SHA-256.
- **Persistencia local:** Guarda automáticamente el borrador activo en `localStorage` con manejo seguro de excepciones.

## Estructura del proyecto

- `index.html`: Estructura semántica de la aplicación.
- `src/styles.css`: Tema glassmorphism en paleta azul-gris y púrpura pastel.
- `src/core/parser.js`: Parser de sentencias `CREATE TABLE`.
- `src/core/validator.js`: Reglas de validación y diagnóstico de esquemas.
- `src/core/graph.js`: Cálculo de coordenadas y aristas para el diagrama.
- `src/core/presets.js`: Plantillas SQL integradas (Clínica, E-Commerce y Demo con errores).
- `src/core/exporter.js`: Exportadores Markdown y JSON.
- `src/core/integrity.js`: Módulo interno SHA-256 (FIPS 180-4) para metadatos de exportación.
- `src/core/storage.js`: Persistencia defensiva en `localStorage`.
- `src/ui/renderer.js`: Renderizador DOM y SVG.
- `src/app.js`: Controlador principal.
- `tests/`: Pruebas unitarias y de casos borde.

## Uso y pruebas

1. Abre `index.html` con un servidor local (por ejemplo, Live Server en VS Code) para cargar los módulos ES.
2. Ejecuta las pruebas en Node.js:

```bash
node tests/run-tests.js
node tests/edge-cases.js
```

## Licencia

Distribuido bajo la licencia MIT. Consulta el archivo `LICENSE` para más información.
