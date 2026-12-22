// Beacon Worship — Design editor state: document, selection, tools, undo/redo, autosave.

import { get, writable } from "svelte/store"
import { Main } from "../../types/IPC/Main"
import type { DesignDoc, DesignElement } from "../../types/Design"
import { requestMain } from "../IPC/main"
import { designThumb } from "./render"

export type DesignTool = "select" | "text" | "rect" | "ellipse" | "triangle" | "star" | "line" | "pen" | "image"

export const designsList = writable<DesignDoc[]>([])
export const designDoc = writable<DesignDoc | null>(null)
export const designSelection = writable<string[]>([])
export const designTool = writable<DesignTool>("select")
/** 0 = fit to screen; otherwise zoom factor. */
export const designZoom = writable<number>(0)
/** The zoom actually applied (fit resolved) — written by the canvas, read by the toolbar. */
export const designZoomEffective = writable<number>(1)
export const designLeftPanel = writable<"elements" | "templates" | "layers">("elements")
export const designUndoDepth = writable(0)
export const designRedoDepth = writable(0)

const UNDO_LIMIT = 60
const AUTOSAVE_DELAY = 2500

let undoStack: DesignDoc[] = []
let redoStack: DesignDoc[] = []
let autosaveTimer: ReturnType<typeof setTimeout> | null = null

export async function refreshDesigns(): Promise<void> {
    try {
        const list = await requestMain(Main.DESIGN_LIST)
        designsList.set(Array.isArray(list) ? list : [])
    } catch (error) {
        console.error("Failed to load designs:", error)
    }
}

function setDepths() {
    designUndoDepth.set(undoStack.length)
    designRedoDepth.set(redoStack.length)
}

function pushUndo(snapshot: DesignDoc) {
    undoStack.push(snapshot)
    if (undoStack.length > UNDO_LIMIT) undoStack.shift()
    redoStack = []
    setDepths()
}

/** Record the current document as an undo step (for gestures that mutate with history:false). */
export function recordUndo(): void {
    const current = get(designDoc)
    if (current) pushUndo(structuredClone(current))
}

/** Apply a mutation to the open document. By default records an undo step. */
export function mutateDesign(mutator: (doc: DesignDoc) => void, options: { history?: boolean } = {}): void {
    const current = get(designDoc)
    if (!current) return
    if (options.history !== false) pushUndo(structuredClone(current))
    const next = structuredClone(current)
    mutator(next)
    next.updatedAt = Date.now()
    designDoc.set(next)
    scheduleAutosave()
}

export function undoDesign(): void {
    const current = get(designDoc)
    if (!current || !undoStack.length) return
    redoStack.push(current)
    const prev = undoStack.pop()!
    designDoc.set(prev)
    setDepths()
    scheduleAutosave()
}

export function redoDesign(): void {
    const current = get(designDoc)
    if (!current || !redoStack.length) return
    undoStack.push(current)
    const next = redoStack.pop()!
    designDoc.set(next)
    setDepths()
    scheduleAutosave()
}

// ---------- selection ----------

export function selectOnly(id: string): void {
    designSelection.set([id])
}

export function toggleSelect(id: string, additive: boolean): void {
    const current = get(designSelection)
    if (!additive) {
        designSelection.set(current.length === 1 && current[0] === id ? [] : [id])
        return
    }
    designSelection.set(current.includes(id) ? current.filter((s) => s !== id) : [...current, id])
}

export function clearSelection(): void {
    designSelection.set([])
}

export function selectedElements(): DesignElement[] {
    const doc = get(designDoc)
    const ids = get(designSelection)
    if (!doc) return []
    return doc.elements.filter((el) => ids.includes(el.id))
}

export function deleteSelection(): void {
    const ids = get(designSelection)
    if (!ids.length) return
    mutateDesign((doc) => {
        doc.elements = doc.elements.filter((el) => !ids.includes(el.id) || el.locked)
    })
    designSelection.set([])
}

export function groupSelection(): void {
    const ids = get(designSelection)
    if (ids.length < 2) return
    const groupId = `g-${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`
    mutateDesign((doc) => {
        doc.elements.forEach((el) => {
            if (ids.includes(el.id) && !el.locked) el.groupId = groupId
        })
    })
}

export function ungroupSelection(): void {
    const ids = get(designSelection)
    if (!ids.length) return
    mutateDesign((doc) => {
        doc.elements.forEach((el) => {
            if (ids.includes(el.id)) delete el.groupId
        })
    })
}

export function duplicateSelection(): void {
    const ids = get(designSelection)
    if (!ids.length) return
    const newIds: string[] = []
    mutateDesign((doc) => {
        const copies: DesignElement[] = []
        doc.elements.forEach((el) => {
            if (!ids.includes(el.id)) return
            const copy = structuredClone(el)
            copy.id = Math.random().toString(36).slice(2) + Date.now().toString(36)
            copy.x += 40
            copy.y += 40
            if (copy.groupId) copy.groupId = `${copy.groupId}-copy-${copy.id}`
            copies.push(copy)
            newIds.push(copy.id)
        })
        doc.elements.push(...copies)
    })
    designSelection.set(newIds)
}

// ---------- editor lifecycle ----------

export function openDesignEditor(doc: DesignDoc): void {
    const previous = get(designDoc)
    // Flush any pending autosave of the document being replaced.
    if (autosaveTimer) {
        clearTimeout(autosaveTimer)
        autosaveTimer = null
    }
    if (previous && previous.id !== doc.id) void persistDoc(previous)

    undoStack = []
    redoStack = []
    setDepths()
    designDoc.set(structuredClone(doc))
    designSelection.set([])
    designTool.set("select")
    designZoom.set(0)
}

export async function closeDesignEditor(options: { save?: boolean } = {}): Promise<void> {
    if (autosaveTimer) {
        clearTimeout(autosaveTimer)
        autosaveTimer = null
    }
    if (options.save !== false) await saveDesignNow()
    designDoc.set(null)
    designSelection.set([])
    designTool.set("select")
}

function scheduleAutosave(): void {
    if (autosaveTimer) clearTimeout(autosaveTimer)
    autosaveTimer = setTimeout(() => {
        autosaveTimer = null
        saveDesignNow()
    }, AUTOSAVE_DELAY)
}

async function persistDoc(doc: DesignDoc): Promise<void> {
    try {
        const thumb = await designThumb(doc, 480).catch(() => undefined)
        await requestMain(Main.DESIGN_SAVE, { ...doc, thumb })
        await refreshDesigns()
    } catch (error) {
        console.error("Failed to save design:", error)
    }
}

/** Persist the open document (with a fresh thumbnail) and refresh the gallery list. */
export async function saveDesignNow(): Promise<void> {
    const doc = get(designDoc)
    if (!doc) return
    await persistDoc(doc)
}
