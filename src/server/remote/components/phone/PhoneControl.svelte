<script lang="ts">
    import { fade, slide } from "svelte/transition"
    import { getGroupName } from "../../../common/util/show"
    import Icon from "../../../common/components/Icon.svelte"
    import OutSlide from "../show/Slide.svelte"
    import { GetLayout } from "../../util/output"
    import { send } from "../../util/socket"
    import { activeShow, isConnected, isCleared, mediaCache, outLayout, outShow, outSlide } from "../../util/stores"

    // ---- lazy sheets -------------------------------------------------------
    let ShowsPage: any = null
    let ScripturePage: any = null
    let HymnsPage: any = null
    let MediaPage: any = null
    let sheet: null | "shows" | "bible" | "hymns" | "media" = null

    function openSheet(name: "shows" | "bible" | "hymns" | "media") {
        sheet = name
        if (name === "shows" && !ShowsPage) import("../pages/Shows.svelte").then((m) => (ShowsPage = m.default))
        if (name === "bible" && !ScripturePage) import("../pages/Scripture.svelte").then((m) => (ScripturePage = m.default))
        if (name === "hymns" && !HymnsPage) import("../hymns/HymnsPanel.svelte").then((m) => (HymnsPage = m.default))
        if (name === "media" && !MediaPage) import("../media/MediaPanel.svelte").then((m) => (MediaPage = m.default))
    }

    // ---- derived state -----------------------------------------------------
    // The strip follows the show being edited/selected, falling back to what is on screen.
    $: stripShow = $activeShow || $outShow
    $: layoutId = stripShow === $activeShow ? $activeShow?.settings?.activeLayout || "default" : $outLayout || stripShow?.settings?.activeLayout || "default"
    $: slides = stripShow ? GetLayout(stripShow, layoutId) : []

    $: onAir = !!$outShow && $outSlide !== null && !$isCleared.all
    $: outIndex = $outSlide ?? -1
    $: totalOut = $outShow ? GetLayout($outShow, $outLayout || $outShow.settings?.activeLayout || "default").length : 0

    $: nextIndex = onAir && $outSlide !== null ? $outSlide + 1 : -1
    $: nextLayoutSlide = $outShow && nextIndex >= 0 ? GetLayout($outShow, $outLayout)[nextIndex] : null
    $: nextName = (() => {
        if (!$outShow || !nextLayoutSlide) return ""
        const name = getGroupName({ show: $outShow, showId: $outShow.id }, nextLayoutSlide.id, nextLayoutSlide.group ?? null, nextIndex, false)
        return name || `Slide ${nextIndex + 1}`
    })()

    // ---- transport ---------------------------------------------------------
    function prev() {
        send("API:previous_slide")
    }
    function next() {
        send("API:next_slide")
    }

    let armedClear = false
    let armedTimer: ReturnType<typeof setTimeout> | null = null
    function clearAll() {
        if (!armedClear) {
            armedClear = true
            if (armedTimer) clearTimeout(armedTimer)
            armedTimer = setTimeout(() => (armedClear = false), 2600)
            return
        }
        disarmClear()
        send("API:clear_all")
        send("API:get_cleared")
    }
    function disarmClear() {
        armedClear = false
        if (armedTimer) clearTimeout(armedTimer)
        armedTimer = null
    }
    function clearOne(kind: "background" | "slide" | "overlays" | "audio") {
        send(`API:clear_${kind}`)
        send("API:get_cleared")
    }

    function jump(index: number) {
        if (!stripShow) return
        send("API:index_select_slide", { showId: stripShow.id, layoutId, index })
    }

    // Strip thumbnails: request lazily for visible slides, capped so big shows stay cheap.
    let requestedThumbs = new Set<string>()
    $: if (stripShow && slides.length) {
        slides.slice(0, 40).forEach((ls) => {
            const path = ls.background ? $activeShow?.media?.[ls.background]?.path : ""
            if (path && !path.startsWith("data:") && !path.startsWith("http") && !$mediaCache[path] && !requestedThumbs.has(path)) {
                requestedThumbs.add(path)
                send("API:get_thumbnail", { path })
            }
        })
    }

    // ---- keyboard (desktop preview / keyboard-connected tablets) -----------
    function keydown(e: KeyboardEvent) {
        if ((e.target as HTMLElement | null)?.closest?.("textarea, input, select, [contenteditable]")) return
        if (sheet && e.key !== "Escape") return

        if (e.key === " " || e.key.startsWith("Arrow") || e.key.startsWith("Page")) e.preventDefault()

        if (e.key === " " || e.key === "ArrowRight" || e.key === "PageDown") next()
        else if (e.key === "ArrowLeft" || e.key === "PageUp") prev()
        else if (e.key === "Escape") {
            if (sheet) sheet = null
            else clearAll()
        }
    }

    // ---- strip auto-scroll -------------------------------------------------
    let stripElem: HTMLElement | undefined
    let lastScrolled = -1
    $: if (stripElem && outIndex !== lastScrolled && $outShow?.id === stripShow?.id) {
        lastScrolled = outIndex
        const el = stripElem.querySelector(`[data-i="${outIndex}"]`) as HTMLElement | null
        el?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" })
    }

    function closeSheet() {
        sheet = null
    }
