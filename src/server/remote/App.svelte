<script lang="ts">
    import { onMount } from "svelte"
    import Center from "../common/components/Center.svelte"
    import Error from "../common/components/Error.svelte"
    import Auth from "./components/Auth.svelte"
    import { translate } from "./util/helpers"
    import { initSocket } from "./util/socket"
    import { dictionary, errors, isConnected, password } from "./util/stores"

    initSocket()

    // Responsive: tablets get the full desktop-parity workspace, phones get the control surface
    let isTablet = false
    let TabletMode: any = null
    let PhoneControl: any = null

    onMount(() => {
        const media = window.matchMedia("(min-width: 1000px)")
        isTablet = media.matches
        loadFor(isTablet)

        const listener = (e: MediaQueryListEvent) => {
            isTablet = e.matches
            loadFor(e.matches)
        }
        media.addEventListener("change", listener)
        return () => media.removeEventListener("change", listener)
    })

    function loadFor(tablet: boolean) {
        if (tablet && !TabletMode) import("./components/tablet/TabletMode.svelte").then((m) => (TabletMode = m.default))
        if (!tablet && !PhoneControl) import("./components/phone/PhoneControl.svelte").then((m) => (PhoneControl = m.default))
    }
</script>

<Error errors={$errors} />

{#if $isConnected}
    {#if isTablet}
        {#if TabletMode}
            <svelte:component this={TabletMode} />
        {:else}
            <Center faded>{translate("remote.loading", $dictionary) || "Loading…"}</Center>
        {/if}
    {:else if PhoneControl}
        <svelte:component this={PhoneControl} />
    {:else}
        <Center faded>{translate("remote.loading", $dictionary) || "Loading…"}</Center>
    {/if}
{:else if $password.required}
    <Auth />
{:else}
    <Center faded>{translate("remote.loading", $dictionary) || "Connecting…"}</Center>
{/if}

<svelte:head>
    <style>
        /* Beacon Worship — fonts served from ./fonts (copied into the remote build by
           vite.config.servers.mjs). Capecoast is the hymn notation font used by imported
           PowerPoint hymns; without it, tablets/phones fall back and the glyphs break. */
        @font-face {
            font-family: "Capecoast";
            src: url("./fonts/Capecoast.ttf") format("truetype");
            font-display: swap;
        }
        @font-face {
            font-family: "Capecoast Regular";
            src: url("./fonts/Capecoast.ttf") format("truetype");
            font-display: swap;
        }
        @font-face {
            font-family: "CMGSans";
            src: url("./fonts/CMGSans-Medium.woff2") format("woff2");
            font-display: swap;
        }
        @font-face {
            font-family: "CMGSans";
            src: url("./fonts/CMGSans-Bold.woff2") format("woff2");
            font-weight: 700;
            font-display: swap;
        }

        :root {
            /* Beacon Worship identity — gold accent over theme-adaptive dark surfaces.
               THEME_COLORS from the desktop app overrides the --primary/--text family live. */
            --beacon-gold: #dbac64;
            --beacon-gold-bright: #f2c94c;
            --beacon-gold-dim: rgba(219, 172, 100, 0.14);
            --beacon-ink: #0e1016;
            --beacon-panel: #151821;
            --beacon-panel-2: #1a1e2a;
            --beacon-line: rgb(255 255 255 / 0.08);
            --beacon-line-strong: rgb(255 255 255 / 0.14);
            --beacon-red: #e5484d;
            --beacon-green: #46a758;

            --primary: #14161d;
            --primary-lighter: #1c2030;
            --primary-darker: #101218;
            --primary-darkest: #0b0d12;
            --text: #f0f0ff;
            --textInvert: #131313;
            --secondary: #dbac64;
            --secondary-opacity: rgba(219, 172, 100, 0.45);
            --secondary-text: #131313;

            --hover: rgb(255 255 255 / 0.06);
            --focus: rgb(219 172 100 / 0.35);

            --connected: #46a758;
            --disconnected: #e5484d;

            --navigation-width: 300px;

            --font-family: "Segoe UI", -apple-system, BlinkMacSystemFont, Roboto, "Helvetica Neue", Cantarell, "Ubuntu", sans-serif;
            --font-size: 1em;
        }

        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
            user-select: none;
            -webkit-tap-highlight-color: transparent;

            outline-offset: -2px;
            outline-color: var(--beacon-gold);
        }

        html {
            height: 100%;
            font-family: var(--font-family);
            font-size: var(--font-size);
            background: var(--beacon-ink);
        }

        body {
            background-color: var(--primary);
            color: var(--text);
            font-family: inherit;
            font-size: inherit;
            height: 100%;
            display: flex;
            flex-direction: column;
            touch-action: manipulation;
            overscroll-behavior: none;
        }

        h1 {
            color: var(--beacon-gold);
            text-align: center;
            padding-bottom: 20px;
        }

        h2 {
            color: var(--text);
            text-align: center;
            font-size: 1.2em;
            padding: 0;
            width: 100%;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            margin: 0;
        }

        /* Match Beacon Worship scrollbar */
        ::-webkit-scrollbar {
            width: 8px;
            height: 8px;
        }
        ::-webkit-scrollbar-track,
        ::-webkit-scrollbar-corner {
            background: rgb(255 255 255 / 0.04);
        }
        ::-webkit-scrollbar-thumb {
            background: rgb(255 255 255 / 0.22);
            border-radius: 8px;
        }
        ::-webkit-scrollbar-thumb:hover {
            background: rgb(255 255 255 / 0.4);
        }

        * {
            scrollbar-width: thin;
            scrollbar-color: rgb(255 255 255 / 0.25) rgb(255 255 255 / 0.04);
        }

        .checkered {
            background: repeating-conic-gradient(rgba(70, 70, 80, 0.1) 0% 25%, transparent 0% 50%) 50% / 26px 26px;
        }

        /* Shared Beacon micro-label used by both shells */
        .beacon-label {
            font-size: 0.62em;
            font-weight: 700;
            letter-spacing: 0.14em;
            text-transform: uppercase;
            color: rgb(240 240 255 / 0.45);
        }
    </style>
</svelte:head>
