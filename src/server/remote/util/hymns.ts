// Beacon Worship — Hymns panel logic for the remote controller (tablet/phone).
//
// Faithful reimplementation of src/frontend/components/drawer/hymns/hymns.ts semantics,
// kept store-free so it can ship inside the remote server app (which cannot import
// src/frontend). The desktop remains the source of truth: same "number search only for
// digits-only queries" rule, same hymn-number sort, same deck classification.

export type HymnDeckLike = {
    id?: string
    name?: string
    category?: string | null
    origin?: string
    private?: boolean
    thumbnail?: string
    preview?: any
    quickAccess?: any
    meta?: any
}

/** A deck counts as a hymn if it came from PowerPoint, or its category is a marked hymn book. */
export function isHymnDeck(show: HymnDeckLike | null | undefined, hymnCategoryIds: string[] = []): boolean {
    if (!show) return false
    if (show.origin === "powerpoint") return true
    return !!show.category && hymnCategoryIds.includes(show.category)
}

/**
 * Hymn number used for ordering. Explicit metadata wins; otherwise a number at the START
 * of the name (optionally after a short book prefix) is used — e.g. "PHB 108", "108 - Amazing Grace".
 * Deliberately does not match trailing numbers ("Amazing Grace 108").
 */
export function getHymnNumber(show: { name?: string; quickAccess?: any; meta?: any } | null | undefined): number | null {
    const explicit = show?.quickAccess?.number ?? show?.meta?.number
    if (explicit !== undefined && explicit !== null && explicit !== "") {
        const n = Number(explicit)
        if (Number.isFinite(n)) return n
    }

    const name = (show?.name || "").trim()
    const match = name.match(/^(?:[A-Za-z]{1,6}[ ._-]*)?(\d{1,4})(?!\d)/)
    if (!match) return null

    const n = Number(match[1])
    return Number.isFinite(n) ? n : null
}

export type HymnFilterOptions = {
    category?: string
    hymnCategoryIds?: string[]
    archivedCategoryIds?: string[]
    hiddenCategoryIds?: string[]
}

export function filterHymnDecks(shows: HymnDeckLike[], options: HymnFilterOptions = {}): HymnDeckLike[] {
    const { category = "all", hymnCategoryIds = [], archivedCategoryIds = [], hiddenCategoryIds = [] } = options

    return (shows || []).filter((show) => {
        if (!show || show.private) return false
        if (!isHymnDeck(show, hymnCategoryIds)) return false

        const cat = show.category || ""
        if (archivedCategoryIds.includes(cat)) return false
        if (hiddenCategoryIds.includes(cat)) return false

        if (category && category !== "all") {
            if (category === "unlabeled") return !show.category
            return show.category === category
        }
        return true
    })
}

/**
 * Hymn search for the dedicated Hymns search bar.
 * Number matching is used ONLY when the query is numeric: a digits-only query matches hymn
 * numbers (by prefix, so "10" finds 10, 100…109). Any other query matches deck names only.
 */
export function searchHymnDecks(decks: HymnDeckLike[], query: string): HymnDeckLike[] {
    const q = (query || "").trim().toLowerCase()
    if (!q) return decks || []

    if (/^\d+$/.test(q)) {
        return (decks || []).filter((deck) => {
            const n = getHymnNumber(deck)
            return n !== null && String(n).startsWith(q)
        })
    }

    return (decks || []).filter((deck) => (deck.name || "").toLowerCase().includes(q))
}

/** Order hymn decks by hymn number (natural, not lexicographic), then name. Unnumbered go last. */
export function sortHymnDecks(shows: HymnDeckLike[]): HymnDeckLike[] {
    return [...(shows || [])].sort((a, b) => {
        const na = getHymnNumber(a)
        const nb = getHymnNumber(b)

        if (na !== null && nb !== null && na !== nb) return na - nb
        if (na !== null && nb === null) return -1
        if (na === null && nb !== null) return 1

        return (a?.name || "").localeCompare(b?.name || "", undefined, { numeric: true, sensitivity: "base" })
    })
}
