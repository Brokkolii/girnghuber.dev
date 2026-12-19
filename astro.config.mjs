// @ts-check
import { defineConfig } from "astro/config";

// Settings explained in design-document.md, sections 5.6 and 10.
export default defineConfig({
    trailingSlash: "always",
    build: {
        inlineStylesheets: "never",
    },
    vite: {
        build: {
            assetsInlineLimit: 0,
        },
    },
});
