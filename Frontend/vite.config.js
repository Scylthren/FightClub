import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base: '/FightClub/',
  server: {
    host: true,
    port: 5123,
    strictPort: true,
    watch: { usePolling: true }
  }
})

;
