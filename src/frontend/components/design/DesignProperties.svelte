<script lang="ts">
    import type { DesignElement } from "../../../types/Design"
    import { alignElements, boundsOf, type AlignMode } from "../../design/geometry"
    import { duplicateSelection, designDoc, designSelection, mutateDesign, deleteSelection, groupSelection, ungroupSelection } from "../../design/store"
    import Icon from "../helpers/Icon.svelte"
    import MaterialColorInput from "../inputs/MaterialColorInput.svelte"
    import MaterialDropdown from "../inputs/MaterialDropdown.svelte"
    import MaterialFontDropdown from "../inputs/MaterialFontDropdown.svelte"
    import MaterialNumberInput from "../inputs/MaterialNumberInput.svelte"
    import MaterialToggleSwitch from "../inputs/MaterialToggleSwitch.svelte"

    $: doc = $designDoc
    $: sel = doc ? doc.elements.filter((el) => $designSelection.includes(el.id)) : []
    $: single = sel.length === 1 ? sel[0] : null

    let bgFileInput: HTMLInputElement
    let imageFileInput: HTMLInputElement

    function updateSelected(patch: Partial<DesignElement>) {
        const ids = sel.map((el) => el.id)
        if (!ids.length) return
        mutateDesign((d) => {
            d.elements.forEach((el) => {
                if (ids.includes(el.id)) Object.assign(el, patch)
            })
        })
    }

    function updateBackground(patch: Partial<NonNullable<typeof doc>["background"]>) {
        mutateDesign((d) => {
            d.background = { ...d.background, ...patch }
        })
    }

    function reorder(direction: "front" | "up" | "down" | "back") {
        const ids = sel.map((el) => el.id)
        if (!ids.length) return
        mutateDesign((d) => {
            const selected = d.elements.filter((el) => ids.includes(el.id))
            const rest = d.elements.filter((el) => !ids.includes(el.id))
            if (direction === "front") d.elements = [...rest, ...selected]
            else if (direction === "back") d.elements = [...selected, ...rest]
            else if (direction === "up") {
                for (let i = d.elements.length - 2; i >= 0; i--) {
                    if (ids.includes(d.elements[i].id) && !ids.includes(d.elements[i + 1].id)) {
                        const a = d.elements[i]
                        d.elements[i] = d.elements[i + 1]
                        d.elements[i + 1] = a
                    }
                }
            } else {
                for (let i = 1; i < d.elements.length; i++) {
                    if (ids.includes(d.elements[i].id) && !ids.includes(d.elements[i - 1].id)) {
                        const a = d.elements[i]
                        d.elements[i] = d.elements[i - 1]
                        d.elements[i - 1] = a
                    }
                }
            }
        })
    }

    function num(value: number | undefined, fallback = 0): number {
        return value === undefined || Number.isNaN(value) ? fallback : value
    }

    // Align to the canvas with a single selection, or to the shared bounds with a multi-selection.
    function align(mode: AlignMode) {
        const ids = sel.map((el) => el.id)
        if (!ids.length || !doc) return
        const bounds = sel.length > 1 ? boundsOf(sel) : { x: 0, y: 0, w: doc.width, h: doc.height }
        if (!bounds) return
        mutateDesign((d) => {
            alignElements(
                d.elements.filter((el) => ids.includes(el.id)),
                bounds,
                mode
            )
        })
    }

    function setNumber(key: "x" | "y" | "w" | "h" | "rotation", value: number) {
        updateSelected({ [key]: value } as Partial<DesignElement>)
    }

    function onBgImagePicked(e: Event) {
        const input = e.target as HTMLInputElement
        const file = input.files?.[0]
        input.value = ""
        if (!file) return
        const reader = new FileReader()
        reader.onload = () => updateBackground({ image: String(reader.result || ""), imageFit: "cover" })
        reader.readAsDataURL(file)
    }

    function onElementImagePicked(e: Event) {
        const input = e.target as HTMLInputElement
        const file = input.files?.[0]
        input.value = ""
        if (!file || !single) return
        const reader = new FileReader()
        reader.onload = () => updateSelected({ src: String(reader.result || "") })
        reader.readAsDataURL(file)
    }

    function addGradientStop() {
        mutateDesign((d) => {
            const stops = d.background.gradient?.stops || [
                { color: d.background.color || "#131313", pos: 0 },
                { color: "#7c3aed", pos: 1 }
            ]
            d.background.gradient = { angle: d.background.gradient?.angle ?? 135, stops: [...stops, { color: "#f0f0ff", pos: 0.5 }] }
            delete d.background.color
        })
    }

    function removeGradient() {
        mutateDesign((d) => {
            const first = d.background.gradient?.stops[0]?.color || "#131313"
            d.background.color = first
            delete d.background.gradient
        })
    }

    function updateStop(index: number, patch: { color?: string; pos?: number }) {
        mutateDesign((d) => {
            const stops = d.background.gradient?.stops
            if (!stops?.[index]) return
            stops[index] = { ...stops[index], ...patch }
        })
    }

    function removeStop(index: number) {
        mutateDesign((d) => {
            const stops = d.background.gradient?.stops
            if (!stops || stops.length <= 2) return
            d.background.gradient!.stops = stops.filter((_, i) => i !== index)
        })
    }

    const weightOptions = [
        { value: "300", label: "Light" },
        { value: "400", label: "Regular" },
        { value: "500", label: "Medium" },
        { value: "600", label: "Semibold" },
        { value: "700", label: "Bold" },
        { value: "800", label: "Extrabold" }
    ]
