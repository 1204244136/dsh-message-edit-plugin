import { defineConfig } from 'vitest/config'
import { fileURLToPath } from 'node:url'

const local = (path: string): string => fileURLToPath(new URL(path, import.meta.url))

export default defineConfig({
  resolve: {
    alias: {
      '@deepseek-ai/dsh-client-ui-attachment': local('./tests/stubs/attachment.tsx'),
      '@deepseek-ai/dsh-client-ui-primitives': local('./tests/stubs/primitives.tsx'),
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    clearMocks: true,
    restoreMocks: true,
  },
})
