import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Requests to /api go to the Express server, so the client never hard-codes its address.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
});
