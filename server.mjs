import { createServer } from "node:http";
import { promises as fs } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const PUBLIC_DIR = path.join(ROOT, "public");
const ASSETS_DIR = path.join(ROOT, "assets");
const PROJECT_DIR = path.join(ROOT, "project");
const OUTPUT_DIR = path.join(ROOT, "output");
const LAYOUT_PATH = path.join(PROJECT_DIR, "layout.json");
const PORT = Number(process.env.PORT || 4321);

const MIME_TYPES = new Map([
  [".html", "text/html; charset=utf-8"],
  [".css", "text/css; charset=utf-8"],
  [".js", "application/javascript; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".png", "image/png"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".gif", "image/gif"],
  [".webp", "image/webp"],
  [".svg", "image/svg+xml"],
  [".ico", "image/x-icon"],
  [".avif", "image/avif"],
  [".mp4", "video/mp4"],
  [".webm", "video/webm"],
  [".mov", "video/quicktime"],
  [".m4v", "video/x-m4v"],
  [".txt", "text/plain; charset=utf-8"]
]);

const IMAGE_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
  ".svg",
  ".avif"
]);

const VIDEO_EXTENSIONS = new Set([".mp4", ".webm", ".mov", ".m4v"]);

function createDefaultLayout() {
  return {
    version: 1,
    updatedAt: null,
    scene: {
      title: "Untitled Landing",
      width: 1440,
      height: 900,
      background: "linear-gradient(135deg, #f6efe4 0%, #ead7c1 100%)"
    },
    elements: []
  };
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function coerceNumber(value, fallback, min, max) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return fallback;
  }

  return clamp(numeric, min, max);
}

function normalizeScene(scene) {
  return {
    title:
      typeof scene?.title === "string" && scene.title.trim()
        ? scene.title.trim()
        : "Untitled Landing",
    width: coerceNumber(scene?.width, 1440, 320, 7680),
    height: coerceNumber(scene?.height, 900, 320, 7680),
    background:
      typeof scene?.background === "string" && scene.background.trim()
        ? scene.background.trim()
        : "#f6efe4"
  };
}

function normalizeElement(element, index) {
  if (!element || typeof element !== "object") {
    return null;
  }

  const base = {
    id:
      typeof element.id === "string" && element.id.trim()
        ? element.id
        : `element-${Date.now()}-${index + 1}`,
    name:
      typeof element.name === "string" && element.name.trim()
        ? element.name.trim()
        : `Layer ${index + 1}`,
    x: coerceNumber(element.x, 40, 0, 10000),
    y: coerceNumber(element.y, 40, 0, 10000),
    width: coerceNumber(element.width, 240, 20, 10000),
    height: coerceNumber(element.height, 240, 20, 10000),
    rotation: coerceNumber(element.rotation, 0, -360, 360),
    opacity: coerceNumber(element.opacity, 1, 0.05, 1),
    zIndex: coerceNumber(element.zIndex, index + 1, 1, 9999),
    borderRadius: coerceNumber(element.borderRadius, 0, 0, 1000)
  };

  if (element.type === "text") {
    return {
      ...base,
      type: "text",
      text:
        typeof element.text === "string" && element.text.length
          ? element.text
          : "Editable headline",
      fontSize: coerceNumber(element.fontSize, 48, 8, 400),
      fontWeight: coerceNumber(element.fontWeight, 700, 100, 900),
      color:
        typeof element.color === "string" && element.color.trim()
          ? element.color.trim()
          : "#111111",
      textAlign: ["left", "center", "right"].includes(element.textAlign)
        ? element.textAlign
        : "left",
      lineHeight: coerceNumber(element.lineHeight, 1.1, 0.5, 4),
      letterSpacing: coerceNumber(element.letterSpacing, 0, -20, 40)
    };
  }

  return {
    ...base,
    type: "asset",
    assetPath:
      typeof element.assetPath === "string" && element.assetPath.trim()
        ? element.assetPath.replace(/\\/g, "/")
        : "",
    assetKind: element.assetKind === "video" ? "video" : "image",
    objectFit: ["contain", "cover", "fill"].includes(element.objectFit)
      ? element.objectFit
      : "contain"
  };
}

function normalizeLayout(layout) {
  const elements = Array.isArray(layout?.elements)
    ? layout.elements
        .map((element, index) => normalizeElement(element, index))
        .filter(Boolean)
    : [];

  elements
    .sort((left, right) => left.zIndex - right.zIndex)
    .forEach((element, index) => {
      element.zIndex = index + 1;
    });

  return {
    version: 1,
    updatedAt:
      typeof layout?.updatedAt === "string" && layout.updatedAt
        ? layout.updatedAt
        : null,
    scene: normalizeScene(layout?.scene),
    elements
  };
}

async function ensureProjectScaffold() {
  await Promise.all(
    [PUBLIC_DIR, ASSETS_DIR, PROJECT_DIR, OUTPUT_DIR].map((directory) =>
      fs.mkdir(directory, { recursive: true })
    )
  );

  try {
    await fs.access(LAYOUT_PATH);
  } catch {
    await fs.writeFile(
      LAYOUT_PATH,
      JSON.stringify(createDefaultLayout(), null, 2),
      "utf8"
    );
  }
}

