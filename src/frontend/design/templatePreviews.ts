// Beacon Worship — shared template thumbnail cache (gallery + editor template picker).

import { designThumb } from "./render"
import { designTemplates, type DesignTemplate } from "./templates"

export interface TemplatePreview {
    thumb: string
    ratio: string
}

/** Module-level cache: generated once per app run, survives component re-mounts. */
const cache: Record<string, TemplatePreview> = {}
let building: Promise<void> | null = null

export function getCachedPreview(id: string): TemplatePreview | undefined {
    return cache[id]
}

/** Build (once) and return previews for all templates. */
export async function ensureTemplatePreviews(): Promise<Record<string, TemplatePreview>> {
    if (!building) {
        building = (async () => {
            for (const template of designTemplates) {
                if (cache[template.id]) continue
                try {
                    const doc = template.make()
                    cache[template.id] = { thumb: await designThumb(doc, 420), ratio: `${doc.width}/${doc.height}` }
                } catch {
                    // Cosmetic — skip failures.
                }
            }
        })()
    }
    await building
    return { ...cache }
}

export function previewFor(template: DesignTemplate): TemplatePreview | undefined {
    return cache[template.id]
}
