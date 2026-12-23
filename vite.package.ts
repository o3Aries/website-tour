import { resolve } from 'node:path'
import { defineConfig } from 'vite'

// pnpm 在各包目录中运行构建。依赖直接取工作区源码，单独构建任意包无需预编译其他包。
export default defineConfig({
  resolve: { conditions: ['development', 'module', 'browser'] },
  build: {
    lib: {
      entry: resolve('src/index.ts'),
      formats: ['es'],
      fileName: () => 'index.js',
    },
    minify: false,
  },
})
