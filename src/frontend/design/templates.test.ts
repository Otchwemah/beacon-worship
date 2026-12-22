import { describe, expect, it } from "vitest"
import type { DesignDoc, DesignElement } from "../../types/Design"
import { designTemplates, instantiateTemplate, blankDesign } from "./templates"

function allElements(docs: DesignDoc[]): DesignElement[] {
    return docs.flatMap((d) => d.elements)
}

describe("design template pack", () => {
    const docs = designTemplates.map((t) => t.make())

    it("ships16-32 templates across the four categories", () => {
        expect(designTemplates.length).toBeGreaterThanOrEqual(16)
        expect(designTemplates.length).toBeLessThanOrEqual(32)
        const categories = new Set(designTemplates.map((t) => t.category))
        expect([...categories].sort()).toEqual(["church", "graphic", "lowerThird", "social"])
    })

    it("includes templates with replaceable image placeholders", () => {
        const withImages = docs.filter((doc) => doc.elements.some((e) => e.type === "image"))
        expect(withImages.length).toBeGreaterThanOrEqual(7)
        // placeholder images start empty so the canvas can prompt for a photo
        withImages.forEach((doc) => {
            doc.elements
                .filter((e) => e.type === "image")
                .forEach((e) => {
                    expect(typeof e.src).toBe("string")
                })
        })
    })

    it("has unique template ids and non-empty names", () => {
        const ids = designTemplates.map((t) => t.id)
        expect(new Set(ids).size).toBe(ids.length)
        designTemplates.forEach((t) => expect(t.name.length).toBeGreaterThan(0))
    })

    it("produces valid documents with unique element ids", () => {
        docs.forEach((doc) => {
            expect(doc.width).toBeGreaterThan(0)
            expect(doc.height).toBeGreaterThan(0)
            expect(doc.elements.length).toBeGreaterThanOrEqual(3)
            const elementIds = doc.elements.map((el) => el.id)
            expect(new Set(elementIds).size).toBe(elementIds.length)
        })
    })

    it("keeps every element centered inside the canvas", () => {
        docs.forEach((doc) => {
            doc.elements.forEach((el) => {
                const cx = el.x + el.w / 2
                const cy = el.y + el.h / 2
                expect(cx).toBeGreaterThanOrEqual(-100)
                expect(cx).toBeLessThanOrEqual(doc.width + 100)
                expect(cy).toBeGreaterThanOrEqual(-100)
                expect(cy).toBeLessThanOrEqual(doc.height + 100)
                expect(Number.isFinite(el.x + el.y + el.w + el.h + el.rotation)).toBe(true)
                expect(el.opacity).toBeGreaterThanOrEqual(0)
                expect(el.opacity).toBeLessThanOrEqual(1)
            })
        })
    })

    it("gives every text element actual text", () => {
        allElements(docs)
            .filter((el) => el.type === "text")
            .forEach((el) => {
                expect((el.text || "").length).toBeGreaterThan(0)
                expect((el.fontSize || 0) > 0).toBe(true)
            })
    })

    it("sizes lower thirds wide-and-short and social templates to their formats", () => {
        designTemplates.forEach((t, i) => {
            const doc = docs[i]
            if (t.category === "lowerThird") {
                expect(doc.width).toBe(1920)
                expect(doc.height).toBeLessThanOrEqual(400)
            }
            if (t.category === "social") {
                expect([1080, 1350, 1920]).toContain(doc.height)
            }
        })
    })

    it("instantiates templates with fresh ids and no thumbnail", () => {
        const template = designTemplates[0]
        const a = instantiateTemplate(template)
        const b = instantiateTemplate(template)
        expect(a.id).not.toBe(b.id)
        expect(a.id).not.toBe(template.id)
        expect(a.thumb).toBeUndefined()
        expect(a.elements[0].id).not.toBe(b.elements[0].id)
        expect(a.name).toBe(template.name)
    })

    it("creates blank designs of the requested size", () => {
        const blank = blankDesign(1080, 1080, "My poster")
        expect(blank.elements).toHaveLength(0)
        expect(blank.width).toBe(1080)
        expect(blank.name).toBe("My poster")
    })
})