async function readLayout() {
  try {
    const raw = await fs.readFile(LAYOUT_PATH, "utf8");
    const parsed = JSON.parse(raw);
    return normalizeLayout(parsed);
  } catch {
    return createDefaultLayout();
  }
}

async function scanAssets(directory = ASSETS_DIR, prefix = "") {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const assets = [];

  for (const entry of entries) {
    const absolutePath = path.join(directory, entry.name);
    const relativePath = path.join(prefix, entry.name).replace(/\\/g, "/");

    if (entry.isDirectory()) {
      assets.push(...(await scanAssets(absolutePath, relativePath)));
      continue;
    }

    const extension = path.extname(entry.name).toLowerCase();
    const kind = IMAGE_EXTENSIONS.has(extension)
      ? "image"
      : VIDEO_EXTENSIONS.has(extension)
        ? "video"
        : null;

    if (!kind) {
      continue;
    }

    assets.push({
      id: relativePath,
      name: entry.name,
      path: relativePath,
      kind,
      extension
    });
  }

  return assets.sort((left, right) => left.path.localeCompare(right.path));
}

function sendJson(response, statusCode, payload) {
  const body = JSON.stringify(payload, null, 2);
  response.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body)
  });
  response.end(body);
}

function sendText(response, statusCode, body) {
  response.writeHead(statusCode, {
    "Content-Type": "text/plain; charset=utf-8",
    "Content-Length": Buffer.byteLength(body)
  });
  response.end(body);
}

function resolveSafePath(baseDirectory, relativePath) {
  const decoded = decodeURIComponent(relativePath);
  const absolutePath = path.resolve(baseDirectory, decoded);
  const normalizedBase = path.resolve(baseDirectory);

  if (
    absolutePath !== normalizedBase &&
    !absolutePath.startsWith(`${normalizedBase}${path.sep}`)
  ) {
    return null;
  }

  return absolutePath;
}

function getMimeType(filePath) {
  return (
    MIME_TYPES.get(path.extname(filePath).toLowerCase()) ||
    "application/octet-stream"
  );
}

async function serveFile(response, filePath) {
  try {
    const stats = await fs.stat(filePath);
    const targetPath = stats.isDirectory()
      ? path.join(filePath, "index.html")
      : filePath;
    const data = await fs.readFile(targetPath);
    response.writeHead(200, {
      "Content-Type": getMimeType(targetPath),
      "Content-Length": data.length
    });
    response.end(data);
  } catch {
    sendText(response, 404, "Not Found");
  }
}

function readRequestBody(request) {
  return new Promise((resolve, reject) => {
    let raw = "";

    request.setEncoding("utf8");
    request.on("data", (chunk) => {
      raw += chunk;

      if (raw.length > 5_000_000) {
        reject(new Error("Request body too large"));
        request.destroy();
      }
    });
    request.on("end", () => resolve(raw));
    request.on("error", reject);
  });
}

const server = createServer(async (request, response) => {
  try {
    const url = new URL(
      request.url || "/",
      `http://${request.headers.host || "localhost"}`
    );

    if (request.method === "GET" && url.pathname === "/api/manifest") {
      const [layout, assets] = await Promise.all([readLayout(), scanAssets()]);
      sendJson(response, 200, { layout, assets });
      return;
    }

    if (request.method === "GET" && url.pathname === "/api/assets") {
      const assets = await scanAssets();
      sendJson(response, 200, { assets });
      return;
    }

    if (request.method === "GET" && url.pathname === "/api/layout") {
      const layout = await readLayout();
      sendJson(response, 200, { layout });
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/layout") {
      const rawBody = await readRequestBody(request);
      const parsed = rawBody ? JSON.parse(rawBody) : createDefaultLayout();
      const layout = normalizeLayout(parsed);
      layout.updatedAt = new Date().toISOString();
      await fs.writeFile(LAYOUT_PATH, JSON.stringify(layout, null, 2), "utf8");
      sendJson(response, 200, { ok: true, layout });
      return;
    }

    if (request.method === "GET" && url.pathname.startsWith("/assets/")) {
      const assetPath = resolveSafePath(
        ASSETS_DIR,
        url.pathname.slice("/assets/".length)
      );
      if (!assetPath) {
        sendText(response, 403, "Forbidden");
        return;
      }

      await serveFile(response, assetPath);
      return;
    }

    if (request.method === "GET" && url.pathname.startsWith("/output/")) {
      const outputPath = resolveSafePath(
        OUTPUT_DIR,
        url.pathname.slice("/output/".length)
      );
      if (!outputPath) {
        sendText(response, 403, "Forbidden");
        return;
      }

      await serveFile(response, outputPath);
      return;
    }

    const publicPath =
      url.pathname === "/"
        ? path.join(PUBLIC_DIR, "index.html")
        : resolveSafePath(PUBLIC_DIR, url.pathname.slice(1));

    if (!publicPath) {
      sendText(response, 403, "Forbidden");
      return;
    }

    await serveFile(response, publicPath);
  } catch (error) {
    console.error(error);
    sendJson(response, 500, {
      ok: false,
      message: "Server error",
      detail: error instanceof Error ? error.message : String(error)
    });
  }
});

await ensureProjectScaffold();

server.listen(PORT, () => {
  console.log(`Layout Forge running on http://localhost:${PORT}`);
  console.log(`Asset folder: ${ASSETS_DIR}`);
  console.log(`Layout file: ${LAYOUT_PATH}`);
});
