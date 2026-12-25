import { defineConfig } from "@playwright/test";
export default defineConfig({
  testMatch: "buslog.spec.ts",
  use: { channel: "chrome", baseURL: "http://127.0.0.1:3137" },
  webServer: {
    command: "node node_modules/next/dist/bin/next start -p 3137 --hostname 127.0.0.1",
    url: "http://127.0.0.1:3137",
    reuseExistingServer: true,
  },
});



