import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';

// Vite config for React + FastAPI backend on port 8000.
// We proxy `/ws` and `/health` during development so the frontend
// can just talk to the same origin as the dev server.

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/ws': {
        target: 'ws://localhost:8000',
        ws: true,
        changeOrigin: true
      },
      '/health': {
        target: 'http://localhost:8000',
        changeOrigin: true
      }
    }
  }
});

