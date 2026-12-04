import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "/carbon-trace-esg/",
  plugins: [react()],
  build: {
    outDir: "dist",
    sourcemap: false,
    chunkSizeWarningLimit: 650,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/three")) {
            return "vendor-three";
          }
          if (id.includes("node_modules/react")) {
            return "vendor-react";
          }
          if (id.includes("src/engines/cbamEngine") || id.includes("src/engines/sha256")) {
            return "cbam-engine";
          }
          return undefined;
        }
      }
    }
  }
});
