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
