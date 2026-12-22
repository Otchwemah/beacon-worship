// Beacon Worship — Design (in-app editor) persistence.
// One JSON file per design inside the app data folder, plus rendered PNG/JPEG
// outputs for export / insert-into-show / go-live.

import fs from "fs"
import path from "path"
import type { DesignDoc } from "../../types/Design"
import { createFolder, deleteFile, doesPathExist, getDataFolderPath, openInSystem, writeFile } from "../utils/files"

const DOC_EXTENSION = ".design.json"

function designsFolder(): string {
    return getDataFolderPath("designs")
}

function docPath(id: string): string {
    const safeId = String(id).replace(/[^a-zA-Z0-9_-]/g, "")
    return path.join(designsFolder(), `${safeId}${DOC_EXTENSION}`)
}

export function listDesigns(): DesignDoc[] {
    const folder = designsFolder()
    let files: string[] = []
    try {
        files = fs.readdirSync(folder)
    } catch {
        return []
    }

    const designs: DesignDoc[] = []
    files
        .filter((file) => file.endsWith(DOC_EXTENSION))
        .forEach((file) => {
            try {
                const doc = JSON.parse(fs.readFileSync(path.join(folder, file), "utf8")) as DesignDoc
                if (doc?.id && Array.isArray(doc.elements)) designs.push(doc)
            } catch {
                // Skip corrupt files instead of failing the whole gallery.
            }
        })

    return designs.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
}

export function saveDesign(doc: DesignDoc): { id: string; path: string } {
    if (!doc?.id) throw new Error("Design has no id")
    const target = docPath(doc.id)
    createFolder(designsFolder())
    writeFile(target, JSON.stringify(doc))
    return { id: doc.id, path: target }
}

export function deleteDesign({ id }: { id: string }): boolean {
    const target = docPath(id)
    if (!doesPathExist(target)) return false
    deleteFile(target)
    return true
}

function sanitizeFileName(name: string): string {
    const clean = String(name || "Design")
        .replace(/[^a-zA-Z0-9 _-]/g, "")
        .trim()
        .replace(/\s+/g, " ")
    return clean || "Design"
}

/** Save a rendered design image (dataURL) and return its absolute path. */
export function exportDesignImage({ name, base64, format, openFolder }: { name: string; base64: string; format: "png" | "jpg"; openFolder?: boolean }): { path: string } | null {
    try {
        const folder = getDataFolderPath("designs", "Renders")
        const ext = format === "jpg" ? "jpg" : "png"
        const base = sanitizeFileName(name)
        let fileName = `${base}.${ext}`
        let target = path.join(folder, fileName)
        let counter = 2
        while (doesPathExist(target)) {
            fileName = `${base}-${counter}.${ext}`
            target = path.join(folder, fileName)
            counter++
        }

        const base64Data = base64.includes(",") ? base64.split(",")[1] : base64
        const buffer = Buffer.from(base64Data, "base64")
        if (!buffer.length) return null
        fs.writeFileSync(target, buffer)

        if (openFolder) openInSystem(folder, true)
        return { path: target }
    } catch (error) {
        console.error("Failed to export design image:", error)
        return null
    }
}
