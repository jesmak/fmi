import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { LEVELS, TYPE_ICONS } from "../src/const";
import { LANGUAGE_CODES, translate } from "../src/localize/localize";
import { LAYOUTS } from "../src/types";

// The tests run from the repository root.
const FOLDER = join(process.cwd(), "src", "localize", "languages");

function keys(table: Record<string, unknown>, prefix = ""): string[] {
    return Object.entries(table).flatMap(([key, value]) =>
        value !== null && typeof value === "object" ? keys(value as Record<string, unknown>, `${prefix}${key}.`) : [`${prefix}${key}`],
    );
}

function language(code: string): Record<string, unknown> {
    return JSON.parse(readFileSync(join(FOLDER, `${code}.json`), "utf8"));
}

describe("languages", () => {
    it("are every JSON file in the languages folder", () => {
        const files = readdirSync(FOLDER)
            .filter((file) => file.endsWith(".json"))
            .map((file) => file.replace(/\.json$/, "").toLowerCase())
            .sort();
        expect(LANGUAGE_CODES).toEqual(files);
        expect(LANGUAGE_CODES).toContain("en");
    });

    it.each(LANGUAGE_CODES.filter((code) => code !== "en"))("%s has the same keys as English", (code) => {
        expect(keys(language(code)).sort()).toEqual(keys(language("en")).sort());
    });

    it("have every key the code names", () => {
        const english = keys(language("en"));
        const source = join(process.cwd(), "src");
        const named = readdirSync(source)
            .filter((file) => file.endsWith(".ts") && file !== "fade.ts")
            .flatMap((file) => [
                ...readFileSync(join(source, file), "utf8").matchAll(/"((?:common|editor|levels|line|sea_ice|types)\.[a-z_A-Z]+)"/g),
            ])
            .map((match) => match[1]);
        expect(named.length).toBeGreaterThan(15);
        // The keys put together from parts: a level's and a type's name, and the editor's labels, helpers and choices.
        // fade.ts is shared, and its scroll indicator choices are for the cards whose editor offers them, which this one doesn't.
        const built = [
            ...LEVELS.map((level) => `levels.${level}`),
            ...Object.keys(TYPE_ICONS).map((type) => `types.${type}`),
            ...["entity", "layout", "title", "show_timeline", "show_past", "list_rows"].map((field) => `editor.${field}`),
            ...["entity", "layout", "show_timeline", "show_past", "list_rows"].map((field) => `editor.${field}_helper`),
            ...LAYOUTS.map((layout) => `editor.layout_${layout}`),
        ];
        // The sea ice card names its texts without the group they are in.
        const seaIce = ["fmi-sea-ice-card.ts", "sea-ice-editor.ts"]
            .flatMap((file) => [...readFileSync(join(source, file), "utf8").matchAll(/\btext\((?:\w+ \? )?"(\w+)"(?: : "(\w+)")?/g)])
            .flatMap(([, ...found]) => found.filter(Boolean).map((key) => `sea_ice.${key}`));
        expect(seaIce.length).toBeGreaterThan(15);
        built.push(...seaIce, "sea_ice.port_in_force", "sea_ice.port_coming");
        const missing = [...new Set([...named, ...built])].filter((key) => !english.includes(key));
        expect(missing).toEqual([]);
    });

    it("fall back to English for a text a language lacks, and to the key for one nobody has", () => {
        expect(translate("fi", "common.name")).toBe("FMI-varoitukset");
        expect(translate("xx", "common.name")).toBe(translate("en", "common.name"));
        expect(translate("fi-FI", "common.name")).toBe("FMI-varoitukset");
        expect(translate("fi_FI", "common.name")).toBe("FMI-varoitukset");
        expect(translate("xx-YY", "common.name")).toBe(translate("en", "common.name"));
        expect(translate("fi", "no.such.key")).toBe("no.such.key");
    });
});
