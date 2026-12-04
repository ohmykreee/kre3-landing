// import adapter from '@sveltejs/adapter-auto';
import adapter from '@sveltejs/adapter-static'

import path from 'path'
import { readFileSync } from 'fs'
import { sveltekit } from '@sveltejs/kit/vite'
import { defineConfig } from 'vite'
import cssnano from 'cssnano'
import cssnanoDefaultPreset from 'cssnano/presets/default'
import { staticCopy } from './tools/static-copy.ts'
import { remoteAssets } from './tools/remote-assets.ts'

const target = () => {
  const examplePath = 'src/lib/config/example.ts'
  const defaultPath = 'src/lib/config/default/default.ts'

  try {
    const content = readFileSync(path.resolve(process.cwd(), defaultPath), { encoding: 'utf8' })

    return content && process.env.MODE !== 'test' ? defaultPath : examplePath
  } catch {
    return examplePath
  }
}

export default defineConfig({
  plugins: [
    // The selected config's own `static` directory (`#site-config` sits next to it).
    staticCopy({ from: path.join(path.dirname(target()), 'static') }),
    remoteAssets({
      assetsDir: 'static/assets',
      resolveMode: 'relative',
      awaitDownload: true
    }),

    sveltekit({
      // adapter-auto only supports some environments, see https://svelte.dev/docs/kit/adapter-auto for a list.
      // If your environment is not supported, or you settled on a specific environment, switch out the adapter.
      // See https://svelte.dev/docs/kit/adapters for more information about adapters.
      adapter: adapter({
        // default options are shown. On some platforms
        // these options are set automatically — see below
        pages: 'build',
        assets: 'build',
        precompress: false,
        strict: true
      }),
      paths: { relative: false },
      inlineStyleThreshold: 8192
    })
  ],
  // `#site-config` points at the private config when it exists, otherwise at the bundled
  // example (see `target()` above). Subpath imports in package.json cannot express that
  // fallback, so the alias lives in Vite's own resolver; the matching TypeScript mapping
  // is a `paths` fallback list in tsconfig.json.
  resolve: {
    alias: {
      '#site-config': path.resolve(process.cwd(), target())
    }
  },
  build: {
    sourcemap: false,
    assetsInlineLimit: (filePath) => {
      if (filePath.endsWith('.woff2') || filePath.endsWith('.woff')) {
        return false /* opt out web fonts */
      }
    }
  },
  css: {
    postcss: {
      plugins: [
        cssnano({
          preset: cssnanoDefaultPreset
        })
      ]
    }
  }
})
