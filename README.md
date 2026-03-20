# Layout Forge

A local-first visual layout editor for asset-heavy, design-driven web pages.

Layout Forge helps front-end developers build composition-heavy pages without hand-tuning every `top`, `left`, `width`, and `z-index` value in code. Drop files into a local `assets/` folder, arrange them on a freeform canvas, export structured layout metadata, and generate a final static HTML page.

> Status: early-stage project focused on single-screen, absolute-position layouts.

## Preview

![Editor Preview](./docs/editor-preview.png)

![Generated Output Preview](./docs/output-preview.png)

## Why

For many landing pages, hero sections, campaign pages, and poster-style web experiences, the hard part is not component architecture. The hard part is visual placement.

Traditional workflows often involve repeated tweaks to absolute positioning values, slow preview loops, and a lot of manual trial and error. Layout Forge turns that into a more direct workflow:

1. Arrange assets visually in the editor.
2. Export the layout as JSON.
3. Generate the final static page from that layout.

It is not a full no-code website builder, CMS, or design platform. It is a focused tool for asset-first page composition.

## Highlights

- Local-first workflow driven by files in `assets/`
- Visual canvas editing for image, video, and text layers
- Precise property controls for position, size, rotation, opacity, corner radius, and layer order
- Structured export to `project/layout.json`
- Static page generation to `output/index.html`
- No third-party runtime dependencies in the current version

## Supported Assets

Images:

- `png`
- `jpg`
- `jpeg`
- `webp`
- `gif`
- `svg`
- `avif`

Videos:

- `mp4`
- `webm`
- `mov`
- `m4v`

Subdirectories are supported, for example:

```text
assets/hero/title.png
assets/hero/video.mp4
```

## Quick Start

### Requirements

- Node.js 20+

### Run the Editor

The current version uses only the Node.js standard library, so there is no install step.

```bash
npm run dev
```

Open:

```text
http://localhost:4321
```

### Generate the Final Page

```bash
npm run build
```

Output:

```text
output/index.html
```

### Reset the Project State

Start from a blank layout:

```bash
npm run reset:blank
```

Restore the bundled demo layout:

```bash
npm run reset:demo
```

## Workflow

1. Put page assets into `assets/`.
2. Start the editor with `npm run dev`.
3. Add assets to the canvas or create text layers.
4. Fine-tune layout properties in the inspector and layer panel.
5. Export the layout to `project/layout.json`.
6. Run `npm run build` to generate the final static page.

## Editor Capabilities

- Scan the local `assets/` directory and build an asset library automatically
- Add assets to the canvas with one click
- Drag elements directly on the canvas
- Resize selected elements from the canvas
- Edit scene settings such as title, width, height, and background
- Edit element properties such as `x`, `y`, `width`, `height`, `rotation`, `opacity`, `borderRadius`, and `zIndex`
- Create text layers and adjust text content, font size, font weight, color, alignment, line height, and letter spacing
- Reorder layers from the layer panel or by direct `zIndex` editing
- Export the current layout to `project/layout.json` and download a backup copy as `layout.export.json`

## Keyboard Shortcuts

- `Delete` / `Backspace`: remove the selected element
- Arrow keys: move the selected element by 1px
- `Shift` + arrow keys: move by 10px
- `Ctrl` + `S` / `Cmd` + `S`: export the current layout

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local editor server |
| `npm run start` | Alias for `npm run dev` |
| `npm run build` | Generate the final static page from `project/layout.json` |
| `npm run generate` | Alias for `npm run build` |
| `npm run check` | Run syntax checks for the core project files |
| `npm run reset:blank` | Replace the current layout with the blank template |
| `npm run reset:demo` | Replace the current layout with the bundled demo template |

## Output Model

- `project/layout.json` is the source of truth for the current composition
- `npm run build` generates a single `output/index.html` file from that layout
- Generated HTML references files from `../assets/`, so `assets/` must be kept alongside the output when sharing or deploying the result

## Project Structure

```text
assets/                 Local assets used by the editor and generated page
docs/                   README preview images
output/                 Generated output
project/                Layout JSON files
public/                 Front-end editor files
scripts/                Build and reset scripts
.github/workflows/      CI workflow
server.mjs              Local development server
```

## Current Scope

Layout Forge is currently best suited for:

- Landing pages
- Hero sections
- Campaign pages
- Microsites with fixed compositions
- Poster-style, visual-first web screens

It is currently not intended to be:

- A responsive page builder
- A full design tool replacement
- A component-based site generator
- A CMS or no-code platform

## Roadmap

- Layer groups and folders
- Guides and snapping
- Multi-artboard support
- React or Vue export targets
- Animation timeline support
- Text style presets

## License

[MIT](./LICENSE)
