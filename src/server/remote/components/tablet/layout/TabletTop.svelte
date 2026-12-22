<script lang="ts">
    import { onDestroy } from "svelte"
    import Button from "../../../../common/components/Button.svelte"
    import Icon from "../../../../common/components/Icon.svelte"
    import { translate } from "../../../util/helpers"
    import { activeTab, dictionary, isConnected, isCleared, outShow } from "../../../util/stores"

    export let showProjects: boolean = true
    export let isFullscreen: boolean = false

    import { createEventDispatcher } from "svelte"
    const dispatch = createEventDispatcher()

    // live status
    $: onAir = !!$outShow && !$isCleared.all
    $: cleared = !!$outShow && $isCleared.all

    let clock = ""
    let timer: ReturnType<typeof setInterval> | null = null
    function tick() {
        clock = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    }
    tick()
    timer = setInterval(tick, 15000)
    onDestroy(() => {
        if (timer) clearInterval(timer)
    })
</script>

<div class="top">
    <div class="brand">
        <span class="mark">◆</span>
        <span class="wordmark">Beacon Control</span>
    </div>

    <div class="modes">
        <Button class="mode-btn {$activeTab === 'show' ? 'active' : ''}" on:click={() => activeTab.set("show")} title={translate("mode.show", $dictionary) || "Show"}>
            <Icon id="play" size={1.3} white />
            <span>{translate("mode.show", $dictionary) || "Show"}</span>
        </Button>
        <Button class="mode-btn {$activeTab === 'edit' ? 'active' : ''}" on:click={() => activeTab.set("edit")} title={translate("mode.edit", $dictionary) || "Edit"}>
            <Icon id="edit" size={1.3} white />
            <span>{translate("mode.edit", $dictionary) || "Edit"}</span>
        </Button>
    </div>

    <div class="status">
        <span class="chip" class:live={onAir} class:bad={cleared}>
            <span class="dot" class:on={$isConnected} />
            {onAir ? "LIVE" : cleared ? "CLEARED" : "READY"}
        </span>
        <span class="clock">{clock}</span>
        <button class="icon-btn" class:on={showProjects} title="Toggle projects" on:click={() => dispatch("toggleProjects")}>
            <Icon id="project" size={1.3} white />
        </button>
        <button class="icon-btn" class:on={isFullscreen} title="Toggle fullscreen workspace" on:click={() => dispatch("toggleFullscreen")}>
            <Icon id={isFullscreen ? "exitFullscreen" : "fullscreen"} size={1.3} white />
        </button>
    </div>
</div>

<style>
    .top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        height: 46px;
        flex: none;
        padding: 0 12px;
        background: linear-gradient(180deg, rgb(255 255 255 / 0.035), transparent), var(--primary-darker);
        border-bottom: 1px solid var(--beacon-line);
        box-shadow: 0 2px 10px rgb(0 0 0 / 0.25);
        z-index: 30;
    }

    .brand {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 170px;
    }

    .mark {
        color: var(--beacon-gold);
        filter: drop-shadow(0 0 6px rgba(219, 172, 100, 0.55));
    }

    .wordmark {
        font-size: 0.88em;
        font-weight: 700;
        letter-spacing: 0.05em;
        white-space: nowrap;
    }

    .modes {
        display: flex;
        gap: 6px;
        flex: 1;
        justify-content: center;
    }

    .modes :global(.mode-btn) {
        display: flex;
        align-items: center;
        gap: 7px;
        padding: 6px 16px;
        border-radius: 9px;
        border: 1px solid transparent;
        background: transparent;
        color: rgb(240 240 255 / 0.65);
        font-size: 0.8em;
        font-weight: 600;
        cursor: pointer;
        transition:
            background 0.15s ease,
            color 0.15s ease,
            border-color 0.15s ease;
    }

    .modes :global(.mode-btn:hover) {
        background: var(--hover);
        color: var(--text);
    }

    .modes :global(.mode-btn.active) {
        background: var(--beacon-gold-dim);
        border-color: rgba(219, 172, 100, 0.5);
        color: var(--beacon-gold-bright);
    }

    .status {
        display: flex;
        align-items: center;
        gap: 9px;
        min-width: 170px;
        justify-content: flex-end;
    }

    .chip {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 4px 10px;
        border-radius: 999px;
        font-size: 0.62em;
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
        box-shadow: 0 0 12px rgba(219, 172, 100, 0.18);
    }

    .chip.bad {
        border-color: rgba(229, 72, 77, 0.5);
        background: rgba(229, 72, 77, 0.12);
        color: #ff8f92;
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

    .clock {
        font-size: 0.78em;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        color: rgb(240 240 255 / 0.6);
    }

    .icon-btn {
        width: 34px;
        height: 34px;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 8px;
        border: 1px solid var(--beacon-line);
        background: transparent;
        color: rgb(240 240 255 / 0.6);
        cursor: pointer;
        transition:
            background 0.15s ease,
            color 0.15s ease,
            border-color 0.15s ease;
    }

    .icon-btn:hover {
        background: var(--hover);
        color: var(--text);
    }

    .icon-btn.on {
        border-color: rgba(219, 172, 100, 0.5);
        background: var(--beacon-gold-dim);
        color: var(--beacon-gold-bright);
    }
</style>
