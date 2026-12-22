import { describe, expect, it } from "vitest"
import type { DesignElement } from "../../types/Design"
import { hitHandle, hitTest, moveElement, pointInElement, resizeElement, rotatePoint } from "./geometry"

function el(partial: Partial<DesignElement> = {}): DesignElement {
    return { id: "a", type: "rect", x: 100, y: 100, w: 200, h: 100, rotation: 0, opacity: 1, ...partial }
}

describe("rotatePoint", () => {
    it("rotates90 degrees clockwise around a center", () => {
        const p = rotatePoint(200, 100, 100, 100, 90)
        expect(p.x).toBeCloseTo(100, 6)
        expect(p.y).toBeCloseTo(200, 6)
    })

    it("is identity at0 degrees", () => {
        expect(rotatePoint(5, 7, 1, 1, 0)).toEqual({ x: 5, y: 7 })
    })
})

describe("hit testing", () => {
    it("hits an axis-aligned box", () => {
        expect(pointInElement(150, 150, el())).toBe(true)
        expect(pointInElement(50, 50, el())).toBe(false)
    })

    it("respects rotation", () => {
        // rotated90° around (200,150): the200×100 box now spans x:150..250, y:50..250
        const rotated = el({ rotation: 90 })
        expect(pointInElement(200, 150, rotated)).toBe(true) // center always inside
        expect(pointInElement(200, 240, rotated)).toBe(true) // inside the rotated footprint
        expect(pointInElement(200, 300, rotated)).toBe(false) // below the rotated box
        expect(pointInElement(110, 150, rotated)).toBe(false) // inside the original box, outside the rotated one
    })

    it("returns the topmost element and skips hidden ones", () => {
        const bottom = el({ id: "bottom", x: 0, y: 0, w: 100, h: 100 })
        const top = el({ id: "top", x: 0, y: 0, w: 100, h: 100 })
        const hidden = el({ id: "hidden", x: 0, y: 0, w: 100, h: 100, hidden: true })
        expect(hitTest([bottom, top], 50, 50)?.id).toBe("top")
        expect(hitTest([bottom, hidden, top], 50, 50)?.id).toBe("top")
        expect(hitTest([bottom], 500, 500)).toBeNull()
    })

    it("finds resize handles at corners", () => {
        const target = el()
        expect(hitHandle(target, 100, 100, 12)).toBe("nw")
        expect(hitHandle(target, 300, 200, 12)).toBe("se")
        expect(hitHandle(target, 200, 150, 12)).toBeNull()
    })
})

describe("resizeElement", () => {
    const anchorWorld = (handle: Parameters<typeof resizeElement>[1], start: DesignElement) => {
        // The anchor is the corner opposite the handle — derive from the unrotated box.
        const map = {
            nw: { x: start.x + start.w, y: start.y + start.h },
            n: { x: start.x + start.w / 2, y: start.y + start.h },
            ne: { x: start.x, y: start.y + start.h },
            e: { x: start.x, y: start.y + start.h / 2 },
            se: { x: start.x, y: start.y },
            s: { x: start.x + start.w / 2, y: start.y },
            sw: { x: start.x + start.w, y: start.y },
            w: { x: start.x + start.w, y: start.y + start.h / 2 }
        } as const
        return rotatePoint(map[handle].x, map[handle].y, start.x + start.w / 2, start.y + start.h / 2, start.rotation)
    }

    it("resizes unrotated from the se handle keeping nw fixed", () => {
        const start = el()
        const result = resizeElement(start, "se", 400, 350)
        expect(result.x).toBeCloseTo(100, 6)
        expect(result.y).toBeCloseTo(100, 6)
        expect(result.w).toBeCloseTo(300, 6)
        expect(result.h).toBeCloseTo(250, 6)
    })

    it("keeps the opposite anchor fixed when rotated", () => {
        const start = el({ rotation: 35 })
        const anchor = anchorWorld("se", start)
        const result = resizeElement(start, "se", 460, 320)
        // nw corner of the result must stay on the original anchor world point.
        const resultNw = rotatePoint(result.x, result.y, result.x + result.w / 2, result.y + result.h / 2, result.rotation)
        expect(resultNw.x).toBeCloseTo(anchor.x, 5)
        expect(resultNw.y).toBeCloseTo(anchor.y, 5)
    })

    it("keeps the anchor fixed for a rotated edge handle", () => {
        const start = el({ x: 0, y: 0, w: 300, h: 120, rotation: -40 })
        // "e" handle anchors at the left-edge midpoint.
        const anchor = rotatePoint(start.x, start.y + start.h / 2, start.x + start.w / 2, start.y + start.h / 2, start.rotation)
        const result = resizeElement(start, "e", 420, -60)
        const resultAnchor = rotatePoint(result.x, result.y + result.h / 2, result.x + result.w / 2, result.y + result.h / 2, result.rotation)
        expect(resultAnchor.x).toBeCloseTo(anchor.x, 5)
        expect(resultAnchor.y).toBeCloseTo(anchor.y, 5)
        expect(result.w).toBeGreaterThan(8)
    })

    it("enforces the minimum size", () => {
        const start = el()
        const result = resizeElement(start, "se", -500, -500)
        expect(result.w).toBeGreaterThanOrEqual(8)
        expect(result.h).toBeGreaterThanOrEqual(8)
    })
})

describe("moveElement", () => {
    it("offsets position without touching size", () => {
        const result = moveElement(el(), 25, -15)
        expect(result.x).toBe(125)
        expect(result.y).toBe(85)
        expect(result.w).toBe(200)
    })
})
