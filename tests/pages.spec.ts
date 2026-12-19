import { readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const DIST = "dist";

function pagePaths(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = join(dir, entry.name);
        if (entry.isDirectory()) return pagePaths(full);
        if (entry.name !== "index.html") return [];
        const folder = relative(DIST, dir).split(sep).join("/");
        return [folder ? `/${folder}/` : "/"];
    });
}

const pages = pagePaths(DIST);

const widths = [
    { name: "phone", width: 320, height: 640 },
    { name: "desktop", width: 1280, height: 800 },
];

test("dist/ has pages (run npm run build first)", () => {
    expect(pages.length).toBeGreaterThan(0);
});

for (const path of pages) {
    for (const size of widths) {
        test(`${path} at ${size.name} width`, async ({ page }) => {
            const errors: string[] = [];
            page.on("console", (message) => {
                if (message.type() === "error") errors.push(message.text());
            });
            page.on("pageerror", (error) => errors.push(error.message));

            await page.setViewportSize({ width: size.width, height: size.height });
            await page.goto(path);

            const axe = await new AxeBuilder({ page })
                .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
                .analyze();
            expect(axe.violations, "axe findings").toEqual([]);

            const sideways = await page.evaluate(
                () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
            );
            expect(sideways, "page scrolls sideways").toBe(false);

            expect(errors, "console errors").toEqual([]);
        });
    }
}
