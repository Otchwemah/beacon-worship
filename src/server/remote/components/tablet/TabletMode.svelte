<script lang="ts">
    import { onMount } from "svelte"
    import { send } from "../../util/socket"
    import Resizeable from "./layout/drawer/Resizeable.svelte"
    import TabletCenter from "./layout/TabletCenter.svelte"
    import TabletDrawer from "./layout/TabletDrawer.svelte"
    import TabletLeft from "./layout/TabletLeft.svelte"
    import TabletRight from "./layout/TabletRight.svelte"
    import TabletTop from "./layout/TabletTop.svelte"

    // Desktop-parity workspace: top bar · content row (projects · show · output panel) ·
    // drawer docked as a band across the BOTTOM of the screen with its tabs on the top
    // edge — the same arrangement as the main Beacon Worship app.

    let isFullscreen = false
    let showProjects = true

    // Bottom drawer height (drag the grip). Persisted per device.
    const HEIGHT_KEY = "beaconControlDrawerHeight"
    let drawerHeight = 300
    try {
        const stored = Number(localStorage.getItem(HEIGHT_KEY))
        drawerHeight = Number.isFinite(stored) && stored > 0 ? stored : Math.min(300, Math.round(window.innerHeight * 0.4))
    } catch {
        drawerHeight = Math.min(300, Math.round(window.innerHeight * 0.4))
    }

    function clampHeight(value: number): number {
        return Math.max(160, Math.min(Math.round(window.innerHeight * 0.65), Math.round(value)))
    }

    function startDrawerResize(e: PointerEvent) {
        const handle = e.currentTarget as HTMLElement
        handle.setPointerCapture(e.pointerId)
        const startY = e.clientY
        const startH = drawerHeight

        function move(ev: PointerEvent) {
            drawerHeight = clampHeight(startH + (startY - ev.clientY)) // drag up = taller
        }
        function up() {
            handle.onpointermove = null
            handle.onpointerup = null
            try {
                localStorage.setItem(HEIGHT_KEY, String(drawerHeight))
            } catch {
                /* private mode */
            }
        }
        handle.onpointermove = move
        handle.onpointerup = up
        e.preventDefault()
    }

    onMount(() => {
        // don't crowd narrow tablets with the project column by default
        if (window.innerWidth < 1280) showProjects = false
    })

    // Same keyboard shortcuts as the desktop app
    function keydown(e: KeyboardEvent) {
        if ((e.target as HTMLElement | null)?.closest?.("textarea, input, select, [contenteditable]")) return

        if (e.key === " " || e.key.startsWith("Arrow") || e.key.startsWith("Page")) e.preventDefault()

        if (e.key === " " || e.key === "ArrowRight" || e.key === "PageDown") send("API:next_slide")
        else if (e.key === "ArrowLeft" || e.key === "PageUp") send("API:previous_slide")
        else if (e.key === "Escape") send("API:clear_all")
    }
</script>

<svelte:window on:keydown={keydown} />

<div class="column">
    <TabletTop {showProjects} {isFullscreen} on:toggleProjects={() => (showProjects = !showProjects)} on:toggleFullscreen={() => (isFullscreen = !isFullscreen)} />

    <div class="row">
        {#if !isFullscreen && showProjects}
            <Resizeable id="projectPanelTablet" maxWidth={420}>
                <div class="pane">
                    <TabletLeft />
                </div>
            </Resizeable>
        {/if}

        <div class="center">
            <TabletCenter />
        </div>

        {#if !isFullscreen}
            <Resizeable id="rightPanelTablet" side="right">
                <div class="pane">
                    <TabletRight />
                </div>
            </Resizeable>
        {/if}
    </div>

    {#if !isFullscreen}
        <div class="drawer-band" style="height: {drawerHeight}px">
            <div class="band-grip" on:pointerdown={startDrawerResize} title="Drag to resize" />
            <TabletDrawer />
        </div>
    {/if}
</div>

<style>
    .column {
        display: flex;
        flex-direction: column;
        height: 100%;
        width: 100%;
        overflow: hidden;
        position: relative;
        background-color: var(--primary);
    }

    .row {
        display: flex;
        flex: 1;
        min-height: 0;
        overflow: hidden;
    }

    .pane {
        display: flex;
        flex-direction: column;
        overflow: hidden;
        height: 100%;
        background: var(--primary);
    }

    .center {
        flex: 1;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        min-width: 0;
    }

    /* Bottom-docked drawer band (desktop parity) */
    .drawer-band {
        flex: none;
        display: flex;
        flex-direction: column;
        min-height: 0;
        position: relative;
        background: var(--primary);
        border-top: 1px solid var(--beacon-line);
        box-shadow: 0 -8px 24px rgb(0 0 0 / 0.25);
    }

    .band-grip {
        position: absolute;
        top: -5px;
        left: 0;
        right: 0;
        height: 10px;
        cursor: ns-resize;
        z-index: 5;
    }
    .band-grip::after {
        content: "";
        position: absolute;
        top: 3px;
        left: 50%;
        transform: translateX(-50%);
        width: 44px;
        height: 4px;
        border-radius: 2px;
        background: rgb(255 255 255 / 0.18);
    }
    .band-grip:hover::after {
        background: var(--beacon-gold, #dbac64);
    }
</style>
