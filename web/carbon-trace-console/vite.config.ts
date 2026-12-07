import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "./",
  plugins: [react()],
  build: {
    outDir: "dist",
    sourcemap: false,
    chunkSizeWarningLimit: 750,
    modulePreload: {
      resolveDependencies(_filename, deps) {
        return deps.filter(
          (dep) =>
            !dep.includes("ProjectDocsDrawer") &&
            !dep.includes("project-docs") &&
            !dep.includes("workbench-deep") &&
            !dep.includes("three-postprocessing") &&
            !dep.includes("postprocessing")
        );
      }
    },
    rollupOptions: {
      output: {
        manualChunks(id) {
          const n = id.split("\\").join("/");
          if (
            n.includes("vite/preload-helper") ||
            n.includes("node_modules/react") ||
            n.includes("node_modules/scheduler")
          ) {
            return "vendor-react";
          }
          if (
            n.includes("node_modules/three/examples/jsm/postprocessing") ||
            n.includes("node_modules/three/examples/jsm/shaders") ||
            n.includes("src/graphics/northSeaHighGpuBloom")
          ) {
            return "three-postprocessing";
          }
          if (
            n.includes("src/engines/cbamEngine") ||
            n.includes("src/engines/sha256") ||
            n.includes("src/i18n/") ||
            n.includes("src/utils/studioMotion") ||
            n.includes("src/utils/deterministicReplayCodec")
          ) {
            return "cbam-engine";
          }
          if (
            n.includes("node_modules/three") ||
            n.includes("src/graphics/") ||
            n.includes("src/engines/northSeaActivityDirector") ||
            n.includes("src/engines/northSeaAudioFoley") ||
            n.includes("src/engines/northSeaGuidedTour") ||
            n.includes("src/utils/clientPerfTelemetryGuard") ||
            n.includes("src/components/NorthSeaDecarbStage3D")
          ) {
            return "northsea-stage-3d";
          }
          if (
            n.includes("src/components/WorkbenchDeep") ||
            n.includes("src/components/ScopeSankeySvg") ||
            n.includes("src/components/PhaseOutChartSvg") ||
            n.includes("src/components/PhaseOutRoiPanel") ||
            n.includes("src/components/DppStudioPanel") ||
            n.includes("src/components/SupplierBenchmarkPanel") ||
            n.includes("src/components/SupplyQualityPanel")
          ) {
            return "workbench-deep";
          }
          if (
            n.includes("src/components/ProjectDocsDrawer") ||
            n.includes("src/styles/projectDocs.css") ||
            n.includes("/docs/0")
          ) {
            return "project-docs";
          }
          return undefined;
        }
      }
    }
  }
});
