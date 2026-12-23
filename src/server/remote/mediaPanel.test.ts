// @vitest-environment happy-dom
// Beacon Control Media panel: mounts the real component against the real store/socket
// layers (socket.io mocked) and pins the two bugs that made the Media tab show nothing
// and freeze every other tab until refresh:
//   1. folderList read the mediaFoldersData STORE OBJECT instead of its value ($),
//      so the folder list was always empty and no MEDIA_LIST was ever requested.
//   2. the entries reactive statement evaluated `$mediaListData.entries` when both
//      sides were null (undefined === undefined) — that throw during init half-killed
//      the component and starved Svelte's flush loop, freezing the whole app.
//
// Each test gets a fresh module graph (vi.resetModules) so store singletons and
// component instances never leak between tests.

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

const tick = (ms = 30) => new Promise((r) => setTimeout(r, ms))

async function fresh() {
    vi.resetModules()
    const stores = await import("./util/stores")
    const { default: MediaPanel } = await import("./components/media/MediaPanel.svelte")
    document.body.innerHTML = ""
    return { stores, MediaPanel }
}

function remotes(): any[] {
    return emitMock.mock.calls.filter((c: any[]) => c[1] && typeof c[1] === "object" && c[1].channel).map((c: any[]) => c[1])
}

describe("MediaPanel", () => {
    it("mounts with empty stores without throwing (flush-starvation regression)", async () => {
        const { stores, MediaPanel } = await fresh()
        stores.mediaFoldersData.set({})
        stores.mediaListData.set(null)
        stores.mediaFolderId.set("")
        emitMock.mockClear()

        let err = ""
        try {
            new MediaPanel({ target: document.body })
        } catch (e) {
            err = String(e)
        }
        await tick()

        expect(err).toBe("")
        expect(document.querySelector(".media")).toBeTruthy()
        // visible empty state — not a black panel
        expect(document.body.textContent).toContain("No media folders")
    })

    it("lists folders from the store value and requests MEDIA_LIST", async () => {
        const { stores, MediaPanel } = await fresh()
        stores.mediaFoldersData.set({ f1: { name: "IMAGES", path: "/tmp/media" } })
        stores.mediaListData.set(null)
        stores.mediaFolderId.set("")
        emitMock.mockClear()

        let err = ""
        try {
            new MediaPanel({ target: document.body })
        } catch (e) {
            err = String(e)
        }
        await tick()

        expect(err).toBe("")
        const listRequests = remotes().filter((m) => m.channel === "MEDIA_LIST")
        expect(listRequests.length).toBeGreaterThanOrEqual(1)
        expect(listRequests[0].data.path).toBe("/tmp/media")
    })

    it("renders files from the reply and only thumbs image/video tiles", async () => {
        const { stores, MediaPanel } = await fresh()
        const root = "/tmp/media-t3"
        stores.mediaFoldersData.set({ f1: { name: "IMAGES", path: root } })
        stores.mediaListData.set({
            path: root,
            entries: [
                { isFolder: true, path: root, name: "IMAGES", files: [`${root}/a.jpg`, `${root}/notes.txt`] },
                { isFolder: false, path: `${root}/a.jpg`, name: "a.jpg", thumbnailPath: "" },
                { isFolder: false, path: `${root}/notes.txt`, name: "notes.txt", thumbnailPath: "" }
            ]
        })
        stores.mediaFolderId.set("")
        emitMock.mockClear()

        let err = ""
        try {
            new MediaPanel({ target: document.body })
        } catch (e) {
            err = String(e)
        }
        await tick()

        expect(err).toBe("")
        expect(document.querySelectorAll(".grid .card").length).toBe(2)

        const thumbs = remotes().filter((m) => m.channel === "API:get_thumbnail")
        expect(thumbs.length).toBe(1)
        expect(thumbs[0].data.path).toBe(`${root}/a.jpg`)
        // never request thumbnails for non-media files
        expect(thumbs.some((t) => String(t.data.path).endsWith("notes.txt"))).toBe(false)
    })
})
