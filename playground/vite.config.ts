import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

export default defineConfig({
  // Share workspace sources so the preview and the tour use the same arrow and geometry modules.
  resolve: { conditions: ['development', 'module', 'browser'] },
  build: {
    rolldownOptions: {
      input: ['index.html', 'tour.html']
        .map(name => fileURLToPath(new URL(name, import.meta.url))),
    },
  },
})
