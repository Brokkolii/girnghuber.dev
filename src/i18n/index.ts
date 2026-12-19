import { de } from "./de";
import { en, type Key } from "./en";
import englishOnly from "./english-only.json";

export type Lang = "en" | "de";
export const LANGS: Lang[] = ["en", "de"];

const dictionaries: Record<Lang, Record<string, string>> = { en, de };

const missing = LANGS.flatMap((lang) =>
    LANGS.flatMap((other) =>
        Object.keys(dictionaries[other])
            .filter((key) => !(key in dictionaries[lang]))
            .map((key) => `${lang}: "${key}"`),
    ),
);
if (missing.length > 0) {
    throw new Error(`Missing dictionary keys: ${[...new Set(missing)].join(", ")}`);
}

export function t(lang: Lang, key: Key): string {
    return dictionaries[lang][key];
}

export function otherLang(lang: Lang): Lang {
    return lang === "en" ? "de" : "en";
}

export function langOf(locale: string | undefined): Lang {
    return locale === "de" ? "de" : "en";
}

export function pathWithoutLang(pathname: string): string {
    return pathname.replace(/^\/de(?=\/)/, "") || "/";
}

export function hasBothLanguages(path: string): boolean {
    return !englishOnly.includes(path);
}

export function pathIn(lang: Lang, path: string): string {
    if (lang === "en" || !hasBothLanguages(path)) return path;
    return `/de${path}`;
}
