// ----- Beacon Worship -----
// Verse-level "sayings of Jesus" (red letter) fallback.
//
// Some bible versions ship inline red-letter marks (`<span class="wj">`, `<red>`,
// `color:red`) which scripture.ts converts to the custom `!{...}!` format. Many
// versions have no such data at all, so with "Jesus words in red" enabled nothing
// would be highlighted. This module fills that gap: a built-in, verse-level
// dataset of where Jesus speaks in the four Gospels (and Christ's letters in
// Revelation), following traditional red-letter edition conventions.
//
// Scope notes:
// - Verse granularity only: within a mixed verse the whole verse is marked.
// - Direct speech and parables Jesus tells are included; narrative, other
//   people's words, OT quotes read as narration, and the Father's voice are not.
// - This is an editorial approximation for display, not a scholarly text.

type VerseRange = [number, number]
type ChapterRanges = Record<number, VerseRange[]>

/** bookNumber (1-66 Protestant canon) -> chapter -> inclusive verse ranges */
export const JESUS_SAYINGS: Record<number, ChapterRanges> = {
    // MATTHEW
    40: {
        4: [
            [4, 4],
            [7, 7],
            [10, 10],
            [17, 17],
            [19, 19]
        ],
        5: [[3, 48]],
        6: [[1, 34]],
        7: [[1, 27]],
        8: [
            [3, 4],
            [7, 7],
            [10, 13],
            [20, 20],
            [22, 22],
            [26, 26],
            [32, 32]
        ],
        9: [
            [2, 6],
            [9, 9],
            [12, 13],
            [15, 17],
            [22, 22],
            [24, 24],
            [28, 30]
        ],
        10: [[5, 42]],
        11: [[4, 30]],
        12: [
            [3, 8],
            [11, 12],
            [25, 37],
            [38, 42],
            [43, 45],
            [48, 50]
        ],
        13: [
            [3, 33],
            [37, 51],
            [57, 57]
        ],
        14: [
            [16, 16],
            [18, 18],
            [27, 27],
            [31, 31]
        ],
        15: [
            [3, 9],
            [10, 11],
            [13, 14],
            [16, 20],
            [24, 24],
            [26, 26],
            [28, 28],
            [32, 32],
            [34, 34]
        ],
        16: [
            [2, 4],
            [6, 6],
            [8, 12],
            [13, 13],
            [15, 15],
            [17, 19],
            [23, 23],
            [24, 28]
        ],
        17: [
            [7, 7],
            [9, 9],
            [11, 12],
            [17, 17],
            [20, 21],
            [23, 23],
            [25, 27]
        ],
        18: [
            [2, 5],
            [6, 9],
            [10, 14],
            [15, 20],
            [22, 22],
            [23, 35]
        ],
        19: [
            [4, 6],
            [8, 9],
            [11, 12],
            [14, 14],
            [17, 17],
            [18, 19],
            [21, 21],
            [23, 26],
            [28, 30]
        ],
        20: [
            [1, 16],
            [18, 19],
            [22, 23],
            [25, 28],
            [32, 32]
        ],
        21: [
            [13, 13],
            [16, 16],
            [19, 19],
            [21, 22],
            [24, 24],
            [27, 27],
            [28, 32],
            [33, 44]
        ],
        22: [
            [1, 14],
            [17, 21],
            [29, 32],
            [37, 40],
            [42, 42],
            [44, 45]
        ],
        23: [[1, 39]],
        24: [
            [2, 2],
            [4, 51]
        ],
        25: [[1, 46]],
        26: [
            [11, 13],
            [18, 18],
            [21, 21],
            [24, 24],
            [28, 29],
            [31, 32],
            [34, 35],
            [36, 36],
            [38, 42],
            [45, 45],
            [50, 50],
            [52, 55],
            [63, 64]
        ],
        27: [[46, 46]],
        28: [
            [9, 10],
            [18, 20]
        ]
    },
    // MARK
    41: {
        1: [
            [15, 15],
            [17, 17],
            [25, 25],
            [38, 38],
            [41, 41],
            [44, 44]
        ],
        2: [
            [5, 11],
            [14, 14],
            [17, 17],
            [19, 20],
            [25, 28]
        ],
        3: [
            [4, 5],
            [23, 30],
            [33, 35]
        ],
        4: [
            [3, 20],
            [21, 25],
            [26, 29],
            [30, 32],
            [35, 35],
            [38, 39]
        ],
        5: [
            [8, 9],
            [19, 19],
            [30, 30],
            [34, 34],
            [36, 36],
            [39, 39],
            [41, 41],
            [43, 43]
        ],
        6: [
            [4, 4],
            [10, 11],
            [31, 31],
            [34, 34],
            [37, 37],
            [50, 50]
        ],
        7: [
            [6, 13],
            [14, 16],
            [18, 23],
            [27, 27],
            [29, 29],
            [34, 34]
        ],
        8: [
            [2, 3],
            [5, 5],
            [11, 12],
            [15, 15],
            [17, 21],
            [23, 23],
            [27, 27],
            [29, 29],
            [31, 33],
            [34, 38]
        ],
        9: [
            [1, 1],
            [9, 9],
            [12, 13],
            [16, 16],
            [19, 19],
            [21, 21],
            [23, 23],
            [29, 29],
            [31, 31],
            [34, 35],
            [37, 41],
            [42, 50]
        ],
        10: [
            [3, 12],
            [14, 15],
            [18, 19],
            [21, 21],
            [23, 25],
            [27, 27],
            [29, 31],
            [33, 34],
            [36, 40],
            [42, 45],
            [50, 52]
        ],
        11: [
            [14, 14],
            [17, 17],
            [22, 22],
            [23, 26],
            [29, 29],
            [33, 33]
        ],
        12: [
            [1, 11],
            [15, 17],
            [24, 27],
            [29, 31],
            [34, 34],
            [35, 40],
            [43, 44]
        ],
        13: [
            [2, 2],
            [5, 37]
        ],
        14: [
            [6, 9],
            [13, 15],
            [18, 18],
            [21, 21],
            [24, 25],
            [27, 28],
            [30, 30],
            [32, 32],
            [36, 36],
            [38, 38],
            [41, 42],
            [48, 49],
            [61, 62]
        ],
        15: [[34, 34]],
        16: [[15, 18]]
    },
    // LUKE
    42: {
        2: [[49, 49]],
        4: [
            [4, 4],
            [8, 8],
            [12, 12],
            [18, 19],
            [21, 21],
            [23, 27],
            [35, 35],
            [43, 43]
        ],
        5: [
            [4, 4],
            [10, 10],
            [13, 14],
            [20, 24],
            [31, 32],
            [34, 39]
        ],
        6: [
            [3, 5],
            [8, 9],
            [20, 26],
            [27, 49]
        ],
        7: [
            [9, 9],
            [13, 13],
            [22, 28],
            [31, 35],
            [40, 48],
            [50, 50]
        ],
        8: [
            [4, 8],
            [10, 15],
            [16, 18],
            [21, 21],
            [22, 24],
            [39, 39],
            [45, 46],
            [48, 48],
            [50, 50],
            [54, 55]
        ],
        9: [
            [3, 5],
            [13, 14],
            [20, 20],
            [22, 27],
            [40, 41],
            [44, 44],
            [48, 48],
            [50, 50],
            [58, 58],
            [60, 60],
            [62, 62]
        ],
        10: [
            [2, 16],
            [18, 24],
            [26, 26],
            [28, 37],
            [41, 42]
        ],
        11: [
            [2, 13],
            [17, 26],
            [28, 32],
            [33, 36],
            [39, 52]
        ],
        12: [
            [1, 3],
            [4, 12],
            [14, 21],
            [22, 34],
            [35, 40],
            [42, 48],
            [49, 53],
            [54, 59]
        ],
        13: [
            [3, 3],
            [5, 5],
            [6, 9],
            [12, 12],
            [15, 16],
            [18, 21],
            [24, 30],
            [32, 35]
        ],
        14: [
            [3, 3],
            [5, 5],
            [7, 11],
            [12, 14],
            [16, 24],
            [25, 35]
        ],
        15: [
            [3, 10],
            [11, 24],
            [31, 32]
        ],
        16: [
            [1, 13],
            [15, 15],
            [16, 18],
            [19, 31]
        ],
        17: [
            [1, 4],
            [6, 6],
            [7, 10],
            [14, 14],
            [17, 19],
            [20, 21],
            [22, 37]
        ],
        18: [
            [1, 8],
            [9, 14],
            [16, 17],
            [19, 20],
            [22, 22],
            [24, 25],
            [27, 27],
            [29, 30],
            [31, 33],
            [40, 42]
        ],
        19: [
            [5, 5],
            [9, 10],
            [11, 27],
            [30, 31],
            [40, 40],
            [42, 44],
            [46, 46]
        ],
        20: [
            [3, 3],
            [8, 8],
            [9, 18],
            [23, 25],
            [34, 38],
            [40, 44],
            [45, 47]
        ],
        21: [
            [3, 4],
            [6, 6],
            [8, 19],
            [20, 24],
            [25, 28],
            [29, 33],
            [34, 38]
        ],
        22: [
            [8, 8],
            [10, 12],
            [14, 20],
            [21, 23],
            [25, 30],
            [31, 32],
            [34, 38],
            [39, 40],
            [42, 42],
            [46, 46],
            [48, 48],
            [51, 53],
            [67, 70]
        ],
        23: [
            [3, 3],
            [28, 31],
            [34, 34],
            [43, 43],
            [46, 46]
        ],
        24: [
            [25, 26],
            [38, 39],
            [41, 41],
            [44, 49]
        ]
    },
    // JOHN
    43: {
        1: [[50, 51]],
        2: [
            [4, 4],
            [16, 16],
            [19, 19]
        ],
        3: [
            [3, 3],
            [5, 8],
            [10, 12],
            [13, 21],
            [27, 30]
        ],
        4: [
            [10, 10],
            [13, 14],
            [16, 16],
            [18, 18],
            [21, 24],
            [26, 26],
            [32, 32],
            [34, 38],
            [48, 48],
            [50, 50]
        ],
        5: [
            [8, 8],
            [14, 14],
            [19, 30],
            [31, 47]
        ],
        6: [
            [5, 5],
            [20, 20],
            [26, 40],
            [43, 47],
            [48, 58],
            [61, 65],
            [67, 67],
            [70, 70]
        ],
        7: [
            [6, 9],
            [16, 19],
            [21, 24],
            [28, 29],
            [33, 34],
            [37, 38]
        ],
        8: [
            [7, 7],
            [10, 12],
            [14, 18],
            [19, 19],
            [21, 26],
            [28, 29],
            [31, 32],
            [34, 38],
            [40, 40],
            [42, 47],
            [49, 51],
            [54, 58]
        ],
        9: [
            [3, 5],
            [35, 35],
            [37, 37],
            [39, 39],
            [41, 41]
        ],
        10: [
            [1, 6],
            [7, 10],
            [11, 13],
            [14, 18],
            [25, 30],
            [32, 32],
            [34, 38]
        ],
        11: [
            [7, 7],
            [9, 11],
            [14, 15],
            [23, 23],
            [25, 26],
            [39, 43]
        ],
        12: [
            [7, 8],
            [23, 26],
            [27, 28],
            [30, 32],
            [35, 36],
            [44, 50]
        ],
        13: [
            [7, 7],
            [10, 10],
            [12, 17],
            [18, 20],
            [31, 35],
            [38, 38]
        ],
        14: [[1, 31]],
        15: [[1, 27]],
        16: [[1, 33]],
        17: [[1, 26]],
        18: [
            [4, 4],
            [6, 8],
            [11, 11],
            [20, 22],
            [31, 31],
            [34, 34],
            [36, 37]
        ],
        19: [
            [11, 11],
            [26, 27],
            [30, 30]
        ],
        20: [
            [16, 17],
            [19, 19],
            [21, 23],
            [27, 27],
            [29, 29]
        ],
        21: [
            [5, 6],
            [15, 17],
            [18, 18],
            [22, 22]
        ]
    },
    // REVELATION (letters of Christ)
    66: {
        1: [
            [8, 8],
            [17, 19]
        ],
        2: [
            [1, 7],
            [8, 11],
            [12, 17],
            [18, 29]
        ],
        3: [
            [1, 6],
            [7, 13],
            [14, 22]
        ],
        21: [[5, 8]],
        22: [
            [7, 7],
            [12, 13],
            [16, 16],
            [18, 19],
            [20, 20]
        ]
    }
}

