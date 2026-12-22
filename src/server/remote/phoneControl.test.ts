// @vitest-environment happy-dom
// Beacon Control phone surface: mounts the real component against the real
// store/socket layers (socket.io mocked) and verifies the control contract —
// transport emits the right API actions and Clear-all requires two taps.

import { get } from "svelte/store"
import { beforeAll, describe, expect, it, vi } from "vitest"

const emitMock = vi.fn()
vi.mock("socket.io-client", () => ({
    io: () => ({
        on: vi.fn(),
        off: vi.fn(),
        emit: (...args: any[]) => emitMock(...args),
        disconnect: vi.fn()
    })
}))

beforeAll(() => {
    const g = globalThis as any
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

const tick = (ms = 30) => new Promise((r) => setTimeout(r, ms))

function makeShow() {
    const slide = (id: string) => ({ id, color: "#ffffff", items: [] })
    return {
        id: "show-1",
        name: "Sunday Service",
        settings: { activeLayout: "default" },
        layouts: { default: { slides: [{ id: "a" }, { id: "b" }, { id: "c" }] } },
        slides: { a: slide("a"), b: slide("b"), c: slide("c") },
        media: {}
    } as any
}

function lastChannel(): string {
    const calls = emitMock.mock.calls.filter((c) => c[0] === "REMOTE")
    return calls.length ? calls[calls.length - 1][1]?.channel : ""
}

describe("Beacon Control — phone surface", () => {
    it("mounts, transports via API actions, and arms Clear-all on first tap", async () => {
        const { isConnected, outShow, outSlide, outLayout, isCleared, activeShow } = await import("./util/stores")

        isConnected.set(true)
        activeShow.set(null)
        outShow.set(makeShow())
        outSlide.set(1)
        outLayout.set("default")
        isCleared.set({ all: false, background: false, slide: false, overlays: false, audio: false, slideTimers: false })

        const { default: PhoneControl } = await import("./components/phone/PhoneControl.svelte")

        const target = document.createElement("div")
        document.body.appendChild(target)
        const app = new PhoneControl({ target })
        await tick(60)

        // header + status
        expect(target.querySelector(".wordmark")?.textContent).toContain("Beacon Control")
        expect(target.querySelector(".chip")?.textContent).toContain("LIVE")

        // transport buttons exist; Next emits the desktop API action
        const nextBtn = target.querySelector(".nav.go") as HTMLButtonElement
        const prevBtn = target.querySelector(".nav.prev") as HTMLButtonElement
        expect(nextBtn).toBeTruthy()
        expect(prevBtn).toBeTruthy()

        emitMock.mockClear()
        click(nextBtn)
        expect(lastChannel()).toBe("API:next_slide")

        emitMock.mockClear()
        click(prevBtn)
        expect(lastChannel()).toBe("API:previous_slide")

        // Clear-all: first tap arms (no emit), second tap fires
        const clearBtn = target.querySelector(".clear-all") as HTMLButtonElement
        expect(clearBtn).toBeTruthy()

        emitMock.mockClear()
        click(clearBtn)
        expect(emitMock).not.toHaveBeenCalled()
        await tick(20)
        expect(clearBtn.classList.contains("armed")).toBe(true)

        click(clearBtn)
        await tick(20)
        const clearChannels = emitMock.mock.calls.filter((c) => c[0] === "REMOTE").map((c) => c[1]?.channel)
        expect(clearChannels).toContain("API:clear_all")
        expect(clearBtn.classList.contains("armed")).toBe(false)

        // keyboard: space advances
        emitMock.mockClear()
        window.dispatchEvent(new KeyboardEvent("keydown", { key: " " }))
        expect(lastChannel()).toBe("API:next_slide")

        // no-show empty state renders the sheet CTA
        outShow.set(null)
        outSlide.set(null)
        isCleared.set({ all: true, background: true, slide: true, overlays: true, audio: true, slideTimers: true })
        await tick(40)
        expect(target.querySelector(".strip-empty")).toBeTruthy()
        expect(target.querySelector(".cta")?.textContent).toContain("Choose a show")

        app.$destroy()
        expect(get(outShow)).toBeNull()
    })
})
