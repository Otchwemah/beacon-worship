<script lang="ts">
    import { translate } from "../../util/helpers"
    import { send } from "../../util/socket"
    import { categories, dictionary, hymnData, hymnSection, mediaCache, outData, shows } from "../../util/stores"
    import { getHymnNumber, isHymnDeck, searchHymnDecks, sortHymnDecks } from "../../util/hymns"

    // Beacon Worship — Hymns panel (tablet drawer tab + phone sheet).
    //
    // Layout mirrors the main app: on tablet the sections (All / Unlabeled / Folders /
    // Books) live in the drawer's LEFT nav pane (TabletDrawerNavigation) and this panel
    // is just the grid + search, like the desktop's Hymns drawer. On phone (no side nav)
    // the same sections render as a scrollable chip row.
    //
    // The grid is windowed: only a slice of tiles is mounted and it grows on scroll —
    // mounting thousands of tiles at once is what froze the drawer.

    export let phone: boolean = false

    let search = ""
    let limit = 120
    const PAGE = 120

    $: categoryIds = ($hymnData?.categoryIds || []).filter(Boolean)
    $: folders = Object.values($hymnData?.folders || {}) as any[]
    $: section = $hymnSection || "all"

    // Reset the window whenever the result set changes (section switch or keystroke).
    let resultKey = ""
    $: {
        const key = section + "|" + search
        if (key !== resultKey) {
            resultKey = key
            limit = PAGE
        }
    }

    // Library decks = shows that classify as hymns. Folder decks = indexed .pptx stubs
    // (not shows yet); the same id exists as a show once converted — library wins on merge.
    $: libraryDecks = ($shows || []).filter((s: any) => isHymnDeck(s, categoryIds))
    $: folderDecks = folders.flatMap((f: any) =>
        (f?.files || []).map((file: any) => ({
            id: file.id,
            name: file.name,
            category: f.categoryId || null,
            folderId: f.id,
            origin: "powerpoint",
            thumbnail: file.thumbnail,
            preview: file.preview,
            quickAccess: { sourcePath: file.path }
        }))
    )
    $: mergedAll = (() => {
        const byId = new Map<string, any>()
        folderDecks.forEach((d: any) => d.id && byId.set(d.id, d))
        libraryDecks.forEach((d: any) => d.id && byId.set(d.id, d))
        return Array.from(byId.values())
    })()

    $: baseDecks = (() => {
        if (section === "all") return mergedAll
        if (section === "unlabeled") return libraryDecks.filter((s: any) => !s.category)
        if (section.startsWith("folder:")) {
            const folder = folders.find((f: any) => f.id === section.slice("folder:".length))
            if (!folder) return []
            const seen = new Set<string>()
            const out: any[] = []
            folderDecks
                .filter((d: any) => d.folderId === folder.id)
                .forEach((d: any) => {
                    if (d.id && !seen.has(d.id)) {
                        seen.add(d.id)
                        out.push(d)
                    }
                })
            libraryDecks
                .filter((s: any) => s.category === folder.categoryId)
                .forEach((s: any) => {
                    if (s.id && !seen.has(s.id)) {
                        seen.add(s.id)
                        out.push(s)
                    }
                })
            return out
        }
        return libraryDecks.filter((s: any) => s.category === section)
    })()

    $: visibleDecks = sortHymnDecks(searchHymnDecks(baseDecks, search))
    $: shownDecks = visibleDecks.slice(0, limit)

    // Phone chip row — same sections as the tablet's left nav pane.
    $: sectionChips = (() => {
        const chips: { id: string; label: string }[] = [{ id: "all", label: translate("category.all", $dictionary) || "All" }]
        const unlabeledCount = libraryDecks.filter((s: any) => !s.category).length
        if (unlabeledCount) chips.push({ id: "unlabeled", label: translate("category.unlabeled", $dictionary) || "Unlabeled" })
        folders.forEach((f: any) => chips.push({ id: `folder:${f.id}`, label: f.name || "Folder" }))
        categoryIds.forEach((cid: string) => {
            if (libraryDecks.some((s: any) => s.category === cid)) chips.push({ id: cid, label: $categories?.[cid]?.name || cid })
        })
        return chips
    })()

    function selectSection(id: string) {
        hymnSection.set(id)
    }

    function onGridScroll(e: any) {
        const el = e.currentTarget
        if (el.scrollTop + el.clientHeight >= el.scrollHeight - 700 && limit < visibleDecks.length) limit += PAGE
    }

    function goLive(deck: any) {
        if (!deck?.id) return
        send("PRESENT_HYMN", { id: deck.id })
    }

    function isLive(deck: any): boolean {
        return !!deck?.id && $outData?.slide?.id === deck.id
    }

    function previewSrc(deck: any): string {
        const p = deck?.preview
        if (typeof p === "string" && p.startsWith("data:")) return p
        if (p && typeof p?.data === "string" && p.data.startsWith("data:")) return p.data
        return ""
    }

    // Ask the desktop for filesystem thumbnails — only for the mounted slice, once each.
    const thumbRequested = new Set<string>()
    $: {
        shownDecks.forEach((deck: any) => {
            const path = deck?.thumbnail
            if (path && typeof path === "string" && !path.startsWith("data:") && !$mediaCache?.[path] && !thumbRequested.has(path)) {
                thumbRequested.add(path)
                send("API:get_thumbnail", { path })
            }
        })
    }

    function thumbSrc(deck: any): string {
        const p = deck?.thumbnail
        if (typeof p === "string" && p.startsWith("data:")) return p
        if (p && $mediaCache?.[p]) return $mediaCache[p]
        return ""
    }
