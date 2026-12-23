<script lang="ts">
    import { translate } from "../../util/helpers"
    import { send } from "../../util/socket"
    import { mediaCache, mediaFoldersData, mediaFolderId, mediaListData, outData } from "../../util/stores"
    import { sortMediaItems, typeFromPath } from "../../util/media"

    // Beacon Worship — Media panel (tablet drawer tab + phone sheet).
    //
    // Layout mirrors the desktop Media drawer: on tablet the folder list lives in the
    // drawer's LEFT nav pane (TabletDrawerNavigation) and this panel is the path bar +
    // file grid. On phone (no side nav) folders render as a scrollable chip row.
    //
    // Contents are read live from disk over MEDIA_LIST (Main.READ_FOLDER, stats stripped
    // desktop-side). The grid is windowed — only a slice of tiles mounts and it grows on
    // scroll, so a folder with thousands of files can never freeze the drawer. Thumbnails
    // are requested only for the mounted slice, once each.
    // Tap a file to send it to the output — API:play_media / API:play_audio.

    export let phone: boolean = false

    let stack: { path: string; name: string }[] = []
    let limit = 60
    const PAGE = 60
    let lastPath = ""

    $: folderList = Object.entries($mediaFoldersData || {})
        .map(([id, f]: any) => ({ id, name: f?.name || "Media", path: f?.path || "" }))
        .filter((f) => f.path)
        .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" }))

    // Nav pane (and phone chips) select the root folder through mediaFolderId.
    $: activeFolder = folderList.find((f) => f.id === $mediaFolderId) || folderList[0] || null
    $: if (!$mediaFolderId && folderList.length) mediaFolderId.set(folderList[0].id)
    $: if (activeFolder && (!stack.length || stack[0].path !== activeFolder.path)) {
        stack = [{ path: activeFolder.path, name: activeFolder.name }]
    }

    $: current = stack.length ? stack[stack.length - 1] : null

    // Reset the window + pending thumb set whenever the visible folder changes.
    $: if (current?.path !== lastPath) {
        lastPath = current?.path || ""
        limit = PAGE
        thumbRequested.clear()
    }

    // Request whenever the visible path has no matching response yet.
    $: if (current && $mediaListData?.path !== current.path) {
        send("MEDIA_LIST", { path: current.path })
    }

    // Guard both sides: when current is null (no folder selected yet) and no reply has
    // arrived, `undefined === undefined` used to evaluate `$mediaListData.entries` on
    // null — that throw during init half-killed the component and starved Svelte's
    // flush loop, freezing every panel until a page refresh.
    $: entries = current && $mediaListData && $mediaListData.path === current.path ? $mediaListData.entries || [] : null

    $: rootPath = current?.path || ""
    $: rootEntry = entries && rootPath ? entries.find((e: any) => e.path === rootPath) : null
    $: byPath = new Map((entries || []).map((e: any) => [e.path, e]))
    $: items = sortMediaItems(((rootEntry?.files || []) as string[]).map((p) => byPath.get(p)).filter(Boolean))
    $: shownItems = items.slice(0, limit)

    // Thumbnails for the mounted slice only, once each (Set = no re-request storms).
    // Only image/video tiles ask — audio shows a note glyph, other types show their
    // extension label (requesting those used to push full files down the socket).
    const thumbRequested = new Set<string>()
    $: if (entries && shownItems) {
        shownItems.forEach((item: any) => {
            const type = typeFromPath(item.path)
            if (!item?.isFolder && (type === "image" || type === "video") && !$mediaCache?.[item.path] && !thumbRequested.has(item.path)) {
                thumbRequested.add(item.path)
                send("API:get_thumbnail", { path: item.path })
            }
        })
    }

    function onGridScroll(e: any) {
        const el = e.currentTarget
        if (el.scrollTop + el.clientHeight >= el.scrollHeight - 700 && limit < items.length) limit += PAGE
    }

    function selectFolder(folder: { id: string; path: string; name: string }) {
        mediaFolderId.set(folder.id)
    }

    function openFolder(item: any) {
        if (!item?.path) return
        stack = [...stack, { path: item.path, name: item.name || "Folder" }]
    }

    function goTo(index: number) {
        stack = stack.slice(0, index + 1)
    }

    function play(item: any) {
        if (!item?.path || item.isFolder) return
        const type = typeFromPath(item.path)
        if (type === "audio") {
            send("API:play_audio", { path: item.path })
        } else {
            send("API:play_media", { path: item.path, data: { type: type || "image", loop: false, muted: false } })
        }
        send("API:get_cleared")
    }

    function isLive(item: any): boolean {
        return !!item?.path && $outData?.background?.path === item.path
    }

    function thumbFor(item: any): string {
        return $mediaCache?.[item.path] || ""
    }

    function extLabel(item: any): string {
        const clean = (item?.name || "").split(".").pop() || ""
        return clean.slice(0, 5).toUpperCase()
    }
</script>