// common book identifiers -> canonical number (matches defaultBibleBookNames)
const BOOK_ALIASES: Record<string, number> = {}
;[
    ["matthew", 40],
    ["mat", 40],
    ["matt", 40],
    ["mt", 40],
    ["mark", 41],
    ["mrk", 41],
    ["mar", 41],
    ["mk", 41],
    ["luke", 42],
    ["luk", 42],
    ["lk", 42],
    ["lc", 42],
    ["john", 43],
    ["joh", 43],
    ["jhn", 43],
    ["jn", 43],
    ["revelation", 66],
    ["rev", 66],
    ["re", 66],
    ["apocalypse", 66]
].forEach(([name, number]) => (BOOK_ALIASES[name as string] = number as number))

/** Resolve any book identifier (40, "40", "MAT", "Matt", "john"...) to a canonical book number. */
export function getJesusBookNumber(bookId: string | number | null | undefined): number {
    if (bookId === null || bookId === undefined) return 0
    const raw = String(bookId).trim()
    if (!raw) return 0

    const num = Number(raw)
    if (Number.isFinite(num) && num >= 1 && num <= 66) return Math.round(num)

    const key = raw.toLowerCase().replace(/[^a-z]/g, "")
    return BOOK_ALIASES[key] || 0
}

/** Whether Jesus speaks in this verse (verse-level, traditional red-letter conventions). */
export function isJesusSaying(bookId: string | number | null | undefined, chapter: number | string, verse: number | string): boolean {
    const book = getJesusBookNumber(bookId)
    const ranges = JESUS_SAYINGS[book]?.[Number(chapter)]
    if (!ranges) return false

    const verseNumber = Number(verse)
    if (!Number.isFinite(verseNumber)) return false

    return ranges.some(([start, end]) => verseNumber >= start && verseNumber <= end)
}

