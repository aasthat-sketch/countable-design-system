import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  // GitHub Pages serves project sites under /<repo>/; the deploy workflow sets BASE_PATH.
  base: process.env.BASE_PATH || "/",
  server: {
    host: "127.0.0.1",
    port: process.env.PORT ? parseInt(process.env.PORT) : undefined,
    hmr: {
      overlay: false,
    },
  },
  plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    dedupe: ['react', 'react-dom'],
  },
  optimizeDeps: {
    include: ['react', 'react-dom'],
  },
  build: {
    // Ship Microsoft's icon files byte-for-byte. Vite would otherwise rewrite small SVGs
    // (whitespace, quotes) when inlining them as data URIs. Returning undefined keeps
    // Vite's default for every other asset. See src/assets/microsoft-365/README.md.
    assetsInlineLimit: (file) => (file.includes("/src/assets/microsoft-365/") ? false : undefined),
  },
}));
