import { defineConfig } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import react from "@vitejs/plugin-react-swc";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  base: "./",
  plugins: [react()],
  server: {
    port: 3000,
    open: false,
    // The document editor (dokument.html) needs the API on its own origin,
    // otherwise the admin session cookie isn't sent.
    proxy: { "/api": "http://localhost:3002" },
  },
  resolve: {
    alias: {
      components: path.resolve(__dirname, "./src/components"),
      utils: path.resolve(__dirname, "./src/utils"),
      hooks: path.resolve(__dirname, "./src/hooks"),
      src: path.resolve(__dirname, "./src"),
      plugins: path.resolve(__dirname, "./src/plugins"),
    },
  },
  build: {
    target: "baseline-widely-available",
    outDir: "build",
    assetsDir: "static",
    sourcemap: false,
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, "./index.html"),
        dokument: path.resolve(__dirname, "./dokument.html"),
      },
      output: {
        manualChunks: {
          "app-core": ["./src/components/App.jsx"],
        },
      },
    },
  },
  esbuild: {
    // Allow both JS/JSX and TS/TSX in src
    loader: "tsx",
    include: /src\/.*\.[tj]sx?$/,
    exclude: [],
  },
});
