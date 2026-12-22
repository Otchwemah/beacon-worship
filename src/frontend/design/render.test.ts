import { describe, expect, it, vi } from "vitest"
import type { DesignDoc } from "../../types/Design"
import { drawDesign, linearGradientPoints, wrapText } from "./render"
import { designTemplates } from "./templates"

interface Call {
    op: string
    args: any[]
}

function mockCtx() {
    const calls: Call[] = []
    const ctx = new Proxy(
        {},
        {
            get(_target, prop) {
                if (prop === "measureText") return (text: string) => ({ width: String(text).length * 10 })
                if (prop === "createLinearGradient") return () => ({ addStop: vi.fn(), addColorStop: vi.fn() })
                if (typeof prop !== "string") return undefined
                return (...args: any[]) => {
                    calls.push({ op: prop, args })
                }
            },
            set() {
                return true
            }
        }
    ) as unknown as CanvasRenderingContext2D
    return { ctx, calls }
}

function textCalls(calls: Call[], text: string): Call[] {
    return calls.filter((c) => c.op === "fillText" && c.args[0] === text)
}

describe("drawDesign", () => {
    it("paints the background and every visible element of each template", async () => {
        for (const template of designTemplates) {
            const doc = template.make()
            const { ctx, calls } = mockCtx()
            await drawDesign(ctx, doc)

            // Background (fillRect) or at least one filled shape (fill) must paint.
            expect(calls.some((c) => c.op === "fillRect" || c.op === "fill")).toBe(true)
            expect(calls.some((c) => c.op === "save")).toBe(true)
            expect(calls.some((c) => c.op === "restore")).toBe(true)

            const textElements = doc.elements.filter((el) => el.type === "text" && !el.hidden)
            const paintedText = calls.filter((c) => c.op === "fillText").length
            expect(paintedText).toBeGreaterThanOrEqual(textElements.length)
        }
    })

    it("skips hidden elements", async () => {
        const doc: DesignDoc = {
            id: "t",
            name: "t",
            width: 400,
            height: 200,
            background: { color: "#000000" },
            elements: [
                { id: "1", type: "text", x: 0, y: 0, w: 400, h: 50, rotation: 0, opacity: 1, text: "VISIBLE", fontSize: 40 },
                { id: "2", type: "text", x: 0, y: 60, w: 400, h: 50, rotation: 0, opacity: 1, text: "SECRET", fontSize: 40, hidden: true }
            ],
            createdAt: 0,
            updatedAt: 0
        }
        const { ctx, calls } = mockCtx()
        await drawDesign(ctx, doc)
        expect(textCalls(calls, "VISIBLE").length).toBe(1)
        expect(textCalls(calls, "SECRET")).toHaveLength(0)
    })

    it("can skip the background for transparent exports", async () => {
        const doc = designTemplates[0].make()
        const { ctx, calls } = mockCtx()
        await drawDesign(ctx, doc, { background: false })
        // No full-canvas background fill: every fillRect is smaller than the canvas.
        const fullBleed = calls.filter((c) => c.op === "fillRect" && c.args[2] >= doc.width)
        expect(fullBleed).toHaveLength(0)
    })

    it("applies rotation only for rotated elements", async () => {
        const doc = designTemplates.find((t) => t.id === "abstract-shapes")!.make()
        const { ctx, calls } = mockCtx()
        await drawDesign(ctx, doc)
        const rotates = calls.filter((c) => c.op === "rotate")
        expect(rotates.length).toBeGreaterThan(0)

        const flat = designTemplates.find((t) => t.id === "sermon-minimal")!.make()
        const flatMock = mockCtx()
        await drawDesign(flatMock.ctx, flat)
        expect(flatMock.calls.filter((c) => c.op === "rotate")).toHaveLength(0)
    })
})

describe("wrapText", () => {
    it("wraps long text at word boundaries and honors newlines", () => {
        const ctx = mockCtx().ctx
        const lines = wrapText(ctx, "one two three four five six seven eight nine ten", 100) //10px/char →10 chars per line
        expect(lines.length).toBeGreaterThan(1)
        lines.forEach((line) => expect(line.length).toBeLessThanOrEqual(14))

        const explicit = wrapText(ctx, "hello\nworld", 1000)
        expect(explicit).toEqual(["hello", "world"])
    })
})

describe("linearGradientPoints", () => {
    it("follows CSS angle semantics (0deg = to top,90deg = to right)", () => {
        const toTop = linearGradientPoints(100, 50, 0)
        expect(toTop.x0).toBeCloseTo(50, 5)
        expect(toTop.y0).toBeCloseTo(50, 5) // starts at the bottom
        expect(toTop.y1).toBeCloseTo(0, 5) // ends at the top

        const toRight = linearGradientPoints(100, 50, 90)
        expect(toRight.x0).toBeCloseTo(0, 5)
        expect(toRight.x1).toBeCloseTo(100, 5)
        expect(toRight.y0).toBeCloseTo(25, 5)
    })
})
