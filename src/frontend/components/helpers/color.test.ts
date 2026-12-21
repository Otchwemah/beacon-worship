import { describe, expect, it } from "vitest"
import { getContrast, getReadableTextColor } from "./color"

describe("getReadableTextColor", () => {
    it("keeps the app's light text on dark/mid accents (brand look)", () => {
        // default + dark themes keep white-ish text on their signature colors
        expect(getReadableTextColor("#F0008C")).toBe("#f0f0ff") // default (magenta)
        expect(getReadableTextColor("#E64934")).toBe("#f0f0ff") // dark (red)
        expect(getReadableTextColor("#FF2E2E")).toBe("#f0f0ff") // black (red)
        expect(getReadableTextColor("#007DB3")).toBe("#f0f0ff") // sea
        expect(getReadableTextColor("#000361")).toBe("#f0f0ff") // papyrus (navy)
    })

    it("switches to dark text on bright accents where light text is illegible", () => {
        // these were unreadable with the naive r/g/b brightness check:
        // #00ffbe and #00FF00 read as 'dark' to a simple sum but are very bright
        expect(getReadableTextColor("#00ffbe")).toBe("#131313") // aqua (neon)
        expect(getReadableTextColor("#00FF00")).toBe("#131313") // terminal (green)
        expect(getReadableTextColor("#8f8f8f")).toBe("#131313") // charcoal (gray)
        expect(getReadableTextColor("#338BFF")).toBe("#131313") // blue
        expect(getReadableTextColor("#fbe1fe")).toBe("#131313") // white (pale)
    })

    it("falls back to light text for missing/invalid colors", () => {
        expect(getReadableTextColor("")).toBe("#f0f0ff")
        expect(getReadableTextColor(undefined as unknown as string)).toBe("#f0f0ff")
        expect(getReadableTextColor("not-a-color")).toBe("#f0f0ff")
    })
})

describe("getContrast (unchanged behavior for existing callers)", () => {
    it("still uses the naive brightness threshold", () => {
        expect(getContrast("#00ffbe")).toBe("#FFFFFF") // naive check reads neon as dark
        expect(getContrast("#fbe1fe")).toBe("#000000")
        expect(getContrast("")).toBe("#FFFFFF")
    })
})
