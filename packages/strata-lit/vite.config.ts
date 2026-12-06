import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

// Library build for @jieli/strata-lit. Lit is externalized (peer dependency) so
// a consumer's single lit copy is used. SCSS is inlined per component via
// `*.scss?inline` and adopted as `static styles` (see src/components/*.ts).
export default defineConfig({
  build: {
    lib: {
      entry: fileURLToPath(new URL('src/index.ts', import.meta.url)),
      formats: ['es'],
      fileName: 'strata-lit',
    },
    rollupOptions: {
      external: (id) => id === 'lit' || id.startsWith('lit/'),
    },
    sourcemap: true,
  },
});
