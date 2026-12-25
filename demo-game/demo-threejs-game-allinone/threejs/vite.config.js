import { defineConfig, transformWithOxc } from "vite";

const DEV_TARGET = "chrome66";

function chrome66DevPlugin() {
  return {
    name: "chrome66-dev",
    apply: "serve",
    transformIndexHtml() {
      return [
        {
          tag: "script",
          attrs: { src: "/js/chrome66-polyfill.js" },
          injectTo: "head-prepend",
        },
      ];
    },
    async transform(code, id) {
      const filepath = id.split("?")[0];
      const isJs =
        /\.[cm]?js$/.test(filepath) ||
        filepath.includes("/vite/dist/client/") ||
        id.includes("/@vite/client");
      if (!isJs) return null;

      const filename = filepath.endsWith(".mjs")
        ? filepath.replace(/\.mjs$/, ".js")
        : filepath;
      const result = await transformWithOxc(code, filename, {
        target: DEV_TARGET,
      });
      return {
        code: result.code,
        map: result.map,
      };
    },
  };
}

export default defineConfig({
  base: "./",
  plugins: [chrome66DevPlugin()],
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
