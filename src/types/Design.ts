// Beacon Worship — Design (in-app Canva-like editor) shared document schema.
// Used by the frontend editor/renderer and the electron persistence handlers.

export type DesignElementType = "text" | "rect" | "ellipse" | "triangle" | "star" | "line" | "image" | "path"

export interface DesignGradientStop {
    color: string
    pos: number
}

export interface DesignGradient {
    angle: number
    stops: DesignGradientStop[]
}

export interface DesignBackground {
    color?: string
    gradient?: DesignGradient
    image?: string
    imageFit?: "cover" | "contain"
}

export interface DesignElement {
    id: string
    type: DesignElementType
    name?: string
    /** Document-space box (unscaled design coordinates). */
    x: number
    y: number
    w: number
    h: number
    /** Degrees, clockwise, around the element center. */
    rotation: number
    /** 0..1 */
    opacity: number
    locked?: boolean
    hidden?: boolean
    groupId?: string

    // text
    text?: string
    fontFamily?: string
    fontSize?: number
    fontWeight?: number
    italic?: boolean
    underline?: boolean
    color?: string
    align?: "left" | "center" | "right"
    /** Multiplier of fontSize. */
    lineHeight?: number
    /** Pixels. */
    letterSpacing?: number
    shadow?: boolean

    // shapes (rect/ellipse/line/path)
    fill?: string
    stroke?: string
    strokeWidth?: number
    /** Rect corner radius. */
    radius?: number

    // image
    src?: string
    fit?: "cover" | "contain"

    // freehand path: flat [x1,y1,x2,y2,…] as fractions (0..1) of the element box
    points?: number[]
}

export interface DesignDoc {
    id: string
    name: string
    width: number
    height: number
    background: DesignBackground
    elements: DesignElement[]
    createdAt: number
    updatedAt: number
    /** PNG dataURL thumbnail for galleries. */
    thumb?: string
}

export const DESIGN_DEFAULT_FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif'
export const DESIGN_SERIF_FONT = 'Georgia, "Times New Roman", serif'
export const DESIGN_CONDENSED_FONT = '"Arial Narrow", "Helvetica Neue", Arial, sans-serif'
export const DESIGN_MONO_FONT = '"SF Mono", "Cascadia Mono", Consolas, monospace'

export const DESIGN_CANVAS_SIZES = [
    { id: "presentation", name: "Presentation 16:9", width: 1920, height: 1080 },
    { id: "square", name: "Square post", width: 1080, height: 1080 },
    { id: "portrait", name: "Portrait post", width: 1080, height: 1350 },
    { id: "story", name: "Story", width: 1080, height: 1920 },
    { id: "lowerthird", name: "Lower third", width: 1920, height: 360 }
] as const
