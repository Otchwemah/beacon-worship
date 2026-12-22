<script lang="ts">
    import { onMount } from "svelte"
    import { send } from "../../util/socket"
    import Resizeable from "./layout/drawer/Resizeable.svelte"
    import TabletCenter from "./layout/TabletCenter.svelte"
    import TabletDrawer from "./layout/TabletDrawer.svelte"
    import TabletLeft from "./layout/TabletLeft.svelte"
    import TabletRight from "./layout/TabletRight.svelte"
    import TabletTop from "./layout/TabletTop.svelte"

    // Desktop-parity workspace: top bar · left drawer · project column · show · output panel
    let isFullscreen = false
    let showProjects = true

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
        {#if !isFullscreen}
            <Resizeable id="drawerPanelTablet" maxWidth={560}>
                <div class="pane">
                    <TabletDrawer />
                </div>
            </Resizeable>

            {#if showProjects}
                <Resizeable id="projectPanelTablet" maxWidth={420}>
                    <div class="pane">
                        <TabletLeft />
                    </div>
                </Resizeable>
            {/if}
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
</style>