</script>

{#if doc}
    <div class="panel">
        {#if single}
            <p class="heading">{single.type === "text" ? "Text" : single.type === "image" ? "Image" : single.type === "rect" ? "Rectangle" : single.type === "ellipse" ? "Circle" : single.type === "triangle" ? "Triangle" : single.type === "star" ? "Star" : single.type === "line" ? "Line" : "Drawing"}</p>

            {#if single.type === "text"}
                <label class="field">
                    <span class="label">Content</span>
                    <textarea class="content" value={single.text || ""} rows="3" on:change={(e) => updateSelected({ text: e.currentTarget.value })} />
                </label>
                <div class="row">
                    <div class="grow">
                        <MaterialFontDropdown label="Font" value={single.fontFamily || ""} on:change={(e) => updateSelected({ fontFamily: e.detail })} />
                    </div>
                </div>
                <div class="row">
                    <div class="grow">
                        <MaterialNumberInput label="Size" value={num(single.fontSize, 48)} min={4} max={600} on:change={(e) => updateSelected({ fontSize: e.detail })} />
                    </div>
                    <div class="grow">
                        <MaterialDropdown label="Weight" value={String(num(single.fontWeight, 400))} options={weightOptions} on:change={(e) => updateSelected({ fontWeight: Number(e.detail) })} />
                    </div>
                </div>
                <div class="row">
                    <div class="grow">
                        <MaterialToggleSwitch label="Italic" checked={!!single.italic} on:change={(e) => updateSelected({ italic: !!e.detail })} />
                    </div>
                    <div class="grow">
                        <MaterialToggleSwitch label="Underline" checked={!!single.underline} on:change={(e) => updateSelected({ underline: !!e.detail })} />
                    </div>
                    <div class="grow">
                        <MaterialToggleSwitch label="Shadow" checked={!!single.shadow} on:change={(e) => updateSelected({ shadow: !!e.detail })} />
                    </div>
                </div>
                <div class="row">
                    <div class="grow">
                        <MaterialColorInput label="Color" value={single.color || "#ffffff"} on:change={(e) => updateSelected({ color: e.detail })} />
                    </div>
                </div>
                <div class="row">
                    <div class="grow">
                        <MaterialDropdown
                            label="Align"
                            value={single.align || "left"}
                            options={[
                                { value: "left", label: "Left" },
                                { value: "center", label: "Center" },
                                { value: "right", label: "Right" }
                            ]}
                            on:change={(e) => updateSelected({ align: e.detail })}
                        />
                    </div>
                    <div class="grow">
                        <MaterialNumberInput label="Line height" value={num(single.lineHeight, 1.2)} min={0.5} max={3} step={0.05} on:change={(e) => updateSelected({ lineHeight: e.detail })} />
                    </div>
                </div>
                <div class="row">
                    <div class="grow">
                        <MaterialNumberInput label="Letter spacing" value={num(single.letterSpacing, 0)} min={-10} max={60} on:change={(e) => updateSelected({ letterSpacing: e.detail })} />
                    </div>
                </div>
            {:else if single.type === "image"}
                <div class="row">
                    <div class="grow">
                        <MaterialDropdown
                            label="Fit"
                            value={single.fit || "cover"}
                            options={[
                                { value: "cover", label: "Cover" },
                                { value: "contain", label: "Contain" }
                            ]}
                            on:change={(e) => updateSelected({ fit: e.detail })}
                        />
                    </div>
                </div>
                <button class="action" on:click={() => imageFileInput.click()}>
                    <Icon id="image" size={1.1} />
                    Replace image
                </button>
            {:else if single.type === "line" || single.type === "path"}
                <div class="row">
                    <div class="grow">
                        <MaterialColorInput label="Stroke" value={single.stroke || "#ffffff"} allowOpacity on:change={(e) => updateSelected({ stroke: e.detail })} />
                    </div>
                    <div class="grow">
                        <MaterialNumberInput label="Width" value={num(single.strokeWidth, 4)} min={1} max={80} on:change={(e) => updateSelected({ strokeWidth: e.detail })} />
                    </div>
                </div>
            {:else}
                <div class="row">
                    <div class="grow">
                        <MaterialColorInput label="Fill" value={single.fill || ""} allowEmpty allowOpacity on:change={(e) => updateSelected({ fill: e.detail })} />
                    </div>
                    <div class="grow">
                        <MaterialColorInput label="Border" value={single.stroke || ""} allowEmpty allowOpacity on:change={(e) => updateSelected({ stroke: e.detail })} />
                    </div>
                </div>
                {#if single.type === "rect"}
                    <div class="row">
                        <div class="grow">
                            <MaterialNumberInput label="Corner radius" value={num(single.radius, 0)} min={0} max={400} on:change={(e) => updateSelected({ radius: e.detail })} />
                        </div>
                        <div class="grow">
                            <MaterialNumberInput label="Border width" value={num(single.strokeWidth, 0)} min={0} max={60} on:change={(e) => updateSelected({ strokeWidth: e.detail })} />
                        </div>
                    </div>
                {/if}
            {/if}

            <p class="heading">Position & size</p>
            <div class="row">
                <div class="grow">
                    <MaterialNumberInput label="X" value={Math.round(single.x)} on:change={(e) => setNumber("x", e.detail)} />
                </div>
                <div class="grow">
                    <MaterialNumberInput label="Y" value={Math.round(single.y)} on:change={(e) => setNumber("y", e.detail)} />
                </div>
            </div>
            <div class="row">
                <div class="grow">
                    <MaterialNumberInput label="Width" value={Math.round(single.w)} min={1} on:change={(e) => setNumber("w", Math.max(1, e.detail))} />
                </div>
                <div class="grow">
                    <MaterialNumberInput label="Height" value={Math.round(single.h)} min={0} on:change={(e) => setNumber("h", Math.max(0, e.detail))} />
                </div>
            </div>
            <div class="row">
                <div class="grow">
                    <MaterialNumberInput label="Rotation" value={num(single.rotation, 0)} min={-360} max={360} on:change={(e) => setNumber("rotation", e.detail)} />
                </div>
                <div class="grow">
                    <MaterialNumberInput label="Opacity %" value={Math.round(num(single.opacity, 1) * 100)} min={0} max={100} on:change={(e) => updateSelected({ opacity: Math.min(1, Math.max(0, e.detail / 100)) })} />
                </div>
            </div>
        {:else if sel.length > 1}
            <p class="heading">{sel.length} elements</p>
            <div class="row">
                <div class="grow">
                    <MaterialNumberInput label="Opacity %" value={100} min={0} max={100} on:change={(e) => updateSelected({ opacity: Math.min(1, Math.max(0, e.detail / 100)) })} />
                </div>
            </div>
            <p class="hint">Select a single element to edit its style.</p>
        {:else}
            <p class="heading">Background</p>
            {#if doc.background.gradient}
                <div class="row">
                    <div class="grow">
                        <MaterialNumberInput
                            label="Angle"
                            value={num(doc.background.gradient.angle, 180)}
                            min={0}
                            max={360}
                            on:change={(e) =>
                                mutateDesign((d) => {
                                    if (d.background.gradient) d.background.gradient.angle = e.detail
                                })}
                        />
                    </div>
                </div>
                {#each doc.background.gradient.stops as stop, i}
                    <div class="row stop">
                        <div class="grow">
                            <MaterialColorInput noLabel label={`Stop ${i + 1}`} value={stop.color} allowOpacity on:change={(e) => updateStop(i, { color: e.detail })} />
                        </div>
                        <div class="narrow">
                            <MaterialNumberInput label="%" value={Math.round(stop.pos * 100)} min={0} max={100} on:change={(e) => updateStop(i, { pos: Math.min(1, Math.max(0, e.detail / 100)) })} />
                        </div>
                        {#if doc.background.gradient.stops.length > 2}
                            <button class="icon-btn" title="Remove stop" on:click={() => removeStop(i)}>
                                <Icon id="remove" size={1.1} />
                            </button>
                        {/if}
                    </div>
                {/each}
                <div class="row">
                    <button class="action" on:click={addGradientStop}>
                        <Icon id="add" size={1.1} />
                        Add stop
                    </button>
                    <button class="action" on:click={removeGradient}>
                        <Icon id="close" size={1.1} />
                        Solid
                    </button>
                </div>
            {:else}
                <div class="row">
                    <div class="grow">
                        <MaterialColorInput label="Color" value={doc.background.color || "#ffffff"} allowOpacity on:change={(e) => updateBackground({ color: e.detail })} />
                    </div>
                </div>
                <button class="action" on:click={addGradientStop}>
                    <Icon id="gradient" size={1.1} />
                    Add gradient
                </button>
            {/if}

            <p class="heading">Background image</p>
            {#if doc.background.image}
                <div class="row">
                    <div class="grow">
                        <MaterialDropdown
                            label="Fit"
                            value={doc.background.imageFit || "cover"}
                            options={[
                                { value: "cover", label: "Cover" },
                                { value: "contain", label: "Contain" }
                            ]}
                            on:change={(e) => updateBackground({ imageFit: e.detail })}
                        />
                    </div>
                    <button class="icon-btn" title="Remove image" on:click={() => updateBackground({ image: undefined })}>
                        <Icon id="delete" size={1.1} />
                    </button>
                </div>
            {/if}
            <button class="action" on:click={() => bgFileInput.click()}>
                <Icon id="image" size={1.1} />
                {doc.background.image ? "Replace image" : "Choose image"}
            </button>

            <p class="hint">Canvas {doc.width} × {doc.height}</p>
        {/if}

        {#if sel.length}
            <p class="heading">Arrange</p>
            <div class="row actions">
                <button class="icon-btn" title="Align left" on:click={() => align("left")}>⇤</button>
                <button class="icon-btn" title="Align center" on:click={() => align("centerH")}>↔</button>
                <button class="icon-btn" title="Align right" on:click={() => align("right")}>⇥</button>
                <button class="icon-btn" title="Align top" on:click={() => align("top")}>⤒</button>
                <button class="icon-btn" title="Align middle" on:click={() => align("middleV")}>↕</button>
                <button class="icon-btn" title="Align bottom" on:click={() => align("bottom")}>⤓</button>
            </div>
            <div class="row actions">
                <button class="icon-btn" title="To front" on:click={() => reorder("front")}>
                    <Icon id="to_front" size={1.2} />
                </button>
                <button class="icon-btn" title="Forward" on:click={() => reorder("up")}>
                    <Icon id="arrow_up" size={1.2} />
                </button>
                <button class="icon-btn" title="Backward" on:click={() => reorder("down")}>
                    <Icon id="arrow_down" size={1.2} />
                </button>
                <button class="icon-btn" title="To back" on:click={() => reorder("back")}>
                    <Icon id="to_back" size={1.2} />
                </button>
                <div class="spacer" />
                <button class="icon-btn" title="Group (Ctrl+G)" on:click={() => groupSelection()}>
                    <Icon id="groups" size={1.2} />
                </button>
                <button class="icon-btn" title="Ungroup (Ctrl+Shift+G)" on:click={() => ungroupSelection()}>
                    <Icon id="remove_layers" size={1.2} />
                </button>
                <button class="icon-btn" title="Duplicate" on:click={() => duplicateSelection()}>
                    <Icon id="duplicate" size={1.2} />
                </button>
                <button class="icon-btn" title="Delete" on:click={() => deleteSelection()}>
                    <Icon id="delete" size={1.2} />
                </button>
            </div>
            <div class="row">
                <div class="grow">
                    <MaterialToggleSwitch label="Lock" checked={!!single?.locked} on:change={(e) => updateSelected({ locked: !!e.detail })} />
                </div>
                <div class="grow">
                    <MaterialToggleSwitch label="Hide" checked={!!single?.hidden} on:change={(e) => updateSelected({ hidden: !!e.detail })} />
                </div>
            </div>
        {/if}
    </div>

    <input bind:this={bgFileInput} type="file" accept="image/*" hidden on:change={onBgImagePicked} />
    <input bind:this={imageFileInput} type="file" accept="image/*" hidden on:change={onElementImagePicked} />
{/if}

<style>
    .panel {
        display: flex;
        flex-direction: column;
        gap: 8px;
        width: 100%;
        height: 100%;
        padding: 12px;
        overflow-y: auto;
        overflow-x: hidden;
    }

    .heading {
        font-size: 0.75em;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        opacity: 0.6;
        margin-top: 8px;
    }

    .heading:first-child {
        margin-top: 0;
    }

    .row {
        display: flex;
        gap: 8px;
        align-items: flex-end;
    }

    .row.stop {
        align-items: center;
    }

    .grow {
        flex: 1;
        min-width: 0;
    }

    .narrow {
        width: 74px;
        flex-shrink: 0;
    }

    .label {
        font-size: 0.75em;
        opacity: 0.7;
    }

    .field {
        display: flex;
        flex-direction: column;
        gap: 4px;
    }

    .content {
        width: 100%;
        resize: vertical;
        background: var(--background, var(--primary));
        border: 1px solid var(--text);
        border-radius: 4px;
        color: var(--text);
        padding: 8px;
        font-size: 0.85em;
        outline: none;
    }

    .action {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        width: 100%;
        padding: 8px;
        border: 1px solid var(--text);
        border-radius: 6px;
        background: transparent;
        color: var(--text);
        font-size: 0.8em;
        cursor: pointer;
        opacity: 0.85;
    }

    .action:hover {
        background: var(--hover);
        opacity: 1;
    }

    .actions {
        gap: 4px;
        margin-bottom: 4px;
        /* the Arrange row holds 8+ buttons in a 270px panel — wrap instead of clipping */
        flex-wrap: wrap;
    }

    .spacer {
        flex: 1;
    }

    .icon-btn {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 32px;
        height: 32px;
        border: 1px solid transparent;
        border-radius: 6px;
        background: transparent;
        color: var(--text);
        cursor: pointer;
        opacity: 0.8;
    }

    .icon-btn:hover {
        background: var(--hover);
        border-color: var(--text);
        opacity: 1;
    }

    .hint {
        font-size: 0.75em;
        opacity: 0.55;
    }
</style>
