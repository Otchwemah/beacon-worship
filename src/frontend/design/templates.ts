// Beacon Worship — built-in premium Design template pack.
// Every template is a pure factory: each call returns a fresh document with unique ids,
// ready to open in the editor. Templates are self-contained (no external assets).

import { uid } from "uid"
import { DESIGN_DEFAULT_FONT, DESIGN_MONO_FONT, DESIGN_SERIF_FONT, type DesignBackground, type DesignDoc, type DesignElement } from "../../types/Design"

export type DesignTemplateCategory = "church" | "lowerThird" | "social" | "graphic"

export interface DesignTemplate {
    id: string
    name: string
    category: DesignTemplateCategory
    make: () => DesignDoc
}

// ---------- element factories ----------

function el<T extends DesignElement>(partial: T): T {
    return { id: uid(), rotation: 0, opacity: 1, ...partial } as T
}

interface TextOpts {
    x: number
    y: number
    w: number
    h?: number
    text: string
    size?: number
    weight?: number
    color?: string
    font?: string
    align?: "left" | "center" | "right"
    italic?: boolean
    lineHeight?: number
    letterSpacing?: number
    shadow?: boolean
    opacity?: number
    rotation?: number
    name?: string
}

function txt(o: TextOpts): DesignElement {
    return el({
        id: uid(),
        type: "text",
        name: o.name || "Text",
        x: o.x,
        y: o.y,
        w: o.w,
        h: o.h ?? o.size ?? 48,
        rotation: o.rotation ?? 0,
        opacity: o.opacity ?? 1,
        text: o.text,
        fontFamily: o.font || DESIGN_DEFAULT_FONT,
        fontSize: o.size ?? 48,
        fontWeight: o.weight ?? 400,
        color: o.color || "#ffffff",
        align: o.align || "left",
        italic: o.italic || false,
        lineHeight: o.lineHeight ?? 1.15,
        letterSpacing: o.letterSpacing ?? 0,
        shadow: o.shadow || false
    })
}

interface RectOpts {
    x: number
    y: number
    w: number
    h: number
    fill?: string
    stroke?: string
    strokeWidth?: number
    radius?: number
    rotation?: number
    opacity?: number
    name?: string
}

function rect(o: RectOpts): DesignElement {
    return el({
        id: uid(),
        type: "rect",
        name: o.name || "Rectangle",
        x: o.x,
        y: o.y,
        w: o.w,
        h: o.h,
        rotation: o.rotation ?? 0,
        opacity: o.opacity ?? 1,
        fill: o.fill || "transparent",
        stroke: o.stroke,
        strokeWidth: o.strokeWidth,
        radius: o.radius ?? 0
    })
}

function img(o: { x: number; y: number; w: number; h: number; name?: string; fit?: "cover" | "contain"; rotation?: number; opacity?: number }): DesignElement {
    return el({
        id: uid(),
        type: "image",
        name: o.name || "Photo",
        x: o.x,
        y: o.y,
        w: o.w,
        h: o.h,
        rotation: o.rotation ?? 0,
        opacity: o.opacity ?? 1,
        src: "",
        fit: o.fit || "cover"
    })
}

function ellipse(o: { x: number; y: number; w: number; h: number; fill?: string; stroke?: string; strokeWidth?: number; opacity?: number; rotation?: number; name?: string }): DesignElement {
    return el({
        id: uid(),
        type: "ellipse",
        name: o.name || "Circle",
        x: o.x,
        y: o.y,
        w: o.w,
        h: o.h,
        rotation: o.rotation ?? 0,
        opacity: o.opacity ?? 1,
        fill: o.fill || "transparent",
        stroke: o.stroke,
        strokeWidth: o.strokeWidth
    })
}

function line(o: { x: number; y: number; w: number; stroke?: string; strokeWidth?: number; opacity?: number; rotation?: number; name?: string }): DesignElement {
    return el({
        id: uid(),
        type: "line",
        name: o.name || "Line",
        x: o.x,
        y: o.y,
        w: o.w,
        h: 0,
        rotation: o.rotation ?? 0,
        opacity: o.opacity ?? 1,
        stroke: o.stroke || "#ffffff",
        strokeWidth: o.strokeWidth ?? 4
    })
}

