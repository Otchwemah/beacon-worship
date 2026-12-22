<script lang="ts">
    import { onDestroy, onMount } from "svelte"
    import type { DesignElement } from "../../../types/Design"
    import { exportDesign, goLiveDesign, insertDesignAsShow } from "../../design/actions"
    import { ensureTemplatePreviews, type TemplatePreview } from "../../design/templatePreviews"
    import { designTemplates, instantiateTemplate } from "../../design/templates"
    import { clearSelection, closeDesignEditor, designDoc, designLeftPanel, designRedoDepth, designSelection, designTool, designUndoDepth, designZoom, designZoomEffective, deleteSelection, duplicateSelection, groupSelection, mutateDesign, openDesignEditor, redoDesign, saveDesignNow, ungroupSelection, undoDesign } from "../../design/store"
    import { newToast } from "../../utils/common"
    import Icon from "../helpers/Icon.svelte"
    import MaterialButton from "../inputs/MaterialButton.svelte"
    import DesignCanvas from "./DesignCanvas.svelte"
    import DesignProperties from "./DesignProperties.svelte"

    const tools: { id: "select" | "text" | "rect" | "ellipse" | "triangle" | "star" | "line" | "pen"; label: string; icon: string; key: string }[] = [
        { id: "select", label: "Select", icon: "pointer", key: "V" },
        { id: "text", label: "Text", icon: "text", key: "T" },
        { id: "rect", label: "Rectangle", icon: "shape_outside", key: "R" },
        { id: "ellipse", label: "Circle", icon: "pie_chart", key: "O" },
        { id: "triangle", label: "Triangle", icon: "triangle", key: "U" },
        { id: "star", label: "Star", icon: "star", key: "S" },
        { id: "line", label: "Line", icon: "line_reveal", key: "L" },
        { id: "pen", label: "Draw", icon: "draw", key: "P" }
    ]

    let previews: Record<string, TemplatePreview> = {}

    onMount(() => {
        window.addEventListener("keydown", onKeyDown)
        ensureTemplatePreviews().then((p) => (previews = p))
    })

    onDestroy(() => {
        window.removeEventListener("keydown", onKeyDown)
    })

    function isTypingTarget(e: KeyboardEvent): boolean {
        const target = e.target as HTMLElement | null
        return !!target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)
    }

    function onKeyDown(e: KeyboardEvent) {
        if (!$designDoc) return
        const mod = e.ctrlKey || e.metaKey
        const key = e.key.toLowerCase()

        if (mod && key === "s") {
            e.preventDefault()
            saveDesignNow().then(() => newToast("Design saved"))
            return
        }
        if (isTypingTarget(e)) return

        if (mod && key === "z" && !e.shiftKey) {
            e.preventDefault()
            undoDesign()
            return
        }
        if (mod && (key === "y" || (key === "z" && e.shiftKey))) {
            e.preventDefault()
            redoDesign()
            return
        }
        if (mod && key === "d") {
            e.preventDefault()
            duplicateSelection()
            return
        }
        if (mod && key === "g") {
            e.preventDefault()
            if (e.shiftKey) ungroupSelection()
            else groupSelection()
            return
        }
        if (mod && key === "a") {
            e.preventDefault()
            if ($designDoc) designSelection.set($designDoc.elements.filter((el) => !el.hidden).map((el) => el.id))
            return
        }
        if (e.key === "Delete" || e.key === "Backspace") {
            e.preventDefault()
            deleteSelection()
            return
        }
        if (e.key === "Escape") {
            if ($designSelection.length) clearSelection()
            else designTool.set("select")
            return
        }
        if (e.key.startsWith("Arrow")) {
            e.preventDefault()
            const step = e.shiftKey ? 10 : 1
            const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0
            const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0
            const ids = [...$designSelection]
            if (!ids.length) return
            mutateDesign((doc) => {
                doc.elements.forEach((el) => {
                    if (ids.includes(el.id) && !el.locked) {
                        el.x += dx
                        el.y += dy
                    }
                })
            })
            return
        }

        if (e.shiftKey || mod || e.altKey) return
        const tool = tools.find((t) => t.key.toLowerCase() === key)
        if (tool) designTool.set(tool.id)
    }

    function zoomBy(factor: number) {
        const current = designZoomEffectiveStore()
        designZoom.set(Math.min(4, Math.max(0.1, Math.round(current * factor * 100) / 100)))
    }

    function designZoomEffectiveStore(): number {
        let value = 1
        const unsub = designZoomEffective.subscribe((v) => (value = v))
        unsub()
        return value
    }

    function setName(e: Event) {
        const value = (e.target as HTMLInputElement).value.trim() || "Untitled design"
        mutateDesign((doc) => {
            doc.name = value
        })
    }

    function placeImage() {
        // The canvas owns the file input; clicking it opens the picker directly.
        document.getElementById("design-image-input")?.click()
    }

    function typeIcon(el: DesignElement): string {
        if (el.type === "text") return "text"
        if (el.type === "image") return "image"
        if (el.type === "ellipse") return "pie_chart"
        if (el.type === "triangle") return "triangle"
        if (el.type === "star") return "star"
        if (el.type === "line") return "line_reveal"
        if (el.type === "path") return "draw"
        return "shape_outside"
    }

    function toggleHidden(el: DesignElement) {
        mutateDesign((doc) => {
            const target = doc.elements.find((a) => a.id === el.id)
            if (target) target.hidden = !target.hidden
        })
    }

    function toggleLocked(el: DesignElement) {
        mutateDesign((doc) => {
            const target = doc.elements.find((a) => a.id === el.id)
            if (target) target.locked = !target.locked
        })
    }

    async function runAction(fn: () => Promise<unknown>) {
        try {
            await fn()
        } catch (error) {
            console.error("Design action failed:", error)
            newToast("The design action failed")
        }
    }

    function doExport(format: "png" | "jpg") {
        const doc = $designDoc
        if (!doc) return
        runAction(() => exportDesign(doc, format))
    }

    function doInsert() {
        const doc = $designDoc
        if (!doc) return
        runAction(() => insertDesignAsShow(doc))
    }

    function doLive() {
        const doc = $designDoc
        if (!doc) return
        runAction(() => goLiveDesign(doc))
    }
