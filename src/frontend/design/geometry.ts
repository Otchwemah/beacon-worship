// Beacon Worship — pure geometry for the Design editor (hit testing + resize math).
// All functions operate in document coordinates and are rotation-aware.

import type { DesignElement } from "../../types/Design"

export type ResizeHandle = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w"

export interface Point {
    x: number
    y: number
}

export const DESIGN_MIN_SIZE = 8

/**
 * Effective hit box: lines (h≈0) and thin shapes stay grabbable.
 * The box expands symmetrically around the original.
 */
export function hitBox(el: Pick<DesignElement, "x" | "y" | "w" | "h" | "rotation">): { x: number; y: number; w: number; h: number; rotation: number } {
    const minW = Math.max(el.w, 12)
    const minH = Math.max(el.h, 12)
    return {
        x: el.x - (minW - el.w) / 2,
        y: el.y - (minH - el.h) / 2,
        w: minW,
        h: minH,
        rotation: el.rotation
    }
}

export function degToRad(deg: number): number {
    return (deg * Math.PI) / 180
}

/** Rotate (px,py) around (cx,cy) by deg degrees (clockwise). */
export function rotatePoint(px: number, py: number, cx: number, cy: number, deg: number): Point {
    if (!deg) return { x: px, y: py }
    const rad = degToRad(deg)
    const cos = Math.cos(rad)
    const sin = Math.sin(rad)
    const dx = px - cx
    const dy = py - cy
    return { x: cx + dx * cos - dy * sin, y: cy + dx * sin + dy * cos }
}

/** The four corners of an element in document space, rotated around its center. */
export function elementCorners(el: Pick<DesignElement, "x" | "y" | "w" | "h" | "rotation">): Point[] {
    const cx = el.x + el.w / 2
    const cy = el.y + el.h / 2
    return [rotatePoint(el.x, el.y, cx, cy, el.rotation), rotatePoint(el.x + el.w, el.y, cx, cy, el.rotation), rotatePoint(el.x + el.w, el.y + el.h, cx, cy, el.rotation), rotatePoint(el.x, el.y + el.h, cx, cy, el.rotation)]
}

/** Un-rotate a document point into the element's local (axis-aligned) frame. */
export function toLocalPoint(px: number, py: number, el: Pick<DesignElement, "x" | "y" | "w" | "h" | "rotation">): Point {
    const box = hitBox(el)
    const cx = box.x + box.w / 2
    const cy = box.y + box.h / 2
    return rotatePoint(px, py, cx, cy, -el.rotation)
}

/** Hit test a document point against an element box (rotation-aware, thin boxes padded). */
export function pointInElement(px: number, py: number, el: Pick<DesignElement, "x" | "y" | "w" | "h" | "rotation">): boolean {
    const box = hitBox(el)
    const local = toLocalPoint(px, py, el)
    return local.x >= box.x && local.x <= box.x + box.w && local.y >= box.y && local.y <= box.y + box.h
}

/** Topmost element under the point (elements render last = on top). Hidden elements are skipped. */
export function hitTest(elements: DesignElement[], px: number, py: number): DesignElement | null {
    for (let i = elements.length - 1; i >= 0; i--) {
        const el = elements[i]
        if (el.hidden) continue
        if (pointInElement(px, py, el)) return el
    }
    return null
}

/** Which resize handle (if any) sits under the point, in screen-agnostic doc space. Handles are padded by `pad` doc units. */
export function hitHandle(el: DesignElement, px: number, py: number, pad: number): ResizeHandle | null {
    const local = toLocalPoint(px, py, el)
    const { x, y, w, h } = hitBox(el)
    const midX = x + w / 2
    const midY = y + h / 2
    const near = (ax: number, ay: number) => Math.abs(local.x - ax) <= pad && Math.abs(local.y - ay) <= pad

    const corners: [ResizeHandle, number, number][] = [
        ["nw", x, y],
        ["ne", x + w, y],
        ["se", x + w, y + h],
        ["sw", x, y + h]
    ]
    for (const [handle, hx, hy] of corners) if (near(hx, hy)) return handle

    const edges: [ResizeHandle, number, number][] = [
        ["n", midX, y],
        ["e", x + w, midY],
        ["s", midX, y + h],
        ["w", x, midY]
    ]
    for (const [handle, hx, hy] of edges) if (near(hx, hy)) return handle

    return null
}

/**
 * Resize an element toward a document-space pointer.
 * `start` is the element snapshot when the drag began; `handle` which handle is dragged.
 * The corner/edge opposite the handle stays anchored (also when rotated).
 */
