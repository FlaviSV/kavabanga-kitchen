import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

export default defineConfig({
  root: fileURLToPath(new URL("./frontend", import.meta.url)),
  build: {
    outDir: fileURLToPath(new URL("./dist-local", import.meta.url)),
    emptyOutDir: true,
  },
});
