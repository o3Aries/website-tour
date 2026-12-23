# Website Tour

用原生 TypeScript 给网页加上分步引导。指定要介绍的元素，Tour 会自动滚动页面、移动高亮框，再用一支可自定义的 SVG 箭头把提示框和目标连起来。

[GitHub 仓库](https://github.com/o3Aries/website-tour) · [接入与配置](packages/tour/README.md) · [独立滚动模块](packages/scroller/README.md)

![明信片编辑器的第一步引导。黄色曲线箭头从提示框指向高亮的标题输入框](docs/tour-preview.png)

- **边看边操作**　可以只在某一步允许用户编辑高亮区域里的内容，最后省略目标，让高亮收拢到屏幕中央。
- **自己画箭头**　传一段 SVG 路径就能换掉箭头尖。连线的弯曲程度、虚线、两端留白和绘制速度都能单独调。
- **按需组合**　直接使用完整导览，替换其中一个模块，或只取出箭头、遮罩、滚动等功能。无需 UI 框架，也不用额外引入 CSS。

## 先看效果

本地开发使用 Node.js 24 或更高版本和 pnpm 12。已经在仓库根目录时，从 `pnpm install` 开始。

```sh
git clone https://github.com/o3Aries/website-tour.git
cd website-tour
pnpm install
pnpm dev
```

打开[引导实验室](http://127.0.0.1:5173/)，选择箭头样式，点击「开始引导」。跟着五个步骤给明信片取名、换配色、盖邮戳并导出 SVG。展开「提示框与高亮框动画」可以分别调整两者的延迟和持续时间。端口如有变化，以终端输出为准。

## 在项目里使用

主包名为 `@website-tour/core`。当前仓库的包仍标记为私有，工作区内可以直接导入。发布到 npm 后，外部项目可用 `npm install @website-tour/core` 安装。

给页面上的控件加上稳定的选择器。

```html
<button id="help">使用说明</button>
<input id="name" aria-label="明信片标题" placeholder="山间来信">
<button id="save">导出 SVG</button>
```

在页面挂载后绑定入口。第一步允许输入，第二步只介绍按钮，最后一步在屏幕中央显示。

```js
import { createTour } from '@website-tour/core'

const tour = createTour({
  arrow: { color: '#ffda59', bend: 30 },
  steps: [
    { target: '#name', title: '写下标题', mask: { allowInteraction: true } },
    { target: '#save', title: '导出明信片', content: '用这个按钮保存 SVG 文件。' },
    { title: '准备好了', content: '现在可以自己试试了。' },
  ],
})

document.querySelector('#help')?.addEventListener('click', () => tour.start())
```

**直接在普通 HTML 中使用**也很简单。运行 `pnpm build:tour`，把 `packages/tour/dist/index.js` 复制到 HTML 旁并命名为 `website-tour.js`。将上面的 JavaScript 放进 `<script type="module">`，把导入路径改成 `'./website-tour.js'`，通过本地 HTTP 服务打开页面。

更多示例见 [Tour 使用指南](packages/tour/README.md)，包括自定义箭头尖、控制动画时序、替换提示框和处理目标缺失。

## 独立模块

每个包都可以单独构建。例如只需要连接两个元素时，可以使用 `@website-tour/arrow`。下面的链接指向各模块的入口或使用文档。

| 包 | 用途 |
| --- | --- |
| [@website-tour/core](packages/tour/src/tour.ts) | 组合模块，管理导览的挂载、切步与清理 |
| [@website-tour/arrow](packages/arrow/src/index.ts) | 连接两个矩形，绘制 SVG 曲线和箭头尖 |
| [@website-tour/mask](packages/mask/src/index.ts) | 遮罩挖孔、高亮过渡和点击控制 |
| [@website-tour/popover](packages/popover/src/index.ts) | 提示内容、导航按钮和淡入动画 |
| [@website-tour/scroller](packages/scroller/README.md) | 嵌套容器平滑滚动、智能居中和取消 |
| [@website-tour/position](packages/position/src/index.ts) | 计算高亮范围和提示框位置 |
| [@website-tour/observer](packages/observer/src/index.ts) | 监听布局变化和目标进入可见区域 |
| [@website-tour/controller](packages/controller/src/index.ts) | 管理步骤下标和结束原因 |
| [@website-tour/geometry](packages/geometry/src/index.ts) | 向量、矩形交点和贝塞尔曲线 |
| [@website-tour/animation](packages/animation/src/index.ts) | 动画计时、缓动和取消 |
| [@website-tour/shared](packages/shared/src/index.ts) | 创建 SVG 元素和图层 |

## 开发与验证

| 命令 | 用途 |
| --- | --- |
| `pnpm --filter @website-tour/arrow build` | 单独构建箭头包，包名可替换 |
| `pnpm build:packages` | 生成全部包的 ESM 文件和类型声明 |
| `pnpm build` | 检查类型，构建所有包与静态演示页 |
| `pnpm test:all` | 运行所有模块的单元测试 |
| `pnpm test:browser` | 构建并用 Chrome 验证导览和独立模块，可用 `CHROME_PATH` 指定 Chromium |

## 发布前检查

仓库根目录是工作区入口，主包的 npm 说明位于 [packages/tour/README.md](packages/tour/README.md)。在根目录构建后，可以先把主包打到本地检查。

```sh
pnpm build:packages
pnpm --filter @website-tour/core pack --pack-destination ./dist
```

- 压缩包应包含主包 README、MIT 许可证 `LICENSE`、`dist/index.js`、`dist/index.d.ts` 和开发入口 `src/index.ts`。当前各包的 `files` 清单保留了 `dist` 与 `src`。
- 主包的浏览器脚本可单独使用，但 npm 依赖和类型声明仍引用其他包。检查打包后的 `package.json`，确保 `workspace:*` 已替换为版本号，首次发布时先准备好对应版本的依赖包。
- 公开发布前，确认 `@website-tour` 作用域的发布权限、各包版本、许可证与仓库地址。只对计划发布的包解除 `private`，保留工作区根目录的私有设置。

## 许可证

[MIT](LICENSE) © 2026 o3Aries
