// @vitest-environment happy-dom
// This test transitively imports browser-coupled frontend modules
// (stores -> menuClick -> cameraManager uses `window`).
import { describe, expect, it } from "vitest"
import { firstSlidePreviewFromPpt } from "./hymnFirstSlide"

describe("firstSlidePreviewFromPpt", () => {
    it("returns null for missing or empty packages", () => {
        expect(firstSlidePreviewFromPpt(null)).toBeNull()
        expect(firstSlidePreviewFromPpt({})).toBeNull()
    })
})
