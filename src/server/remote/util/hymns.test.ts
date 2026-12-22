import { describe, expect, it } from "vitest"
import { filterHymnDecks, getHymnNumber, isHymnDeck, searchHymnDecks, sortHymnDecks } from "./hymns"
import { sortMediaItems, typeFromPath } from "./media"

describe("isHymnDeck", () => {
    it("accepts powerpoint-origin decks regardless of category", () => {
        expect(isHymnDeck({ origin: "powerpoint", category: null }, [])).toBe(true)
    })

    it("accepts decks whose category is a marked hymn book", () => {
        expect(isHymnDeck({ category: "book1" }, ["book1"])).toBe(true)
        expect(isHymnDeck({ category: "other" }, ["book1"])).toBe(false)
        expect(isHymnDeck({ category: null }, ["book1"])).toBe(false)
        expect(isHymnDeck(null, ["book1"])).toBe(false)
    })
})

describe("getHymnNumber", () => {
    it("reads an explicit number first", () => {
        expect(getHymnNumber({ name: "Amazing Grace", quickAccess: { number: "12" } })).toBe(12)
        expect(getHymnNumber({ name: "Amazing Grace", meta: { number: 345 } })).toBe(345)
    })

    it("parses a leading number, with an optional short book prefix", () => {
        expect(getHymnNumber({ name: "108 - Amazing Grace" })).toBe(108)
        expect(getHymnNumber({ name: "PHB 108" })).toBe(108)
        expect(getHymnNumber({ name: "PHB108" })).toBe(108)
        expect(getHymnNumber({ name: "10" })).toBe(10)
    })

    it("does not match trailing numbers", () => {
        expect(getHymnNumber({ name: "Amazing Grace 108" })).toBeNull()
        expect(getHymnNumber({ name: "10,000 Reasons" })).toBe(10) // leading number is a genuine ambiguity, documented on desktop
        expect(getHymnNumber({ name: "Zion's Hill" })).toBeNull()
    })
})

describe("filterHymnDecks", () => {
    const decks = [
        { id: "a", name: "1 - One", category: "book1", origin: "powerpoint" },
        { id: "b", name: "Two", category: null, origin: "powerpoint" },
        { id: "c", name: "3 - Three", category: "book2", origin: "powerpoint" },
        { id: "d", name: "Hidden", category: "book1", private: true, origin: "powerpoint" },
        { id: "e", name: "Archived", category: "old", origin: "powerpoint" }
    ]

    it("returns all non-private hymn decks for 'all'", () => {
        const result = filterHymnDecks(decks, { category: "all", hymnCategoryIds: ["book1", "book2"] })
        expect(result.map((d) => d.id)).toEqual(["a", "b", "c", "e"])
    })

    it("filters by book category and unlabeled", () => {
        expect(filterHymnDecks(decks, { category: "book1", hymnCategoryIds: ["book1"] }).map((d) => d.id)).toEqual(["a"])
        expect(filterHymnDecks(decks, { category: "unlabeled", hymnCategoryIds: ["book1"] }).map((d) => d.id)).toEqual(["b"])
    })

    it("excludes archived categories", () => {
        const result = filterHymnDecks(decks, { category: "all", hymnCategoryIds: ["book1"], archivedCategoryIds: ["old"] })
        expect(result.map((d) => d.id)).toEqual(["a", "b", "c"])
    })
})

describe("searchHymnDecks", () => {
    const decks = [
        { id: "a", name: "108 - Amazing Grace" },
        { id: "b", name: "100 - Blessed Assurance" },
        { id: "c", name: "Amazing Grace (1992)" },
        { id: "d", name: "How Great Thou Art" }
    ]

    it("digits-only queries match hymn numbers by prefix", () => {
        expect(searchHymnDecks(decks, "10").map((d) => d.id)).toEqual(["a", "b"])
        expect(searchHymnDecks(decks, "108").map((d) => d.id)).toEqual(["a"])
        expect(searchHymnDecks(decks, "999").map((d) => d.id)).toEqual([])
    })

    it("text queries match names only — never numbers", () => {
        expect(searchHymnDecks(decks, "grace").map((d) => d.id)).toEqual(["a", "c"])
        expect(searchHymnDecks(decks, "1992").map((d) => d.id)).toEqual([])
    })

    it("empty query returns everything", () => {
        expect(searchHymnDecks(decks, "  ")).toHaveLength(4)
    })
})

describe("sortHymnDecks", () => {
    it("orders naturally by hymn number, unnumbered last", () => {
        const sorted = sortHymnDecks([{ name: "100 - B" }, { name: "2 - A" }, { name: "C" }, { name: "10 - D" }])
        expect(sorted.map((d) => d.name)).toEqual(["2 - A", "10 - D", "100 - B", "C"])
    })
})

describe("media helpers", () => {
    it("detects media types case-insensitively", () => {
        expect(typeFromPath("/a/b/Photo.PNG")).toBe("image")
        expect(typeFromPath("C:\\clips\\movie.MP4")).toBe("video")
        expect(typeFromPath("/music/song.mp3")).toBe("audio")
        expect(typeFromPath("/docs/notes.txt")).toBe("")
        expect(typeFromPath("")).toBe("")
    })

    it("sorts folders before files, then by name", () => {
        const items = [
            { name: "b.png", isFolder: false },
            { name: "Zebra", isFolder: true },
            { name: "Alpha", isFolder: false },
            { name: "Apple", isFolder: true }
        ]
        expect(sortMediaItems(items).map((i) => i.name)).toEqual(["Apple", "Zebra", "Alpha", "b.png"])
    })
})
