<script lang="ts">
    import type { ComponentType } from "svelte"
    import { drawerTabsData } from "../../stores"
    import T from "../helpers/T.svelte"
    import MaterialButton from "../inputs/MaterialButton.svelte"

    export let id: string
    export let searchValue: string
    export let firstMatch: null | string
    $: active = $drawerTabsData[id]?.activeSubTab || null

    // Drawer pages load on first open, keeping heavy tabs (scripture converters,
    // hymn thumbnails, OBS client, sermon/STT, ...) out of the startup graph.
    // Promises are memoized per page so reactive updates (searchValue, active)
    // never restart the load or remount the page.
    const pageCache: Record<string, Promise<{ default: ComponentType }>> = {}
    function loadPage(name: string, loader: () => Promise<{ default: ComponentType }>) {
        if (!pageCache[name]) pageCache[name] = loader()
        return pageCache[name]
    }

    // search active warning
    let searchTab: string | null = null
    $: if (searchValue) updateTab()
    function updateTab() {
        searchTab = id + active
    }

    let streams: MediaStream[] = []
    $: if (id !== "media" || active) stopStreams()

    function stopStreams() {
        streams.forEach((stream) => {
            stream.getTracks().forEach((track) => {
                track.enabled = false
                track.stop()
            })
        })
    }
</script>

<div class="main" class:fill={id === "sermon"}>
    {#if searchValue && active !== "all" && searchTab !== id + active && id !== "scripture" && id !== "sermon"}
        <div class="warning">
            <p style="padding: 6px 8px;"><T id="main.search_active" />: <span style="color: var(--secondary);font-weight: bold;">{searchValue}</span></p>
            <MaterialButton icon="close" style="padding: 6px 16px;" on:click={() => (searchValue = "")}>
                <p><T id="clear.search" /></p>
            </MaterialButton>
        </div>
    {/if}

    {#if id === "shows"}
        {#await loadPage("shows", () => import("./pages/Shows.svelte")) then m}
            <svelte:component this={m.default} {active} {searchValue} bind:firstMatch />
        {/await}
    {:else if id === "media"}
        {#await loadPage("media", () => import("./media/Media.svelte")) then m}
            <svelte:component this={m.default} {active} {searchValue} bind:streams />
        {/await}
    {:else if id === "audio"}
        {#await loadPage("audio", () => import("./audio/Audio.svelte")) then m}
            <svelte:component this={m.default} {active} {searchValue} />
        {/await}
    {:else if id === "overlays"}
        {#await loadPage("overlays", () => import("./pages/Overlays.svelte")) then m}
            <svelte:component this={m.default} {active} {searchValue} />
        {/await}
    {:else if id === "templates"}
        {#await loadPage("templates", () => import("./pages/Templates.svelte")) then m}
            <svelte:component this={m.default} {active} {searchValue} />
        {/await}
    {:else if id === "hymns"}
        {#await loadPage("hymns", () => import("./hymns/Hymns.svelte")) then m}
            <svelte:component this={m.default} {active} />
        {/await}
    {:else if id === "scripture"}
        {#await loadPage("scripture", () => import("./bible/Scripture.svelte")) then m}
            <svelte:component this={m.default} {active} bind:searchValue />
        {/await}
    {:else if id === "sermon"}
        {#await loadPage("sermon", () => import("./sermon/Sermon.svelte")) then m}
            <svelte:component this={m.default} bind:searchValue />
        {/await}
    {:else if id === "calendar"}
        {#await loadPage("calendar", () => import("./calendar/Calendar.svelte")) then m}
            <svelte:component this={m.default} {active} {searchValue} />
        {/await}
    {:else if id === "functions"}
        {#if active === "actions"}
            {#await loadPage("actions", () => import("./pages/Actions.svelte")) then m}
                <svelte:component this={m.default} {searchValue} />
            {/await}
        {:else if active === "timer"}
            {#await loadPage("timer", () => import("./timers/Timers.svelte")) then m}
                <svelte:component this={m.default} {searchValue} />
            {/await}
        {:else if active === "variables"}
            {#await loadPage("variables", () => import("./pages/Variables.svelte")) then m}
                <svelte:component this={m.default} {searchValue} />
            {/await}
        {:else if active === "scenes"}
            {#await loadPage("scenes", () => import("./pages/Scenes.svelte")) then m}
                <svelte:component this={m.default} {searchValue} />
            {/await}
        {:else if active === "interactions"}
            {#await loadPage("interactions", () => import("./pages/Interactions.svelte")) then m}
                <svelte:component this={m.default} {searchValue} />
            {/await}
        {:else if active === "obs"}
            {#await loadPage("obs", () => import("./pages/OBS.svelte")) then m}
                <svelte:component this={m.default} {searchValue} />
            {/await}
        {/if}
    {/if}
</div>

<style>
    .main {
        position: relative;

        overflow-y: auto;

        display: flex;
        flex-direction: column;
        flex: 1;

        background-color: var(--primary-darker);
    }

    .main.fill {
        overflow: hidden;
        height: 100%;
        min-height: 0;
        min-width: 0;
    }

    .warning {
        display: flex;
        justify-content: space-between;
        background-color: var(--primary-darkest);
    }
</style>
