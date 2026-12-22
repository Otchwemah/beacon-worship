<script lang="ts">
    import { uid } from "uid"
    import { DESIGN_DEFAULT_FONT, type DesignBackground, type DesignElement } from "../../../types/Design"
    import { boundsOf, hitHandle, hitTest, resizeElement, rotatePoint, type ResizeHandle } from "../../design/geometry"
    import { clearSelection, designDoc, designSelection, designTool, designZoom, designZoomEffective, mutateDesign, recordUndo, selectOnly, toggleSelect } from "../../design/store"
    import { getReadableTextColor } from "../helpers/color"
    import Icon from "../helpers/Icon.svelte"

    type Frame = { x: number; y: number; w: number; h: number; rotation: number; opacity: number }
    type Gesture = { kind: "move"; ids: string[]; lastX: number; lastY: number; recorded: boolean } | { kind: "resize"; id: string; start: DesignElement; handle: ResizeHandle; startX: number; startY: number; recorded: boolean } | { kind: "rotate"; id: string; start: DesignElement; startAngle: number; recorded: boolean }

    let viewportEl: HTMLDivElement
    let viewportW = 0
    let viewportH = 0
    let stageEl: HTMLDivElement

    let gesture: Gesture | null = null
    let editingId: string | null = null
    let editingValue = ""
    let editingRecorded = false
    // When set, the next picked image replaces this element instead of creating a new one.
    let replaceImageId: string | null = null

    // creation previews (local state, committed on pointer up)
    let draft: { type: "rect" | "ellipse" | "line" | "triangle" | "star"; x: number; y: number; w: number; h: number } | null = null
    let penPoints: number[] = []
    let drawingPen = false
    // smart center guides while dragging
    let snapGuideV = false
    let snapGuideH = false

    let fileInput: HTMLInputElement

    $: fitZoom = viewportW && $designDoc ? Math.min((viewportW - 60) / $designDoc.width, (viewportH - 60) / $designDoc.height) : 1
    $: zoom = $designZoom === 0 ? Math.max(0.05, fitZoom) : $designZoom
    $: designZoomEffective.set(zoom)
    $: selectedSet = new Set($designSelection)
    $: singleSelected = $designSelection.length === 1 ? getElement($designSelection[0]) : null
    $: spacerW = $designDoc ? Math.max(viewportW, $designDoc.width * zoom + 120) : viewportW
    $: spacerH = $designDoc ? Math.max(viewportH, $designDoc.height * zoom + 120) : viewportH

    function getElement(id: string | null): DesignElement | null {
        if (!id || !$designDoc) return null
        return $designDoc.elements.find((el) => el.id === id) || null
    }

    function docPoint(e: { clientX: number; clientY: number }): { x: number; y: number } {
        const rect = stageEl.getBoundingClientRect()
        return { x: ((e.clientX - rect.left) / rect.width) * ($designDoc?.width || 1), y: ((e.clientY - rect.top) / rect.height) * ($designDoc?.height || 1) }
    }

    // ---------- styles ----------

    function frameStyle(f: Frame): string {
        return `left:${f.x}px;top:${f.y}px;width:${Math.max(f.w, 1)}px;height:${Math.max(f.h, 1)}px;transform:rotate(${f.rotation}deg);opacity:${f.opacity};`
    }

    function backgroundStyle(bg: DesignBackground | undefined): string {
        // Transparent canvas → soft blurred backdrop (like defocused video) so light
        // designs stay legible; exports remain fully transparent.
        const blur = "background:radial-gradient(ellipse at 25% 30%, rgba(94,106,138,0.55), transparent 55%),radial-gradient(ellipse at 78% 68%, rgba(78,62,110,0.5), transparent 60%),radial-gradient(ellipse at 60% 15%, rgba(45,85,110,0.42), transparent 52%),linear-gradient(165deg,#232833 0%,#14161d 75%);"
        if (!bg) return blur
        if (bg.image) return `background-image:url("${bg.image}");background-size:${bg.imageFit === "contain" ? "contain" : "cover"};background-position:center;background-repeat:no-repeat;${bg.color ? `background-color:${bg.color};` : ""}`
        if (bg.gradient?.stops?.length) {
            const stops = bg.gradient.stops.map((s) => `${s.color} ${Math.round(Math.min(1, Math.max(0, s.pos)) * 100)}%`).join(",")
            return `background:linear-gradient(${bg.gradient.angle ?? 180}deg,${stops});`
        }
        if (bg.color) return `background:${bg.color};`
        return blur
    }

    function textStyle(el: DesignElement): string {
        return `font-family:${el.fontFamily || DESIGN_DEFAULT_FONT};font-size:${el.fontSize || 48}px;font-weight:${el.fontWeight || 400};` + `font-style:${el.italic ? "italic" : "normal"};text-decoration:${el.underline ? "underline" : "none"};` + `color:${el.color || "#ffffff"};text-align:${el.align || "left"};line-height:${el.lineHeight || 1.2};letter-spacing:${el.letterSpacing || 0}px;` + (el.shadow ? "text-shadow:0 2px 10px rgba(0,0,0,0.55);" : "")
    }

    function shapeStyle(el: { type?: string; fill?: string; stroke?: string; strokeWidth?: number; radius?: number }): string {
        let s = ""
        if (el.type === "ellipse") s += "border-radius:50%;"
        else if (el.type === "rect" && el.radius) s += `border-radius:${el.radius}px;`
        else if (el.type === "triangle") s += "clip-path:polygon(50% 0%, 0% 100%, 100% 100%);"
        else if (el.type === "star") s += "clip-path:polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%);"
        if (el.fill && el.fill !== "transparent") s += `background:${el.fill};`
        // CSS borders don't follow clip-paths — stroke for triangle/star only renders on export.
        if (el.stroke && el.strokeWidth && el.type !== "triangle" && el.type !== "star") s += `border:${el.strokeWidth}px solid ${el.stroke};box-sizing:border-box;`
        return s
    }

    function imageStyle(el: DesignElement): string {
        if (!el.src) return ""
        return `background-image:url("${el.src}");background-size:${el.fit === "contain" ? "contain" : "cover"};background-position:center;background-repeat:no-repeat;`
    }

    function pathPointsString(el: DesignElement): string {
        if (!el.points?.length) return ""
        const pts: string[] = []
        for (let i = 0; i < el.points.length; i += 2) pts.push(`${el.points[i] * el.w},${el.points[i + 1] * el.h}`)
        return pts.join(" ")
    }

    function penPreviewString(points: number[]): string {
        const pts: string[] = []
        for (let i = 0; i < points.length; i += 2) pts.push(`${points[i]},${points[i + 1]}`)
        return pts.join(" ")
    }

    function handleStyle(el: Frame, pos: ResizeHandle | "r"): string {
        const size = 10 / zoom
        const half = size / 2
        let left = 0
        let top = 0
        switch (pos) {
            case "nw":
                left = -half
                top = -half
                break
            case "n":
                left = el.w / 2 - half
                top = -half
                break
            case "ne":
                left = el.w - half
                top = -half
                break
            case "e":
                left = el.w - half
                top = el.h / 2 - half
                break
            case "se":
                left = el.w - half
                top = el.h - half
                break
            case "s":
                left = el.w / 2 - half
                top = el.h - half
                break
            case "sw":
                left = -half
                top = el.h - half
                break
            case "w":
                left = -half
                top = el.h / 2 - half
                break
            case "r":
                left = el.w / 2 - half
                top = -30 / zoom
                break
        }
        return `left:${left}px;top:${top}px;width:${size}px;height:${size}px;`
    }

    function draftFrame(d: NonNullable<typeof draft>): Frame {
        const line = d.type === "line"
        return {
            x: d.w < 0 ? d.x + d.w : d.x,
            y: line ? d.y : d.h < 0 ? d.y + d.h : d.y,
            w: Math.max(Math.abs(d.w), 1),
            h: line ? 1 : Math.max(Math.abs(d.h), 1),
            rotation: 0,
            opacity: 0.7
        }
    }

    // ---------- gestures ----------

    function capture(e: PointerEvent) {
        ;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
    }

    function onStagePointerDown(e: PointerEvent) {
        if (e.button !== 0 || !$designDoc) return
        if ((e.target as HTMLElement).closest?.(".text-editor")) return

        const p = docPoint(e)
        const tool = $designTool

        if (tool === "text") {
            createText(p.x, p.y)
            return
        }
        if (tool === "image") {
            fileInput?.click()
            return
        }
        if (tool === "pen") {
            drawingPen = true
            penPoints = [p.x, p.y]
            capture(e)
            return
        }
        if (tool === "rect" || tool === "ellipse" || tool === "line" || tool === "triangle" || tool === "star") {
            draft = { type: tool, x: p.x, y: p.y, w: 0, h: 0 }
            capture(e)
            return
        }

        // select tool: resize / rotate handles on the single selection
        if (singleSelected && !singleSelected.locked) {
            const handle = hitHandle(singleSelected, p.x, p.y, 12 / zoom)
            if (handle) {
                gesture = { kind: "resize", id: singleSelected.id, start: structuredClone(singleSelected), handle, startX: p.x, startY: p.y, recorded: false }
                capture(e)
                return
            }
            if (nearRotateHandle(singleSelected, p)) {
                const center = { x: singleSelected.x + singleSelected.w / 2, y: singleSelected.y + singleSelected.h / 2 }
                gesture = { kind: "rotate", id: singleSelected.id, start: structuredClone(singleSelected), startAngle: Math.atan2(p.y - center.y, p.x - center.x), recorded: false }
                capture(e)
                return
            }
        }

        const hit = hitTest($designDoc.elements, p.x, p.y)
        if (!hit) {
            if (!e.shiftKey) clearSelection()
            return
        }

        if (e.shiftKey) {
            toggleSelect(hit.id, true)
            return
        }

        const ids = hit.groupId ? $designDoc.elements.filter((el) => el.groupId === hit.groupId).map((el) => el.id) : [hit.id]
        designSelection.set(ids)

        gesture = { kind: "move", ids, lastX: p.x, lastY: p.y, recorded: false }
        capture(e)
    }

    function onHandleDown(e: PointerEvent, pos: ResizeHandle | "r") {
        if (!singleSelected || singleSelected.locked) return
        e.stopPropagation()
        const p = docPoint(e)
        if (pos === "r") {
            const center = { x: singleSelected.x + singleSelected.w / 2, y: singleSelected.y + singleSelected.h / 2 }
            gesture = { kind: "rotate", id: singleSelected.id, start: structuredClone(singleSelected), startAngle: Math.atan2(p.y - center.y, p.x - center.x), recorded: false }
        } else {
            gesture = { kind: "resize", id: singleSelected.id, start: structuredClone(singleSelected), handle: pos, startX: p.x, startY: p.y, recorded: false }
        }
        capture(e)
    }

    function nearRotateHandle(el: DesignElement, p: { x: number; y: number }): boolean {
        const center = { x: el.x + el.w / 2, y: el.y + el.h / 2 }
        const top = rotatePoint(center.x, el.y, center.x, center.y, el.rotation)
        const hx = top.x
        const hy = top.y - 30 / zoom
        return Math.hypot(p.x - hx, p.y - hy) <= 16 / zoom
    }

    function onStagePointerMove(e: PointerEvent) {
        if (!$designDoc) return
        const p = docPoint(e)

        if (drawingPen) {
            const last = penPoints.slice(-2)
            if (!last.length || Math.hypot(p.x - last[0], p.y - last[1]) > 4) penPoints = [...penPoints, p.x, p.y]
            return
        }

        if (draft) {
            draft = { ...draft, w: p.x - draft.x, h: p.y - draft.y }
            return
        }

        if (!gesture) return
        if (!gesture.recorded) {
            recordUndo()
            gesture.recorded = true
        }

        if (gesture.kind === "move") {
            let dx = p.x - gesture.lastX
            let dy = p.y - gesture.lastY
            gesture.lastX = p.x
            gesture.lastY = p.y
            const ids = gesture.ids

            // Smart guides: snap the selection's center to the canvas center.
            const threshold = 10 / zoom
            snapGuideV = false
            snapGuideH = false
            const b = boundsOf($designDoc.elements.filter((el) => ids.includes(el.id)))
            if (b) {
                const centerX = b.x + b.w / 2
                const centerY = b.y + b.h / 2
                if (Math.abs(centerX + dx - $designDoc.width / 2) <= threshold) {
                    dx = $designDoc.width / 2 - centerX
                    snapGuideV = true
                }
                if (Math.abs(centerY + dy - $designDoc.height / 2) <= threshold) {
                    dy = $designDoc.height / 2 - centerY
                    snapGuideH = true
                }
            }

            mutateDesign(
                (doc) => {
                    doc.elements.forEach((el) => {
                        if (ids.includes(el.id) && !el.locked) {
                            el.x += dx
                            el.y += dy
                        }
                    })
                },
                { history: false }
            )
        } else if (gesture.kind === "resize") {
            const next = resizeElement(gesture.start, gesture.handle, p.x, p.y)
            const id = gesture.id
            mutateDesign(
                (doc) => {
                    const el = doc.elements.find((a) => a.id === id)
                    if (el) Object.assign(el, { x: next.x, y: next.y, w: next.w, h: next.h })
                },
                { history: false }
            )
        } else if (gesture.kind === "rotate") {
            const el0 = gesture.start
            const center = { x: el0.x + el0.w / 2, y: el0.y + el0.h / 2 }
            let angle = ((Math.atan2(p.y - center.y, p.x - center.x) - gesture.startAngle) * 180) / Math.PI + el0.rotation
            if (e.shiftKey) angle = Math.round(angle / 15) * 15
            const id = gesture.id
            mutateDesign(
                (doc) => {
                    const el = doc.elements.find((a) => a.id === id)
                    if (el) el.rotation = Math.round(angle * 10) / 10
                },
                { history: false }
            )
        }
    }

    function onStagePointerUp() {
        snapGuideV = false
        snapGuideH = false
        if (drawingPen) {
            drawingPen = false
            commitPen()
            return
        }
        if (draft) {
            const d = draft
            draft = null
            commitDraft(d)
            return
        }
        gesture = null
    }

    // ---------- creation ----------

    function defaultTextColor(): string {
        const bg = $designDoc?.background
        if (bg?.color) return getReadableTextColor(bg.color)
        if (bg?.gradient?.stops?.length) return getReadableTextColor(bg.gradient.stops[Math.floor(bg.gradient.stops.length / 2)].color)
        return "#131313"
    }

    function createText(x: number, y: number) {
        const id = uid()
        mutateDesign((doc) => {
            doc.elements.push({
                id,
                type: "text",
                name: "Text",
                x: Math.max(0, Math.min(doc.width - 100, x - 250)),
                y: Math.max(0, Math.min(doc.height - 40, y - 40)),
                w: 500,
                h: 90,
                rotation: 0,
                opacity: 1,
                text: "Your text",
                fontFamily: DESIGN_DEFAULT_FONT,
                fontSize: 64,
                fontWeight: 600,
                color: defaultTextColor(),
                align: "left",
                lineHeight: 1.2,
                letterSpacing: 0
            })
        })
        selectOnly(id)
        designTool.set("select")
        startEditing(id, true)
    }

    function commitDraft(d: { type: "rect" | "ellipse" | "line" | "triangle" | "star"; x: number; y: number; w: number; h: number }) {
        designTool.set("select")
        const id = uid()

        if (d.type === "line") {
            const length = Math.hypot(d.w, d.h)
            if (length < 8) {
                mutateDesign((doc) => {
                    doc.elements.push({ id, type: "line", name: "Line", x: d.x, y: d.y, w: 240, h: 0, rotation: 0, opacity: 1, stroke: defaultTextColor(), strokeWidth: 6 })
                })
            } else {
                const rotation = (Math.atan2(d.h, d.w) * 180) / Math.PI
                mutateDesign((doc) => {
                    doc.elements.push({ id, type: "line", name: "Line", x: d.x, y: d.y, w: length, h: 0, rotation, opacity: 1, stroke: defaultTextColor(), strokeWidth: 6 })
                })
            }
        } else {
            let x = d.w < 0 ? d.x + d.w : d.x
            let y = d.h < 0 ? d.y + d.h : d.y
            let w = Math.abs(d.w)
            let h = Math.abs(d.h)
            if (w < 8 && h < 8) {
                w = 240
                h = 160
            }
            mutateDesign((doc) => {
                doc.elements.push({
                    id,
                    type: d.type,
                    name: d.type === "rect" ? "Rectangle" : d.type === "triangle" ? "Triangle" : d.type === "star" ? "Star" : "Circle",
                    x,
                    y,
                    w,
                    h,
                    rotation: 0,
                    opacity: 1,
                    fill: "rgba(124,58,237,0.85)",
                    radius: d.type === "rect" ? 8 : undefined
                })
            })
        }

        selectOnly(id)
    }

    function commitPen() {
        const pts = penPoints
        penPoints = []
        if (pts.length < 4) return
        let minX = Infinity
        let minY = Infinity
        let maxX = -Infinity
        let maxY = -Infinity
        for (let i = 0; i < pts.length; i += 2) {
            minX = Math.min(minX, pts[i])
            maxX = Math.max(maxX, pts[i])
            minY = Math.min(minY, pts[i + 1])
            maxY = Math.max(maxY, pts[i + 1])
        }
        const w = Math.max(maxX - minX, 4)
        const h = Math.max(maxY - minY, 4)
        const fractions: number[] = []
        for (let i = 0; i < pts.length; i += 2) fractions.push((pts[i] - minX) / w, (pts[i + 1] - minY) / h)
        const id = uid()
        mutateDesign((doc) => {
            doc.elements.push({ id, type: "path", name: "Draw", x: minX, y: minY, w, h, rotation: 0, opacity: 1, points: fractions, stroke: defaultTextColor(), strokeWidth: 6 })
        })
        selectOnly(id)
        designTool.set("select")
    }

    function onImagePicked(e: Event) {
        const input = e.target as HTMLInputElement
        const file = input.files?.[0]
        input.value = ""
        if (!file || !$designDoc) return
        const reader = new FileReader()
        reader.onload = () => {
            const src = String(reader.result || "")

            // Replacing an existing image element (double-click flow).
            const replaceId = replaceImageId
            replaceImageId = null
            if (replaceId) {
                const img = new Image()
                img.onload = () => {
                    mutateDesign((doc) => {
                        const target = doc.elements.find((a) => a.id === replaceId)
                        if (target) target.src = src
                    })
                    selectOnly(replaceId)
                    designTool.set("select")
                }
                img.src = src
                return
            }

            const img = new Image()
            img.onload = () => {
                const docWidth = $designDoc?.width || 1920
                const docHeight = $designDoc?.height || 1080
                const scale = Math.min(1, (docWidth * 0.7) / img.width, (docHeight * 0.7) / img.height)
                const w = Math.round(img.width * scale)
                const h = Math.round(img.height * scale)
                const id = uid()
                mutateDesign((doc) => {
                    doc.elements.push({
                        id,
                        type: "image",
                        name: file.name.replace(/\.[^.]+$/, "") || "Image",
                        x: Math.round((doc.width - w) / 2),
                        y: Math.round((doc.height - h) / 2),
                        w,
                        h,
                        rotation: 0,
                        opacity: 1,
                        src,
                        fit: "cover"
                    })
                })
                selectOnly(id)
                designTool.set("select")
            }
            img.src = src
        }
        reader.readAsDataURL(file)
    }

    // ---------- text editing ----------

    function startEditing(id: string, selectAll = false) {
        const el = getElement(id)
        if (!el || el.type !== "text" || el.locked) return
        editingId = id
        editingValue = el.text || ""
        editingRecorded = false
        requestAnimationFrame(() => {
            const ta = document.getElementById(`design-edit-${id}`) as HTMLTextAreaElement | null
            if (ta) {
                ta.focus()
                if (selectAll) ta.select()
                else ta.setSelectionRange(ta.value.length, ta.value.length)
            }
        })
    }

    function onEditingInput() {
        if (!editingId) return
        if (!editingRecorded) {
            recordUndo()
            editingRecorded = true
        }
        const id = editingId
        const value = editingValue
        mutateDesign(
            (doc) => {
                const el = doc.elements.find((a) => a.id === id)
                if (el) el.text = value
            },
            { history: false }
        )
    }

    function stopEditing() {
        editingId = null
        editingValue = ""
    }

    function onTextEditorKeydown(e: KeyboardEvent) {
        if (e.key === "Escape") {
            e.preventDefault()
            ;(e.target as HTMLTextAreaElement).blur()
        }
        e.stopPropagation()
    }

    function onWheel(e: WheelEvent) {
        if (!e.ctrlKey && !e.metaKey) return
        e.preventDefault()
        const current = zoom
        const next = Math.min(4, Math.max(0.1, current * (1 - e.deltaY * 0.002)))
        designZoom.set(Math.round(next * 100) / 100)
    }

    $: if ($designDoc === null && editingId) stopEditing()
