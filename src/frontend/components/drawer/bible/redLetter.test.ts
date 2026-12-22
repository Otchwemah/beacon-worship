// @vitest-environment happy-dom
// formatBibleText lives in scripture.ts, whose import graph reaches browser-coupled modules.
import { describe, expect, it } from "vitest"
import { formatBibleText } from "./scripture"
import { JESUS_SAYINGS, getJesusBookNumber, isJesusSaying, markJesusFallback } from "./redLetter"

const CANONICAL_BOOKS = [40, 41, 42, 43, 66]
const CHAPTER_COUNTS: Record<number, number> = { 40: 28, 41: 16, 42: 24, 43: 21, 66: 22 }

describe("JESUS_SAYINGS dataset", () => {
    it("only contains Gospels and Revelation", () => {
        expect(
            Object.keys(JESUS_SAYINGS)
                .map(Number)
                .sort((a, b) => a - b)
        ).toEqual(CANONICAL_BOOKS)
    })

    it("has chapters within each book's chapter count", () => {
        CANONICAL_BOOKS.forEach((book) => {
            const chapters = Object.keys(JESUS_SAYINGS[book]).map(Number)
            expect(chapters.length).toBeGreaterThan(0)
            chapters.forEach((chapter) => {
                expect(chapter).toBeGreaterThanOrEqual(1)
                expect(chapter).toBeLessThanOrEqual(CHAPTER_COUNTS[book])
            })
        })
    })

    it("has valid, positive verse ranges", () => {
        CANONICAL_BOOKS.forEach((book) => {
            Object.values(JESUS_SAYINGS[book]).forEach((ranges) => {
                ranges.forEach(([start, end]) => {
                    expect(start).toBeGreaterThanOrEqual(1)
                    expect(end).toBeGreaterThanOrEqual(start)
                    expect(end).toBeLessThanOrEqual(150) // sanity: no chapter has more verses
                })
            })
        })
    })

    it("keeps famous discourse blocks intact", () => {
        // Sermon on the Mount
        expect(isJesusSaying(40, 5, 3)).toBe(true) // "Blessed are the poor in spirit"
        expect(isJesusSaying(40, 7, 27)).toBe(true) // end of the Sermon
        expect(isJesusSaying(40, 5, 1)).toBe(false) // narrative lead-in
        // Upper Room discourse
        expect(isJesusSaying(43, 14, 1)).toBe(true)
        expect(isJesusSaying(43, 17, 26)).toBe(true) // end of the High Priestly Prayer
        // Letters to the churches
        expect(isJesusSaying(66, 3, 20)).toBe(true)
        expect(isJesusSaying(66, 3, 23)).toBe(false)
    })

    it("does not mark narration, other speakers, or OT quotes read aloud", () => {
        expect(isJesusSaying(40, 2, 6)).toBe(false) // Magi quoting Micah
        expect(isJesusSaying(41, 1, 2)).toBe(false) // prophecy about John (narration)
        expect(isJesusSaying(42, 4, 34)).toBe(false) // the unclean spirit speaking
        expect(isJesusSaying(43, 1, 1)).toBe(false) // the Word prologue (narrator)
        expect(isJesusSaying(43, 3, 31)).toBe(false) // commentary after John's speech
        expect(isJesusSaying(66, 4, 11)).toBe(false) // heavenly beings, not Christ
    })

    it("has no sayings outside the Gospels/Revelation", () => {
        expect(isJesusSaying(1, 1, 1)).toBe(false) // Genesis
        expect(isJesusSaying(44, 2, 38)).toBe(false) // Acts
        expect(isJesusSaying(46, 11, 24)).toBe(false) // 1 Corinthians (Paul quoting)
    })
})

