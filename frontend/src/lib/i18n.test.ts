import { describe, expect, it } from "vitest";
import { dictionaries, fill } from "./i18n";

const keys = (o: object, prefix = ""): string[] =>
  Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`]));

describe("i18n", () => {
  it("Arabic and English have exactly the same keys, none empty", () => {
    expect(keys(dictionaries.ar).sort()).toEqual(keys(dictionaries.en).sort());
    for (const lang of ["ar", "en"] as const) {
      const flat = keys(dictionaries[lang]).map((k) => k.split(".").reduce<unknown>((o, p) => (o as Record<string, unknown>)[p], dictionaries[lang]));
      expect(flat.every((v) => typeof v === "string" && v.length > 0)).toBe(true);
    }
  });
  it("fills placeholders", () => {
    expect(fill(dictionaries.en.search.results, { n: 12 })).toBe("12 properties");
  });
});
