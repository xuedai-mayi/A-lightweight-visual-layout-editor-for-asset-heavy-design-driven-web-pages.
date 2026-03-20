const state = {
  assets: [],
  layout: createDefaultLayout(),
  selectedId: null,
  pointer: null,
  dirty: false,
  status: {
    message: "准备就绪",
    tone: "muted"
  }
};

const dom = {};

document.addEventListener("DOMContentLoaded", init);

function init() {
  bindDom();
  bindEvents();
  loadManifest();
}

function bindDom() {
  dom.refreshAssetsButton = document.getElementById("refreshAssetsButton");
  dom.addTextButton = document.getElementById("addTextButton");
  dom.exportButton = document.getElementById("exportButton");
  dom.assetCount = document.getElementById("assetCount");
  dom.assetLibrary = document.getElementById("assetLibrary");
  dom.sceneMeta = document.getElementById("sceneMeta");
  dom.statusChip = document.getElementById("statusChip");
  dom.sceneCanvas = document.getElementById("sceneCanvas");
  dom.sceneInspector = document.getElementById("sceneInspector");
  dom.elementInspector = document.getElementById("elementInspector");
  dom.layersList = document.getElementById("layersList");
  dom.bringForwardButton = document.getElementById("bringForwardButton");
  dom.sendBackwardButton = document.getElementById("sendBackwardButton");
  dom.bringToFrontButton = document.getElementById("bringToFrontButton");
  dom.sendToBackButton = document.getElementById("sendToBackButton");
}

function bindEvents() {
  dom.refreshAssetsButton.addEventListener("click", refreshAssets);
  dom.addTextButton.addEventListener("click", addTextElement);
  dom.exportButton.addEventListener("click", exportLayout);

  dom.assetLibrary.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-asset-id]");
    if (!trigger) {
      return;
    }

    addAssetElement(trigger.dataset.assetId);
  });

  dom.sceneCanvas.addEventListener("click", (event) => {
    const target = event.target.closest(".canvas-item");
    if (!target) {
      selectElement(null);
    }
  });

  dom.sceneCanvas.addEventListener("pointerdown", handleCanvasPointerDown);
  window.addEventListener("pointermove", handlePointerMove);
  window.addEventListener("pointerup", finishPointerAction);

  dom.sceneInspector.addEventListener("change", handleInspectorChange);
  dom.elementInspector.addEventListener("change", handleInspectorChange);
  dom.elementInspector.addEventListener("click", handleElementAction);
  dom.layersList.addEventListener("click", handleLayerClick);

  dom.bringForwardButton.addEventListener("click", () => moveSelectedLayer(1));
  dom.sendBackwardButton.addEventListener("click", () => moveSelectedLayer(-1));
  dom.bringToFrontButton.addEventListener("click", () => moveSelectedLayerTo("front"));
  dom.sendToBackButton.addEventListener("click", () => moveSelectedLayerTo("back"));

  document.addEventListener("keydown", handleKeyDown);
}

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

