import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { hasPresentationAccount, presentationLogin } from './scripts/presentation-demo.mjs';

export default defineConfig(({ command, mode, isPreview }) => {
  const presentation = command === 'serve' && !isPreview && (mode === 'presentation' || (mode === 'development' && hasPresentationAccount()));
  return {
    plugins: [react(), ...(presentation ? [presentationLogin()] : [])],
    // Roomies uses plain CSS. Skip discovery of ancestor PostCSS configs.
    css: { postcss: { plugins: [] } },
    // React Native Web's animation cleanup expects the Node-style global alias.
    define: { global: 'globalThis', __ROOMIES_PRESENTATION__: JSON.stringify(presentation) },
    test: {
      include: ['app/**/*.test.{ts,tsx}'],
    },
    server: {
      fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.roomies-demo/**'] },
      proxy: { '/api': 'http://127.0.0.1:8765' },
      watch: {
        ignored: ['**/.tsupgrader/**'],
      },
    },
    // Prefer web implementations for React Native packages in both Vite and its dependency optimizer.
    optimizeDeps: {
      esbuildOptions: { resolveExtensions: ['.web.mjs', '.mjs', '.web.js', '.js', '.web.ts', '.ts', '.web.tsx', '.tsx', '.json'] },
    },
    resolve: {
      extensions: ['.web.mjs', '.mjs', '.web.js', '.js', '.web.ts', '.ts', '.web.tsx', '.tsx', '.json'],
      alias: {
        // Native icon imports use DOM icons in the web bundle; Expo keeps native icons.
        'lucide-react-native': 'lucide-react',
        'react-native': 'react-native-web',
      },
    },
  };
});
