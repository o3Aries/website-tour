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

主包名为 `@website-tour/core`。工作区内可以直接导入，外部项目可用 `npm install @website-tour/core` 安装已发布的版本。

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

## 批量更新版本号

在仓库根目录运行 `pnpm bump`，按提示输入包编号或包名，多个选项用空格或逗号分隔。选择升级类型或输入目标版本，预览后输入 `y` 确认。选包时直接回车会取消操作。

也可以在版本后直接列出包名，省略包名时会更新全部子包。命令行模式直接写入，先加 `--dry-run` 可只看预览。

```sh
pnpm bump patch arrow core --dry-run
pnpm bump patch arrow core
pnpm bump 0.2.0 mask
```

| 命令 | 效果（以 0.1.0 为例） |
| --- | --- |
| `pnpm bump patch` | 各包补丁版本加一，得到 `0.1.1` |
| `pnpm bump minor` | 各包次版本加一，得到 `0.2.0` |
| `pnpm bump major` | 各包主版本加一，得到 `1.0.0` |
| `pnpm bump 0.2.0` | 将所有子包统一到指定版本，适用于当前版本不一致的情况 |

包名可写短名 `arrow` 或完整名称 `@website-tour/arrow`。主包 `packages/tour` 对应 `core`。只选 `arrow` 时不会联动升级 `core`，如果完整导览也要包含新版箭头，请同时选择这两个包并重新构建。

命令保留根目录配置和 `workspace:*` 依赖，不会提交 Git、创建标签或发布到 npm。

## 发布前检查

仓库根目录是工作区入口，主包的 npm 说明位于 [packages/tour/README.md](packages/tour/README.md)。在根目录构建后，可以先把主包打到本地检查。

```sh
pnpm build:packages
pnpm --filter @website-tour/core pack --pack-destination ./dist
```

- 压缩包应包含主包 README、MIT 许可证 `LICENSE`、`dist/index.js`、`dist/index.d.ts` 和开发入口 `src/index.ts`。当前各包的 `files` 清单保留了 `dist` 与 `src`。
- 主包的浏览器脚本可单独使用，但 npm 依赖和类型声明仍引用其他包。检查打包后的 `package.json`，确保 `workspace:*` 已替换为版本号，首次发布时先准备好对应版本的依赖包。
- 公开发布前，确认 `@website-tour` 作用域的发布权限、各包版本、许可证与仓库地址。只对计划发布的包解除 `private`，保留工作区根目录的私有设置。

## 批量发布到 npm

在已登录 npm 的本机使用仓库指定的 pnpm 12.15.0。先用 `pnpm bump` 更新需要发布的版本，提交改动，保持发布分支的工作区干净。发布命令沿用当前版本，不会自动改版本或提交 Git。

```sh
pnpm release --dry-run            # 预览所有子包，不上传
pnpm release                      # 按编号或包名多选，输入 all 全选
pnpm release arrow core           # 只选这两个包
pnpm release --all                # 选择全部子包
pnpm release core --tag beta      # 使用 beta 标签
pnpm release --all --stage-only   # 上传暂存包，留到 npm 网页审批
```

默认发布前，脚本会先用 `pnpm whoami` 显示当前 npm 账号。预览和仅暂存模式跳过这项检查，以兼容仅对作用域生效的登录配置。脚本会运行单元测试、类型检查和构建，再查询 npm，跳过已发布的版本。如果选中的包依赖尚未发布的工作区版本，脚本会提示补选。预发布版本请显式指定 `--tag beta` 等标签，正式版默认使用 `latest`。

核对包名、版本和标签后输入 `y` 才会上传，直接回车取消。默认只审批本次上传返回的暂存编号，审批通过的版本会公开发布。[pnpm 批量审批](https://pnpm.io/cli/stage)会尝试复用本次双重认证，过期时可能需要再次验证。

使用 `--stage-only` 后，在 npm 的 **Staged Packages** 页面选择对应版本并批量审批。首次暂存全新包名时，npm 会创建公开的占位版本，详见 [npm 暂存发布说明](https://docs.npmjs.com/staged-publishing/)。如果流程中断，先运行 `pnpm stage list --registry=https://registry.npmjs.org/` 核对待审版本，再决定是否继续审批。

### 暂存时收到 401 Unauthorized

在发布用的终端进入项目根目录，用项目指定的 pnpm 重新登录并检查待审列表。

```sh
pnpm login --registry=https://registry.npmjs.org/
pnpm whoami --registry=https://registry.npmjs.org/
pnpm stage list --registry=https://registry.npmjs.org/
```

确认账号有对应包的发布权限。已经暂存的版本可直接审批，剩余版本再用 `pnpm release` 选择发布。预览成功只表示能读取版本信息。暂存阶段的 401 无需修改版本号或关闭双重认证。

## 许可证

[MIT](LICENSE) © 2026 o3Aries
