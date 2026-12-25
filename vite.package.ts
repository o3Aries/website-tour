import { resolve } from 'node:path'
import { defineConfig } from 'vite'

// Resolve workspace sources so each package can build without prebuilding its dependencies.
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
