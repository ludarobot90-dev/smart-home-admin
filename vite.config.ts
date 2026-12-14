import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"
import path from "node:path"

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  server: {
    host: "0.0.0.0",
    proxy: {
      "/v1": { target: "http://192.168.32.19:3011", changeOrigin: true },
      "/v1/ws": { target: "ws://192.168.32.19:3011", ws: true },
      "/api": { target: "http://192.168.32.19:3011", changeOrigin: true },
      "/api/ws": { target: "ws://192.168.32.19:3011", ws: true },
    },
  },
})
