# Website Tour

原生 TypeScript 编写的网站引导组件。可直接使用 Tour，也可以独立使用[平滑滚动](packages/scroller/README.md)、遮罩、气泡、箭头、定位、布局监听和步骤控制器。

使用 Node 24 和 pnpm 12。首次运行 `pnpm install`，再运行 `pnpm dev`。

- [体验完整引导](http://127.0.0.1:5173/tour.html) · 自定义箭头，跟着高亮编辑和导出明信片，最后看高亮收拢到屏幕中心。
- [接入文档和源码阅读路线](packages/tour/README.md) · 浏览器单文件用法、按步骤配置和替换模块。
- [几何实验室](http://127.0.0.1:5173/) · 保留原有的数学练习和可视化实验。端口变化时以终端输出为准。

## 工作区模块

需要完整引导时使用 `@website-tour/tour`。只画两元素之间的箭头时，直接使用 `@website-tour/arrow`。下面每个包都提供独立入口、类型声明和单文件 ESM 构建产物。

| 包 | 用途 | 直接依赖的工作区包 |
| --- | --- | --- |
| [geometry](packages/geometry/src/index.ts) | 矩形、向量、贝塞尔曲线 | 无 |
| [animation](packages/animation/src/index.ts) | 动画计时、缓动、取消 | 无 |
| [scroller](packages/scroller/README.md) | 元素定位、嵌套平滑滚动、智能居中和取消 | animation |
| [shared](packages/shared/src/index.ts) | SVG 元素和图层 | 无 |
| [controller](packages/controller/src/index.ts) | 步骤状态和结束原因 | 无 |
| [popover](packages/popover/src/index.ts) | 气泡内容、导航按钮和淡入动画 | animation |
| [position](packages/position/src/index.ts) | 高亮范围、气泡定位 | geometry |
| [observer](packages/observer/src/index.ts) | 布局测量和变化监听 | geometry（仅类型） |
| [mask](packages/mask/src/index.ts) | 遮罩镂空、高亮过渡、描边和点击 | animation、shared、geometry（仅类型） |
| [arrow](packages/arrow/src/index.ts) | 连线、尖端和曲线绘制 | geometry、animation、shared |
| [tour](packages/tour/src/tour.ts) | 步骤与各模块的组合调度 | controller、popover、position、observer、mask、arrow、scroller |

在根目录执行 `pnpm --filter @website-tour/arrow build` 即可单独构建箭头包，其他包也可以替换包名后按同样方式构建。运行 `pnpm build:packages` 构建全部包。每个包的 `dist/index.js` 都可以单独复制到原生网页使用，直接包含必要的运行时代码。工作区内开发直接使用源码，包间依赖由各自的 `package.json` 声明。

## 学习进度

| 阶段 | 已经能做什么 |
| --- | --- |
| 第 1–8 题 · 平面几何 | 计算中心、距离、向量和射线与矩形的交点 |
| 第 9–12 题 · 直线箭头 | 连接两个可拖动的矩形，独立调整两端间距和箭头尖形状 |
| 第 13 题 · 线性插值 | 用同一个进度在不同长度的线段上取点 |
| 第 14 题 · 二次贝塞尔曲线 | 在两条线段上分别取点，再在它们的连线上取点 |
| 第 15 题 · 三次贝塞尔曲线 | 复用两个二次曲线点，求出三次曲线上的位置 |
| 第 16 题 · 单位切向量 | 计算箭头在曲线上任意位置的朝向 |
| 第 17 题 · 旋转箭头尖 | 把切向量换成 SVG 旋转角度 |
| 第 18 题 · 曲线绘制动画 | 从起点画到箭头尖，保留原曲线的形状 |

第 18 题之后可以从 [curveFrame](packages/geometry/src/curve.ts) 开始阅读正式实现，接着看 [SVG 箭头](packages/arrow/src/index.ts) 如何将每一帧画出来。

## 第 18 题 · 让曲线跟着箭头一起画出来

打开 [绘制动画实验页](http://127.0.0.1:5173/tangent.html?exercise=18)，点「播放」。第 15 题算出当前点 R，第 16 和 17 题让箭头尖转向。现在要画出从 A 到 R 的那一段曲线。

在 [18-prefix.ts](packages/geometry/exercises/18-prefix.ts) 中实现 `cubicPrefix(a, b, c, d, t)`。返回一个数组，依次放入起点、两个控制点和终点。页面会用这四个点绘制一条深色的 SVG 三次贝塞尔曲线。保留小数，不修改输入。

1. 先试试只把 D 换成 R，拖到 `t = 0.25`。终点对齐了，深色曲线的中间部分也贴着橙色轨迹吗？
2. 回看 [第 15 题的逐层插值](packages/geometry/exercises/15-cubic.ts)。从 A 出发，依次找出每轮插值结果里的第一个点。打开「显示线段 PQ」，看看 P 可以作为什么点。
3. 拖到 `t = 0` 时四点都应落在 A，拖到 `t = 1` 时应还原原曲线。切换到「中途折返」，观察箭头尖消失时已画出的曲线能否保留。

**自检方法**　用 u 表示新曲线的进度。新曲线走到 u 时，应与原曲线走到 t × u 时重合。例如截取到 t = 0.5，新曲线的 u = 0.5 就对应原曲线的 0.25。这里的进度是曲线参数，实际走过的弧长比例可能不同。

在根目录运行 `pnpm exercise:18` 检查 [8 组样例](packages/geometry/exercises/18-prefix.check.ts)。

## 第 17 题 · 让箭头尖跟着曲线转弯

打开 [旋转实验页](http://127.0.0.1:5173/tangent.html?exercise=17)。第 12 题画的箭头尖默认向右，第 15 题决定尖端的位置，第 16 题提供方向。现在轮到你告诉 SVG 的 `rotate` 应该转多少度。

在 [17-angle.ts](packages/geometry/exercises/17-angle.ts) 实现 `getArrowAngle(direction)`。沿用 SVG 默认坐标系，x 向右增大，y 向下增大，顺时针为正。返回 −180° 到 180° 之间的度数。输入为 `null` 或零向量时返回 `null`，让页面隐藏箭头。

| 普通弧线的 t | 方向向量 | 旋转角度 |
| --- | --- | --- |
| 0 | (0, 1) | 90° |
| 0.25 | (0.6, 0.8) | 约 53.13° |
| 0.5 | (1, 0) | 0° |
| 1 | (0, −1) | −90° |

1. 先拖动滑块对照表格。向右时的 `0` 和折返时的 `null` 在 JavaScript 里都能让 `if (angle)` 跳过，怎样区分它们？
2. 试试 `Math.atan2(y, x)`。它保留了两个分量的正负号，可以区分左上和右下。它返回弧度，半圈是 π 弧度，也等于 180°。想想该乘以多少才能把弧度换成度。
3. 保存后点「播放」，观察深色箭头能否始终和橙色箭头同向。页面显示两位小数，函数里请保留完整精度。运行 `pnpm exercise:17` 检查 [9 组样例](packages/geometry/exercises/17-angle.check.ts)。

## 第 16 题 · 曲线上，箭头朝哪边？

打开 [切线实验页](http://127.0.0.1:5173/tangent.html)。回看 [第 15 题](packages/geometry/exercises/15-cubic.ts) 最后一次插值，蓝点 P 就是 `abc`，绿点 Q 就是 `bcd`，橙色圆环 R 是 `cubicPoint` 返回的位置。拖动进度，观察从 P 指向 Q 的线段和橙色箭头。

**数学线索**　用 R(t) 表示曲线上的位置。R′(t) 读作 R 对 t 的导数，表示 t 增大时，位置在这一瞬间的变化率。对三次贝塞尔曲线，有

$$R'(t) = 3\bigl(Q(t) - P(t)\bigr)$$

这里的 3 来自曲线的次数。它会把向量拉长三倍，方向保持不变。想一想，如果最后只需要长度为 1 的方向，计算时还需要乘 3 吗？

1. 在普通弧线的 `t = 0.25` 处，P 是 (112.5, 117.5)，Q 是 (187.5, 217.5)。先手算从 P 到 Q 的位移和长度，再对照页面上的单位切向量。
2. 在 [16-tangent.ts](packages/geometry/exercises/16-tangent.ts) 中实现 `cubicTangent(a, b, c, d, t)`。给定 0 到 1 之间的 t，返回沿 t 增大方向的单位向量，不修改输入。保存后观察深色箭头能否和橙色箭头同向。
3. 切换到「中途折返」。用滑块的左右方向键比较 0.49、0.50 和 0.51。P 和 Q 重合时，一阶导数为零，无法用它确定朝向。本题约定返回 `null`，注意已有的 `normalize` 对零向量的处理。

在根目录运行 `pnpm exercise:16` 检查 [10 组样例](packages/geometry/exercises/16-tangent.check.ts)。

## 第 15 题 · 三次贝塞尔曲线

对照 [15-cubic.ts](packages/geometry/exercises/15-cubic.ts) 的两种写法。第一种分别计算 ABC 和 BCD 上的二次曲线点，再插值一次。第二种逐层计算，复用了 BC 上的点。运行 `pnpm exercise:15` 检查两种写法的结果。

## 第 14 题 · 三次插值，画出一条二次贝塞尔曲线

打开 [二次曲线实验页](http://127.0.0.1:5173/quadratic.html)，拖动方块 B。起点 A 和终点 C 保持不动，控制点 B 决定曲线向哪边弯。选中 B 后可用方向键微调，按住 Shift 每次移动 10 个单位。

点击「复位」，保持进度 `t = 0.25`。第一轮沿用第 13 题的两个点，P 在 AB 的四分之一处，Q 在 BC 的四分之一处。连接 P 和 Q，在这条新线段上从 P 朝 Q 再走四分之一，就得到橙色圆环 R。

| t | P | Q | R |
| --- | --- | --- | --- |
| 0.25 | (100, 175) | (300, 55) | (150, 145) |
| 0.5 | (160, 130) | (320, 70) | (240, 100) |

这种逐层插值的方法叫德卡斯特里奥算法（de Casteljau）。这里的 t 控制每次插值的比例，曲线上走过的弧长比例通常与 t 不同。

1. 在 [14-quadratic.ts](packages/geometry/exercises/14-quadratic.ts) 里用三次 `lerpPoint` 实现 `quadraticPoint(a, b, c, t)`，返回 R 的坐标。三个调用使用同一个 t。
2. 保存后点「播放」，观察深色点是否始终在橙色圆环的中心。试着把 B 拖到 AC 连线上，看曲线有什么变化。
3. 在根目录运行 `pnpm exercise:14` 验证 [7 组样例](packages/geometry/exercises/14-quadratic.check.ts)。第一次运行会提示练习函数尚未实现。

## 第 13 题 · 同样走了 25%，走过的距离一样吗？

打开 [线性插值实验页](http://127.0.0.1:5173/lerp.html)，先把滑块拉到 0，再点「播放」。蓝环从 A 出发，绿环从 B 出发。两者用相同的时间走完全程。

在 [13-lerp.ts](packages/geometry/exercises/13-lerp.ts) 里完成 `lerpPoint(a, b, t)`，返回当前点的坐标。`t` 表示已经走完全程的比例，范围是 0 到 1。起点和终点可以重合，保留小数，不修改输入。

| 进度 t | A → B，长 300 | B → C，长 100 |
| --- | --- | --- |
| 0 | (40, 220) | (280, 40) |
| 0.25 | (100, 175) | (300, 55) |
| 1 | (280, 40) | (360, 100) |

1. 先算 A 到 B 的位移。走到四分之一处时，横向和纵向分别走了多少？纵坐标应该增加还是减少？
2. 对比 `moveTowards` 的第三个参数。给它传入 0.25 会走多远？如何用现有几何函数表达“走完全程的四分之一”？
3. 保存后观察两个橙色点，检查它们是否始终与参考圆环重合。运行 `pnpm exercise:13` 验证 [6 组样例](packages/geometry/exercises/13-lerp.check.ts)。初始的占位错误会让这六组检查失败。

想一想，如果连接两个移动的圆环，再沿这条新线段按同一个 t 取点，这个点会走出什么形状？

## 第 12 题 · 画出自己的箭头尖

打开 [SVG 箭头实验页](http://127.0.0.1:5173/arrow.html)，选「我的路径」。在 [12-arrow-head.ts](playground/12-arrow-head.ts) 实现 `getArrowHeadPath(width, height)`，返回一个朝右的实心三角形的路径字符串。

画布上的箭头会旋转，但放大图始终朝右。放大图展示了 SVG 标记（`<marker>`）自己的坐标系。练习分三步：

1. 看图找到左上角、右边中点和左下角。把图里的 16 和 12 分别换成 `width` 和 `height` 来思考，尖端的纵坐标是多少？
2. 用一个 `M` 和两个 `L` 依次经过三个顶点。最后加 `Z`，它会自动连回起笔位置，不需要再写一组坐标。
3. 保存文件，看放大图里的形状能否覆盖三个标记点。拖动矩形，再切换水平、竖直和反向，确认尖端始终贴着线段终点。返回空字符串可以恢复默认箭头尖。

在 [arrow.html](playground/arrow.html) 中找到 `id="custom-tip"`。`refX`、`refY` 决定局部坐标中的哪个点对齐线段终点，`orient="auto"` 让箭头尖随路径末端方向旋转。加练时试着多加一个顶点，让三角形的底边向内凹。

## 第 11 题 · 调整箭头间距

第九题先求边界交点，[applyArrowGap](packages/geometry/exercises/11-arrow-gap.ts) 再从两端向内移动，最后第十题把新端点画成线段。橙色空心圆标出原来的交点，间距按 SVG 画布单位计算。

选「水平」，把两端间距调到 0，此时两点相距 90。再把起点间距设为 10、终点间距设为 15，观察两个端点各自移动了多少。两端都设为 45 时，线段用尽，画布会隐藏箭头。反向后，间距始终跟随起点和终点。

运行 `node packages/geometry/exercises/11-arrow-gap.test.ts` 可单独验证间距函数。

## 第 10 题 · 用 SVG 画出第一支箭头

打开 [SVG 箭头实验页](http://127.0.0.1:5173/arrow.html)，也可以从首页右上角进入。拖动两个矩形，观察灰色的中心连线和橙色的参考箭头。方向键每次移动 1 个单位，按住 Shift 每次移动 10 个单位。

在 [10-arrow.ts](playground/10-arrow.ts) 里完成 `getArrowPath`。把两端间距调到 0 可以复现第九题的原始端点。返回值是一段 SVG 路径字符串，页面会把它放进 `<path>` 的 `d` 属性。箭头尖已经配好，会自动跟随路径末端的方向。

| 命令 | 含义 | 示例 |
| --- | --- | --- |
| `M x y` | 抬笔，移动到指定坐标 | `M 10 20` |
| `L x y` | 落笔，从当前位置画直线到指定坐标 | `L 70 40` |

1. 先用纸笔预测 `M 10 20 L 70 40` 会画出什么。这里的大写命令使用画布上的绝对坐标。
2. 将固定数字换成 `start` 和 `end` 的坐标。保存后观察「我的路径」，实心点表示起点，空心点标记待对齐的终点。右侧坐标只显示到小数点后两位，绘制时请保留原始精度。
3. 试试水平、竖直、斜向和反向，再自由拖动。页面检查起点、终点和路径长度。矩形相接或重叠时，实验页会暂时隐藏箭头，拉开即可继续。

可选探索：将 `M` 和 `L` 后的两组坐标对调。线段覆盖的区域没变，箭头尖为什么换了一端？

## 第 9 题 · 连接两个矩形

气泡 A 指向按钮 B。沿两个中心的连线，只画 A 和 B 边界之间的那一段。浏览器坐标向右、向下递增。

![箭头从 A 的右边出发，落在 B 的上边。灰色虚线是矩形内部的辅助线。](packages/geometry/exercises/09-arrow.svg)

| 矩形 | 左上角 | 宽 × 高 | 中心 |
| --- | --- | --- | --- |
| A | (0, 0) | 100 × 80 | (50, 40) |
| B | (190, 120) | 120 × 40 | (250, 140) |

在 [09-arrow.ts](packages/geometry/exercises/09-arrow.ts) 中实现 `getArrowEndpoints(from, to)`。返回 `{ start, end }`，两个点分别在起始矩形和目标矩形朝向对方的边上。任一矩形宽高非正或两中心重合时返回 `null`。这题先练习分离的矩形，重叠和接触时如何画箭头留到后面讨论。

先试水平连接。再看图里的斜线，从 A 到 B，每向右走 2 个单位就向下走 1 个单位。走到 A 的右边时，纵坐标是多少？再从 B 的中心往回走，先碰到哪条边？

提示：复用 [第八题的求交函数](packages/geometry/src/index.ts)。想想求箭头终点时，射线从哪里出发、朝哪里走。

在工程根目录运行 `pnpm exercise:09` 检查 [6 组样例](packages/geometry/exercises/09-arrow.test.ts)。运行 `pnpm test:all` 一并检查所有练习和工作区单元测试。

## 第 3 题 · 箭头应该朝哪边？

气泡的连接点是 A(2, 3)，按钮的连接点是 B(6, 6)。交换起点和终点后，`getDistance` 两次都返回 5。画箭头时，怎样区分这两个方向？

在 [几何源码](packages/geometry/src/index.ts) 中实现 `getVector(from, to)`。返回的 `x` 表示水平位移，`y` 表示竖直位移。沿用浏览器坐标系，向右为正，向下为正。保留小数，不修改输入。

| 起点 | 终点 | 预期向量 |
| --- | --- | --- |
| (2, 3) | (6, 6) | (4, 3) |
| (6, 6) | (2, 3) | (−4, −3) |
| (2, 3) | (2, 3) | (0, 0) |

1. 先在纸上画一支从 (−2, 5) 指向 (3, 1) 的箭头，预测两个分量各自的正负。
2. 在根目录运行 `pnpm test:watch`，检查 [5 个向量测试](packages/geometry/test/vector.test.ts) 是否通过。
3. 加练：将 A、B 同时向右移 20、向上移 10。向量会变吗？先写下猜想，再自己补一条测试。

思考一下，`Point` 和 `Vector` 都有 `x` 和 `y`。如果把按钮的位置直接当成位移传给画箭头的函数，当前的类型定义能帮你发现这个错误吗？

## 第 1 题 · 矩形中心点实验页

使用 Node 24 和 pnpm 12。在根目录执行以下命令。初次拉取工程时先运行 `pnpm install`。

```sh
pnpm dev
```

1. 打开终端显示的本地地址。在图上点出你猜的中心，或用输入框填写精确坐标。橙色点表示你的猜测，点击「显示预期中心」查看蓝色圆环。
2. 切换到「负坐标」。如果把整个矩形向右移动 20 个单位，中心点会怎么变？再看「奇数宽高」，想想坐标是否必须是整数。
3. 另开一个终端运行 `pnpm test:watch`，查看 `getCenter` 的四个测试结果。
4. 对照 [getCenter](packages/geometry/src/index.ts) 的实现，观察页面上的绿色返回点。
5. 四个样例通过后，在 [cases.ts](packages/geometry/test/cases.ts) 里为自己加一道题。例如把宽和高同时设为零，先写下预期值再运行。图中可见范围约为 x 从 −120 到 360，y 从 −80 到 260。

## 如何走到自定义箭头

每次只解决一个看得见的问题。以下是建议的研究顺序。

| 动手做 | 观察与思考 |
| --- | --- |
| 将矩形平移，比较两次中心坐标 | 哪些量描述位置，哪些量描述尺寸？ |
| 在实验页加第二个矩形，用 SVG 直线连接两个中心 | 为什么线段会穿过两个矩形的内部？ |
| 把连线端点移到两个矩形的边界 | 水平、竖直、斜向和中心重合时各会发生什么？ |
| 给 SVG 路径加箭头并尝试曲线 | 改变控制点时，箭头尖端应该朝哪个方向？ |
| 换成真实页面中的两个按钮 | 滚动或缩放后，两个端点和 SVG 仍在同一坐标系吗？ |

等连线能独立工作，再考虑怎样抽出 Arrow 模块。先用真实的第二种箭头样式检验自定义接口。

## 工程入口

- [几何源码](packages/geometry/src/index.ts) 只处理数字。独立的 [编译配置](packages/geometry/tsconfig.json) 不加载 DOM 类型。
- [测试](packages/geometry/test/center.test.ts) 用 Node 内置测试工具运行 TypeScript 源码。可以直接运行 `pnpm test` 做单次检查。
- [实验页](playground/main.ts) 负责图形和交互。开发时 Vite 直接读取几何包的源码。
- `pnpm typecheck` 检查类型。`pnpm build` 构建全部工作区包、类型声明和静态实验页。
- `pnpm test:browser` 构建后用本机 Chrome 测试五步演示和独立 JS 文件。使用其他 Chromium 浏览器时可以设置环境变量 `CHROME_PATH` 指向浏览器可执行文件。
