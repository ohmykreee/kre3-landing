<script module lang="ts">
  import type { DOMPurify as DOMPurifyInstance, WindowLike } from 'dompurify'

  /**
   * Sanitize HTML while prerendering. The site is static, so this runs once at build time
   * (Node) and the sanitized markup is what ends up in `build/`. The browser gets the
   * already-sanitized strings, which is why the branch below is never taken there and why
   * neither DOMPurify nor jsdom ship to the client.
   */
  let sanitizer: DOMPurifyInstance | null = null

  function getSanitizer(): DOMPurifyInstance {
    if (sanitizer) return sanitizer

    // Loaded through Node's CJS loader instead of static imports so the client bundle never
    // contains (or has to resolve) DOMPurify and jsdom. Requires Node 22+ for
    // `process.getBuiltinModule`.
    const getBuiltinModule = (
      globalThis as unknown as {
        process?: {
          getBuiltinModule?: (id: string) => {
            createRequire: (url: string) => (id: string) => unknown
          }
        }
      }
    ).process?.getBuiltinModule

    if (!getBuiltinModule) {
      throw new Error('sanitizeHtml() must run on Node 22+ while prerendering')
    }

    const require = getBuiltinModule('node:module').createRequire(import.meta.url)
    const purify = require('dompurify') as (window: WindowLike) => DOMPurifyInstance
    const { JSDOM } = require('jsdom') as { JSDOM: new (html: string) => { window: unknown } }

    sanitizer = purify(new JSDOM('').window as WindowLike)
    return sanitizer
  }

  /** Pass anything that will be rendered with `{@html}` through this first (SSR only). */
  export function sanitizeHtml(html: string): string {
    if (!import.meta.env.SSR) return html

    return getSanitizer().sanitize(html) as string
  }
</script>

<script lang="ts">
  let { html }: { html: string } = $props()
</script>

<!-- The only place in the app that renders raw HTML. The value is sanitized with DOMPurify
     while prerendering; use `<Html html={...} />` instead of a bare `{@html}` anywhere
     else. -->
<!-- eslint-disable-next-line svelte/no-at-html-tags -->
{@html sanitizeHtml(html)}
