// Beacon Worship — Design document → canvas renderer.
// One renderer serves gallery thumbnails, PNG/JPEG export, "insert into show" and "go live".
// drawDesign() is pure over a CanvasRenderingContext2D so it can be unit-tested with a mock.

import type { DesignBackground, DesignDoc, DesignElement } from "../../types/Design"

export interface RenderOptions {
    /** Output scale (1 = document resolution). */
    scale?: number
    /** Draw the background (false for transparent overlays). */
    background?: boolean
}

/**
 * Gradient line for CSS linear-gradient angle semantics (0deg = to top, 90deg = to right),
 * so exported images match the editor preview exactly.
 */
export function linearGradientPoints(width: number, height: number, angleDeg: number): { x0: number; y0: number; x1: number; y1: number } {
    const rad = ((angleDeg % 360) * Math.PI) / 180
    const dx = Math.sin(rad)
    const dy = -Math.cos(rad)
    const cx = width / 2
    const cy = height / 2
    const len = Math.abs(width * dx) + Math.abs(height * dy)
    return {
        x0: cx - (dx * len) / 2,
        y0: cy - (dy * len) / 2,
        x1: cx + (dx * len) / 2,
        y1: cy + (dy * len) / 2
    }
}

function makeBackgroundGradient(ctx: CanvasRenderingContext2D, bg: DesignBackground, width: number, height: number): CanvasGradient | null {
    if (!bg.gradient?.stops?.length) return null
    const { x0, y0, x1, y1 } = linearGradientPoints(width, height, bg.gradient.angle ?? 0)
    const grad = ctx.createLinearGradient(x0, y0, x1, y1)
    bg.gradient.stops.forEach((stop) => grad.addColorStop(Math.min(1, Math.max(0, stop.pos)), stop.color))
    return grad
}

const imageCache = new Map<string, Promise<HTMLImageElement>>()

function loadImage(src: string): Promise<HTMLImageElement> {
    let entry = imageCache.get(src)
    if (!entry) {
        entry = new Promise<HTMLImageElement>((resolve, reject) => {
            const img = new Image()
            img.onload = () => resolve(img)
            img.onerror = () => reject(new Error("Failed to load design image"))
            img.src = src
        })
        imageCache.set(src, entry)
    }
    return entry
}

/** Word-wrap text to maxWidth using the ctx's current font. Respects explicit \n breaks. */
export function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
    const lines: string[] = []
    const paragraphs = String(text ?? "").split("\n")
    paragraphs.forEach((paragraph) => {
        if (!paragraph) {
            lines.push("")
            return
        }
        const words = paragraph.split(/\s+/)
        let current = ""
        words.forEach((word) => {
            const attempt = current ? current + " " + word : word
            if (ctx.measureText(attempt).width <= maxWidth || !current) {
                current = attempt
            } else {
                lines.push(current)
                current = word
            }
        })
        if (current) lines.push(current)
    })
    return lines
}

function fontString(el: DesignElement): string {
    const size = el.fontSize ?? 48
    const weight = el.fontWeight ?? 400
    const style = el.italic ? "italic " : ""
    return `${style}${weight} ${size}px ${el.fontFamily || '"Segoe UI", "Helvetica Neue", Arial, sans-serif'}`
}

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, radius: number) {
    const r = Math.max(0, Math.min(radius, Math.min(w, h) / 2))
    if (!r || typeof (ctx as any).roundRect !== "function") {
        if (r) {
            // manual fallback
            ctx.beginPath()
            ctx.moveTo(x + r, y)
            ctx.arcTo(x + w, y, x + w, y + h, r)
            ctx.arcTo(x + w, y + h, x, y + h, r)
            ctx.arcTo(x, y + h, x, y, r)
            ctx.arcTo(x, y, x + w, y, r)
            ctx.closePath()
        } else {
            ctx.beginPath()
            ctx.rect(x, y, w, h)
        }
        return
    }
    ctx.beginPath()
    ;(ctx as any).roundRect(x, y, w, h, r)
}

function drawBackground(ctx: CanvasRenderingContext2D, bg: DesignBackground | undefined, width: number, height: number) {
    if (!bg) return
    const gradient = bg.gradient ? makeBackgroundGradient(ctx, bg, width, height) : null
    if (gradient) {
        ctx.fillStyle = gradient
        ctx.fillRect(0, 0, width, height)
    } else if (bg.color) {
        ctx.fillStyle = bg.color
        ctx.fillRect(0, 0, width, height)
    }
}

