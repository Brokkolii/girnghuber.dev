// Contrast of the colour tokens in src/styles/tokens.css (WCAG 2.2:
// 4.5:1 for text, 3:1 for focus rings and control borders).
// Design document 6.4. Contrast through the CRT overlay is measured separately.

import { readFileSync } from "node:fs";

const PAIRS = [
    ["--color-text", "--color-bg", 4.5],
    ["--color-text", "--color-surface", 4.5],
    ["--color-text-muted", "--color-bg", 4.5],
    ["--color-text-muted", "--color-surface", 4.5],
    ["--color-link", "--color-bg", 4.5],
    ["--color-link", "--color-surface", 4.5],
    ["--color-link-hover", "--color-bg", 4.5],
    ["--color-error", "--color-bg", 4.5],
    ["--color-selection-text", "--color-selection-bg", 4.5],
    ["--color-focus", "--color-bg", 3],
    ["--color-focus", "--color-surface", 3],
];

const css = readFileSync("src/styles/tokens.css", "utf8");
const tokens = Object.fromEntries(
    [...css.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi)].map(([, name, value]) => [name, value.trim()]),
);

function resolve(name, seen = []) {
    const value = tokens[name];
    if (value === undefined) throw new Error(`unknown token ${name}${seen.length ? ` (via ${seen.join(" → ")})` : ""}`);
    const reference = /^var\((--[a-z0-9-]+)\)$/i.exec(value);
    if (reference) return resolve(reference[1], [...seen, name]);
    if (!/^#[0-9a-f]{6}$/i.test(value)) throw new Error(`${name}: "${value}" is not a #rrggbb colour`);
    return value;
}

function luminance(hex) {
    const [r, g, b] = [1, 3, 5].map((i) => {
        const c = parseInt(hex.slice(i, i + 2), 16) / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(a, b) {
    const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (light + 0.05) / (dark + 0.05);
}

const failures = [];
console.log("Contrast:");
for (const [fg, bg, minimum] of PAIRS) {
    const value = ratio(resolve(fg), resolve(bg));
    const line = `  ${fg} on ${bg}: ${value.toFixed(1)}:1 (needs ${minimum}:1)`;
    console.log(line);
    if (value < minimum) failures.push(line.trim());
}

if (failures.length > 0) {
    console.error(`\n${failures.length} pair(s) below the minimum:`);
    for (const f of failures) console.error(`  ${f}`);
    process.exit(1);
}