</script>

<svelte:window on:keydown={keydown} />

<div class="phone">
    <!-- ======================= header ======================= -->
    <header class="top">
        <div class="brand">
            <span class="mark">◆</span>
            <span class="wordmark">Beacon Control</span>
        </div>
        <div class="status">
            <span class="chip" class:live={onAir} class:dead={!onAir}>
                <span class="dot" class:on={isConnected} />
                {onAir ? "LIVE" : $isCleared.all && $outShow ? "CLEARED" : "READY"}
            </span>
        </div>
    </header>

    <!-- ======================= preview ======================= -->
    <section class="preview-card">
        <div class="preview-head">
            <span class="beacon-label">On screen</span>
            {#if stripShow}
                <span class="show-name">{stripShow.name}</span>
            {/if}
        </div>

        <div class="preview-frame checkered">
            {#if $outShow && $outSlide !== null && !$isCleared.all}
                <div class="preview-live" transition:fade={{ duration: 160 }}>
                    <OutSlide outSlide={$outSlide ?? 0} preview />
                </div>
            {:else}
                <div class="preview-empty">
                    <Icon id={$outShow && !$isCleared.all ? "slide" : "clear"} size={2.2} white />
                    <span>{$outShow ? "Output cleared" : "Nothing on screen"}</span>
                </div>
            {/if}
            {#if onAir}
                <span class="air-badge"><span class="air-dot" /> LIVE</span>
            {/if}
        </div>

        <div class="preview-foot">
            <div class="counter">
                <span class="beacon-label">Slide</span>
                <b>{onAir ? outIndex + 1 : "–"}<span class="dim">/{totalOut || "–"}</span></b>
            </div>
            <div class="next-up" class:dim={!nextLayoutSlide}>
                <span class="beacon-label">Next</span>
                <b>{nextLayoutSlide ? nextName : "End of show"}</b>
            </div>
        </div>
    </section>

    <!-- ======================= transport ======================= -->
    <section class="transport">
        <div class="nav-row">
            <button class="nav prev" on:click={prev} disabled={outIndex <= 0}>
                <Icon id="previous" size={1.8} white />
                <span>Prev</span>
            </button>
            <button class="nav go" on:click={next} disabled={!$outShow || outIndex + 1 >= totalOut}>
                <span>Next</span>
                <Icon id="next" size={1.8} white />
            </button>
        </div>

        <button class="clear-all" class:armed={armedClear} on:click={clearAll} disabled={!$outShow}>
            <Icon id="clear" size={1.4} white />
            <span>{armedClear ? "Tap again to clear everything" : "Clear all"}</span>
        </button>

        <div class="clear-row">
            <button class="mini" title="Clear background" disabled={$isCleared.background || !$outShow} on:click={() => clearOne("background")}>
                <Icon id="image" size={1.1} white />
                <span>Bg</span>
            </button>
            <button class="mini" title="Clear slide" disabled={$isCleared.slide || !$outShow} on:click={() => clearOne("slide")}>
                <Icon id="slide" size={1.1} white />
                <span>Slide</span>
            </button>
            <button class="mini" title="Clear overlays" disabled={$isCleared.overlays} on:click={() => clearOne("overlays")}>
                <Icon id="overlays" size={1.1} white />
                <span>Layers</span>
            </button>
            <button class="mini" title="Clear audio" disabled={$isCleared.audio} on:click={() => clearOne("audio")}>
                <Icon id={$isCleared.audio ? "muted" : "volume"} size={1.1} white />
                <span>Audio</span>
            </button>
        </div>
    </section>

    <!-- ======================= slide strip ======================= -->
    <section class="strip-card">
        <div class="strip-head">
            <span class="beacon-label">Slides</span>
            {#if slides.length}
                <span class="strip-count">{(onAir && $outShow?.id === stripShow?.id ? outIndex : -1) + 1}/{slides.length}</span>
            {/if}
        </div>

        {#if slides.length}
            <div class="strip" bind:this={stripElem}>
                {#each slides as ls, i}
                    {@const active = $outShow?.id === stripShow?.id && i === outIndex}
                    {@const played = $outShow?.id === stripShow?.id && i < outIndex}
                    <button class="card" class:active class:played data-i={i} on:click={() => jump(i)} style={ls.color ? `--group:${ls.color}` : ""}>
                        {#if ls.background && $activeShow?.media?.[ls.background || ""]?.path && $mediaCache[$activeShow.media[ls.background].path]}
                            <img class="card-bg" src={$mediaCache[$activeShow.media[ls.background].path]} alt="" />
                        {/if}
                        <span class="card-n">{i + 1}</span>
                    </button>
                {/each}
            </div>
        {:else}
            <div class="strip-empty">
                <p>No show selected</p>
                <button class="cta" on:click={() => openSheet("shows")}>
                    <Icon id="shows" size={1.2} white />
                    Choose a show
                </button>
            </div>
        {/if}
    </section>

    <!-- ======================= bottom bar ======================= -->
    <nav class="bar">
        <button class="bar-btn" class:active={sheet === "shows"} on:click={() => openSheet("shows")}>
            <Icon id="shows" size={1.4} white />
            <span>Shows</span>
        </button>
        <button class="bar-btn" class:active={sheet === "hymns"} on:click={() => openSheet("hymns")}>
            <Icon id="hymns" size={1.4} white />
            <span>Hymns</span>
        </button>
        <button class="bar-btn" class:active={sheet === "media"} on:click={() => openSheet("media")}>
            <Icon id="media" size={1.4} white />
            <span>Media</span>
        </button>
        <button class="bar-btn" class:active={sheet === "bible"} on:click={() => openSheet("bible")}>
            <Icon id="scripture" size={1.4} white />
            <span>Bible</span>
        </button>
        <button class="bar-btn" on:click={() => (sheet = null)} disabled={!sheet}>
            <Icon id="close" size={1.4} white />
            <span>Close</span>
        </button>
    </nav>

    <!-- ======================= sheets ======================= -->
    {#if sheet}
        <div class="sheet-layer" transition:fade={{ duration: 160 }}>
            <div class="sheet-backdrop" on:click={closeSheet} />
            <div class="sheet" transition:slide={{ duration: 220 }}>
                <div class="sheet-grip" />
                <div class="sheet-head">
                    <span class="beacon-label">{sheet === "shows" ? "Select a show" : sheet === "hymns" ? "Hymns" : sheet === "media" ? "Media" : "Bible"}</span>
                    <button class="sheet-close" on:click={closeSheet}>
                        <Icon id="close" size={1.2} white />
                    </button>
                </div>
                <div class="sheet-body">
                    {#if sheet === "shows"}
                        {#if ShowsPage}
                            <svelte:component this={ShowsPage} />
                        {:else}
                            <div class="sheet-loading">Loading…</div>
                        {/if}
                    {:else if sheet === "hymns"}
                        {#if HymnsPage}
                            <svelte:component this={HymnsPage} phone />
                        {:else}
                            <div class="sheet-loading">Loading…</div>
                        {/if}
                    {:else if sheet === "media"}
                        {#if MediaPage}
                            <svelte:component this={MediaPage} phone />
                        {:else}
                            <div class="sheet-loading">Loading…</div>
                        {/if}
                    {:else if ScripturePage}
                        <svelte:component this={ScripturePage} tablet searchValueFromDrawer="" />
                    {:else}
                        <div class="sheet-loading">Loading…</div>
                    {/if}
                </div>
            </div>
        </div>
    {/if}
</div>

<style>
    .phone {
        display: flex;
        flex-direction: column;
        height: 100%;
        width: 100%;
        overflow: hidden;
        background: radial-gradient(1200px 500px at 80% -10%, rgba(219, 172, 100, 0.07), transparent 60%), radial-gradient(900px 420px at -10% 30%, rgba(124, 58, 237, 0.06), transparent 55%), var(--primary);
        color: var(--text);
    }

    /* ---------------- header ---------------- */
    .top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 12px 16px;
        border-bottom: 1px solid var(--beacon-line);
        background: rgb(14 16 22 / 0.72);
        backdrop-filter: blur(10px);
        flex: none;
    }

    .brand {
        display: flex;
        align-items: center;
        gap: 9px;
    }

    .mark {
        color: var(--beacon-gold);
        font-size: 1.05em;
        filter: drop-shadow(0 0 6px rgba(219, 172, 100, 0.55));
    }

    .wordmark {
        font-size: 0.95em;
        font-weight: 700;
        letter-spacing: 0.05em;
    }

    .chip {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 5px 11px;
        border-radius: 999px;
        font-size: 0.66em;
        font-weight: 800;
        letter-spacing: 0.12em;
        border: 1px solid var(--beacon-line-strong);
        background: var(--beacon-panel);
        color: rgb(240 240 255 / 0.75);
    }

    .chip.live {
        border-color: rgba(219, 172, 100, 0.55);
        background: var(--beacon-gold-dim);
        color: var(--beacon-gold-bright);
    }

    .dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: var(--beacon-red);
    }

    .dot.on {
        background: var(--beacon-green);
        box-shadow: 0 0 6px rgba(70, 167, 88, 0.8);
    }

    /* ---------------- shared card ---------------- */
    .preview-card,
    .strip-card {
        margin: 12px 14px 0;
        border: 1px solid var(--beacon-line);
        border-radius: 16px;
        background: linear-gradient(175deg, rgb(255 255 255 / 0.045), rgb(255 255 255 / 0.015));
        overflow: hidden;
        flex: none;
    }

    .preview-head,
    .strip-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 10px 14px 6px;
    }

    .show-name {
        font-size: 0.78em;
        font-weight: 600;
        color: rgb(240 240 255 / 0.8);
        max-width: 60%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .preview-frame {
        position: relative;
        margin: 0 14px;
        aspect-ratio: 16 / 9;
        border-radius: 10px;
        overflow: hidden;
        background-color: #06070a;
        border: 1px solid var(--beacon-line);
    }

    .preview-live {
        position: absolute;
        inset: 0;
    }

    .preview-live :global(.main) {
        height: 100%;
    }

    .preview-empty {
        position: absolute;
        inset: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 10px;
        font-size: 0.78em;
        color: rgb(240 240 255 / 0.45);
        background: linear-gradient(180deg, #0b0d12, #10131b);
    }

    .air-badge {
        position: absolute;
        top: 8px;
        left: 8px;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 3px 9px;
        border-radius: 6px;
        font-size: 0.6em;
        font-weight: 800;
        letter-spacing: 0.14em;
        color: #131313;
        background: var(--beacon-gold);
        box-shadow: 0 2px 10px rgba(219, 172, 100, 0.4);
    }

    .air-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #131313;
        animation: pulse 1.4s ease-in-out infinite;
    }

    @keyframes pulse {
        0%,
        100% {
            opacity: 1;
        }
        50% {
            opacity: 0.25;
        }
    }

    .preview-foot {
        display: flex;
        gap: 10px;
        padding: 10px 14px 12px;
    }

    .counter,
    .next-up {
        display: flex;
        flex-direction: column;
        gap: 3px;
        min-width: 0;
    }

    .counter {
        flex: none;
        padding-right: 12px;
        border-right: 1px solid var(--beacon-line);
    }

    .counter b {
        font-size: 1.05em;
        font-variant-numeric: tabular-nums;
    }

    .counter .dim {
        color: rgb(240 240 255 / 0.4);
        font-weight: 500;
    }

    .next-up {
        flex: 1;
    }

    .next-up b {
        font-size: 0.85em;
        font-weight: 600;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .next-up.dim b {
        color: rgb(240 240 255 / 0.4);
    }

    /* ---------------- transport ---------------- */
    .transport {
        margin: 12px 14px 0;
        display: flex;
        flex-direction: column;
        gap: 9px;
        flex: none;
    }

    .nav-row {
        display: flex;
        gap: 9px;
    }

    .nav {
        flex: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        height: 62px;
        border-radius: 14px;
        border: 1px solid var(--beacon-line-strong);
        background: linear-gradient(180deg, rgb(255 255 255 / 0.06), rgb(255 255 255 / 0.02));
        color: var(--text);
        font-size: 0.92em;
        font-weight: 700;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        cursor: pointer;
        transition:
            transform 0.12s ease,
            background 0.15s ease,
            border-color 0.15s ease;
    }

    .nav:active:not(:disabled) {
        transform: scale(0.97);
    }

    .nav:disabled {
        opacity: 0.35;
        cursor: default;
    }

    .nav.go {
        border-color: rgba(219, 172, 100, 0.55);
        background: linear-gradient(180deg, rgba(219, 172, 100, 0.22), rgba(219, 172, 100, 0.08));
        color: var(--beacon-gold-bright);
    }

    .nav.go:hover:not(:disabled) {
        background: linear-gradient(180deg, rgba(219, 172, 100, 0.3), rgba(219, 172, 100, 0.12));
    }

    .clear-all {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        height: 50px;
        border-radius: 14px;
        border: 1px solid rgba(229, 72, 77, 0.45);
        background: rgba(229, 72, 77, 0.12);
        color: #ff8f92;
        font-size: 0.8em;
        font-weight: 800;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        cursor: pointer;
        transition:
            background 0.15s ease,
            transform 0.12s ease;
    }

    .clear-all:active:not(:disabled) {
        transform: scale(0.985);
    }

    .clear-all:disabled {
        opacity: 0.35;
        cursor: default;
    }

    .clear-all.armed {
        background: var(--beacon-red);
        border-color: var(--beacon-red);
        color: #fff;
        animation: armed-glow 1s ease-in-out infinite alternate;
    }

    @keyframes armed-glow {
        from {
            box-shadow: 0 0 0 rgba(229, 72, 77, 0);
        }
        to {
            box-shadow: 0 0 18px rgba(229, 72, 77, 0.55);
        }
    }

    .clear-row {
        display: flex;
        gap: 8px;
    }

    .mini {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 4px;
        height: 52px;
        border-radius: 12px;
        border: 1px solid var(--beacon-line);
        background: var(--beacon-panel);
        color: rgb(240 240 255 / 0.8);
        font-size: 0.6em;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        cursor: pointer;
        transition:
            background 0.15s ease,
            border-color 0.15s ease;
    }

    .mini:hover:not(:disabled) {
        background: var(--beacon-panel-2);
        border-color: rgba(229, 72, 77, 0.4);
    }

    .mini:disabled {
        opacity: 0.32;
        cursor: default;
    }

    /* ---------------- strip ---------------- */
    .strip-card {
        flex: 1;
        min-height: 0;
        display: flex;
        flex-direction: column;
        margin-bottom: 12px;
    }

    .strip-count {
        font-size: 0.72em;
        font-weight: 700;
        color: rgb(240 240 255 / 0.55);
        font-variant-numeric: tabular-nums;
    }

    .strip {
        display: flex;
        gap: 8px;
        padding: 6px 14px 14px;
        overflow-x: auto;
        overflow-y: hidden;
        scroll-behavior: smooth;
        flex: 1;
        align-items: stretch;
    }

    .card {
        position: relative;
        flex: none;
        width: 86px;
        aspect-ratio: 16 / 9;
        border-radius: 9px;
        border: 1px solid var(--beacon-line-strong);
        background: var(--beacon-panel-2);
        overflow: hidden;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition:
            border-color 0.15s ease,
            transform 0.12s ease,
            box-shadow 0.15s ease;
    }

    .card::before {
        content: "";
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        height: 3px;
        background: var(--group, rgb(255 255 255 / 0.2));
        opacity: 0.85;
    }

    .card:active {
        transform: scale(0.95);
    }

    .card.played {
        opacity: 0.45;
    }

    .card.active {
        border-color: var(--beacon-gold);
        box-shadow:
            0 0 0 1px rgba(219, 172, 100, 0.65),
            0 4px 14px rgba(219, 172, 100, 0.25);
        opacity: 1;
    }

    .card-bg {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
        opacity: 0.3;
    }

    .card-n {
        position: relative;
        font-size: 0.85em;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
        color: rgb(240 240 255 / 0.85);
        text-shadow: 0 1px 4px rgba(0, 0, 0, 0.8);
    }

    .card.active .card-n {
        color: var(--beacon-gold-bright);
    }

    .strip-empty {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 12px;
        padding: 18px;
        color: rgb(240 240 255 / 0.55);
        font-size: 0.85em;
    }

    .cta {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 10px 18px;
        border-radius: 12px;
        border: 1px solid rgba(219, 172, 100, 0.55);
        background: var(--beacon-gold-dim);
        color: var(--beacon-gold-bright);
        font-size: 0.85em;
        font-weight: 700;
        cursor: pointer;
    }

    /* ---------------- bottom bar ---------------- */
    .bar {
        display: flex;
        gap: 8px;
        padding: 10px 14px calc(12px + env(safe-area-inset-bottom, 0px));
        border-top: 1px solid var(--beacon-line);
        background: rgb(14 16 22 / 0.85);
        backdrop-filter: blur(10px);
        flex: none;
    }

    .bar-btn {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 4px;
        height: 52px;
        border-radius: 12px;
        border: 1px solid transparent;
        background: transparent;
        color: rgb(240 240 255 / 0.65);
        font-size: 0.62em;
        font-weight: 700;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        cursor: pointer;
        transition:
            background 0.15s ease,
            color 0.15s ease,
            border-color 0.15s ease;
    }

    .bar-btn:hover:not(:disabled) {
        background: var(--hover);
        color: var(--text);
    }

    .bar-btn.active {
        border-color: rgba(219, 172, 100, 0.5);
        background: var(--beacon-gold-dim);
        color: var(--beacon-gold-bright);
    }

    .bar-btn:disabled {
        opacity: 0.35;
        cursor: default;
    }

    /* ---------------- sheets ---------------- */
    .sheet-layer {
        position: fixed;
        inset: 0;
        z-index: 50;
        display: flex;
        flex-direction: column;
        justify-content: flex-end;
    }

    .sheet-backdrop {
        position: absolute;
        inset: 0;
        background: rgb(5 6 9 / 0.66);
        backdrop-filter: blur(3px);
    }

    .sheet {
        position: relative;
        height: min(74vh, 640px);
        display: flex;
        flex-direction: column;
        border-radius: 20px 20px 0 0;
        border: 1px solid var(--beacon-line-strong);
        border-bottom: none;
        background: var(--primary-darker);
        box-shadow: 0 -18px 50px rgb(0 0 0 / 0.5);
        overflow: hidden;
    }

    .sheet-grip {
        width: 42px;
        height: 4px;
        border-radius: 4px;
        background: rgb(255 255 255 / 0.22);
        margin: 9px auto 3px;
        flex: none;
    }

    .sheet-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 8px 16px 10px;
        border-bottom: 1px solid var(--beacon-line);
        flex: none;
    }

    .sheet-close {
        width: 34px;
        height: 34px;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 9px;
        border: 1px solid var(--beacon-line);
        background: var(--beacon-panel);
        cursor: pointer;
    }

    .sheet-body {
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
    }

    .sheet-loading {
        display: flex;
        align-items: center;
        justify-content: center;
        height: 100%;
        color: rgb(240 240 255 / 0.5);
    }

    /* ---------------- wide phones / landscape ---------------- */
    @media (min-width: 700px) and (max-width: 999px) and (orientation: landscape) {
        .phone {
            display: grid;
            grid-template-columns: 1.15fr 1fr;
            grid-template-rows: auto 1fr auto auto;
            grid-template-areas:
                "top top"
                "preview transport"
                "strip strip"
                "bar bar";
        }

        .top {
            grid-area: top;
        }

        .preview-card {
            grid-area: preview;
            display: flex;
            flex-direction: column;
            min-height: 0;
        }

        .preview-frame {
            flex: 1;
            aspect-ratio: auto;
            min-height: 120px;
        }

        .transport {
            grid-area: transport;
            margin-top: 12px;
        }

        .strip-card {
            grid-area: strip;
            margin-bottom: 0;
            border-radius: 0;
            border-left: none;
            border-right: none;
            max-height: 148px;
        }

        .bar {
            grid-area: bar;
        }

        .sheet {
            height: 88vh;
        }
    }
</style>
