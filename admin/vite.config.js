import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  esbuld: {
    loader: "jsx",
    include: /src\/.*\.js$/,
  },
  server: { port: 5174 },
});