</script>

<div class="hymns" class:phone>
    <div class="top">
        <input class="search" type="text" placeholder={translate("variables.search", $dictionary) || "Search"} bind:value={search} />
    </div>

    {#if phone}
        <div class="sections" role="tablist">
            {#each sectionChips as chip (chip.id)}
                <button class="sec" class:active={section === chip.id} on:click={() => selectSection(chip.id)}>{chip.label}</button>
            {/each}
        </div>
    {/if}

    {#if shownDecks.length}
        <div class="grid" class:phone on:scroll={onGridScroll}>
            {#each shownDecks as deck (deck.id)}
                <button class="deck" class:live={isLive(deck)} on:click={() => goLive(deck)} title={deck.name}>
                    <div class="thumb">
                        {#if previewSrc(deck)}
                            <img src={previewSrc(deck)} alt="" />
                        {:else if thumbSrc(deck)}
                            <img src={thumbSrc(deck)} alt="" />
                        {:else}
                            <span class="num">{getHymnNumber(deck) ?? "♪"}</span>
                        {/if}
                        {#if isLive(deck)}<span class="live-badge">LIVE</span>{/if}
                    </div>
                    <span class="name">{deck.name}</span>
                </button>
            {/each}
        </div>
        {#if limit < visibleDecks.length}
            <div class="more-hint">{shownDecks.length} of {visibleDecks.length} — scroll for more</div>
        {/if}
    {:else}
        <div class="empty">
            <div class="empty-icon">♪</div>
            {#if search}
                <p>No hymns match “{search}”.</p>
            {:else if section === "unlabeled"}
                <p>No unlabeled hymns.</p>
            {:else if section.startsWith("folder:")}
                <p>This folder has no indexed hymns yet.</p>
            {:else}
                <p>No hymns yet. Import PowerPoint hymns or add a hymn folder on the desktop.</p>
            {/if}
        </div>
    {/if}
</div>

<style>
    .hymns {
        height: 100%;
        display: flex;
        flex-direction: column;
        background: #0e0f14;
        color: #e9ecf3;
        overflow: hidden;
    }

    .top {
        padding: 12px 14px 8px;
        flex: none;
    }

    .search {
        width: 100%;
        box-sizing: border-box;
        background: #151821;
        color: #e9ecf3;
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 12px;
        padding: 10px 14px;
        font-size: 14px;
        outline: none;
    }
    .search:focus {
        border-color: var(--accent, #dbac64);
    }
    .search::placeholder {
        color: #8f95a3;
    }

    .sections {
        display: flex;
        gap: 8px;
        overflow-x: auto;
        padding: 0 14px 12px;
        scrollbar-width: none;
        flex-shrink: 0;
    }
    .sections::-webkit-scrollbar {
        display: none;
    }

    .sec {
        background: #151821;
        color: #aab1bf;
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 999px;
        padding: 6px 14px;
        font-size: 13px;
        white-space: nowrap;
        cursor: pointer;
        transition:
            background 150ms,
            color 150ms;
        flex-shrink: 0;
    }
    .sec:hover {
        color: #e9ecf3;
    }
    .sec.active {
        background: var(--accent, #dbac64);
        border-color: var(--accent, #dbac64);
        color: #0e0f14;
        font-weight: 700;
    }

    .grid {
        flex: 1;
        overflow-y: auto;
        padding: 0 14px 18px;
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(132px, 1fr));
        gap: 12px;
        align-content: start;
    }
    .grid.phone {
        grid-template-columns: repeat(auto-fill, minmax(104px, 1fr));
        gap: 10px;
    }

    .deck {
        background: #151821;
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 14px;
        overflow: hidden;
        cursor: pointer;
        padding: 0;
        text-align: left;
        color: #e9ecf3;
        transition:
            transform 150ms,
            border-color 150ms,
            background 150ms;
        display: flex;
        flex-direction: column;
    }
    .deck:hover {
        background: #1a1e2a;
        border-color: rgba(219, 172, 100, 0.35);
    }
    .deck:active {
        transform: scale(0.97);
    }
    .deck.live {
        border-color: var(--accent, #dbac64);
        box-shadow: 0 0 0 1px var(--accent, #dbac64);
    }

    .thumb {
        position: relative;
        aspect-ratio: 16 / 10;
        /* hard floor: flex/grid can never collapse the tile (keeps hymn numbers visible) */
        min-height: 64px;
        flex: none;
        background: #0b0c10;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
    }
    .thumb img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
    }
    .num {
        font-size: 30px;
        font-weight: 700;
        color: #6b7385;
    }

    .live-badge {
        position: absolute;
        top: 6px;
        right: 6px;
        background: var(--accent, #dbac64);
        color: #0e0f14;
        font-size: 9px;
        font-weight: 800;
        letter-spacing: 0.08em;
        padding: 2px 6px;
        border-radius: 4px;
    }

    .name {
        padding: 8px 10px 10px;
        font-size: 12.5px;
        line-height: 1.3;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
        word-break: break-word;
    }
    .phone .name {
        font-size: 12px;
        padding: 7px 8px 9px;
    }

    .more-hint {
        flex: none;
        text-align: center;
        font-size: 11.5px;
        color: #5a6172;
        padding: 0 0 10px;
    }

    .empty {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 10px;
        padding: 24px;
        text-align: center;
        color: #8f95a3;
    }
    .empty-icon {
        font-size: 40px;
        color: #454b5a;
    }
    .empty p {
        margin: 0;
        font-size: 13.5px;
        max-width: 300px;
    }
</style>
