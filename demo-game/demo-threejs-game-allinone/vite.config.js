import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  build: {
    target: "chrome66",
    cssTarget: "chrome66",
  },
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
