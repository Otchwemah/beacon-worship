// Beacon Worship — Design actions: export images, insert into show, go live, library ops.

import { get } from "svelte/store"
import { uid } from "uid"
import { Main } from "../../types/IPC/Main"
import type { DesignDoc } from "../../types/Design"
import { ShowObj } from "../classes/Show"
import { history } from "../components/helpers/history"
import { checkName } from "../components/helpers/show"
import { setOutput } from "../components/helpers/output"
import { requestMain } from "../IPC/main"
import { activeProject } from "../stores"
import { newToast } from "../utils/common"
import { designToDataURL } from "./render"
import { refreshDesigns } from "./store"

async function renderToSavedPath(doc: DesignDoc, format: "png" | "jpg" = "png", openFolder = false): Promise<string | null> {
    const dataUrl = await designToDataURL(doc, { format: format === "jpg" ? "image/jpeg" : "image/png" })
    const result = await requestMain(Main.DESIGN_EXPORT_IMAGE, { name: doc.name, base64: dataUrl, format, openFolder })
    return result?.path || null
}

/** Render the design and save it under Designs/Renders, revealing it in the file browser. */
export async function exportDesign(doc: DesignDoc, format: "png" | "jpg" = "png"): Promise<string | null> {
    const path = await renderToSavedPath(doc, format, true)
    if (!path) {
        newToast("Could not export design")
        return null
    }
    newToast(`Exported "${doc.name}" as ${format.toUpperCase()}`)
    return path
}

/** Render the design and add it to the show library as its own show (projector-ready image slide). */
export async function insertDesignAsShow(doc: DesignDoc): Promise<void> {
    const path = await renderToSavedPath(doc, "png")
    if (!path) {
        newToast("Could not add design to shows")
        return
    }

    const showId = uid()
    const layoutId = uid()
    const show = new ShowObj(false, "presentation", layoutId, Date.now(), false)
    show.name = checkName(doc.name, showId)

    const slideId = uid()
    const mediaId = uid(5)
    show.slides[slideId] = { group: doc.name, color: null, settings: {}, notes: "", items: [] }
    show.media[mediaId] = { path, name: doc.name, type: "image" } as any
    show.layouts[layoutId].slides = [{ id: slideId, background: mediaId, mediaTransition: { type: "none", duration: 0, easing: "linear" } }]

    history({
        id: "UPDATE",
        newData: { data: show, remember: { project: get(activeProject) } },
        oldData: { id: showId },
        location: { page: "show", id: "show" }
    })

    newToast(`"${doc.name}" added to your shows`)
}

/** Render the design and push it straight to the live output background. */
export async function goLiveDesign(doc: DesignDoc): Promise<void> {
    const path = await renderToSavedPath(doc, "png")
    if (!path) {
        newToast("Could not send design to output")
        return
    }
    setOutput("background", { type: "image", path })
    newToast(`"${doc.name}" is live on the output`)
}

// ---------- library ----------

export async function duplicateDesign(doc: DesignDoc): Promise<void> {
    const copy: DesignDoc = {
        ...structuredClone(doc),
        id: uid(),
        name: `${doc.name} copy`,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        thumb: undefined
    }
    await requestMain(Main.DESIGN_SAVE, copy)
    await refreshDesigns()
}

export async function removeDesign(id: string): Promise<void> {
    await requestMain(Main.DESIGN_DELETE, { id })
    await refreshDesigns()
}