describe("getJesusBookNumber", () => {
    it("accepts numbers and numeric strings", () => {
        expect(getJesusBookNumber(43)).toBe(43)
        expect(getJesusBookNumber("43")).toBe(43)
        expect(getJesusBookNumber(" 40 ")).toBe(40)
    })

    it("accepts common ids and abbreviations, case-insensitive", () => {
        expect(getJesusBookNumber("MAT")).toBe(40)
        expect(getJesusBookNumber("Matt")).toBe(40)
        expect(getJesusBookNumber("mrk")).toBe(41)
        expect(getJesusBookNumber("Luk")).toBe(42)
        expect(getJesusBookNumber("JHN")).toBe(43)
        expect(getJesusBookNumber("rev")).toBe(66)
    })

    it("returns 0 for unknown or empty values", () => {
        expect(getJesusBookNumber("Genesis")).toBe(0)
        expect(getJesusBookNumber("")).toBe(0)
        expect(getJesusBookNumber(null)).toBe(0)
        expect(getJesusBookNumber(undefined)).toBe(0)
        expect(getJesusBookNumber(99)).toBe(0)
        expect(getJesusBookNumber(0)).toBe(0)
    })
})

describe("isJesusSaying boundary checks", () => {
    it("respects range edges", () => {
        expect(isJesusSaying(40, 5, 48)).toBe(true) // last verse of the Sermon
        expect(isJesusSaying(40, 5, 49)).toBe(false)
        expect(isJesusSaying(43, 21, 22)).toBe(true)
        expect(isJesusSaying(43, 21, 23)).toBe(false)
        expect(isJesusSaying(66, 22, 20)).toBe(true)
        expect(isJesusSaying(66, 22, 21)).toBe(false)
    })

    it("handles string verse/chapter values", () => {
        expect(isJesusSaying("43", "3", "16")).toBe(true)
        expect(isJesusSaying("43", "3", "2")).toBe(false) // Nicodemus speaking
    })

    it("returns false for invalid input", () => {
        expect(isJesusSaying(40, 5, Number.NaN)).toBe(false)
        expect(isJesusSaying(null, 5, 10)).toBe(false)
    })
})

describe("markJesusFallback", () => {
    it("wraps a saying of Jesus in the custom marker format", () => {
        expect(markJesusFallback("For God so loved the world", "43", 3, 16)).toBe("!{For God so loved the world}!")
    })

    it("leaves verses that are not sayings untouched", () => {
        expect(markJesusFallback("In the beginning was the Word", "43", 1, 1)).toBe("In the beginning was the Word")
    })

    it("never double-wraps text that already has red-letter markers", () => {
        expect(markJesusFallback("!{already red}!", "43", 3, 16)).toBe("!{already red}!")
        expect(markJesusFallback("partial !{red}! marker", "40", 5, 10)).toBe("partial !{red}! marker")
    })

    it("ignores empty text", () => {
        expect(markJesusFallback("", "43", 3, 16)).toBe("")
    })

    it("keeps leading narration black and only reds the quote (John 14:6)", () => {
        expect(markJesusFallback("And Jesus replied I am the way the truth and the life", "43", 14, 6)).toBe("And Jesus replied !{I am the way the truth and the life}!")
        expect(markJesusFallback("Jesus saith unto him, I am the way, the truth, and the life", "43", 14, 6)).toBe("Jesus saith unto him, !{I am the way, the truth, and the life}!")
    })

    it("strips 'He answered and said' style narration", () => {
        expect(markJesusFallback("He answered and said unto them, Verily I say unto you", "40", 16, 2)).toBe("He answered and said unto them, !{Verily I say unto you}!")
    })

    it("still wraps the whole verse when there is no lead narration", () => {
        expect(markJesusFallback("For God so loved the world", "43", 3, 16)).toBe("!{For God so loved the world}!")
    })
})

describe("formatBibleText marker handling", () => {
    it("converts markers to wj spans when red-letter is on", () => {
        const result = formatBibleText("!{peace be unto you}!", true)
        expect(result).toContain('<span class="wj">peace be unto you</span>')
        expect(result).not.toContain("!{")
    })

    it("strips markers to plain text when red-letter is off (never leaks to output)", () => {
        const result = formatBibleText("and he said !{peace be unto you}! to them", false)
        expect(result).toBe("and he said peace be unto you to them")
        expect(result).not.toContain("!(")
        expect(result).not.toContain("}!")
    })
})