/**
 * Leading narration that introduces Jesus' own words: "And Jesus replied, ...",
 * "Jesus saith unto him, ...", "He answered and said unto them, ...".
 * Matched case-insensitively at the verse start so the narration can stay
 * black while only the quote itself is marked red.
 */
const LEAD_NARRATION = /^(?:\s*(?:And|Then|Now|But)\s+)?(?:Jesus|He)\s+(?:saith|said|say|says|saying|replied|reply|replies|answered|answer|spake|spoke|speak|speaks|speaking|declared|taught|teach|told|tell)(?:\s+and\s+(?:said|answered|saith|spake|spoke|replied|declared|saying|told))?\s*(?:unto\s+|to\s+)?(?:him(?:self)?|her|them|thee|us|me|man|woman|boy|girl|Jews|Pharisees|Sadducees|Scribes|disciples|multitude|people|crowd)?\s*[,:]?\s*/i

/**
 * Wrap a verse in the custom `!{...}!` red-letter format when the verse is a
 * saying of Jesus and the text does not already carry red-letter markers
 * (versions with their own marks win, so nothing is double-wrapped).
 *
 * Leading narration ("And Jesus replied") is kept black — only the quote is
 * wrapped — so mixed verses read like a red-letter print edition.
 */
export function markJesusFallback(text: string, bookId: string | number | null | undefined, chapter: number | string, verse: number | string): string {
    if (!text || text.includes("!{")) return text
    if (!isJesusSaying(bookId, chapter, verse)) return text

    const narration = text.match(LEAD_NARRATION)?.[0]
    if (narration && narration.length < text.length) return `${narration}!{${text.slice(narration.length)}}!`

    return `!{${text}}!`
}
