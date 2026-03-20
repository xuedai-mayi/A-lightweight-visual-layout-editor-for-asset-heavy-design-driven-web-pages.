# Layout Forge

A lightweight visual layout editor for asset-heavy, design-driven web pages.

Build visually from a local `assets/` folder, export structured layout metadata, and generate the final static page.

**Positioning**

- For front-end developers who need pixel-level placement without hand-tuning absolute positioning.
- Local-first and asset-first: drop files into `assets/`, arrange them visually, then export.
- Focused on landing pages, hero sections, campaign pages, and other composition-heavy screens.
- Not a full no-code website builder, CMS, or component platform.



这是一个面向前端视觉编排的本地可视化布局工具，把素材放进 `assets/`，在浏览器里自由拖动、缩放、调整层级和文字属性，导出 `layout.json` 后再生成最终静态网页。

## Preview

![Editor Preview](./docs/editor-preview.png)

![Output Preview](./docs/output-preview.png)

## Why

很多前端页面，尤其是活动页、KV 页、落地页首屏，核心问题不是“组件怎么写”，而是“元素怎么精细地摆”。  
传统方式往往需要反复改 `top / left / width / z-index`，效率低，也不适合快速试视觉。

这个项目的目标就是把流程拆成两步：

1. 在可视化编辑器里完成摆放和微调。
2. 把摆放结果导出成结构化数据，再生成网页。

## Features

- 素材文件夹驱动：自动扫描 `assets/` 中的图片和视频
- 可视化编辑：直接拖动、缩放、调层级
- 精确属性面板：可改 `x / y / width / height / rotation / opacity / zIndex`
- 文本图层：支持新增文本并调整字号、字重、颜色、行高、字距
- 一键导出：保存到 `project/layout.json`
- 静态页面生成：运行脚本输出 `output/index.html`
- 零依赖运行：当前版本不依赖第三方 npm 包

## Quick Start

要求：

- Node.js 20+

启动编辑器：

```bash
npm run dev
```

打开：

```text
http://localhost:4321
```

生成最终页面：

```bash
npm run build
```

如果你想从空白模板开始：

```bash
npm run reset:blank
```

如果你想恢复仓库自带 demo：

```bash
npm run reset:demo
```

## Workflow

### 1. 放入素材

把页面要用的素材放进：

```text
assets/
```

支持类型：

- `png`
- `jpg` / `jpeg`
- `webp`
- `gif`
- `svg`
- `avif`
- `mp4`
- `webm`
- `mov`
- `m4v`

也支持子目录，例如：

```text
assets/hero/title.png
assets/hero/video.mp4
```

### 2. 在编辑器里排版

编辑器包含三个区域：

- 左侧：素材库
- 中间：画布
- 右侧：场景属性、元素属性、图层面板

常用操作：

- 点击“加入画布”添加素材
- 点击“新增文字”创建文本图层
- 直接拖动画布元素移动位置
- 拖右下角圆点缩放元素
- 在右侧面板精确输入尺寸和坐标
- 用图层面板调整上下顺序

快捷键：

- `Delete` / `Backspace` 删除当前元素
- `方向键` 微调位置
- `Shift + 方向键` 大步微调
- `Ctrl + S` / `Cmd + S` 导出布局

### 3. 导出布局

点击“导出布局”后会发生两件事：

- 写入 `project/layout.json`
- 浏览器额外下载一份 `layout.export.json` 作为备份

### 4. 生成网页

运行：

```bash
npm run build
```

输出文件：

```text
output/index.html
```

生成页会根据 `layout.json` 中的布局信息，读取 `../assets/` 中的素材并渲染最终网页。

## Scripts

- `npm run dev`：启动本地编辑器服务
- `npm run start`：同 `dev`
- `npm run build`：根据 `project/layout.json` 生成最终网页
- `npm run generate`：同 `build`
- `npm run check`：检查核心脚本语法
- `npm run reset:blank`：把当前布局重置为空白模板
- `npm run reset:demo`：把当前布局恢复为仓库自带 demo

## Project Structure

```text
assets/                 页面素材目录，默认不提交真实素材
docs/                   README 预览图
output/                 生成结果目录
project/                布局 JSON
public/                 编辑器前端页面
scripts/                生成脚本
.github/workflows/      GitHub Actions
server.mjs              本地服务
```

补充说明：

- `project/layout.json` 是当前正在使用的布局
- `project/layout.blank.json` 是空白模板
- `project/layout.demo.json` 是演示模板

## GitHub Upload Notes

这个仓库已经按适合上传 GitHub 的方式整理过：

- 添加了 `.gitignore`
- 添加了 `LICENSE`
- 添加了 `.editorconfig` 和 `.gitattributes`
- 添加了 GitHub Actions CI
- `assets/` 默认忽略真实素材，只保留 `.gitkeep`
- `output/` 作为生成目录，默认不提交生成结果

如果你准备正式上传，只需要再做两件事：

1. 把仓库名、简介、标签在 GitHub 页面上补好。
2. 如果你有自己的开源协议偏好，再把 `LICENSE` 换成你要的版本。

## Current Scope

当前版本导出的是“绝对定位设计稿式页面”，更适合：

- 落地页
- KV 页
- 活动页首屏
- 海报式网页
- 强视觉编排页面

它不是响应式页面搭建器，也不是完整设计软件。当前模型更偏向“视觉稿转静态网页”。

## Roadmap

- 图层分组 / 文件夹
- 参考线与吸附线
- 多画板支持
- 导出 React / Vue 组件
- 动画时间线
- 文本样式预设

## License

[MIT](./LICENSE)