function doc(name: string, width: number, height: number, background: DesignBackground, elements: DesignElement[]): DesignDoc {
    const now = Date.now()
    return { id: `template-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, name, width, height, background, elements, createdAt: now, updatedAt: now }
}

// ---------- palette ----------

const NAVY = "#0B1F3A"
const NAVY_2 = "#16345C"
const GOLD = "#E8C87A"
const GOLD_BRIGHT = "#F2C94C"
const CREAM = "#F7F1E3"
const INK = "#131313"
const CORAL = "#FF6B5C"
const VIOLET = "#7C3AED"
const TEAL = "#10B3A3"

// ================= CHURCH =================

function sermonSeries(): DesignDoc {
    return doc(
        "Sermon Series",
        1920,
        1080,
        {
            gradient: {
                angle: 135,
                stops: [
                    { color: NAVY, pos: 0 },
                    { color: NAVY_2, pos: 1 }
                ]
            }
        },
        [
            ellipse({ x: 1480, y: 620, w: 520, h: 520, stroke: GOLD, strokeWidth: 3, opacity: 0.35, name: "Ring" }),
            ellipse({ x: 1660, y: 120, w: 180, h: 180, fill: GOLD_BRIGHT, opacity: 0.9, name: "Dot" }),
            rect({ x: 120, y: 170, w: 8, h: 740, fill: GOLD, name: "Accent bar" }),
            txt({ x: 170, y: 180, w: 900, h: 40, text: "SERMON SERIES", size: 30, weight: 600, color: GOLD, letterSpacing: 8, name: "Eyebrow" }),
            txt({ x: 165, y: 270, w: 1250, h: 340, text: "Above All", size: 150, weight: 700, font: DESIGN_SERIF_FONT, name: "Title" }),
            txt({ x: 170, y: 640, w: 1000, h: 60, text: "A study through the book of Colossians", size: 40, color: "#B8C7DB", name: "Subtitle" }),
            txt({ x: 170, y: 800, w: 900, h: 50, text: "Pastor David Osei  ·  Sundays in October", size: 32, color: GOLD, name: "Speaker" })
        ]
    )
}

function sermonMinimal(): DesignDoc {
    return doc("Sermon Minimal", 1920, 1080, { color: "#F7F7F5" }, [
        rect({ x: 160, y: 150, w: 1600, h: 3, fill: INK, name: "Rule" }),
        txt({ x: 160, y: 190, w: 900, h: 40, text: "SUNDAY MESSAGE", size: 30, weight: 600, color: INK, letterSpacing: 10, name: "Eyebrow" }),
        txt({ x: 150, y: 330, w: 1620, h: 300, text: "SURRENDER", size: 170, weight: 800, color: INK, letterSpacing: 4, name: "Title" }),
        rect({ x: 160, y: 700, w: 72, h: 16, fill: CORAL, name: "Accent" }),
        txt({ x: 160, y: 780, w: 1100, h: 50, text: "Mark14:32-42  ·  Pastor Grace Mensah", size: 34, color: "#6B6B6B", name: "Reference" }),
        txt({ x: 160, y: 920, w: 700, h: 40, text: "BEACON COMMUNITY CHURCH", size: 24, color: "#9A9A9A", letterSpacing: 6, name: "Church" })
    ])
}

function eventAnnouncement(): DesignDoc {
    return doc(
        "Event Announcement",
        1920,
        1080,
        {
            gradient: {
                angle: 110,
                stops: [
                    { color: "#4A1D96", pos: 0 },
                    { color: VIOLET, pos: 1 }
                ]
            }
        },
        [
            ellipse({ x: 1420, y: -180, w: 800, h: 800, fill: "#FFFFFF", opacity: 0.07, name: "Glow" }),
            ellipse({ x: -160, y: 760, w: 560, h: 560, fill: "#FFFFFF", opacity: 0.06, name: "Glow2" }),
            rect({ x: 120, y: 150, w: 300, h: 96, fill: "#FFFFFF", radius: 48, name: "Pill" }),
            txt({ x: 120, y: 172, w: 300, h: 56, text: "EVENT", size: 40, weight: 700, color: "#4A1D96", align: "center", name: "Pill label" }),
            txt({ x: 120, y: 330, w: 1300, h: 240, text: "Night of Worship", size: 110, weight: 700, name: "Title" }),
            txt({ x: 120, y: 610, w: 1200, h: 70, text: "FRIDAY · DEC 24 · 7:00 PM", size: 48, weight: 600, color: "#E9D5FF", letterSpacing: 4, name: "Date" }),
            txt({ x: 120, y: 720, w: 1200, h: 60, text: "Main Sanctuary · 123 King Street", size: 38, color: "#C4B5FD", name: "Place" }),
            rect({ x: 120, y: 860, w: 420, h: 100, fill: GOLD_BRIGHT, radius: 50, name: "CTA" }),
            txt({ x: 120, y: 886, w: 420, h: 60, text: "Bring a friend", size: 38, weight: 700, color: "#3B1478", align: "center", name: "CTA label" })
        ]
    )
}

function weeklyAnnouncements(): DesignDoc {
    const rows = [
        { dot: 400, text: "Kids camp registration is open — spots fill fast" },
        { dot: 560, text: "Wednesday prayer meeting ·7:00 PM in the chapel" },
        { dot: 720, text: "Community outreach Saturday — meet at9:00 AM" }
    ]
    const elements: DesignElement[] = [txt({ x: 140, y: 130, w: 1000, h: 100, text: "THIS WEEK", size: 76, weight: 800, letterSpacing: 6, name: "Title" }), line({ x: 145, y: 265, w: 320, stroke: GOLD_BRIGHT, strokeWidth: 6, name: "Accent line" }), txt({ x: 140, y: 890, w: 1200, h: 50, text: "BEACON COMMUNITY CHURCH", size: 28, color: "#9FE7E5", letterSpacing: 6, name: "Church" })]
    rows.forEach((r) => {
        elements.push(ellipse({ x: 150, y: r.dot + 14, w: 26, h: 26, fill: GOLD_BRIGHT, name: "Bullet" }))
        elements.push(txt({ x: 220, y: r.dot, w: 1450, h: 70, text: r.text, size: 42, color: "#EAF7F6", name: "Row" }))
    })
    return doc(
        "Weekly Announcements",
        1920,
        1080,
        {
            gradient: {
                angle: 160,
                stops: [
                    { color: "#06302F", pos: 0 },
                    { color: "#0E7C7B", pos: 1 }
                ]
            }
        },
        elements
    )
}

function scriptureQuote(): DesignDoc {
    return doc(
        "Scripture Quote",
        1920,
        1080,
        {
            gradient: {
                angle: 90,
                stops: [
                    { color: "#0A1931", pos: 0 },
                    { color: "#1E3A6E", pos: 1 }
                ]
            }
        },
        [
            txt({ x: 140, y: 80, w: 400, h: 260, text: "“", size: 320, weight: 700, color: GOLD, opacity: 0.9, font: DESIGN_SERIF_FONT, name: "Quote mark" }),
            txt({ x: 240, y: 340, w: 1440, h: 400, text: "For God so loved the world, that he gave his only Son, that whoever believes in him should not perish but have eternal life.", size: 66, font: DESIGN_SERIF_FONT, italic: true, align: "center", lineHeight: 1.35, shadow: true, name: "Verse" }),
            txt({ x: 240, y: 830, w: 1440, h: 60, text: "JOHN 3:16", size: 36, weight: 600, color: GOLD, align: "center", letterSpacing: 10, name: "Reference" })
        ]
    )
}

function scriptureCard(): DesignDoc {
    return doc("Scripture Card", 1920, 1080, { color: CREAM }, [
        rect({ x: 60, y: 60, w: 1800, h: 960, fill: "transparent", stroke: "#2B2B33", strokeWidth: 4, name: "Border" }),
        rect({ x: 84, y: 84, w: 1752, h: 912, fill: "transparent", stroke: "#2B2B33", strokeWidth: 1, opacity: 0.6, name: "Inner border" }),
        txt({ x: 260, y: 300, w: 1400, h: 340, text: "Your word is a lamp to my feet and a light to my path.", size: 72, font: DESIGN_SERIF_FONT, italic: true, color: "#2B2B33", align: "center", lineHeight: 1.4, name: "Verse" }),
        line({ x: 810, y: 700, w: 300, stroke: "#A08B5B", strokeWidth: 3, name: "Divider" }),
        txt({ x: 260, y: 740, w: 1400, h: 50, text: "PSALM 119:105", size: 32, color: "#8A7B5F", align: "center", letterSpacing: 8, name: "Reference" })
    ])
}

function welcomeSlide(): DesignDoc {
    return doc(
        "Welcome",
        1920,
        1080,
        {
            gradient: {
                angle: 120,
                stops: [
                    { color: "#F97316", pos: 0 },
                    { color: "#DB2777", pos: 1 }
                ]
            }
        },
        [
            ellipse({ x: 1380, y: -220, w: 780, h: 780, fill: "#FFFFFF", opacity: 0.1, name: "Glow" }),
            ellipse({ x: -180, y: 720, w: 620, h: 620, fill: "#FFFFFF", opacity: 0.08, name: "Glow2" }),
            txt({ x: 160, y: 300, w: 1600, h: 220, text: "WELCOME", size: 170, weight: 800, letterSpacing: 18, align: "center", shadow: true, name: "Title" }),
            txt({ x: 160, y: 560, w: 1600, h: 80, text: "We're so glad you're here", size: 52, align: "center", opacity: 0.95, name: "Subtitle" }),
            txt({ x: 160, y: 860, w: 1600, h: 50, text: "BEACON COMMUNITY CHURCH", size: 30, align: "center", letterSpacing: 10, opacity: 0.9, name: "Church" })
        ]
    )
}

function countdownSlide(): DesignDoc {
    return doc(
        "Countdown",
        1920,
        1080,
        {
            gradient: {
                angle: 0,
                stops: [
                    { color: "#17171F", pos: 0 },
                    { color: "#0B0B0F", pos: 1 }
                ]
            }
        },
        [
            txt({ x: 160, y: 260, w: 1600, h: 60, text: "SERVICE STARTS IN", size: 36, weight: 600, color: GOLD_BRIGHT, align: "center", letterSpacing: 14, name: "Label" }),
            line({ x: 380, y: 300, w: 260, stroke: GOLD_BRIGHT, strokeWidth: 3, opacity: 0.7, name: "Line L" }),
            line({ x: 1280, y: 300, w: 260, stroke: GOLD_BRIGHT, strokeWidth: 3, opacity: 0.7, name: "Line R" }),
            txt({ x: 160, y: 380, w: 1600, h: 300, text: "05:00", size: 210, weight: 700, font: DESIGN_MONO_FONT, align: "center", shadow: true, name: "Time" }),
            txt({ x: 160, y: 780, w: 1600, h: 60, text: "Grab a coffee & say hello", size: 40, color: "#9CA3AF", align: "center", name: "Hint" })
        ]
    )
}

function givingSlide(): DesignDoc {
    const chips = [
        { x: 240, label: "Online" },
        { x: 760, label: "In person" },
        { x: 1280, label: "Text to give" }
    ]
    const elements: DesignElement[] = [
        ellipse({ x: 1500, y: -200, w: 700, h: 700, fill: "#FFFFFF", opacity: 0.07, name: "Glow" }),
        txt({ x: 160, y: 160, w: 1400, h: 50, text: "GENEROUSLY SUPPORT THE MISSION", size: 30, weight: 600, color: "#A7F3D0", letterSpacing: 8, name: "Eyebrow" }),
        txt({ x: 155, y: 250, w: 1400, h: 160, text: "Ways to Give", size: 104, weight: 700, name: "Title" }),
        txt({ x: 160, y: 850, w: 1600, h: 60, text: "“Each of you should give what you have decided in your heart.” —2 Corinthians9:7", size: 30, color: "#D1FAE5", align: "center", name: "Verse" })
    ]
    chips.forEach((c) => {
        elements.push(rect({ x: c.x, y: 500, w: 400, h: 130, fill: "#FFFFFF", opacity: 0.16, radius: 65, name: "Chip" }))
        elements.push(txt({ x: c.x, y: 538, w: 400, h: 60, text: c.label, size: 44, weight: 600, align: "center", name: "Chip label" }))
    })
    return doc(
        "Giving",
        1920,
        1080,
        {
            gradient: {
                angle: 135,
                stops: [
                    { color: "#065F46", pos: 0 },
                    { color: "#10B981", pos: 1 }
                ]
            }
        },
        elements
    )
}

function baptismSlide(): DesignDoc {
    return doc(
        "Baptism",
        1920,
        1080,
        {
            gradient: {
                angle: 160,
                stops: [
                    { color: "#0891B2", pos: 0 },
                    { color: "#67E8F9", pos: 1 }
                ]
            }
        },
        [
            ellipse({ x: -300, y: 760, w: 1500, h: 500, fill: "#FFFFFF", opacity: 0.16, name: "Wave 1" }),
            ellipse({ x: 820, y: 840, w: 1500, h: 420, fill: "#FFFFFF", opacity: 0.12, name: "Wave 2" }),
            txt({ x: 160, y: 240, w: 1600, h: 160, text: "WATER BAPTISM", size: 118, weight: 800, align: "center", letterSpacing: 6, shadow: true, name: "Title" }),
            txt({ x: 160, y: 450, w: 1600, h: 80, text: "Sunday, June8 ·11:00 AM", size: 54, weight: 600, align: "center", name: "Date" }),
            txt({ x: 160, y: 590, w: 1600, h: 60, text: "Sign up at the welcome desk or online", size: 38, align: "center", opacity: 0.95, name: "Hint" })
        ]
    )
}

// ================= LOWER THIRDS =================

function lowerThirdGold(): DesignDoc {
    return doc("Lower Third Gold", 1920, 360, {}, [rect({ x: 0, y: 0, w: 1920, h: 360, fill: "#0B1F3A", opacity: 0.94, name: "Scrim" }), rect({ x: 80, y: 62, w: 10, h: 236, fill: GOLD_BRIGHT, name: "Accent" }), txt({ x: 124, y: 84, w: 1500, h: 90, text: "DR. SARAH MITCHELL", size: 64, weight: 700, letterSpacing: 2, name: "Name" }), txt({ x: 126, y: 196, w: 1400, h: 60, text: "Lead Pastor", size: 40, color: GOLD, name: "Role" })])
}

function lowerThirdBlue(): DesignDoc {
    return doc("Lower Third Blue", 1920, 360, {}, [rect({ x: 0, y: 0, w: 1920, h: 360, fill: "#1D4ED8", opacity: 0.95, name: "Bar" }), rect({ x: 0, y: 0, w: 1920, h: 6, fill: "#FFFFFF", opacity: 0.85, name: "Top line" }), txt({ x: 110, y: 74, w: 1560, h: 96, text: "JAMES OKAFOR", size: 68, weight: 800, name: "Name" }), txt({ x: 112, y: 196, w: 1500, h: 60, text: "Worship Leader · Beacon Community", size: 40, color: "#DBEAFE", name: "Role" })])
}

function lowerThirdMinimal(): DesignDoc {
    return doc("Lower Third Minimal", 1920, 320, {}, [rect({ x: 0, y: 0, w: 1920, h: 320, fill: "#FFFFFF", opacity: 0.95, name: "Bar" }), rect({ x: 0, y: 0, w: 14, h: 320, fill: CORAL, name: "Accent" }), txt({ x: 90, y: 66, w: 1500, h: 90, text: "Rev. Emily Carter", size: 66, weight: 700, color: INK, font: DESIGN_SERIF_FONT, name: "Name" }), txt({ x: 92, y: 186, w: 1400, h: 56, text: "Guest Speaker", size: 38, color: "#4B5563", name: "Role" })])
}

// ================= SOCIAL =================

function socialSquareQuote(): DesignDoc {
    return doc(
        "Social Quote",
        1080,
        1080,
        {
            gradient: {
                angle: 140,
                stops: [
                    { color: CORAL, pos: 0 },
                    { color: "#FF9A5C", pos: 1 }
                ]
            }
        },
        [
            txt({ x: 90, y: 140, w: 400, h: 220, text: "“", size: 300, weight: 700, color: "#FFFFFF", opacity: 0.9, font: DESIGN_SERIF_FONT, name: "Quote mark" }),
            txt({ x: 110, y: 380, w: 860, h: 380, text: "The Lord is my shepherd; I shall not want.", size: 78, weight: 600, font: DESIGN_SERIF_FONT, lineHeight: 1.3, shadow: true, name: "Quote" }),
            txt({ x: 110, y: 800, w: 860, h: 56, text: "PSALM 23:1", size: 34, weight: 700, letterSpacing: 8, name: "Reference" }),
            txt({ x: 110, y: 950, w: 860, h: 44, text: "@beaconcommunity", size: 30, opacity: 0.85, name: "Handle" })
        ]
    )
}

function socialPortrait(): DesignDoc {
    return doc("Social Portrait", 1080, 1350, { color: CREAM }, [
        rect({ x: 0, y: 0, w: 1080, h: 460, fill: NAVY, name: "Header" }),
        txt({ x: 80, y: 130, w: 920, h: 70, text: "DECEMBER24", size: 44, weight: 700, color: GOLD_BRIGHT, letterSpacing: 8, name: "Date" }),
        txt({ x: 80, y: 230, w: 920, h: 140, text: "CHRISTMAS EVE", size: 84, weight: 800, color: "#FFFFFF", name: "Title" }),
        txt({ x: 80, y: 570, w: 920, h: 260, text: "Join us for an evening of carols, candlelight and communion.", size: 52, weight: 600, color: INK, lineHeight: 1.3, name: "Body" }),
        txt({ x: 80, y: 900, w: 920, h: 60, text: "5:00 PM &7:30 PM · Main Auditorium", size: 40, color: "#55555F", name: "Times" }),
        rect({ x: 0, y: 1170, w: 1080, h: 180, fill: NAVY, name: "Footer" }),
        txt({ x: 80, y: 1232, w: 920, h: 56, text: "beaconcommunity.church", size: 38, color: "#E5E7EB", align: "center", name: "URL" })
    ])
}

function socialStory(): DesignDoc {
    return doc(
        "Social Story",
        1080,
        1920,
        {
            gradient: {
                angle: 180,
                stops: [
                    { color: VIOLET, pos: 0 },
                    { color: "#DB2777", pos: 1 }
                ]
            }
        },
        [
            ellipse({ x: 680, y: 140, w: 560, h: 560, fill: "#FFFFFF", opacity: 0.1, name: "Glow" }),
            ellipse({ x: -160, y: 1420, w: 640, h: 640, fill: "#FFFFFF", opacity: 0.08, name: "Glow2" }),
            txt({ x: 90, y: 560, w: 900, h: 60, text: "THIS FRIDAY", size: 44, weight: 700, align: "center", letterSpacing: 14, name: "Eyebrow" }),
            txt({ x: 70, y: 700, w: 940, h: 380, text: "YOUTH NIGHT", size: 148, weight: 800, align: "center", lineHeight: 1.05, shadow: true, name: "Title" }),
            txt({ x: 90, y: 1120, w: 900, h: 70, text: "7 PM · The Loft", size: 56, weight: 600, align: "center", name: "Detail" }),
            rect({ x: 290, y: 1330, w: 500, h: 120, fill: "#FFFFFF", radius: 60, name: "Pill" }),
            txt({ x: 290, y: 1364, w: 500, h: 64, text: "TAP THE LINK", size: 40, weight: 800, color: VIOLET, align: "center", letterSpacing: 3, name: "Pill label" })
        ]
    )
}

function socialFollow(): DesignDoc {
    const chips = [
        { x: 180, label: "INSTAGRAM" },
        { x: 450, label: "FACEBOOK" },
        { x: 720, label: "YOUTUBE" }
    ]
    const elements: DesignElement[] = [
        rect({ x: 90, y: 90, w: 900, h: 900, fill: "transparent", stroke: "#2A2A31", strokeWidth: 3, radius: 40, name: "Frame" }),
        txt({ x: 140, y: 300, w: 800, h: 70, text: "FOLLOW US", size: 46, weight: 700, color: GOLD_BRIGHT, align: "center", letterSpacing: 16, name: "Eyebrow" }),
        txt({ x: 120, y: 420, w: 840, h: 120, text: "@beaconcommunity", size: 72, weight: 800, align: "center", name: "Handle" }),
        rect({ x: 440, y: 620, w: 200, h: 8, fill: GOLD_BRIGHT, radius: 4, name: "Divider" })
    ]
    chips.forEach((c) => {
        elements.push(rect({ x: c.x, y: 740, w: 240, h: 90, fill: "transparent", stroke: "#55555F", strokeWidth: 3, radius: 45, name: "Chip" }))
        elements.push(txt({ x: c.x, y: 770, w: 240, h: 44, text: c.label, size: 26, weight: 600, align: "center", letterSpacing: 2, name: "Chip label" }))
    })
    return doc("Follow Us", 1080, 1080, { color: INK }, elements)
}

// ================= GRAPHICS =================

function abstractShapes(): DesignDoc {
    return doc(
        "Abstract Shapes",
        1920,
        1080,
        {
            gradient: {
                angle: 120,
                stops: [
                    { color: NAVY, pos: 0 },
                    { color: "#2E1065", pos: 1 }
                ]
            }
        },
        [
            ellipse({ x: -160, y: -200, w: 760, h: 760, fill: "#FFFFFF", opacity: 0.08, name: "Blob" }),
            ellipse({ x: 1320, y: 130, w: 440, h: 440, fill: CORAL, opacity: 0.92, name: "Coral circle" }),
            ellipse({ x: 1620, y: 520, w: 240, h: 240, fill: GOLD_BRIGHT, opacity: 0.95, name: "Gold circle" }),
            rect({ x: 220, y: 620, w: 760, h: 170, fill: TEAL, opacity: 0.9, rotation: -16, radius: 85, name: "Teal bar" }),
            ellipse({ x: 980, y: 760, w: 140, h: 140, fill: "#FFFFFF", opacity: 0.85, name: "White dot" })
        ]
    )
}

function mediaBreak(): DesignDoc {
    return doc("Media Break", 1920, 1080, { color: "#0A0A0C" }, [
        rect({ x: 1180, y: -220, w: 340, h: 1600, fill: GOLD_BRIGHT, opacity: 0.9, rotation: 24, name: "Diagonal" }),
        rect({ x: 1560, y: -220, w: 90, h: 1600, fill: CORAL, opacity: 0.9, rotation: 24, name: "Diagonal2" }),
        txt({ x: 140, y: 400, w: 1100, h: 200, text: "MEDIA BREAK", size: 130, weight: 800, letterSpacing: 8, shadow: true, name: "Title" }),
        txt({ x: 146, y: 640, w: 900, h: 70, text: "We'll be right back", size: 52, color: "#9CA3AF", name: "Subtitle" })
    ])
}

function gradientMesh(): DesignDoc {
    return doc(
        "Gradient Mesh",
        1920,
        1080,
        {
            gradient: {
                angle: 120,
                stops: [
                    { color: "#312E81", pos: 0 },
                    { color: "#0F172A", pos: 1 }
                ]
            }
        },
        [
            ellipse({ x: 180, y: 120, w: 700, h: 700, fill: "#2DD4BF", opacity: 0.32, name: "Mesh teal" }),
            ellipse({ x: 980, y: 340, w: 820, h: 820, fill: "#A855F7", opacity: 0.34, name: "Mesh violet" }),
            ellipse({ x: 640, y: -180, w: 560, h: 560, fill: "#EC4899", opacity: 0.3, name: "Mesh pink" }),
            rect({ x: 560, y: 420, w: 800, h: 240, fill: "transparent", stroke: "#FFFFFF", strokeWidth: 4, radius: 20, opacity: 0.9, name: "Frame" }),
            txt({ x: 560, y: 496, w: 800, h: 90, text: "BEACON", size: 76, weight: 300, align: "center", letterSpacing: 30, name: "Word" })
        ]
    )
}

// ================= PHOTO TEMPLATES (replaceable image placeholders) =================
// Every image element renders as a dashed "Double-click to add an image" placeholder
// until the user picks their own photo.

function photoSermon(): DesignDoc {
    return doc("Sermon with Photo", 1920, 1080, { color: "#0B1F3A" }, [
        img({ x: 960, y: 0, w: 960, h: 1080, name: "Sermon photo" }),
        rect({ x: 960, y: 0, w: 12, h: 1080, fill: GOLD_BRIGHT, name: "Divider" }),
        txt({ x: 100, y: 300, w: 760, h: 60, text: "SUNDAY MESSAGE", size: 34, weight: 700, letterSpacing: 8, color: GOLD, name: "Kicker" }),
        txt({ x: 100, y: 380, w: 780, h: 280, text: "The Good Shepherd", size: 96, weight: 800, lineHeight: 1.1, name: "Title" }),
        txt({ x: 100, y: 690, w: 700, h: 70, text: "John 10:11 · Pastor Name", size: 40, color: "#C7D2E5", name: "Subtitle" }),
        rect({ x: 100, y: 800, w: 180, h: 8, fill: GOLD_BRIGHT, name: "Accent" })
    ])
}

function eventPhoto(): DesignDoc {
    return doc("Event Photo", 1920, 1080, { color: "#111111" }, [
        img({ x: 80, y: 80, w: 1760, h: 620, name: "Event photo" }),
        rect({ x: 80, y: 580, w: 1760, h: 120, fill: "rgba(0,0,0,0.55)", name: "Scrim" }),
        txt({ x: 120, y: 600, w: 1600, h: 80, text: "ALL-NIGHT PRAYER", size: 56, weight: 800, letterSpacing: 4, name: "Title" }),
        txt({ x: 80, y: 760, w: 1760, h: 70, text: "Friday · 10 PM · Main Auditorium", size: 44, color: GOLD, weight: 600, name: "Details" }),
        txt({ x: 80, y: 860, w: 1760, h: 60, text: "Come as you are — bring a friend", size: 36, color: "#D1D5DB", name: "Note" })
    ])
}

function youthNight(): DesignDoc {
    return doc(
        "Youth Night",
        1920,
        1080,
        {
            gradient: {
                angle: 135,
                stops: [
                    { color: "#7C2D12", pos: 0 },
                    { color: "#DB2777", pos: 1 }
                ]
            }
        },
        [
            img({ x: 1040, y: 140, w: 740, h: 800, name: "Youth photo", rotation: -4 }),
            txt({ x: 120, y: 300, w: 900, h: 180, text: "YOUTH NIGHT", size: 120, weight: 900, name: "Title" }),
            txt({ x: 124, y: 510, w: 820, h: 80, text: "Friday · 7 PM", size: 56, weight: 700, color: "#FBCFE8", name: "Time" }),
            txt({ x: 124, y: 620, w: 820, h: 120, text: "Games · Worship · Word", size: 40, color: "#FFE4E6", name: "Detail" }),
            rect({ x: 124, y: 780, w: 320, h: 90, fill: "#111111", radius: 45, name: "Badge" }),
            txt({ x: 124, y: 802, w: 320, h: 50, text: "AGES 13–19", size: 30, weight: 700, align: "center", color: "#F9A8D4", name: "Badge text" })
        ]
    )
}

function worshipNight(): DesignDoc {
    return doc("Worship Night", 1920, 1080, { color: "#0A0A0F" }, [
        img({ x: 0, y: 0, w: 1920, h: 1080, name: "Background photo", opacity: 0.45 }),
        rect({ x: 0, y: 0, w: 1920, h: 1080, fill: "rgba(10,10,15,0.55)", name: "Scrim" }),
        txt({ x: 260, y: 380, w: 1400, h: 160, text: "WORSHIP NIGHT", size: 116, weight: 800, align: "center", letterSpacing: 6, name: "Title" }),
        txt({ x: 260, y: 570, w: 1400, h: 70, text: "An evening of praise and prayer", size: 44, align: "center", color: GOLD, name: "Subtitle" }),
        txt({ x: 260, y: 680, w: 1400, h: 60, text: "Sunday · 6 PM", size: 40, align: "center", color: "#D1D5DB", name: "Time" })
    ])
}

function christmasService(): DesignDoc {
    return doc("Christmas Service", 1920, 1080, { color: "#12301F" }, [
        img({ x: 1240, y: 180, w: 520, h: 520, name: "Photo" }),
        txt({ x: 120, y: 330, w: 1040, h: 300, text: "CHRISTMAS\nSERVICE", size: 110, weight: 800, lineHeight: 1.05, name: "Title" }),
        txt({ x: 124, y: 640, w: 960, h: 70, text: "Christmas Eve · 7 PM", size: 48, weight: 600, color: "#F3E9C8", name: "Time" }),
        txt({ x: 124, y: 740, w: 960, h: 60, text: "Carols · Candlelight · Communion", size: 36, color: "#B7C9B8", name: "Detail" }),
        rect({ x: 124, y: 850, w: 240, h: 8, fill: "#C41E3A", name: "Accent" })
    ])
}

function easterSunday(): DesignDoc {
    return doc(
        "Easter Sunday",
        1920,
        1080,
        {
            gradient: {
                angle: 160,
                stops: [
                    { color: "#312E81", pos: 0 },
                    { color: "#7C3AED", pos: 0.6 },
                    { color: "#DBAC64", pos: 1 }
                ]
            }
        },
        [img({ x: 100, y: 220, w: 700, h: 640, name: "Photo" }), txt({ x: 880, y: 360, w: 900, h: 160, text: "HE IS RISEN", size: 112, weight: 900, letterSpacing: 4, name: "Title" }), txt({ x: 884, y: 560, w: 860, h: 70, text: "Easter Sunday · 9 AM & 11 AM", size: 44, weight: 600, name: "Time" }), txt({ x: 884, y: 660, w: 860, h: 60, text: "Join us for a celebration of hope", size: 36, color: "#EDE9FE", name: "Note" })]
    )
}

// ================= LOWER THIRDS (photo / glass / live) =================

function lowerThirdPhoto(): DesignDoc {
    return doc("Lower Third Photo", 1920, 360, {}, [
        rect({ x: 0, y: 0, w: 1920, h: 360, fill: "#000000", opacity: 0.45, name: "Scrim" }),
        img({ x: 40, y: 45, w: 270, h: 270, name: "Speaker photo" }),
        rect({ x: 350, y: 60, w: 1530, h: 240, fill: "#0B1F3A", opacity: 0.92, radius: 18, name: "Card" }),
        rect({ x: 350, y: 60, w: 14, h: 240, fill: GOLD_BRIGHT, radius: 8, name: "Accent" }),
        txt({ x: 410, y: 96, w: 1380, h: 90, text: "PASTOR NAME", size: 62, weight: 800, name: "Name" }),
        txt({ x: 412, y: 206, w: 1380, h: 60, text: "Senior Pastor · Beacon Worship", size: 38, color: GOLD, name: "Role" })
    ])
}

function lowerThirdGlass(): DesignDoc {
    return doc("Lower Third Glass", 1920, 360, {}, [
        rect({ x: 80, y: 70, w: 1760, h: 220, fill: "#1F2937", opacity: 0.78, radius: 26, name: "Glass card" }),
        rect({ x: 120, y: 110, w: 10, h: 140, fill: GOLD, radius: 6, name: "Accent" }),
        txt({ x: 160, y: 100, w: 1340, h: 90, text: "Dr. Sarah Mitchell", size: 58, weight: 700, font: DESIGN_SERIF_FONT, name: "Name" }),
        txt({ x: 162, y: 206, w: 1340, h: 56, text: "Lead Pastor", size: 36, color: "#CBD5E1", name: "Role" }),
        txt({ x: 1540, y: 150, w: 260, h: 60, text: "LIVE", size: 40, weight: 800, align: "center", color: CORAL, letterSpacing: 6, name: "Live" })
    ])
}

function lowerThirdLive(): DesignDoc {
    return doc("Lower Third Live", 1920, 360, {}, [
        rect({ x: 60, y: 80, w: 220, h: 200, fill: "#C41E3A", radius: 16, name: "Live badge" }),
        txt({ x: 60, y: 142, w: 220, h: 80, text: "LIVE", size: 56, weight: 900, align: "center", letterSpacing: 4, name: "Live text" }),
        rect({ x: 310, y: 80, w: 1550, h: 200, fill: "#111111", opacity: 0.92, radius: 16, name: "Bar" }),
        txt({ x: 360, y: 110, w: 1440, h: 84, text: "Sunday Service", size: 56, weight: 700, name: "Title" }),
        txt({ x: 362, y: 204, w: 1440, h: 56, text: "Streaming now · Beacon Worship", size: 34, color: "#FCA5A5", name: "Subtitle" })
    ])
}

// ---------- registry ----------

export const designTemplates: DesignTemplate[] = [
    { id: "sermon-series", name: "Sermon Series", category: "church", make: sermonSeries },
    { id: "sermon-minimal", name: "Sermon Minimal", category: "church", make: sermonMinimal },
    { id: "event-announcement", name: "Event Announcement", category: "church", make: eventAnnouncement },
    { id: "weekly-announcements", name: "Weekly Announcements", category: "church", make: weeklyAnnouncements },
    { id: "scripture-quote", name: "Scripture Quote", category: "church", make: scriptureQuote },
    { id: "scripture-card", name: "Scripture Card", category: "church", make: scriptureCard },
    { id: "welcome", name: "Welcome", category: "church", make: welcomeSlide },
    { id: "countdown", name: "Countdown", category: "church", make: countdownSlide },
    { id: "giving", name: "Giving", category: "church", make: givingSlide },
    { id: "baptism", name: "Baptism", category: "church", make: baptismSlide },
    { id: "lower-third-gold", name: "Lower Third · Gold", category: "lowerThird", make: lowerThirdGold },
    { id: "lower-third-blue", name: "Lower Third · Blue", category: "lowerThird", make: lowerThirdBlue },
    { id: "lower-third-minimal", name: "Lower Third · Minimal", category: "lowerThird", make: lowerThirdMinimal },
    { id: "lower-third-photo", name: "Lower Third · Photo", category: "lowerThird", make: lowerThirdPhoto },
    { id: "lower-third-glass", name: "Lower Third · Glass", category: "lowerThird", make: lowerThirdGlass },
    { id: "lower-third-live", name: "Lower Third · Live", category: "lowerThird", make: lowerThirdLive },
    { id: "photo-sermon", name: "Sermon with Photo", category: "church", make: photoSermon },
    { id: "event-photo", name: "Event Photo", category: "church", make: eventPhoto },
    { id: "youth-night", name: "Youth Night", category: "church", make: youthNight },
    { id: "worship-night", name: "Worship Night", category: "church", make: worshipNight },
    { id: "christmas-service", name: "Christmas Service", category: "church", make: christmasService },
    { id: "easter-sunday", name: "Easter Sunday", category: "church", make: easterSunday },
    { id: "social-quote", name: "Social Quote", category: "social", make: socialSquareQuote },
    { id: "social-portrait", name: "Social Portrait", category: "social", make: socialPortrait },
    { id: "social-story", name: "Social Story", category: "social", make: socialStory },
    { id: "follow-us", name: "Follow Us", category: "social", make: socialFollow },
    { id: "abstract-shapes", name: "Abstract Shapes", category: "graphic", make: abstractShapes },
    { id: "media-break", name: "Media Break", category: "graphic", make: mediaBreak },
    { id: "gradient-mesh", name: "Gradient Mesh", category: "graphic", make: gradientMesh }
]

/** Fresh editable instance of a template (unique ids, new timestamps). */
export function instantiateTemplate(template: DesignTemplate): DesignDoc {
    const fresh = template.make()
    return { ...fresh, id: uid(), createdAt: Date.now(), updatedAt: Date.now(), thumb: undefined }
}

export function blankDesign(width: number, height: number, name = "Untitled design"): DesignDoc {
    const now = Date.now()
    return { id: uid(), name, width, height, background: { color: "#FFFFFF" }, elements: [], createdAt: now, updatedAt: now }
}
