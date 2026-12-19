// Checks the built site in dist/ for the rules in design-document.md,
// sections 9 (budgets) and 10 (no inline code, no comments, links with a slash).
// No dependencies on purpose: it runs on every `npm run check`.

import { readdirSync, readFileSync } from "node:fs";
import { extname, join, relative, sep } from "node:path";
import { gzipSync } from "node:zlib";

const DIST = "dist";
const KB = 1024;

// Compressed sizes (gzip), design document 9.
const BUDGETS = {
    html: 14 * KB, // each page
    js: 5 * KB, // all JavaScript together
    css: 6 * KB, // all CSS together
    svg: 3 * KB, // each SVG
    ico: 4 * KB, // each icon
};

// Known problems that may stay for now. Each needs a reason and a step
// by which it is gone; all must be gone by step 25 (todo-r1.md).
const KNOWN_EXCEPTIONS = [
    {
        file: "favicon.ico",
        rule: "budget",
        reason: "200 KB icon from the old site; redone with the new look (step 6 or 7)",
    },
];

const problems = [];
const exceptionsUsed = new Set();

function report(file, rule, message) {
    const exception = KNOWN_EXCEPTIONS.find((e) => e.file === file && e.rule === rule);
    if (exception) {
        exceptionsUsed.add(exception);
        return;
    }
    problems.push(`${file}: ${message}`);
}

function filesIn(dir) {
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = join(dir, entry.name);
        return entry.isDirectory() ? filesIn(full) : [full];
    });
}

const files = filesIn(DIST).map((full) => ({
    path: relative(DIST, full).split(sep).join("/"),
    text: readFileSync(full, "utf8"),
    gzip: gzipSync(readFileSync(full)).length,
}));

const DATA_SCRIPT_TYPES = ["application/json", "application/ld+json", "importmap"];
const OWN_ORIGIN = /^https?:\/\/(www\.)?girnghuber\.dev(?=\/|$)/;

