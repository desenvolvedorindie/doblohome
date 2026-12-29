import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { edgeTtsDevPlugin } from './viteTtsPlugin';

export default defineConfig({
  plugins: [react(), edgeTtsDevPlugin()],
  server: {
    port: 5173,
    open: true,
    host: true
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('three')) return 'vendor-three';
          if (id.includes('@xyflow/react')) return 'vendor-xyflow';
          if (id.includes('lucide-react')) return 'vendor-icons';
          if (id.includes('react-dom') || id.includes('react')) return 'vendor-react';
          return undefined;
        }
      }
    }
  },
  test: {
    // backend/ tem seus próprios testes (node backend/tests/api.test.mjs) e dependências PHP
    exclude: ['node_modules/**', 'backend/**', 'dist/**']
  }
});