function createId(prefix) {
  if (window.crypto?.randomUUID) {
    return `${prefix}-${window.crypto.randomUUID()}`;
  }

  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10_000)}`;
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

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function encodeAssetPath(assetPath) {
  return assetPath
    .replace(/\\/g, "/")
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
}

function sortElements() {
  return [...state.layout.elements].sort((left, right) => left.zIndex - right.zIndex);
}

function reindexLayers() {
  sortElements().forEach((element, index) => {
    const target = findElement(element.id);
    if (target) {
      target.zIndex = index + 1;
    }
  });
}

function normalizeLayout(layout) {
  const fallbackLayout = createDefaultLayout();
  const scene = layout?.scene || fallbackLayout.scene;
  const elements = Array.isArray(layout?.elements)
    ? layout.elements.map(normalizeElement).filter(Boolean)
    : [];

  const normalized = {
    version: 1,
    updatedAt: typeof layout?.updatedAt === "string" ? layout.updatedAt : null,
    scene: {
      title:
        typeof scene.title === "string" && scene.title.trim()
          ? scene.title.trim()
          : fallbackLayout.scene.title,
      width: coerceNumber(scene.width, fallbackLayout.scene.width, 320, 7680),
      height: coerceNumber(scene.height, fallbackLayout.scene.height, 320, 7680),
      background:
        typeof scene.background === "string" && scene.background.trim()
          ? scene.background.trim()
          : fallbackLayout.scene.background
    },
    elements
  };

  normalized.elements
    .sort((left, right) => left.zIndex - right.zIndex)
    .forEach((element, index) => {
      element.zIndex = index + 1;
    });

  return normalized;
}

function normalizeElement(element) {
  if (!element || typeof element !== "object") {
    return null;
  }

  const base = {
    id: typeof element.id === "string" && element.id.trim() ? element.id : createId("element"),
    name: typeof element.name === "string" && element.name.trim() ? element.name.trim() : "Untitled Layer",
    x: coerceNumber(element.x, 40, 0, 10000),
    y: coerceNumber(element.y, 40, 0, 10000),
    width: coerceNumber(element.width, 240, 20, 10000),
    height: coerceNumber(element.height, 240, 20, 10000),
    rotation: coerceNumber(element.rotation, 0, -360, 360),
    opacity: coerceNumber(element.opacity, 1, 0.05, 1),
    borderRadius: coerceNumber(element.borderRadius, 0, 0, 999),
    zIndex: coerceNumber(element.zIndex, state.layout.elements.length + 1, 1, 9999)
  };

  if (element.type === "text") {
    return {
      ...base,
      type: "text",
      text: typeof element.text === "string" ? element.text : "Editable headline",
      fontSize: coerceNumber(element.fontSize, 56, 8, 400),
      fontWeight: coerceNumber(element.fontWeight, 700, 100, 900),
      color: typeof element.color === "string" && element.color.trim() ? element.color.trim() : "#111111",
      textAlign: ["left", "center", "right"].includes(element.textAlign) ? element.textAlign : "left",
      lineHeight: coerceNumber(element.lineHeight, 1.1, 0.5, 4),
      letterSpacing: coerceNumber(element.letterSpacing, 0, -20, 40)
    };
  }

  return {
    ...base,
    type: "asset",
    assetPath: typeof element.assetPath === "string" ? element.assetPath.replace(/\\/g, "/") : "",
    assetKind: element.assetKind === "video" ? "video" : "image",
    objectFit: ["contain", "cover", "fill"].includes(element.objectFit) ? element.objectFit : "contain"
  };
}

async function loadManifest() {
  setStatus("正在载入项目", "muted");

  try {
    const response = await fetch("/api/manifest");
    const data = await response.json();
    state.assets = Array.isArray(data.assets) ? data.assets : [];
    state.layout = normalizeLayout(data.layout || createDefaultLayout());
    state.selectedId = state.layout.elements.at(-1)?.id || null;
    state.dirty = false;
    setStatus("项目已加载", "success");
    renderAll();
  } catch (error) {
    console.error(error);
    setStatus("载入失败，请检查服务", "error");
  }
}

async function refreshAssets() {
  setStatus("正在刷新素材", "muted");

  try {
    const response = await fetch("/api/assets");
    const data = await response.json();
    state.assets = Array.isArray(data.assets) ? data.assets : [];
    setStatus("素材库已刷新", "success");
    renderLibrary();
  } catch (error) {
    console.error(error);
    setStatus("素材刷新失败", "error");
  }
}

function renderAll() {
  renderStatus();
  renderLibrary();
  renderScene();
  renderSceneInspector();
  renderElementInspector();
  renderLayers();
}

function renderStatus() {
  dom.statusChip.textContent = state.status.message;
  dom.statusChip.dataset.tone = state.status.tone;
}

function setStatus(message, tone) {
  state.status = { message, tone };
  renderStatus();
}

function markDirty(message = "有未导出的修改") {
  state.dirty = true;
  setStatus(message, "dirty");
}

function renderLibrary() {
  dom.assetCount.textContent = String(state.assets.length);

  if (!state.assets.length) {
    dom.assetLibrary.innerHTML = `
      <div class="empty-state">
        <strong>素材库为空。</strong><br />
        把图片或视频文件放进 <code>assets/</code> 后，点击上方“刷新素材”。
      </div>
    `;
    return;
  }

  dom.assetLibrary.innerHTML = state.assets
    .map((asset) => {
      const preview =
        asset.kind === "image"
          ? `<img src="/assets/${encodeAssetPath(asset.path)}" alt="${escapeHtml(asset.name)}" />`
          : `<div class="asset-video-badge">Video</div>`;

      return `
        <article class="asset-card">
          <div class="asset-preview">${preview}</div>
          <div class="asset-meta">
            <div>
              <p class="asset-name">${escapeHtml(asset.name)}</p>
              <p class="asset-path">${escapeHtml(asset.path)}</p>
            </div>
            <button class="button ghost small" data-asset-id="${escapeHtml(asset.id)}">加入画布</button>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderScene() {
  const { scene } = state.layout;
  dom.sceneMeta.textContent = `${scene.width} × ${scene.height}`;
  dom.sceneCanvas.style.width = `${scene.width}px`;
  dom.sceneCanvas.style.height = `${scene.height}px`;
  dom.sceneCanvas.style.background = scene.background;

  dom.sceneCanvas.innerHTML = sortElements()
    .map((element) => renderSceneElement(element))
    .join("");
}

