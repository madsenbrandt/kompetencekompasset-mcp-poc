import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import { resolve } from "node:path";

export default defineConfig({
  plugins: [viteSingleFile()],

  build: {
    outDir: "dist",
    emptyOutDir: true,
    assetsInlineLimit: 1000000,

    rollupOptions: {
      input: resolve(process.cwd(), "competencies.html")
    }
  }
});