async function drawImageElement(ctx: CanvasRenderingContext2D, el: DesignElement) {
    if (!el.src) {
        // Placeholder box for template images the user hasn't replaced yet.
        ctx.save()
        ctx.fillStyle = "rgba(255,255,255,0.06)"
        ctx.strokeStyle = "rgba(255,255,255,0.5)"
        ctx.setLineDash([14, 10])
        ctx.lineWidth = Math.max(2, Math.min(el.w, el.h) / 90)
        ctx.fillRect(el.x, el.y, el.w, el.h)
        ctx.strokeRect(el.x, el.y, el.w, el.h)
        ctx.setLineDash([])
        ctx.fillStyle = "rgba(255,255,255,0.65)"
        ctx.font = `600 ${Math.max(14, Math.min(el.w, el.h) / 9)}px sans-serif`
        ctx.textAlign = "center"
        ctx.textBaseline = "middle"
        ctx.fillText("Add image", el.x + el.w / 2, el.y + el.h / 2)
        ctx.restore()
        return
    }
    try {
        const img = await loadImage(el.src)
        const fit = el.fit || "cover"
        if (fit === "contain") {
            const scale = Math.min(el.w / img.width, el.h / img.height)
            const w = img.width * scale
            const h = img.height * scale
            ctx.drawImage(img, el.x + (el.w - w) / 2, el.y + (el.h - h) / 2, w, h)
        } else {
            const scale = Math.max(el.w / img.width, el.h / img.height)
            const sw = el.w / scale
            const sh = el.h / scale
            const sx = (img.width - sw) / 2
            const sy = (img.height - sh) / 2
            ctx.drawImage(img, sx, sy, sw, sh, el.x, el.y, el.w, el.h)
        }
    } catch {
        // Missing image: draw a subtle placeholder so exports never fail silently.
        ctx.save()
        ctx.strokeStyle = "rgba(255,255,255,0.35)"
        ctx.setLineDash([12, 8])
        ctx.strokeRect(el.x, el.y, el.w, el.h)
        ctx.restore()
    }
}

function drawTextElement(ctx: CanvasRenderingContext2D, el: DesignElement) {
    const size = el.fontSize ?? 48
    const lineHeight = size * (el.lineHeight ?? 1.2)
    ctx.font = fontString(el)
    ctx.fillStyle = el.color || "#ffffff"
    ctx.textBaseline = "top"
    if (el.letterSpacing) {
        try {
            ;(ctx as any).letterSpacing = `${el.letterSpacing}px`
        } catch {
            /* older Chromium: letter spacing unsupported */
        }
    }

    const lines = wrapText(ctx, el.text || "", el.w)

    if (el.shadow) {
        ctx.shadowColor = "rgba(0,0,0,0.55)"
        ctx.shadowBlur = Math.max(4, size * 0.18)
        ctx.shadowOffsetY = Math.max(2, size * 0.06)
    }

    lines.forEach((line, i) => {
        const y = i * lineHeight
        let x = 0
        const metrics = ctx.measureText(line)
        if (el.align === "center") x = (el.w - metrics.width) / 2
        else if (el.align === "right") x = el.w - metrics.width
        ctx.fillText(line, el.x + x, el.y + y)
        if (el.underline && line) {
            ctx.fillRect(el.x + x, el.y + y + size * 1.02, metrics.width, Math.max(1, size * 0.05))
        }
    })

    ctx.shadowBlur = 0
    ctx.shadowOffsetY = 0
    ctx.shadowColor = "transparent"
    try {
        ;(ctx as any).letterSpacing = "0px"
    } catch {
        /* ignore */
    }
}

function drawShapeElement(ctx: CanvasRenderingContext2D, el: DesignElement) {
    if (el.type === "rect") {
        roundedRect(ctx, el.x, el.y, el.w, el.h, el.radius || 0)
        if (el.fill && el.fill !== "transparent") {
            ctx.fillStyle = el.fill
            ctx.fill()
        }
        if (el.stroke && el.strokeWidth) {
            ctx.strokeStyle = el.stroke
            ctx.lineWidth = el.strokeWidth
            ctx.stroke()
        }
    } else if (el.type === "ellipse") {
        ctx.beginPath()
        ctx.ellipse(el.x + el.w / 2, el.y + el.h / 2, Math.abs(el.w / 2), Math.abs(el.h / 2), 0, 0, Math.PI * 2)
        if (el.fill && el.fill !== "transparent") {
            ctx.fillStyle = el.fill
            ctx.fill()
        }
        if (el.stroke && el.strokeWidth) {
            ctx.strokeStyle = el.stroke
            ctx.lineWidth = el.strokeWidth
            ctx.stroke()
        }
    } else if (el.type === "triangle" || el.type === "star") {
        ctx.beginPath()
        if (el.type === "triangle") {
            ctx.moveTo(el.x + el.w / 2, el.y)
            ctx.lineTo(el.x, el.y + el.h)
            ctx.lineTo(el.x + el.w, el.y + el.h)
            ctx.closePath()
        } else {
            const cx = el.x + el.w / 2
            const cy = el.y + el.h / 2
            const rx = el.w / 2
            const ry = el.h / 2
            for (let i = 0; i < 10; i++) {
                const r = i % 2 === 0 ? 1 : 0.46
                const a = -Math.PI / 2 + (i * Math.PI) / 5
                const px = cx + Math.cos(a) * rx * r
                const py = cy + Math.sin(a) * ry * r
                if (i === 0) ctx.moveTo(px, py)
                else ctx.lineTo(px, py)
            }
            ctx.closePath()
        }
        if (el.fill && el.fill !== "transparent") {
            ctx.fillStyle = el.fill
            ctx.fill()
        }
        if (el.stroke && el.strokeWidth) {
            ctx.strokeStyle = el.stroke
            ctx.lineWidth = el.strokeWidth
            ctx.stroke()
        }
    } else if (el.type === "line") {
        ctx.beginPath()
        ctx.moveTo(el.x, el.y + el.h / 2)
        ctx.lineTo(el.x + el.w, el.y + el.h / 2)
        ctx.strokeStyle = el.stroke || el.color || "#ffffff"
        ctx.lineWidth = el.strokeWidth ?? 4
        ctx.lineCap = "round"
        ctx.stroke()
    } else if (el.type === "path" && el.points?.length) {
        ctx.beginPath()
        for (let i = 0; i < el.points.length; i += 2) {
            const px = el.x + el.points[i] * el.w
            const py = el.y + el.points[i + 1] * el.h
            if (i === 0) ctx.moveTo(px, py)
            else ctx.lineTo(px, py)
        }
        ctx.strokeStyle = el.stroke || el.color || "#ffffff"
        ctx.lineWidth = el.strokeWidth ?? 4
        ctx.lineCap = "round"
        ctx.lineJoin = "round"
        if (el.fill && el.fill !== "transparent" && el.points.length >= 6) {
            ctx.closePath()
            ctx.fillStyle = el.fill
            ctx.fill()
        }
        ctx.stroke()
    }
}

