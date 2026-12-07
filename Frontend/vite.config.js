import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base: '/FightClub/',
  build: {
    // The 3D notebook chunk is ~935 kB, almost all three.js and its helpers.
    // It's lazy-loaded only when the notebook is opened (App.jsx), so the
    // landing page and channel reader stay at ~170 kB.
    chunkSizeWarningLimit: 1000,
  },
  server: {
    host: true,
    port: 5123,
    strictPort: true,
    watch: { usePolling: true }
  }
})

;
