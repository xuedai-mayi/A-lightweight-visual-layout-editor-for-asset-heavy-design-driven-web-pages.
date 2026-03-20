import { promises as fs } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const LAYOUT_PATH = path.join(ROOT, "project", "layout.json");
const OUTPUT_DIR = path.join(ROOT, "output");
const OUTPUT_HTML = path.join(OUTPUT_DIR, "index.html");

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function escapeTextContent(value) {
  return escapeHtml(value).replace(/\n/g, "<br />");
}

function encodeAssetPath(assetPath) {
  return assetPath
    .replace(/\\/g, "/")
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
}

function renderElement(element) {
  const baseStyle = [
    `left:${element.x}px`,
    `top:${element.y}px`,
    `width:${element.width}px`,
    `height:${element.height}px`,
    `z-index:${element.zIndex}`,
    `opacity:${element.opacity}`,
    `transform:rotate(${element.rotation}deg)`,
    `border-radius:${element.borderRadius || 0}px`
  ].join(";");

  if (element.type === "text") {
    const textStyle = [
      `font-size:${element.fontSize}px`,
      `font-weight:${element.fontWeight}`,
      `color:${element.color}`,
      `text-align:${element.textAlign}`,
      `line-height:${element.lineHeight}`,
      `letter-spacing:${element.letterSpacing}px`
    ].join(";");

    return `
      <div class="layer layer-text" style="${baseStyle}">
        <div class="layer-text-inner" style="${textStyle}">${escapeTextContent(element.text)}</div>
      </div>
    `;
  }

  const assetUrl = `../assets/${encodeAssetPath(element.assetPath)}`;
  const mediaStyle = `object-fit:${element.objectFit || "contain"};border-radius:${element.borderRadius || 0}px;`;

  if (element.assetKind === "video") {
    return `
      <div class="layer" style="${baseStyle}">
        <video class="layer-media" src="${assetUrl}" style="${mediaStyle}" autoplay muted loop playsinline></video>
      </div>
    `;
  }

  return `
    <div class="layer" style="${baseStyle}">
      <img class="layer-media" src="${assetUrl}" style="${mediaStyle}" alt="${escapeHtml(element.name || "asset")}" />
    </div>
  `;
}

function buildHtml(layout) {
  const scene = layout.scene || {
    title: "Untitled Landing",
    width: 1440,
    height: 900,
    background: "#f6efe4"
  };
  const layers = Array.isArray(layout.elements)
    ? [...layout.elements]
        .sort((left, right) => (left.zIndex || 0) - (right.zIndex || 0))
        .map((element) => renderElement(element))
        .join("\n")
    : "";

  return `<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(scene.title || "Generated Page")}</title>
    <link rel="icon" href="data:," />
    <style>
      :root {
        color-scheme: light;
      }

      * {
        box-sizing: border-box;
      }

      html,
      body {
        margin: 0;
        min-height: 100%;
      }

      body {
        font-family: "Segoe UI Variable", "PingFang SC", "Microsoft YaHei", sans-serif;
        background: #17120d;
        color: #fff8ee;
      }

      .viewport {
        display: grid;
        min-height: 100vh;
        place-items: center;
        padding: 24px;
        background:
          radial-gradient(circle at top left, rgba(255, 214, 153, 0.22), transparent 28%),
          radial-gradient(circle at bottom right, rgba(255, 128, 92, 0.16), transparent 25%),
          linear-gradient(135deg, #251c16 0%, #120f0d 100%);
      }

      .stage-wrap {
        position: relative;
        width: 100%;
        display: grid;
        place-items: center;
      }

      .scene {
        position: relative;
        overflow: hidden;
        transform-origin: top left;
        background: ${scene.background || "#f6efe4"};
        box-shadow:
          0 32px 80px rgba(0, 0, 0, 0.45),
          inset 0 1px 0 rgba(255, 255, 255, 0.24);
      }

      .layer {
        position: absolute;
        transform-origin: center center;
      }

      .layer-media,
      .layer-text-inner {
        width: 100%;
        height: 100%;
        display: block;
      }

      .layer-media {
        user-select: none;
        -webkit-user-drag: none;
      }

      .layer-text-inner {
        white-space: pre-wrap;
      }
    </style>
  </head>
  <body>
    <main class="viewport">
      <section class="stage-wrap">
        <div
          id="scene"
          class="scene"
          style="width:${scene.width}px;height:${scene.height}px"
        >
${layers}
        </div>
      </section>
    </main>

    <script>
      (() => {
        const scene = document.getElementById("scene");
        const sceneWidth = ${scene.width};
        const sceneHeight = ${scene.height};

        function fitScene() {
          const scale = Math.min(
            (window.innerWidth - 48) / sceneWidth,
            (window.innerHeight - 48) / sceneHeight,
            1
          );
          scene.style.transform = "scale(" + scale + ")";
          scene.parentElement.style.width = sceneWidth * scale + "px";
          scene.parentElement.style.height = sceneHeight * scale + "px";
        }

        window.addEventListener("resize", fitScene);
        fitScene();
      })();
    </script>
  </body>
</html>`;
}

async function main() {
  const raw = await fs.readFile(LAYOUT_PATH, "utf8");
  const layout = JSON.parse(raw);
  await fs.mkdir(OUTPUT_DIR, { recursive: true });
  const html = buildHtml(layout);
  await fs.writeFile(OUTPUT_HTML, html, "utf8");
  console.log(`Generated page: ${OUTPUT_HTML}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