function renderSceneElement(element) {
  const isSelected = element.id === state.selectedId;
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

  const handle = isSelected ? `<button class="resize-handle" data-handle="resize-se" aria-label="Resize"></button>` : "";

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
      <div class="canvas-item ${isSelected ? "is-selected" : ""}" data-id="${escapeHtml(element.id)}" style="${baseStyle}">
        <div class="text-layer" style="${textStyle}">${escapeHtml(element.text).replace(/\n/g, "<br />")}</div>
        ${handle}
      </div>
    `;
  }

  const mediaStyle = `object-fit:${element.objectFit};border-radius:${element.borderRadius || 0}px;`;
  const src = `/assets/${encodeAssetPath(element.assetPath)}`;
  const media =
    element.assetKind === "video"
      ? `<video src="${src}" style="${mediaStyle}" autoplay muted loop playsinline></video>`
      : `<img src="${src}" alt="${escapeHtml(element.name)}" style="${mediaStyle}" draggable="false" />`;

  return `
    <div class="canvas-item ${isSelected ? "is-selected" : ""}" data-id="${escapeHtml(element.id)}" style="${baseStyle}">
      ${media}
      ${handle}
    </div>
  `;
}

function renderSceneInspector() {
  const { scene } = state.layout;

  dom.sceneInspector.innerHTML = `
    <div class="form-grid">
      <label class="field">
        <span>标题</span>
        <input type="text" value="${escapeHtml(scene.title)}" data-scope="scene" data-field="title" />
      </label>

      <div class="field two">
        <label class="field">
          <span>宽度</span>
          <input type="number" value="${scene.width}" min="320" max="7680" data-scope="scene" data-field="width" />
        </label>
        <label class="field">
          <span>高度</span>
          <input type="number" value="${scene.height}" min="320" max="7680" data-scope="scene" data-field="height" />
        </label>
      </div>

      <label class="field">
        <span>背景</span>
        <input
          type="text"
          value="${escapeHtml(scene.background)}"
          data-scope="scene"
          data-field="background"
        />
      </label>
    </div>
  `;
}

function renderElementInspector() {
  const element = getSelectedElement();

  if (!element) {
    dom.elementInspector.innerHTML = `
      <div class="empty-state">
        选中画布里的元素后，这里可以直接改坐标、尺寸、透明度、文字等属性。
      </div>
    `;
    return;
  }

  const baseFields = `
    <div class="field two">
      <label class="field">
        <span>X</span>
        <input type="number" value="${element.x}" data-scope="element" data-field="x" />
      </label>
      <label class="field">
        <span>Y</span>
        <input type="number" value="${element.y}" data-scope="element" data-field="y" />
      </label>
    </div>

    <div class="field two">
      <label class="field">
        <span>宽度</span>
        <input type="number" value="${element.width}" min="20" data-scope="element" data-field="width" />
      </label>
      <label class="field">
        <span>高度</span>
        <input type="number" value="${element.height}" min="20" data-scope="element" data-field="height" />
      </label>
    </div>

    <div class="field two">
      <label class="field">
        <span>旋转</span>
        <input type="number" value="${element.rotation}" min="-360" max="360" data-scope="element" data-field="rotation" />
      </label>
      <label class="field">
        <span>透明度</span>
        <input type="number" value="${element.opacity}" step="0.05" min="0.05" max="1" data-scope="element" data-field="opacity" />
      </label>
    </div>

    <div class="field two">
      <label class="field">
        <span>圆角</span>
        <input type="number" value="${element.borderRadius || 0}" min="0" data-scope="element" data-field="borderRadius" />
      </label>
      <label class="field">
        <span>图层编号</span>
        <input type="number" value="${element.zIndex}" min="1" max="${state.layout.elements.length}" data-scope="element" data-field="zIndex" />
      </label>
    </div>
  `;

  const body =
    element.type === "text"
      ? `
        <label class="field">
          <span>文字内容</span>
          <textarea data-scope="element" data-field="text">${escapeHtml(element.text)}</textarea>
        </label>
        <div class="field two">
          <label class="field">
            <span>字号</span>
            <input type="number" value="${element.fontSize}" min="8" max="400" data-scope="element" data-field="fontSize" />
          </label>
          <label class="field">
            <span>字重</span>
            <input type="number" value="${element.fontWeight}" min="100" max="900" step="100" data-scope="element" data-field="fontWeight" />
          </label>
        </div>
        <div class="field two">
          <label class="field">
            <span>颜色</span>
            <input type="text" value="${escapeHtml(element.color)}" data-scope="element" data-field="color" />
          </label>
          <label class="field">
            <span>对齐</span>
            <select data-scope="element" data-field="textAlign">
              ${renderSelectOption("left", element.textAlign, "左对齐")}
              ${renderSelectOption("center", element.textAlign, "居中")}
              ${renderSelectOption("right", element.textAlign, "右对齐")}
            </select>
          </label>
        </div>
        <div class="field two">
          <label class="field">
            <span>行高</span>
            <input type="number" value="${element.lineHeight}" step="0.05" min="0.5" max="4" data-scope="element" data-field="lineHeight" />
          </label>
          <label class="field">
            <span>字距</span>
            <input type="number" value="${element.letterSpacing}" step="0.5" min="-20" max="40" data-scope="element" data-field="letterSpacing" />
          </label>
        </div>
      `
      : `
        <div class="readonly-note">素材路径：<code>${escapeHtml(element.assetPath)}</code></div>
        <label class="field">
          <span>填充方式</span>
          <select data-scope="element" data-field="objectFit">
            ${renderSelectOption("contain", element.objectFit, "Contain")}
            ${renderSelectOption("cover", element.objectFit, "Cover")}
            ${renderSelectOption("fill", element.objectFit, "Fill")}
          </select>
        </label>
      `;

  dom.elementInspector.innerHTML = `
    <div class="form-grid">
      ${baseFields}
      ${body}
      <button class="danger-button" type="button" data-action="delete-element">删除当前元素</button>
    </div>
  `;
}

function renderSelectOption(value, currentValue, label) {
  return `<option value="${value}" ${value === currentValue ? "selected" : ""}>${label}</option>`;
}

function renderLayers() {
  if (!state.layout.elements.length) {
    dom.layersList.innerHTML = `
      <div class="empty-state">图层面板会按照导出顺序显示所有元素，最上方就是最顶层。</div>
    `;
    return;
  }

  dom.layersList.innerHTML = [...sortElements()]
    .reverse()
    .map((element) => {
      const label = element.type === "text" ? "文字图层" : element.assetKind === "video" ? "视频图层" : "素材图层";
      return `
        <button class="layer-item ${element.id === state.selectedId ? "is-selected" : ""}" data-layer-id="${escapeHtml(element.id)}">
          <strong>${escapeHtml(element.name)}</strong>
          <span>#${element.zIndex} · ${label}</span>
        </button>
      `;
    })
    .join("");
}

function addAssetElement(assetId) {
  const asset = state.assets.find((item) => item.id === assetId);
  if (!asset) {
    return;
  }

  const index = state.layout.elements.length;
  const element = {
    id: createId("asset"),
    type: "asset",
    name: asset.name,
    assetPath: asset.path,
    assetKind: asset.kind,
    x: 56 + index * 18,
    y: 56 + index * 18,
    width: asset.kind === "video" ? 360 : 280,
    height: asset.kind === "video" ? 220 : 280,
    rotation: 0,
    opacity: 1,
    borderRadius: 0,
    objectFit: "contain",
    zIndex: state.layout.elements.length + 1
  };

  state.layout.elements.push(element);
  reindexLayers();
  selectElement(element.id);
  markDirty("已添加素材，记得导出布局");
  renderAll();
}

function addTextElement() {
  const index = state.layout.elements.length;
  const element = {
    id: createId("text"),
    type: "text",
    name: `Text ${index + 1}`,
    text: "双击右侧修改这段文字",
    x: 72 + index * 16,
    y: 72 + index * 16,
    width: 420,
    height: 140,
    rotation: 0,
    opacity: 1,
    borderRadius: 0,
    zIndex: state.layout.elements.length + 1,
    fontSize: 56,
    fontWeight: 700,
    color: "#18212c",
    textAlign: "left",
    lineHeight: 1.1,
    letterSpacing: 0
  };

  state.layout.elements.push(element);
  reindexLayers();
  selectElement(element.id);
  markDirty("已新增文字图层");
  renderAll();
}

function selectElement(id) {
  state.selectedId = id;
  renderScene();
  renderElementInspector();
  renderLayers();
}

function findElement(id) {
  return state.layout.elements.find((element) => element.id === id) || null;
}

function getSelectedElement() {
  return state.selectedId ? findElement(state.selectedId) : null;
}

function handleCanvasPointerDown(event) {
  const item = event.target.closest(".canvas-item");
  if (!item) {
    return;
  }

  const element = findElement(item.dataset.id);
  if (!element) {
    return;
  }

  selectElement(element.id);

  const rect = dom.sceneCanvas.getBoundingClientRect();
  const scaleX = state.layout.scene.width / rect.width;
  const scaleY = state.layout.scene.height / rect.height;
  const isResize = event.target.closest("[data-handle]");

  state.pointer = {
    id: element.id,
    mode: isResize ? "resize-se" : "drag",
    startClientX: event.clientX,
    startClientY: event.clientY,
    startX: element.x,
    startY: element.y,
    startWidth: element.width,
    startHeight: element.height,
    scaleX,
    scaleY
  };

  event.preventDefault();
}

function handlePointerMove(event) {
  if (!state.pointer) {
    return;
  }

  const element = findElement(state.pointer.id);
  if (!element) {
    return;
  }

  const dx = Math.round((event.clientX - state.pointer.startClientX) * state.pointer.scaleX);
  const dy = Math.round((event.clientY - state.pointer.startClientY) * state.pointer.scaleY);
  const sceneWidth = state.layout.scene.width;
  const sceneHeight = state.layout.scene.height;

  if (state.pointer.mode === "drag") {
    element.x = clamp(state.pointer.startX + dx, 0, Math.max(0, sceneWidth - 20));
    element.y = clamp(state.pointer.startY + dy, 0, Math.max(0, sceneHeight - 20));
  } else {
    element.width = clamp(state.pointer.startWidth + dx, 20, Math.max(20, sceneWidth - element.x));
    element.height = clamp(state.pointer.startHeight + dy, 20, Math.max(20, sceneHeight - element.y));
  }

  markDirty("布局已修改");
  renderScene();
  renderElementInspector();
}

function finishPointerAction() {
  state.pointer = null;
}

function handleInspectorChange(event) {
  const target = event.target;
  const scope = target.dataset.scope;
  const field = target.dataset.field;

  if (!scope || !field) {
    return;
  }

  if (scope === "scene") {
    updateSceneField(field, target.value);
    return;
  }

  updateElementField(field, target.value);
}

function updateSceneField(field, value) {
  const scene = state.layout.scene;

  if (field === "title") {
    scene.title = value.trim() || "Untitled Landing";
  } else if (field === "width") {
    scene.width = coerceNumber(value, scene.width, 320, 7680);
  } else if (field === "height") {
    scene.height = coerceNumber(value, scene.height, 320, 7680);
  } else if (field === "background") {
    scene.background = value.trim() || "#f6efe4";
  }

  markDirty("场景设置已更新");
  renderAll();
}

function updateElementField(field, value) {
  const element = getSelectedElement();
  if (!element) {
    return;
  }

  if (field === "zIndex") {
    moveSelectedLayerToIndex(coerceNumber(value, element.zIndex, 1, state.layout.elements.length) - 1);
    return;
  }

  const sceneWidth = state.layout.scene.width;
  const sceneHeight = state.layout.scene.height;

  switch (field) {
    case "x":
      element.x = clamp(coerceNumber(value, element.x, 0, 10000), 0, Math.max(0, sceneWidth - 20));
      break;
    case "y":
      element.y = clamp(coerceNumber(value, element.y, 0, 10000), 0, Math.max(0, sceneHeight - 20));
      break;
    case "width":
      element.width = clamp(coerceNumber(value, element.width, 20, 10000), 20, Math.max(20, sceneWidth - element.x));
      break;
    case "height":
      element.height = clamp(coerceNumber(value, element.height, 20, 10000), 20, Math.max(20, sceneHeight - element.y));
      break;
    case "rotation":
      element.rotation = coerceNumber(value, element.rotation, -360, 360);
      break;
    case "opacity":
      element.opacity = coerceNumber(value, element.opacity, 0.05, 1);
      break;
    case "borderRadius":
      element.borderRadius = coerceNumber(value, element.borderRadius || 0, 0, 999);
      break;
    case "text":
      element.text = value;
      break;
    case "fontSize":
      element.fontSize = coerceNumber(value, element.fontSize, 8, 400);
      break;
    case "fontWeight":
      element.fontWeight = coerceNumber(value, element.fontWeight, 100, 900);
      break;
    case "color":
      element.color = value.trim() || element.color;
      break;
    case "textAlign":
      element.textAlign = value;
      break;
    case "lineHeight":
      element.lineHeight = coerceNumber(value, element.lineHeight, 0.5, 4);
      break;
    case "letterSpacing":
      element.letterSpacing = coerceNumber(value, element.letterSpacing, -20, 40);
      break;
    case "objectFit":
      element.objectFit = value;
      break;
    default:
      break;
  }

  markDirty("元素属性已更新");
  renderScene();
  renderElementInspector();
  renderLayers();
}

function handleElementAction(event) {
  const button = event.target.closest("[data-action='delete-element']");
  if (!button) {
    return;
  }

  deleteSelectedElement();
}

function handleLayerClick(event) {
  const trigger = event.target.closest("[data-layer-id]");
  if (!trigger) {
    return;
  }

  selectElement(trigger.dataset.layerId);
}

function deleteSelectedElement() {
  const current = getSelectedElement();
  if (!current) {
    return;
  }

  state.layout.elements = state.layout.elements.filter((element) => element.id !== current.id);
  reindexLayers();
  state.selectedId = state.layout.elements.at(-1)?.id || null;
  markDirty("已删除元素");
  renderAll();
}

function moveSelectedLayer(delta) {
  const ordered = sortElements();
  const currentIndex = ordered.findIndex((element) => element.id === state.selectedId);

  if (currentIndex === -1) {
    return;
  }

  const targetIndex = clamp(currentIndex + delta, 0, ordered.length - 1);
  moveSelectedLayerToIndex(targetIndex);
}

function moveSelectedLayerTo(edge) {
  const ordered = sortElements();
  if (!ordered.length) {
    return;
  }

  moveSelectedLayerToIndex(edge === "front" ? ordered.length - 1 : 0);
}

function moveSelectedLayerToIndex(targetIndex) {
  const ordered = sortElements();
  const currentIndex = ordered.findIndex((element) => element.id === state.selectedId);

  if (currentIndex === -1 || targetIndex === currentIndex) {
    return;
  }

  const [selected] = ordered.splice(currentIndex, 1);
  ordered.splice(targetIndex, 0, selected);
  ordered.forEach((element, index) => {
    const target = findElement(element.id);
    if (target) {
      target.zIndex = index + 1;
    }
  });

  markDirty("图层顺序已调整");
  renderScene();
  renderElementInspector();
  renderLayers();
}

function handleKeyDown(event) {
  const tagName = document.activeElement?.tagName;
  if (tagName === "INPUT" || tagName === "TEXTAREA" || tagName === "SELECT") {
    return;
  }

  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
    event.preventDefault();
    exportLayout();
    return;
  }

  const element = getSelectedElement();
  if (!element) {
    return;
  }

  if (event.key === "Delete" || event.key === "Backspace") {
    event.preventDefault();
    deleteSelectedElement();
    return;
  }

  const step = event.shiftKey ? 10 : 1;
  let changed = false;

  switch (event.key) {
    case "ArrowLeft":
      element.x = clamp(element.x - step, 0, Math.max(0, state.layout.scene.width - 20));
      changed = true;
      break;
    case "ArrowRight":
      element.x = clamp(element.x + step, 0, Math.max(0, state.layout.scene.width - 20));
      changed = true;
      break;
    case "ArrowUp":
      element.y = clamp(element.y - step, 0, Math.max(0, state.layout.scene.height - 20));
      changed = true;
      break;
    case "ArrowDown":
      element.y = clamp(element.y + step, 0, Math.max(0, state.layout.scene.height - 20));
      changed = true;
      break;
    default:
      break;
  }

  if (changed) {
    event.preventDefault();
    markDirty("元素位置已微调");
    renderScene();
    renderElementInspector();
  }
}

async function exportLayout() {
  try {
    setStatus("正在导出布局", "muted");
    const response = await fetch("/api/layout", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(state.layout)
    });

    const data = await response.json();
    state.layout = normalizeLayout(data.layout || state.layout);
    state.dirty = false;
    downloadJson(state.layout);
    setStatus("布局已导出到 project/layout.json", "success");
    renderAll();
  } catch (error) {
    console.error(error);
    setStatus("导出失败", "error");
  }
}

function downloadJson(payload) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json;charset=utf-8"
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "layout.export.json";
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
