import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

export default defineConfig({
  // 预览和完整 Tour 共用同一份源码，避免合入多份预打包的箭头与几何模块。
  resolve: { conditions: ['development', 'module', 'browser'] },
  build: {
    rolldownOptions: {
      input: ['index.html', 'tour.html']
        .map(name => fileURLToPath(new URL(name, import.meta.url))),
    },
  },
})
