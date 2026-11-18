import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // In dev the Spring Boot API runs separately; proxying avoids CORS entirely.
    proxy: {
      "/api": "http://localhost:8080",
    },
  },
});
