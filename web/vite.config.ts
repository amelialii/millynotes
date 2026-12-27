// Vite config. The base path is VITE_BASE_PATH from the shell (CI), then web/.env.production,
// then relative for builds. Dev may read files from the whole repo so the vault can be imported.

import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'
import { noteDates } from './plugins/noteDates'
import { notesGraph } from './plugins/notesGraph'

export default defineConfig(({ command, mode }) => {
  const fileEnv = loadEnv(mode, process.cwd(), '')
  const base =
    process.env.VITE_BASE_PATH ||
    fileEnv.VITE_BASE_PATH ||
    (command === 'build' ? './' : '/')

  return {
    base,
    plugins: [
      react(),
      notesGraph(),
      noteDates(),
      {
        name: 'build-sha-marker',
        transformIndexHtml(html) {
          const sha = process.env.GITHUB_SHA
          const marker = sha
            ? `<!-- build-sha:${sha.slice(0, 7)} -->`
            : '<!-- build-sha:local -->'
          return html.replace('<head>', `<head>\n    ${marker}`)
        },
      },
    ],
    server: {
      fs: {
        allow: [path.resolve(__dirname, '..')],
      },
    },
  }
})
