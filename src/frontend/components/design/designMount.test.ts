// @vitest-environment happy-dom
// Reproduces the packaged-app report: "clicking a template does nothing and
// every other tab goes dead". Mounts the real components and fails with a
// stack trace if any click/mount path throws.

import { get } from "svelte/store"
import { beforeAll, describe, expect, it, vi } from "vitest"

// --- stubs installed before the component module graph is imported ---
beforeAll(() => {
    const g = globalThis as any

    g.window.api = {
        send: vi.fn((_pipe: string, payload: any) => {
            if (payload?.channel) g.__lastChannel = payload.channel
        }),
        receive: vi.fn((_channel: string, cb: any, listenerId: string) => {
            const replyChannel = g.__lastChannel || "DESIGN_LIST"
            setTimeout(() => {
                try {
                    const data = replyChannel === "DESIGN_LIST" ? [] : replyChannel === "DESIGN_SAVE" ? { id: "saved", path: "/tmp/x.json" } : null
                    cb({ channel: replyChannel, data }, listenerId)
                } catch {
                    /* listener already cleaned up */
                }
            }, 0)
        }),
        removeListener: vi.fn(),
        invoke: vi.fn().mockResolvedValue(undefined)
    }

    const makeCtx = () =>
        new Proxy(
            {},
            {
                get(_t, prop) {
                    if (prop === "canvas") return null
                    return () => undefined
                }
            }
        )
    class OffscreenCanvasStub {
        width: number
        height: number
        constructor(w = 0, h = 0) {
            this.width = w
            this.height = h
        }
        getContext() {
            return makeCtx()
        }
        convertToBlob() {
            return Promise.resolve(new Blob())
        }
    }
    if (!g.OffscreenCanvas) g.OffscreenCanvas = OffscreenCanvasStub

    const origGetContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function () {
        return origGetContext ? (origGetContext.apply(this, arguments as any) ?? makeCtx()) : makeCtx()
    } as any
    if (!HTMLCanvasElement.prototype.toDataURL) HTMLCanvasElement.prototype.toDataURL = () => "data:image/png;base64,AA=="

    if (!g.ResizeObserver)
        g.ResizeObserver = class {
            observe() {}
            unobserve() {}
            disconnect() {}
        }
    if (!g.IntersectionObserver)
        g.IntersectionObserver = class {
            observe() {}
            unobserve() {}
            disconnect() {}
        }
})

function click(el: Element) {
    el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }))
}

const tick = (ms = 25) => new Promise((r) => setTimeout(r, ms))

describe("Design feature — mount & click paths", () => {
    it("gallery renders, template click opens the editor, editor tabs switch", async () => {
        const { default: Design } = await import("../drawer/media/Design.svelte")
        const { designDoc, designLeftPanel } = await import("../../design/store")

        const galleryTarget = document.createElement("div")
        document.body.appendChild(galleryTarget)
        new Design({ target: galleryTarget, props: { searchValue: "" } })
        await tick(60) // let onMount + IPC settle

        const cards = galleryTarget.querySelectorAll(".card")
        expect(cards.length, "gallery should render template cards").toBeGreaterThan(0)

        // Click the first card (designs list is empty → it is a template).
        click(cards[0])
        await tick(30)
        expect(get(designDoc), "template click should open a design doc").not.toBeNull()

        // Mount the editor the same way LazyLoad does after designDoc is set.
        const { default: DesignEditor } = await import("./DesignEditor.svelte")
        const editorTarget = document.createElement("div")
        document.body.appendChild(editorTarget)
        new DesignEditor({ target: editorTarget })
        await tick(40)

        expect(editorTarget.querySelector(".toolbar"), "editor toolbar should mount").toBeTruthy()

        // Switch the left tabs (Layers, then Templates) — reported dead.
        const tabs = Array.from(editorTarget.querySelectorAll(".tabs button"))
        expect(tabs.length).toBe(3)

        click(tabs[1])
        await tick(20)
        expect(get(designLeftPanel)).toBe("layers")
        expect(tabs[1].classList.contains("active"), "Layers tab should activate").toBe(true)

        click(tabs[2])
        await tick(20)
        expect(get(designLeftPanel)).toBe("templates")
        expect(tabs[2].classList.contains("active"), "Templates tab should activate").toBe(true)

        // Template cards inside the editor's Templates tab should be clickable.
        const tplButtons = editorTarget.querySelectorAll(".tpl")
        expect(tplButtons.length).toBeGreaterThan(0)
        const beforeId = get(designDoc)?.id
        click(tplButtons[0])
        await tick(30)
        expect(get(designDoc)?.id, "editor template click should open that template").not.toBe(beforeId)

        // Toolbar back button closes the editor.
        const back = editorTarget.querySelector(".toolbar .icon-btn") as Element
        expect(back).toBeTruthy()
        click(back)
        await tick(60)
        expect(get(designDoc), "close button should clear the doc").toBeNull()
    }, 30000)

    it("New-design size buttons in the gallery open a blank doc", async () => {
        const { default: Design } = await import("../drawer/media/Design.svelte")
        const { designDoc } = await import("../../design/store")

        const target = document.createElement("div")
        document.body.appendChild(target)
        new Design({ target, props: { searchValue: "" } })
        await tick(40)

        const sizeBtn = target.querySelector(".size-btn")
        expect(sizeBtn).toBeTruthy()
        click(sizeBtn!)
        await tick(30)
        expect(get(designDoc)).not.toBeNull()
    }, 30000)
})
