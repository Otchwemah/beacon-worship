<script lang="ts">
    import { createEventDispatcher } from "svelte"
    import Button from "../../../../common/components/Button.svelte"
    import Icon from "../../../../common/components/Icon.svelte"
    import { translate } from "../../../util/helpers"
    import { activeDrawerTab, dictionary } from "../../../util/stores"
    import MaterialButton from "../../MaterialButton.svelte"
    import TabletDrawerContent from "./drawer/TabletDrawerContent.svelte"
    import TabletDrawerNavigation from "./drawer/TabletDrawerNavigation.svelte"

    // Beacon Worship — tablet drawer, docked as a band across the BOTTOM of the screen
    // (mirrors the desktop app: tabs + search on the drawer's top edge, categories column
    // left of the content grid).

    const DRAWER_TABS = ["shows", "hymns", "media", "audio", "overlays", "templates", "scripture", "functions"] as const

    const dispatch = createEventDispatcher()

    let searchValue = ""
    let searchElem: HTMLInputElement | undefined

    function clearDrawerSearch() {
        searchValue = ""
        searchElem?.focus()
    }

    function openDrawerTab(tab: string) {
        activeDrawerTab.set(tab)
        dispatch("tab", tab)
    }
</script>

<div class="drawer">
    <div class="strip">
        <div class="tabs-row">
            {#each DRAWER_TABS as tabId}
                <MaterialButton id={tabId} style="border-radius: 8px; padding: 0.35em 0.7em; flex: none;" isActive={$activeDrawerTab === tabId} on:click={() => openDrawerTab(tabId)}>
                    <Icon id={tabId} size={1.25} white={$activeDrawerTab === tabId} />
                    <span>{translate(`tabs.${tabId}`, $dictionary) || tabId}</span>
                </MaterialButton>
            {/each}
        </div>
        <div class="search-row">
            <Icon id="search" size={1.15} white />
            <input bind:this={searchElem} class="search" type="text" placeholder={translate("main.search", $dictionary) || "Search…"} bind:value={searchValue} />
            {#if searchValue.length}
                <Button class="clear-btn" on:click={clearDrawerSearch}>
                    <Icon id="clear" size={1} white />
                </Button>
            {/if}
        </div>
    </div>

    <div class="content">
        {#if $activeDrawerTab !== "audio"}
            <div class="nav-pane">
                <TabletDrawerNavigation id={$activeDrawerTab} />
            </div>
        {/if}
        <div class="main-pane">
            <TabletDrawerContent id={$activeDrawerTab} {searchValue} on:search-clear={clearDrawerSearch} />
        </div>
    </div>
</div>

<style>
    .drawer {
        display: flex;
        flex-direction: column;
        height: 100%;
        width: 100%;
        overflow: hidden;
        background: var(--primary);
    }

    /* Drawer top edge — tabs left, search right (desktop .top equivalent) */
    .strip {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 6px 8px;
        flex: none;
        border-bottom: 1px solid var(--beacon-line);
        background: var(--primary);
    }

    .tabs-row {
        flex: 1;
        min-width: 0;
        display: flex;
        gap: 4px;
        overflow-x: auto;
        overflow-y: hidden;
        scrollbar-width: none;
    }

    .tabs-row::-webkit-scrollbar {
        height: 0;
    }

    .tabs-row :global(button.isActive) {
        background: var(--beacon-gold-dim) !important;
        color: var(--beacon-gold-bright) !important;
    }

    .search-row {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 0 10px;
        height: 32px;
        width: 210px;
        flex: none;
        border-radius: 8px;
        background: var(--focus);
        border: 1px solid var(--beacon-line);
    }

    .search {
        flex: 1;
        min-width: 0;
        background: transparent;
        border: none;
        outline: none;
        color: var(--text);
        font-family: inherit;
        font-size: 0.85em;
    }

    .search::placeholder {
        color: rgb(240 240 255 / 0.4);
    }

    .search-row :global(.clear-btn) {
        padding: 2px;
        min-width: auto;
        height: auto;
        opacity: 0.7;
    }

    /* Categories column | content grid — same split as the desktop drawer */
    .content {
        flex: 1;
        min-height: 0;
        display: flex;
        flex-direction: row;
        overflow: hidden;
        background: var(--primary-darker);
    }

    .nav-pane {
        width: 240px;
        flex: none;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        border-right: 1px solid var(--beacon-line);
        background: var(--primary);
    }

    .main-pane {
        flex: 1;
        min-width: 0;
        min-height: 0;
        display: flex;
        flex-direction: column;
        overflow: hidden;
    }
</style>