<div class="media" class:phone>
    {#if folderList.length}
        {#if phone}
            <div class="folders" role="tablist">
                {#each folderList as folder (folder.id)}
                    <button class="folder" class:active={activeFolder?.id === folder.id} on:click={() => selectFolder(folder)}>{folder.name}</button>
                {/each}
            </div>
        {/if}

        {#if stack.length > 1}
            <div class="crumbs">
                <button class="up" on:click={() => goTo(stack.length - 2)} aria-label="Up">‹</button>
                {#each stack as crumb, i}
                    {#if i > 0}<span class="sep">/</span>{/if}
                    <button class="crumb" class:here={i === stack.length - 1} on:click={() => goTo(i)}>{crumb.name}</button>
                {/each}
            </div>
        {/if}

        {#if !entries}
            <div class="grid" class:phone>
                {#each [0, 1, 2] as i (i)}
                    <div class="card skel"><div class="shimmer" /></div>
                {/each}
            </div>
        {:else if items.length}
            <div class="grid" class:phone on:scroll={onGridScroll}>
                {#each shownItems as item (item.path)}
                    <button class="card" class:live={isLive(item)} on:click={() => (item.isFolder ? openFolder(item) : play(item))} title={item.name}>
                        <div class="frame">
                            {#if item.isFolder}
                                <span class="glyph folder-glyph">▣</span>
                            {:else if typeFromPath(item.path) === "audio"}
                                <span class="glyph">♪</span>
                            {:else if thumbFor(item)}
                                <img src={thumbFor(item)} alt="" />
                            {:else}
                                <span class="glyph ext">{extLabel(item)}</span>
                            {/if}
                            {#if isLive(item)}<span class="live-badge">LIVE</span>{/if}
                        </div>
                        <span class="name">{item.name}</span>
                    </button>
                {/each}
            </div>
            {#if limit < items.length}
                <div class="more-hint">{shownItems.length} of {items.length} — scroll for more</div>
            {/if}
        {:else}
            <div class="empty">
                <div class="empty-icon">▣</div>
                <p>This folder is empty.</p>
            </div>
        {/if}
    {:else}
        <div class="empty">
            <div class="empty-icon">▣</div>
            <p>No media folders on the desktop yet. Add one from the desktop Media drawer — it will appear here.</p>
        </div>
    {/if}
</div>

<style>
    .media {
        height: 100%;
        display: flex;
        flex-direction: column;
        background: #0e0f14;
        color: #e9ecf3;
        overflow: hidden;
    }

    .folders {
        display: flex;
        gap: 8px;
        overflow-x: auto;
        padding: 12px 14px 8px;
        scrollbar-width: none;
        flex-shrink: 0;
    }
    .folders::-webkit-scrollbar {
        display: none;
    }

    .folder {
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
    .folder:hover {
        color: #e9ecf3;
    }
    .folder.active {
        background: var(--accent, #dbac64);
        border-color: var(--accent, #dbac64);
        color: #0e0f14;
        font-weight: 700;
    }

    .crumbs {
        display: flex;
        align-items: center;
        gap: 4px;
        padding: 10px 14px 8px;
        overflow-x: auto;
        scrollbar-width: none;
        flex-shrink: 0;
        font-size: 13px;
    }
    .crumbs::-webkit-scrollbar {
        display: none;
    }
    .up {
        background: #151821;
        border: 1px solid rgba(255, 255, 255, 0.08);
        color: #e9ecf3;
        border-radius: 8px;
        width: 28px;
        height: 28px;
        font-size: 16px;
        line-height: 1;
        cursor: pointer;
        flex-shrink: 0;
    }
    .crumb {
        background: none;
        border: none;
        color: #8f95a3;
        padding: 4px 6px;
        cursor: pointer;
        white-space: nowrap;
        font-size: 13px;
    }
    .crumb.here {
        color: var(--accent, #dbac64);
        font-weight: 700;
        cursor: default;
    }
    .sep {
        color: #454b5a;
    }

    .grid {
        flex: 1;
        overflow-y: auto;
        padding: 0 14px 18px;
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(136px, 1fr));
        gap: 12px;
        align-content: start;
    }
    .grid.phone {
        grid-template-columns: repeat(auto-fill, minmax(104px, 1fr));
        gap: 10px;
    }

    .card {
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
    .card:hover {
        background: #1a1e2a;
        border-color: rgba(219, 172, 100, 0.35);
    }
    .card:active {
        transform: scale(0.97);
    }
    .card.live {
        border-color: var(--accent, #dbac64);
        box-shadow: 0 0 0 1px var(--accent, #dbac64);
    }

    .frame {
        position: relative;
        aspect-ratio: 16 / 10;
        /* hard floor: never let flex/grid shrink the tile (keeps glyphs visible) */
        min-height: 58px;
        flex: none;
        background: #0b0c10;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
    }
    .frame img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
    }
    .glyph {
        font-size: 30px;
        color: #454b5a;
        line-height: 1;
    }
    .folder-glyph {
        font-size: 34px;
        color: #5a6172;
    }
    .ext {
        font-size: 13px;
        font-weight: 700;
        letter-spacing: 0.06em;
        color: #5a6172;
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

    .skel .shimmer {
        aspect-ratio: 16 / 10;
        background: #151821;
        position: relative;
        overflow: hidden;
        border-radius: 14px 14px 0 0;
    }
    .shimmer::after {
        content: "";
        position: absolute;
        inset: 0;
        background: linear-gradient(100deg, transparent 30%, rgba(255, 255, 255, 0.06) 50%, transparent 70%);
        background-size: 200% 100%;
        animation: shimmer 1.3s infinite;
    }
    @keyframes shimmer {
        from {
            background-position: 120% 0;
        }
        to {
            background-position: -120% 0;
        }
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
        max-width: 320px;
    }
</style>
