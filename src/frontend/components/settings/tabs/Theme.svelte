<script lang="ts">
    import { onDestroy } from "svelte"
    import { outputs, selected, special, theme, themes } from "../../../stores"
    import { updateThemeValues } from "../../../utils/updateSettings"
    import { clone } from "../../helpers/array"
    import { history } from "../../helpers/history"
    import Title from "../../input/Title.svelte"
    import MaterialColorInput from "../../inputs/MaterialColorInput.svelte"
    import MaterialFontDropdown from "../../inputs/MaterialFontDropdown.svelte"
    import MaterialNumberInput from "../../inputs/MaterialNumberInput.svelte"
    import MaterialToggleSwitch from "../../inputs/MaterialToggleSwitch.svelte"
    import InputRow from "../../input/InputRow.svelte"

    const colors: string[] = [
        "primary",
        "primary-lighter",
        "primary-darker",
        "primary-darkest",
        "secondary",
        "text"
        // "secondary-text", // runtime-managed from "secondary" (App.svelte getReadableTextColor)
        // "textInvert",
        // "secondary-opacity",
        // "hover",
        // "focus",
    ]

    const unsubscribe = theme.subscribe((a: string) => {
        if (!$themes[a]) return
        updateThemeValues($themes[a])
    })
    onDestroy(unsubscribe)

    function updateTheme(e: any, id: null | string, key = "colors") {
        let value: string = e.target?.value ?? e

        let themeId = $selected.data[0]?.id || $theme

        if (themeId === "default") {
            if (!value) return

            // duplicate
            let thisTheme = clone($themes[themeId])
            let data = {
                ...thisTheme,
                default: false,
                name: (key === "name" ? value : thisTheme.name) + " 2"
            }
            if (key !== "name") data[key] = { ...thisTheme[key], [id!]: value }

            history({ id: "UPDATE", newData: { data }, location: { page: "settings", id: "settings_theme" } })
            updateThemeValues(data)
        } else {
            history({ id: "UPDATE", newData: { key, subkey: id, data: value }, oldData: { id: themeId }, location: { page: "settings", id: "settings_theme", override: "theme#" + themeId + "." + id } })

            setTimeout(() => {
                updateThemeValues($themes[themeId])
            }, 20)
        }

        // update output outline color if just one output
        if (key !== "colors" || id !== "secondary") return

        let colorKeys = Object.keys($outputs)
        if (colorKeys.length !== 1) return

        outputs.update((a) => {
            a[colorKeys[0]].color = value
            return a
        })
    }
</script>

<!-- Beacon Worship: Liquid Glass control-interface styling (default-on; control window only) -->
<Title label="settings.interface" icon="theme" />
<MaterialToggleSwitch label="settings.liquid_glass" checked={$special.liquidGlass !== false} defaultValue={true} on:change={(e) => special.update((a) => ({ ...a, liquidGlass: e.detail }))} />

<InputRow>
    <MaterialFontDropdown label="settings.font_family" style="flex: 1;" value={$theme === "default" ? "" : $themes[$theme]?.font?.family || ""} on:change={(e) => updateTheme(e.detail || "", "family", "font")} allowEmpty />
    <MaterialNumberInput label="settings.font_size" style="max-width: 120px;" value={Number(($themes[$theme]?.font?.size || "1em").replace("em", "") ?? 1) * 10} min={5} max={20} on:change={(e) => updateTheme(e.detail / 10 + "em", "size", "font")} />
</InputRow>

<Title label="settings.colors" icon="color" />

<div class="colors">
    {#each colors as color}
        <MaterialColorInput label={"theme." + color} value={$themes[$theme]?.colors?.[color] || ""} on:change={(e) => updateTheme(e.detail, color)} />
    {/each}
</div>

<style>
    .colors {
        display: flex;
        flex-direction: column;
    }
</style>