export function resizeElement(start: DesignElement, handle: ResizeHandle, pointerX: number, pointerY: number): DesignElement {
    const rotation = start.rotation || 0
    // Anchor = the corner opposite the handle (edge midpoints anchor at the opposite edge midpoint).
    const anchorLocal = anchorPoint(start, handle)
    const anchorWorld = rotatePoint(anchorLocal.x, anchorLocal.y, start.x + start.w / 2, start.y + start.h / 2, rotation)

    // Work in the element's local frame: un-rotate the pointer around the anchor.
    const rotatedPointer = rotatePoint(pointerX, pointerY, anchorWorld.x, anchorWorld.y, -rotation)

    // Pointer expressed relative to the anchor, in the element's local (un-rotated) frame.
    const p = { x: rotatedPointer.x - anchorWorld.x, y: rotatedPointer.y - anchorWorld.y }

    // Local box before: top-left relative to anchor.
    const relX = start.x - anchorLocal.x
    const relY = start.y - anchorLocal.y

    let left = relX
    let top = relY
    let right = relX + start.w
    let bottom = relY + start.h

    const movesLeft = handle.includes("w")
    const movesRight = handle.includes("e")
    const movesTop = handle === "n" || handle === "nw" || handle === "ne"
    const movesBottom = handle === "s" || handle === "sw" || handle === "se"

    if (movesLeft) left = Math.min(p.x, right - DESIGN_MIN_SIZE)
    if (movesRight) right = Math.max(p.x, left + DESIGN_MIN_SIZE)
    if (movesTop) top = Math.min(p.y, bottom - DESIGN_MIN_SIZE)
    if (movesBottom) bottom = Math.max(p.y, top + DESIGN_MIN_SIZE)

    const newW = right - left
    const newH = bottom - top

    // The anchor keeps its offset from the element's top-left, so place the new center
    // such that rotating the anchor offset around it lands back on anchorWorld.
    const anchorOffset = { x: anchorLocal.x - start.x, y: anchorLocal.y - start.y }
    const anchorToCenterLocal = { x: newW / 2 - anchorOffset.x, y: newH / 2 - anchorOffset.y }
    const anchorToCenterWorld = rotatePoint(anchorToCenterLocal.x, anchorToCenterLocal.y, 0, 0, rotation)
    const finalCenter = { x: anchorWorld.x + anchorToCenterWorld.x, y: anchorWorld.y + anchorToCenterWorld.y }

    return {
        ...start,
        x: finalCenter.x - newW / 2,
        y: finalCenter.y - newH / 2,
        w: newW,
        h: newH
    }
}

function anchorPoint(el: DesignElement, handle: ResizeHandle): Point {
    const { x, y, w, h } = el
    const midX = x + w / 2
    const midY = y + h / 2
    switch (handle) {
        case "nw":
            return { x: x + w, y: y + h }
        case "n":
            return { x: midX, y: y + h }
        case "ne":
            return { x, y: y + h }
        case "e":
            return { x, y: midY }
        case "se":
            return { x, y }
        case "s":
            return { x: midX, y }
        case "sw":
            return { x: x + w, y }
        case "w":
            return { x: x + w, y: midY }
    }
}

/** Move by delta. */
export function moveElement(el: DesignElement, dx: number, dy: number): DesignElement {
    return { ...el, x: el.x + dx, y: el.y + dy }
}

export function boundsOf(elements: DesignElement[]): { x: number; y: number; w: number; h: number } | null {
    if (!elements.length) return null
    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    elements.forEach((el) => {
        minX = Math.min(minX, el.x)
        minY = Math.min(minY, el.y)
        maxX = Math.max(maxX, el.x + el.w)
        maxY = Math.max(maxY, el.y + el.h)
    })
    return { x: minX, y: minY, w: maxX - minX, h: maxY - minY }
}

export type AlignMode = "left" | "centerH" | "right" | "top" | "middleV" | "bottom"

/** Move elements so their bounds snap to the given box (canvas or selection bounds). Mutates positions; locked elements are skipped. */
export function alignElements(elements: DesignElement[], bounds: { x: number; y: number; w: number; h: number }, mode: AlignMode): void {
    for (const el of elements) {
        if (el.locked) continue
        if (mode === "left") el.x = bounds.x
        else if (mode === "centerH") el.x = bounds.x + (bounds.w - el.w) / 2
        else if (mode === "right") el.x = bounds.x + bounds.w - el.w
        else if (mode === "top") el.y = bounds.y
        else if (mode === "middleV") el.y = bounds.y + (bounds.h - el.h) / 2
        else if (mode === "bottom") el.y = bounds.y + bounds.h - el.h
    }
}
