import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  server: {
    host: true,
    port: 5500,
    strictPort: true,
  },
  preview: {
    host: true,
    port: 5500,
    strictPort: true,
  },
});
