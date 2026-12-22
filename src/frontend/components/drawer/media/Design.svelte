<script lang="ts">
    import { onDestroy, onMount } from "svelte"
    import { DESIGN_CANVAS_SIZES, type DesignDoc } from "../../../../types/Design"
    import { duplicateDesign, exportDesign, goLiveDesign, insertDesignAsShow, removeDesign } from "../../../design/actions"
    import { designThumb } from "../../../design/render"
    import { designsList, openDesignEditor, refreshDesigns } from "../../../design/store"
    import { blankDesign, designTemplates, instantiateTemplate, type DesignTemplate, type DesignTemplateCategory } from "../../../design/templates"
    import { newToast } from "../../../utils/common"
    import Icon from "../../helpers/Icon.svelte"
    import T from "../../helpers/T.svelte"
    import MaterialButton from "../../inputs/MaterialButton.svelte"
    import Center from "../../system/Center.svelte"

    export let searchValue = ""

    // Module-level cache: survives drawer re-mounts while the app runs.
    const templatePreviewCache: Record<string, { thumb: string; ratio: string }> = {}

    let templatePreviews: Record<string, { thumb: string; ratio: string }> = { ...templatePreviewCache }
    let confirmDeleteId = ""
    let confirmTimer: ReturnType<typeof setTimeout> | null = null

    onMount(async () => {
        await refreshDesigns()
        buildTemplatePreviews()
    })

    onDestroy(() => {
        if (confirmTimer) clearTimeout(confirmTimer)
    })

    async function buildTemplatePreviews() {
        for (const template of designTemplates) {
            if (templatePreviewCache[template.id]) continue
            try {
                const doc = template.make()
                const thumb = await designThumb(doc, 420)
                templatePreviewCache[template.id] = { thumb, ratio: `${doc.width}/${doc.height}` }
            } catch {
                // Preview generation is cosmetic — skip on failure.
            }
        }
        templatePreviews = { ...templatePreviewCache }
    }

    $: query = searchValue.trim().toLowerCase()
    $: filteredDesigns = $designsList.filter((design) => !query || design.name.toLowerCase().includes(query))
    $: filteredTemplates = designTemplates.filter((template) => !query || template.name.toLowerCase().includes(query) || template.category.toLowerCase().includes(query))

    function categoryLabel(category: DesignTemplateCategory): string {
        if (category === "lowerThird") return "Lower third"
        if (category === "church") return "Church"
        if (category === "social") return "Social"
        return "Graphic"
    }

    function openTemplate(template: DesignTemplate) {
        openDesignEditor(instantiateTemplate(template))
    }

    function openNew(size: (typeof DESIGN_CANVAS_SIZES)[number]) {
        openDesignEditor(blankDesign(size.width, size.height))
    }

    function openDesign(design: DesignDoc) {
        openDesignEditor(design)
    }

    async function handleDelete(design: DesignDoc) {
        // First click arms the button; a second click within3.5s deletes.
        if (confirmDeleteId !== design.id) {
            confirmDeleteId = design.id
            if (confirmTimer) clearTimeout(confirmTimer)
            confirmTimer = setTimeout(() => (confirmDeleteId = ""), 3500)
            return
        }
        if (confirmTimer) clearTimeout(confirmTimer)
        confirmDeleteId = ""
        await removeDesign(design.id)
        newToast(`Deleted "${design.name}"`)
    }

    function guard(fn: () => Promise<unknown> | unknown) {
        return () => {
            Promise.resolve()
                .then(fn)
                .catch((error) => {
                    console.error("Design action failed:", error)
                    newToast("The design action failed")
                })
        }
    }
</script>

