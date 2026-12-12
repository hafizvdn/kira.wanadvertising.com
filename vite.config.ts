import { execSync } from 'node:child_process'
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import pkg from './package.json' with { type: 'json' }

// Version = package.json major.minor + number of commits on this branch, so every push to main
// bumps it by itself. Falls back to package.json's own version where git history isn't available.
const git = (args: string) => {
  try { return execSync(`git ${args}`, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() } catch { return '' }
}
const commit = git('rev-parse --short HEAD')
const count = git('rev-parse --is-shallow-repository') === 'false' ? git('rev-list --count HEAD') : ''
const [major, minor, patch] = pkg.version.split('.')
const version = `v${major}.${minor}.${count || patch}`

export default defineConfig({
  plugins: [react(), tailwindcss()],
  define: { __APP_VERSION__: JSON.stringify(commit ? `${version} (${commit})` : version) },
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, './src') },
  },
})
