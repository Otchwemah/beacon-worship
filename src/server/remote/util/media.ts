// Beacon Worship — Media panel helpers for the remote controller (tablet/phone).
// Mirrors the desktop Media drawer's extension handling (image/video/audio detection)
// so click-to-play sends the right API payload.

const IMAGE_EXT = ["png", "jpg", "jpeg", "gif", "webp", "bmp", "svg", "avif", "tif", "tiff", "heic", "heif"]
const VIDEO_EXT = ["mp4", "mov", "avi", "mkv", "webm", "m4v", "wmv", "mpg", "mpeg", "flv"]
const AUDIO_EXT = ["mp3", "wav", "ogg", "opus", "flac", "m4a", "aac", "wma", "aiff", "aif"]

export function typeFromPath(filePath: string): "image" | "video" | "audio" | "" {
    const clean = (filePath || "").split("?")[0].split("#")[0]
    const ext = clean.includes(".") ? clean.split(".").pop()!.toLowerCase() : ""
    if (IMAGE_EXT.includes(ext)) return "image"
    if (VIDEO_EXT.includes(ext)) return "video"
    if (AUDIO_EXT.includes(ext)) return "audio"
    return ""
}

export function fileNameFromPath(filePath: string): string {
    return (filePath || "").replace(/\\/g, "/").split("/").pop() || ""
}

/** Folders first, then files — case-insensitive name order, like the desktop drawer. */
export function sortMediaItems<T extends { name?: string; isFolder?: boolean }>(items: T[]): T[] {
    return [...(items || [])].sort((a, b) => {
        const folderA = a.isFolder ? 0 : 1
        const folderB = b.isFolder ? 0 : 1
        if (folderA !== folderB) return folderA - folderB
        return (a.name || "").localeCompare(b.name || "", undefined, { numeric: true, sensitivity: "base" })
    })
}
