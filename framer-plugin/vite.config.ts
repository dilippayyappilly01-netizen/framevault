import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import basicSsl from "@vitejs/plugin-basic-ssl"
import framer from "vite-plugin-framer"

export default defineConfig({
  base: "./",
  plugins: [react(), basicSsl(), framer()],
  server: {
    cors: true,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
      "Access-Control-Allow-Private-Network": "true",
    },
  },
  build: {
    target: "ES2022",
  },
})
