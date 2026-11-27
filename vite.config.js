import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
  plugins: [react()],
  server: { allowedHosts: true },
  build: {
    target: 'es2022',
    rollupOptions: { output: { manualChunks: { ethers: ['ethers'], react: ['react', 'react-dom'] } } }
  }
});