</script>

{#if $designDoc}
    <div class="viewport" bind:this={viewportEl} bind:clientWidth={viewportW} bind:clientHeight={viewportH} on:wheel={onWheel}>
        <div class="spacer" style="width:{spacerW}px;height:{spacerH}px;">
            <div
                class="stage"
                bind:this={stageEl}
                style="left:{Math.max(60, (spacerW - $designDoc.width * zoom) / 2)}px;top:{Math.max(60, (spacerH - $designDoc.height * zoom) / 2)};width:{$designDoc.width}px;height:{$designDoc.height}px;transform:scale({zoom});"
                on:pointerdown={onStagePointerDown}
                on:pointermove={onStagePointerMove}
                on:pointerup={onStagePointerUp}
                on:pointercancel={onStagePointerUp}
                on:dblclick={(e) => {
                    const p = docPoint(e)
                    const hit = hitTest($designDoc.elements, p.x, p.y)
                    if (hit?.type === "text") startEditing(hit.id)
                    else if (hit?.type === "image" && !hit.locked) {
                        replaceImageId = hit.id
                        fileInput?.click()
                    }
                }}
                role="presentation"
            >
                <div class="bg" style={backgroundStyle($designDoc.background)} />

                {#each $designDoc.elements as el (el.id)}
                    {#if !el.hidden}
                        <div class="el" class:text-el={el.type === "text"} style={frameStyle(el)}>
                            {#if el.type === "text"}
                                <div class="text-inner" style={textStyle(el)}>{el.text || ""}</div>
                            {:else if el.type === "image"}
                                {#if el.src}
                                    <div class="image-inner" style={imageStyle(el)} />
                                {:else}
                                    <div class="image-placeholder">
                                        <Icon id="image" size={1.3} white />
                                        <span>Double-click to add an image</span>
                                    </div>
                                {/if}
                            {:else if el.type === "path"}
                                <svg class="path-inner" viewBox="0 0 {Math.max(el.w, 1)} {Math.max(el.h, 1)}" preserveAspectRatio="none">
                                    <polyline points={pathPointsString(el)} fill={el.fill && el.fill !== "transparent" ? el.fill : "none"} stroke={el.stroke || el.color || "#ffffff"} stroke-width={el.strokeWidth || 4} stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" />
                                </svg>
                            {:else if el.type === "line"}
                                <div class="line-inner" style="height:{Math.max(el.strokeWidth || 4, 2)}px;background:{el.stroke || el.color || '#ffffff'};" />
                            {:else}
                                <div class="shape-inner" style={shapeStyle(el)} />
                            {/if}

                            {#if editingId === el.id}
                                <!-- svelte-ignore a11y-autofocus -->
                                <textarea id={`design-edit-${el.id}`} class="text-editor" style={textStyle(el)} bind:value={editingValue} on:input={onEditingInput} on:blur={stopEditing} on:keydown={onTextEditorKeydown} autofocus />
                            {/if}
                        </div>
                    {/if}
                {/each}

                {#each $designDoc.elements as el (el.id)}
                    {#if selectedSet.has(el.id) && !el.hidden}
                        <div class="selection" style={frameStyle(el)}>
                            <div class="selection-box" style="outline:{1 / zoom}px dashed rgba(255,255,255,0.9);" />
                            {#if $designSelection.length === 1 && !el.locked}
                                {#each ["nw", "n", "ne", "e", "se", "s", "sw", "w"] as pos}
                                    <div class="handle" style={handleStyle(el, pos)} on:pointerdown={(e) => onHandleDown(e, pos)} role="presentation" />
                                {/each}
                                <div class="handle rotate" style={handleStyle(el, "r")} on:pointerdown={(e) => onHandleDown(e, "r")} role="presentation" />
                            {/if}
                        </div>
                    {/if}
                {/each}

                {#if draft}
                    <div class="el" style="{frameStyle(draftFrame(draft))}{draft.type !== 'line' ? shapeStyle({ type: draft.type, fill: 'rgba(124,58,237,0.85)', radius: 8 }) : ''}">
                        {#if draft.type === "line"}
                            <div class="line-inner" style="height:6px;background:{defaultTextColor()};" />
                        {/if}
                    </div>
                {/if}
                {#if penPoints.length >= 4}
                    <svg class="pen-preview" viewBox="0 0 {$designDoc.width} {$designDoc.height}">
                        <polyline points={penPreviewString(penPoints)} fill="none" stroke={defaultTextColor()} stroke-width="6" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" />
                    </svg>
                {/if}
                {#if snapGuideV}
                    <div class="guide guide-v" style="left:{$designDoc.width / 2}px;width:{1 / zoom}px;" />
                {/if}
                {#if snapGuideH}
                    <div class="guide guide-h" style="top:{$designDoc.height / 2}px;height:{1 / zoom}px;" />
                {/if}
            </div>
        </div>
    </div>

    <input id="design-image-input" bind:this={fileInput} type="file" accept="image/*" hidden on:change={onImagePicked} on:cancel={() => (replaceImageId = null)} />
{/if}

<style>
    .viewport {
        position: relative;
        width: 100%;
        height: 100%;
        overflow: auto;
        background: radial-gradient(circle at 30% 20%, rgba(255, 255, 255, 0.03), transparent 40%), #17171c;
    }

    .spacer {
        position: relative;
    }

    .stage {
        position: absolute;
        transform-origin: top left;
        box-shadow: 0 12px 60px rgba(0, 0, 0, 0.6);
        touch-action: none;
        user-select: none;
    }

    .bg {
        position: absolute;
        inset: 0;
    }

    .el {
        position: absolute;
        overflow: visible;
    }

    .guide {
        position: absolute;
        background: #7c3aed;
        pointer-events: none;
        z-index: 8;
    }

    .guide-v {
        top: 0;
        bottom: 0;
    }

    .guide-h {
        left: 0;
        right: 0;
    }

    .image-placeholder {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 8px;
        width: 100%;
        height: 100%;
        border: 2px dashed rgba(255, 255, 255, 0.55);
        border-radius: 8px;
        background: rgba(255, 255, 255, 0.06);
        color: rgba(255, 255, 255, 0.8);
        text-align: center;
        font-size: 18px;
        line-height: 1.3;
        pointer-events: none;
    }

    .text-inner {
        width: 100%;
        height: 100%;
        white-space: pre-wrap;
        overflow: visible;
        word-break: break-word;
        pointer-events: none;
    }

    .image-inner,
    .shape-inner {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
    }

    .line-inner {
        position: absolute;
        top: 50%;
        left: 0;
        width: 100%;
        transform: translateY(-50%);
        pointer-events: none;
    }

    .path-inner {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        overflow: visible;
        pointer-events: none;
    }

    .text-editor {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        background: rgba(124, 58, 237, 0.12);
        border: 2px solid #7c3aed;
        outline: none;
        resize: none;
        padding: 0;
        margin: 0;
        box-sizing: border-box;
        pointer-events: auto;
    }

    .selection {
        position: absolute;
        pointer-events: none;
    }

    .selection-box {
        position: absolute;
        inset: 0;
        pointer-events: none;
    }

    .handle {
        position: absolute;
        background: #ffffff;
        border: 1px solid #7c3aed;
        border-radius: 2px;
        pointer-events: auto;
        cursor: pointer;
    }

    .handle.rotate {
        border-radius: 50%;
        cursor: grab;
        background: #7c3aed;
        border-color: #ffffff;
    }

    .pen-preview {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
        overflow: visible;
    }
</style>
