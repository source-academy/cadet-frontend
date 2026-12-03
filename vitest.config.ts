import react from '@vitejs/plugin-react';
import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    exclude: [...configDefaults.exclude, '**/.worktrees/**'],
    setupFiles: ['./src/setupTests.ts'],
    coverage: {
      reporter: ['text', 'html', 'lcov'],
    },
  },
  resolve: {
    tsconfigPaths: true,
    alias: {
      // File mocks for static assets
      '\\.(jpg|jpeg|png|gif)$': './src/fileMock.ts',
      '\\.svg$': 'identity-obj-proxy',
      '\\.(css|less|sass|scss)$': 'identity-obj-proxy',
      // Module path fixes from original Jest config
      'unist-util-visit-parents/do-not-use-color': './node_modules/unist-util-visit-parents/lib',
      'vfile/do-not-use-conditional-minpath': './node_modules/vfile/lib',
      'vfile/do-not-use-conditional-minproc': './node_modules/vfile/lib',
      'vfile/do-not-use-conditional-minurl': './node_modules/vfile/lib',
    },
  },
});