<div class="gridgap">
    <!-- NEW -->
    <div class="section">
        <div class="section-head">
            <p><T id="design.new_design" /></p>
        </div>
        <div class="sizes">
            {#each DESIGN_CANVAS_SIZES as size}
                <button class="size-btn" on:click={() => openNew(size)}>
                    <Icon id="add" size={1.1} white />
                    <span>{size.name}</span>
                </button>
            {/each}
        </div>
    </div>

    <!-- MY DESIGNS -->
    {#if filteredDesigns.length || !query}
        <div class="section">
            <div class="section-head">
                <p><T id="design.my_designs" /></p>
                <span class="count">{filteredDesigns.length}</span>
            </div>
            {#if filteredDesigns.length}
                <div class="grid">
                    {#each filteredDesigns as design (design.id)}
                        <div class="card" role="button" tabindex="0" on:click={() => openDesign(design)} on:keydown={(e) => e.key === "Enter" && openDesign(design)}>
                            <div class="thumb" style="aspect-ratio: {design.width}/{design.height};">
                                {#if design.thumb}
                                    <img src={design.thumb} alt={design.name} />
                                {:else}
                                    <div class="fallback"><Icon id="design" size={1.6} white /></div>
                                {/if}
                                <div class="actions" on:click|stopPropagation on:keydown|stopPropagation role="none">
                                    <MaterialButton small title="design.edit" icon="edit" on:click={() => openDesign(design)} />
                                    <MaterialButton small title="design.export" icon="download" on:click={guard(() => exportDesign(design))} />
                                    <MaterialButton small title="design.add_show" icon="add" on:click={guard(() => insertDesignAsShow(design))} />
                                    <MaterialButton small title="design.go_live" icon="play" on:click={guard(() => goLiveDesign(design))} />
                                    <MaterialButton small title="design.duplicate" icon="duplicate" on:click={guard(() => duplicateDesign(design))} />
                                    <MaterialButton small red={confirmDeleteId === design.id} title={confirmDeleteId === design.id ? "design.confirm_delete" : "design.delete"} icon="delete" on:click={guard(() => handleDelete(design))} />
                                </div>
                            </div>
                            <p class="name" data-title={design.name}>{design.name}</p>
                        </div>
                    {/each}
                </div>
            {:else if !query}
                <Center faded size={1.1} style="flex-direction: column;">
                    <Icon id="design" size={1.4} white />
                    <p style="margin-top: 10px;"><T id="empty.designs" /></p>
                    <p class="sub"><T id="empty.designs_hint" /></p>
                </Center>
            {/if}
        </div>
    {/if}

    <!-- TEMPLATES -->
    {#if filteredTemplates.length}
        <div class="section">
            <div class="section-head">
                <p><T id="design.templates" /></p>
                <span class="count">{filteredTemplates.length}</span>
            </div>
            <div class="grid">
                {#each filteredTemplates as template (template.id)}
                    <div class="card" role="button" tabindex="0" on:click={() => openTemplate(template)} on:keydown={(e) => e.key === "Enter" && openTemplate(template)}>
                        <div class="thumb" style="aspect-ratio: {templatePreviews[template.id]?.ratio || '16/9'};">
                            {#if templatePreviews[template.id]}
                                <img src={templatePreviews[template.id].thumb} alt={template.name} />
                            {:else}
                                <div class="fallback"><Icon id="design" size={1.6} white /></div>
                            {/if}
                            <span class="badge">{categoryLabel(template.category)}</span>
                        </div>
                        <p class="name" data-title={template.name}>{template.name}</p>
                    </div>
                {/each}
            </div>
        </div>
    {/if}

    {#if query && !filteredDesigns.length && !filteredTemplates.length}
        <Center faded size={1.1} style="flex-direction: column;">
            <Icon id="search" size={1.4} white />
            <p style="margin-top: 10px;"><T id="empty.design_search" /></p>
        </Center>
    {/if}
</div>

<style>
    .gridgap {
        display: flex;
        flex-direction: column;
        gap: 18px;

        width: 100%;
        height: 100%;

        padding: 8px;
        overflow-y: auto;
        overflow-x: hidden;
    }

    .section-head {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 8px;
    }

    .section-head p {
        font-size: 0.85em;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        opacity: 0.75;
    }

    .count {
        font-size: 0.7em;
        padding: 1px 7px;
        border-radius: 10px;
        background: var(--hover);
        opacity: 0.8;
    }

    .sizes {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
    }

    .size-btn {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 8px 14px;
        border: 1px solid var(--text);
        border-radius: 8px;
        background: transparent;
        color: var(--text);
        font-size: 0.8em;
        cursor: pointer;
        opacity: 0.85;
        transition:
            background 0.15s,
            opacity 0.15s;
    }

    .size-btn:hover {
        background: var(--hover);
        opacity: 1;
    }

    .grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
        gap: 12px;
    }

    .card {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding: 8px;
        border-radius: 10px;
        background: var(--background);
        cursor: pointer;
        transition: background 0.15s;
        outline: none;
    }

    .card:hover,
    .card:focus-visible {
        background: var(--hover);
    }

    .thumb {
        position: relative;
        width: 100%;
        overflow: hidden;
        border-radius: 6px;
        background: #000;
    }

    .thumb img {
        width: 100%;
        height: 100%;
        object-fit: fill;
        display: block;
    }

    .fallback {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 100%;
        height: 100%;
        min-height: 70px;
        background: linear-gradient(135deg, #16345c, #4a1d96);
        opacity: 0.7;
    }

    .badge {
        position: absolute;
        top: 6px;
        left: 6px;
        padding: 2px 8px;
        border-radius: 8px;
        background: rgba(0, 0, 0, 0.65);
        color: #fff;
        font-size: 0.65em;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        pointer-events: none;
    }

    .actions {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 2px;
        padding: 6px 4px;
        background: linear-gradient(transparent, rgba(0, 0, 0, 0.88));
        opacity: 0;
        transition: opacity 0.15s;
    }

    .card:hover .actions,
    .card:focus-within .actions {
        opacity: 1;
    }

    .name {
        font-size: 0.8em;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        opacity: 0.9;
    }

    .sub {
        font-size: 0.85em;
        opacity: 0.8;
        max-width: 420px;
        text-align: center;
        margin-top: 4px;
    }
</style>
