// Vitest runs on its own config: the app's vite.config.js loads the Base44
// plugin, which needs a dev-server context that a test run does not have.
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.{js,jsx}"],
  },
});