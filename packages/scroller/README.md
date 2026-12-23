# 独立滚动模块

在工作区内可直接导入 `@website-tour/scroller`。运行 `pnpm --filter @website-tour/scroller build` 后也可以把 `dist/index.js` 复制到任意原生页面，通过 `<script type="module">` 导入。单文件已包含计时和缓动代码，无需创建 Tour。

```js
import { createScroller } from '@website-tour/scroller'

const scroller = createScroller()
const target = document.querySelector('#chapter-3')
if (target) {
  const result = await scroller.scrollTo(target, {
    behavior: 'smooth',
    block: 'center',
    duration: 400,
    easing: t => 1 - (1 - t) ** 3,
  })
  if (result === 'finished') console.log('已定位到第三章')
}
```

同一个实例再次调用 `scrollTo` 会取消上一次滚动，从当前位置开始。也可以调用 `scroller.cancel()` 停在当前位置，用 `scroller.running` 判断是否正在滚动。互不相关的滚动区域可以各建一个实例。

| 选项 | 默认值 | 含义 |
| --- | --- | --- |
| `behavior` | `'smooth'` | `'instant'` 直接定位。系统偏好减少动态效果时也会直接定位 |
| `block` | `'smart'` | 纵向。完整可见时不动，越界时尽量居中。也可选 `'center'`、`'nearest'`、`'start'`、`'end'` |
| `inline` | `'nearest'` | 横向。可选 `'nearest'`、`'center'`、`'start'`、`'end'` |
| `margin` | `0` | 在元素的 `scroll-margin` 之外，每边额外预留的像素 |
| `duration` | `400` | 毫秒。设为 0 可直接定位 |
| `easing` | `easeInOut` | 将 0 到 1 的时间进度映射为滚动进度 |

`scrollTo` 返回 Promise。到达可滚动范围内的终点或无需移动时返回 `'finished'`，中途取消时返回 `'cancelled'`，元素未连接到页面或失去布局框时返回 `'missing'`。请在目标挂载后调用。

模块按从内到外的顺序计算各层滚动容器的位移，考虑 `scroll-padding` 和页面边界，再用同一进度驱动各层滚动。动画结束时重新测量一次，处理途中图片加载造成的位置变化。适用于同一文档内的常规横排布局。

## 许可证

MIT © 2026 o3Aries。完整许可条款见安装包中的 `LICENSE` 文件。
