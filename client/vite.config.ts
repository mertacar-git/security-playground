import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

/** API ile aynı PORT ortam değişkeni; yoksa 4000. */
const apiPort = process.env.PORT || "4000";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      /** Geliştirmede /api isteklerini Express’e yönlendir */
      "/api": `http://127.0.0.1:${apiPort}`,
    },
  },
});