function checkHtml(file) {
    const { path, text } = file;

    for (const [, attributes] of text.matchAll(/<script\b([^>]*)>/gi)) {
        const type = /\stype\s*=\s*["']?([^"'\s>]+)/i.exec(attributes)?.[1]?.toLowerCase();
        const isData = type !== undefined && DATA_SCRIPT_TYPES.includes(type);
        if (!/\ssrc\s*=/i.test(attributes) && !isData) {
            report(path, "inline", "inline <script> (scripts must be files: design document 10)");
        }
    }
    if (/<style\b/i.test(text)) report(path, "inline", "<style> element (stylesheets must be files)");
    if (/<[a-z][^>]*\sstyle\s*=/i.test(text)) report(path, "inline", 'style="…" attribute');
    if (/<[a-z][^>]*\son[a-z]+\s*=/i.test(text)) report(path, "inline", "on…= event handler attribute");
    if (/\s(href|src|action)\s*=\s*["']?\s*javascript:/i.test(text)) report(path, "inline", "javascript: URL");
    if (/<!--/.test(text)) report(path, "comment", "HTML comment");

    for (const [, url] of text.matchAll(/<a\b[^>]*\shref\s*=\s*["']([^"']*)["']/gi)) {
        const local = url.replace(OWN_ORIGIN, "");
        if (!local.startsWith("/") || local.startsWith("//")) continue;
        const pathOnly = local.split(/[?#]/)[0];
        const lastSegment = pathOnly.split("/").pop();
        if (!pathOnly.endsWith("/") && !lastSegment.includes(".")) {
            report(path, "slash", `link without trailing slash: ${url} (design document 5.6)`);
        }
    }
}

for (const file of files) {
    const type = extname(file.path).slice(1).toLowerCase();
    if (type === "html") checkHtml(file);
    if (type === "svg" && /<!--/.test(file.text)) report(file.path, "comment", "SVG comment");
    if ((type === "css" || type === "js") && /\/\*/.test(file.text)) report(file.path, "comment", "/* */ comment");
    if (type === "js" && /(^|\n)\s*\/\//.test(file.text)) report(file.path, "comment", "// comment");
    if (type === "txt" && /(^|\n)\s*#/.test(file.text)) report(file.path, "comment", "# comment");

    if ((type === "html" || type === "svg" || type === "ico") && file.gzip > BUDGETS[type]) {
        report(file.path, "budget", `${(file.gzip / KB).toFixed(1)} KB compressed, budget ${BUDGETS[type] / KB} KB`);
    }
}

// Languages, design document 4.1: English at /, German under /de/, same paths.
const ENGLISH_ONLY = JSON.parse(readFileSync("src/i18n/english-only.json", "utf8"));
const SITE = "https://girnghuber.dev";

function attributesOf(tag) {
    return Object.fromEntries(
        [...tag.matchAll(/([a-z-]+)\s*=\s*"([^"]*)"/gi)].map(([, name, value]) => [name.toLowerCase(), value]),
    );
}

const pages = new Map(
    files
        .filter((f) => f.path.endsWith("index.html") && !f.path.startsWith(".well-known/"))
        .map((f) => ["/" + f.path.replace(/index\.html$/, ""), f]),
);

for (const listed of ENGLISH_ONLY) {
    if (pages.has(`/de${listed}`)) problems.push(`src/i18n/english-only.json: ${listed} exists in German now, remove it from the list`);
    if (!pages.has(listed)) problems.push(`src/i18n/english-only.json: ${listed} is not a page`);
}

for (const [url, file] of pages) {
    const lang = url.startsWith("/de/") ? "de" : "en";
    const other = lang === "en" ? "de" : "en";
    const path = lang === "de" ? url.slice(3) : url;
    const counterpart = lang === "en" ? `/de${path}` : path;

    const htmlLang = /<html\b[^>]*\slang\s*=\s*"([^"]*)"/i.exec(file.text)?.[1];
    if (htmlLang !== lang) report(file.path, "lang", `<html lang="${htmlLang}">, expected "${lang}"`);

    if (lang === "en" && ENGLISH_ONLY.includes(path)) continue;
    if (!pages.has(counterpart)) {
        report(file.path, "lang", `no ${other === "de" ? "German" : "English"} version at ${counterpart} (add it, or list ${path} in src/i18n/english-only.json)`);
        continue;
    }

    const alternates = [...file.text.matchAll(/<link\b[^>]*>/gi)]
        .map(([tag]) => attributesOf(tag))
        .filter((a) => a.rel === "alternate" && a.hreflang);
    const expected = { en: `${SITE}${path}`, de: `${SITE}/de${path}`, "x-default": `${SITE}${path}` };
    for (const [hreflang, href] of Object.entries(expected)) {
        if (!alternates.some((a) => a.hreflang === hreflang && a.href === href)) {
            report(file.path, "lang", `missing <link rel="alternate" hreflang="${hreflang}" href="${href}">`);
        }
    }

    const switches = [...file.text.matchAll(/<a\b[^>]*>/gi)].map(([tag]) => attributesOf(tag));
    if (!switches.some((a) => a.href === counterpart && a.hreflang === other && a.lang === other)) {
        report(file.path, "lang", `missing language link to ${counterpart} (with hreflang and lang "${other}")`);
    }
}

const sizes = {};
for (const type of ["html", "js", "css", "svg", "ico"]) {
    const ofType = files.filter((f) => extname(f.path).slice(1).toLowerCase() === type);
    sizes[type] = {
        count: ofType.length,
        total: ofType.reduce((sum, f) => sum + f.gzip, 0),
        largest: Math.max(0, ...ofType.map((f) => f.gzip)),
    };
}
for (const type of ["js", "css"]) {
    if (sizes[type].total > BUDGETS[type]) {
        problems.push(`all ${type.toUpperCase()}: ${(sizes[type].total / KB).toFixed(1)} KB compressed, budget ${BUDGETS[type] / KB} KB`);
    }
}

console.log("Sizes (gzip):");
for (const [type, { count, total, largest }] of Object.entries(sizes)) {
    if (count === 0) continue;
    const kb = (n) => `${(n / KB).toFixed(1)} KB`;
    console.log(`  ${type.padEnd(4)} ${String(count).padStart(2)} file(s), total ${kb(total)}, largest ${kb(largest)}`);
}
for (const e of exceptionsUsed) console.log(`Known exception: ${e.file} (${e.rule}): ${e.reason}`);
for (const e of KNOWN_EXCEPTIONS) {
    if (!exceptionsUsed.has(e)) problems.push(`known exception no longer needed, remove it: ${e.file} (${e.rule})`);
}

if (problems.length > 0) {
    console.error(`\n${problems.length} problem(s) in dist/:`);
    for (const p of problems) console.error(`  ${p}`);
    process.exit(1);
}
console.log("dist/ checks passed.");
