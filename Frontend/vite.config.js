import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { fileURLToPath, URL } from "node:url";

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) {
            return undefined;
          }

          if (id.includes("/vue") || id.includes("\\vue") || id.includes("pinia")) {
            return "vue";
          }

          if (id.includes("chart.js")) {
            return "charts";
          }

          if (id.includes("jspdf")) {
            return "pdf";
          }

          if (id.includes("xlsx")) {
            return "spreadsheet";
          }

          if (id.includes("socket.io-client")) {
            return "realtime";
          }

          return "vendor";
        },
      },
    },
  },
});