</script>

{#if $designDoc}
    <div class="editor">
        <header class="toolbar">
            <button class="icon-btn" title="Close (saves)" on:click={() => closeDesignEditor()}>
                <Icon id="arrow_back_modern" size={1.3} />
            </button>
            <input class="name" value={$designDoc.name} on:change={setName} spellcheck="false" />

            <div class="group">
                <button class="icon-btn" title="Undo (Ctrl+Z)" disabled={$designUndoDepth === 0} on:click={() => undoDesign()}>
                    <Icon id="undo" size={1.2} />
                </button>
                <button class="icon-btn" title="Redo (Ctrl+Y)" disabled={$designRedoDepth === 0} on:click={() => redoDesign()}>
                    <Icon id="redo" size={1.2} />
                </button>
            </div>

            <div class="spacer" />

            <div class="group zoom">
                <button class="icon-btn" title="Zoom out" on:click={() => zoomBy(1 / 1.25)}>
                    <Icon id="remove" size={1.1} />
                </button>
                <button class="pct" title="Fit" on:click={() => designZoom.set(0)}>{Math.round($designZoomEffective * 100)}%</button>
                <button class="icon-btn" title="Zoom in" on:click={() => zoomBy(1.25)}>
                    <Icon id="add" size={1.1} />
                </button>
            </div>

            <div class="spacer" />

            <MaterialButton title="design.export" icon="download" on:click={() => doExport("png")} />
            <MaterialButton title="JPEG" icon="download" on:click={() => doExport("jpg")} />
            <MaterialButton title="design.add_show" icon="add" on:click={doInsert} />
            <MaterialButton variant="contained" title="design.go_live" icon="play" on:click={doLive} />
        </header>

        <div class="body">
            <aside class="left">
                <div class="tabs">
                    <button class:active={$designLeftPanel === "elements"} on:click={() => designLeftPanel.set("elements")}>
                        <Icon id="add" size={1.1} />
                        <span>Elements</span>
                    </button>
                    <button class:active={$designLeftPanel === "layers"} on:click={() => designLeftPanel.set("layers")}>
                        <Icon id="remove_layers" size={1.1} />
                        <span>Layers</span>
                    </button>
                    <button class:active={$designLeftPanel === "templates"} on:click={() => designLeftPanel.set("templates")}>
                        <Icon id="templates" size={1.1} />
                        <span>Templates</span>
                    </button>
                </div>

                <div class="left-content">
                    {#if $designLeftPanel === "elements"}
                        <div class="tool-grid">
                            {#each tools as tool}
                                <button class="tool" class:active={$designTool === tool.id} on:click={() => designTool.set(tool.id)} title="Shortcut: {tool.key}">
                                    <Icon id={tool.icon} size={1.3} />
                                    <span>{tool.label}</span>
                                </button>
                            {/each}
                            <button class="tool" on:click={placeImage} title="Add an image from your computer">
                                <Icon id="image" size={1.3} />
                                <span>Image</span>
                            </button>
                            <button class="tool" on:click={() => runAction(() => duplicateSelection())}>
                                <Icon id="duplicate" size={1.3} />
                                <span>Duplicate</span>
                            </button>
                        </div>
                        {#if $designTool !== "select"}
                            <p class="hint">Click or drag on the canvas to place — shortcut {tools.find((t) => t.id === $designTool)?.key || ""}. Press Esc for the select tool.</p>
                        {/if}
                        <p class="hint">Double-click text to edit it. Ctrl+Z undoes, Ctrl+D duplicates, arrows nudge.</p>
                    {:else if $designLeftPanel === "layers"}
                        {#if $designDoc.elements.length}
                            <div class="layers">
                                {#each [...$designDoc.elements].reverse() as el (el.id)}
                                    <div class="layer" class:selected={$designSelection.includes(el.id)} class:hidden-el={el.hidden} role="button" tabindex="0" on:click={() => designSelection.set([el.id])} on:keydown={(e) => e.key === "Enter" && designSelection.set([el.id])}>
                                        <Icon id={typeIcon(el)} size={1.1} />
                                        <span class="layer-name">{el.name || (el.type === "text" ? (el.text || "Text").slice(0, 20) : el.type)}</span>
                                        <button class="mini" title={el.hidden ? "Show" : "Hide"} on:click|stopPropagation={() => toggleHidden(el)}>
                                            <Icon id={el.hidden ? "hide" : "eye"} size={1} />
                                        </button>
                                        <button class="mini" title={el.locked ? "Unlock" : "Lock"} on:click|stopPropagation={() => toggleLocked(el)}>
                                            <Icon id={el.locked ? "lock" : "unlock"} size={1} />
                                        </button>
                                    </div>
                                {/each}
                            </div>
                        {:else}
                            <p class="hint">No elements yet — add some from the Elements tab.</p>
                        {/if}
                    {:else}
                        <div class="tpl-grid">
                            {#each designTemplates as template (template.id)}
                                <button
                                    class="tpl"
                                    on:click={() =>
                                        runAction(() => {
                                            openDesignEditor(instantiateTemplate(template))
                                            newToast(`Opened "${template.name}"`)
                                        })}
                                >
                                    <div class="tpl-thumb" style="aspect-ratio:{previews[template.id]?.ratio || '16/9'};">
                                        {#if previews[template.id]}
                                            <img src={previews[template.id].thumb} alt={template.name} />
                                        {/if}
                                    </div>
                                    <span>{template.name}</span>
                                </button>
                            {/each}
                        </div>
                    {/if}
                </div>
            </aside>

            <main class="center">
                <DesignCanvas />
            </main>

            <aside class="right">
                <DesignProperties />
            </aside>
        </div>
    </div>
{/if}

<style>
    .editor {
        position: fixed;
        inset: 0;
        z-index: 4000;
        display: flex;
        flex-direction: column;
        /* --background is not a theme key (only defined locally by some overlays) —
           fall back to the theme's primary so the editor never renders transparent. */
        background: var(--background, var(--primary));
        color: var(--text);
    }

    .toolbar {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 12px;
        border-bottom: 1px solid rgba(128, 128, 128, 0.25);
        background: var(--background, var(--primary));
        flex-shrink: 0;
    }

    .name {
        min-width: 140px;
        max-width: 260px;
        padding: 6px 10px;
        border: 1px solid transparent;
        border-radius: 6px;
        background: transparent;
        color: var(--text);
        font-size: 0.95em;
        font-weight: 600;
        outline: none;
    }

    .name:hover,
    .name:focus {
        border-color: var(--text);
        background: var(--hover);
    }

    .group {
        display: flex;
        align-items: center;
        gap: 2px;
    }

    .zoom .pct {
        min-width: 54px;
        padding: 4px 6px;
        border: none;
        border-radius: 6px;
        background: transparent;
        color: var(--text);
        font-size: 0.8em;
        cursor: pointer;
    }

    .zoom .pct:hover {
        background: var(--hover);
    }

    .spacer {
        flex: 1;
    }

    .icon-btn {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 34px;
        height: 34px;
        border: none;
        border-radius: 6px;
        background: transparent;
        color: var(--text);
        cursor: pointer;
    }

    .icon-btn:hover:not(:disabled) {
        background: var(--hover);
    }

    .icon-btn:disabled {
        opacity: 0.35;
        cursor: default;
    }

    .body {
        display: flex;
        flex: 1;
        min-height: 0;
    }

    .left {
        display: flex;
        flex-direction: column;
        width: 230px;
        flex-shrink: 0;
        border-right: 1px solid rgba(128, 128, 128, 0.25);
        min-height: 0;
    }

    .tabs {
        display: flex;
        border-bottom: 1px solid rgba(128, 128, 128, 0.2);
        flex-shrink: 0;
    }

    .tabs button {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 3px;
        padding: 8px 4px;
        border: none;
        background: transparent;
        color: var(--text);
        font-size: 0.65em;
        cursor: pointer;
        opacity: 0.6;
        border-bottom: 2px solid transparent;
    }

    .tabs button.active {
        opacity: 1;
        border-bottom-color: #7c3aed;
    }

    .left-content {
        flex: 1;
        overflow-y: auto;
        padding: 10px;
        min-height: 0;
    }

    .tool-grid {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 8px;
    }

    .tool {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
        padding: 12px 6px;
        border: 1px solid rgba(128, 128, 128, 0.35);
        border-radius: 8px;
        background: transparent;
        color: var(--text);
        font-size: 0.72em;
        cursor: pointer;
        opacity: 0.85;
    }

    .tool:hover {
        background: var(--hover);
        opacity: 1;
    }

    .tool.active {
        border-color: #7c3aed;
        background: rgba(124, 58, 237, 0.15);
        opacity: 1;
    }

    .hint {
        margin-top: 12px;
        font-size: 0.75em;
        line-height: 1.45;
        opacity: 0.55;
    }

    .layers {
        display: flex;
        flex-direction: column;
        gap: 3px;
    }

    .layer {
        display: flex;
        align-items: center;
        gap: 7px;
        padding: 7px 8px;
        border-radius: 6px;
        cursor: pointer;
        font-size: 0.8em;
        border: 1px solid transparent;
    }

    .layer:hover {
        background: var(--hover);
    }

    .layer.selected {
        border-color: #7c3aed;
        background: rgba(124, 58, 237, 0.14);
    }

    .layer.hidden-el {
        opacity: 0.45;
    }

    .layer-name {
        flex: 1;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    .mini {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 24px;
        border: none;
        border-radius: 4px;
        background: transparent;
        color: var(--text);
        cursor: pointer;
        opacity: 0.7;
        flex-shrink: 0;
    }

    .mini:hover {
        background: rgba(128, 128, 128, 0.3);
        opacity: 1;
    }

    .tpl-grid {
        display: grid;
        grid-template-columns: 1fr;
        gap: 10px;
    }

    .tpl {
        display: flex;
        flex-direction: column;
        gap: 5px;
        padding: 6px;
        border: 1px solid transparent;
        border-radius: 8px;
        background: transparent;
        color: var(--text);
        font-size: 0.75em;
        cursor: pointer;
        text-align: left;
    }

    .tpl:hover {
        background: var(--hover);
        border-color: rgba(128, 128, 128, 0.4);
    }

    .tpl-thumb {
        width: 100%;
        overflow: hidden;
        border-radius: 5px;
        background: #000;
    }

    .tpl-thumb img {
        width: 100%;
        height: 100%;
        object-fit: fill;
        display: block;
    }

    .center {
        flex: 1;
        min-width: 0;
        min-height: 0;
        position: relative;
    }

    .right {
        width: 270px;
        flex-shrink: 0;
        border-left: 1px solid rgba(128, 128, 128, 0.25);
        overflow: hidden;
        min-height: 0;
    }
</style>
