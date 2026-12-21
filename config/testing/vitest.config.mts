import { fileURLToPath } from "node:url"
import { svelte, vitePreprocess } from "@sveltejs/vite-plugin-svelte"
import { defineConfig } from "vitest/config"

// Unit tests live alongside source as *.test.ts under src/.
// The Playwright e2e (config/testing/start.test.ts) is excluded — it uses @playwright/test.
// This config sits in config/testing/, so point the root back at the project root.
export default defineConfig({
    root: fileURLToPath(new URL("../../", import.meta.url)),
    plugins: [
        // Compile .svelte imports — some unit tests transitively reach components
        // (e.g. hymnFirstSlide -> popup -> AiChat.svelte), which failed to parse as JS.
        svelte({ preprocess: vitePreprocess() })
    ],
    test: {
        include: ["src/**/*.test.ts"],
        environment: "node",
        setupFiles: ["config/testing/vitest.setup.ts"]
    }
})