/** Draw the full design onto a context sized width×height (pre-scaled). */
export async function drawDesign(ctx: CanvasRenderingContext2D, doc: DesignDoc, options: RenderOptions = {}): Promise<void> {
    const scale = options.scale ?? 1
    ctx.save()
    ctx.scale(scale, scale)

    if (options.background !== false) drawBackground(ctx, doc.background, doc.width, doc.height)

    for (const el of doc.elements) {
        if (el.hidden || el.opacity <= 0) continue
        ctx.save()
        ctx.globalAlpha = Math.min(1, Math.max(0, el.opacity))
        if (el.rotation) {
            const cx = el.x + el.w / 2
            const cy = el.y + el.h / 2
            ctx.translate(cx, cy)
            ctx.rotate((el.rotation * Math.PI) / 180)
            ctx.translate(-cx, -cy)
        }

        if (el.type === "text") drawTextElement(ctx, el)
        else if (el.type === "image") await drawImageElement(ctx, el)
        else drawShapeElement(ctx, el)

        ctx.restore()
    }

    ctx.restore()
}

/** Render a design to a dataURL. */
/** Render a design to a dataURL. `backdrop` paints the editor's soft blur behind transparent designs (thumbnails only — never real exports). */
export async function designToDataURL(doc: DesignDoc, options: RenderOptions & { format?: "image/png" | "image/jpeg"; quality?: number; backdrop?: boolean } = {}): Promise<string> {
    const scale = options.scale ?? 1
    const canvas = document.createElement("canvas")
    canvas.width = Math.max(1, Math.round(doc.width * scale))
    canvas.height = Math.max(1, Math.round(doc.height * scale))
    const ctx = canvas.getContext("2d")
    if (!ctx) throw new Error("Canvas is not supported")
    // JPEG has no alpha: paint white first so transparent backgrounds don't turn black.
    if (options.format === "image/jpeg") {
        ctx.fillStyle = "#ffffff"
        ctx.fillRect(0, 0, canvas.width, canvas.height)
    } else if (options.backdrop && !doc.background.color && !doc.background.gradient && !doc.background.image) {
        const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height)
        grad.addColorStop(0, "#232833")
        grad.addColorStop(1, "#14161d")
        ctx.fillStyle = grad
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        const blob = (fx: number, fy: number, fr: number, color: string) => {
            const cx = canvas.width * fx
            const cy = canvas.height * fy
            const r = Math.max(canvas.width, canvas.height) * fr
            const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
            rg.addColorStop(0, color)
            rg.addColorStop(1, "rgba(0,0,0,0)")
            ctx.fillStyle = rg
            ctx.fillRect(0, 0, canvas.width, canvas.height)
        }
        blob(0.25, 0.3, 0.5, "rgba(94,106,138,0.55)")
        blob(0.78, 0.68, 0.55, "rgba(78,62,110,0.5)")
        blob(0.6, 0.15, 0.4, "rgba(45,85,110,0.4)")
    }
    await drawDesign(ctx, doc, options)
    return canvas.toDataURL(options.format || "image/png", options.quality ?? 0.92)
}

/** Small PNG dataURL thumbnail for galleries. */
export async function designThumb(doc: DesignDoc, maxDim = 480): Promise<string> {
    const scale = Math.min(maxDim / doc.width, maxDim / doc.height, 1)
    return designToDataURL(doc, { scale: Math.max(0.05, scale), format: "image/png", backdrop: true })
}
