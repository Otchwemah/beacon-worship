import { onDestroy, type ComponentType } from "svelte"
import { get } from "svelte/store"
import type { Popups } from "../../types/Main"
import { activePopup, popupData } from "../stores"

// Popups are loaded lazily on first open: the production bundle is a single
// IIFE, so rollup inlines these imports, but each popup's module code now
// initializes on demand instead of at startup (91 components + their
// transitive deps stay out of the boot path).
export const popupLoaders: { [key in Popups]: () => Promise<{ default: ComponentType }> } = {
    initialize: () => import("../components/main/popups/Initialize.svelte"),
    confirm: () => import("../components/main/popups/Confirm.svelte"),
    custom_text: () => import("../components/main/popups/CustomText.svelte"),
    import: () => import("../components/main/popups/Import.svelte"),
    export: () => import("../components/main/popups/export/Export.svelte"),
    show: () => import("../components/main/popups/createShow/CreateShow.svelte"),
    delete_show: () => import("../components/main/popups/DeleteShow.svelte"),
    select_show: () => import("../components/main/popups/SelectShow.svelte"),
    select_template: () => import("../components/main/popups/SelectTemplate.svelte"),
    select_overlay: () => import("../components/main/popups/SelectOverlay.svelte"),
    select_style: () => import("../components/main/popups/SelectStyle.svelte"),
    select_stage_layout: () => import("../components/main/popups/SelectStageLayout.svelte"),
    delete_duplicated_shows: () => import("../components/main/popups/DeleteDuplicatedShows.svelte"),
    icon: () => import("../components/main/popups/ChangeIcon.svelte"),
    manage_groups: () => import("../components/main/popups/ManageGroups.svelte"),
    manage_fonts: () => import("../components/main/popups/ManageFonts.svelte"),
    manage_icons: () => import("../components/main/popups/ManageIcons.svelte"),
    manage_colors: () => import("../components/main/popups/ManageColors.svelte"),
    manage_metadata: () => import("../components/main/popups/ManageMetadata.svelte"),
    manage_dynamic_values: () => import("../components/main/popups/ManageDynamicValues.svelte"),
    template_style_overrides: () => import("../components/main/popups/TemplateStyleOverrides.svelte"),
    regex_manager: () => import("../components/main/popups/RegexManager.svelte"),
    choose_chord: () => import("../components/main/popups/ChooseChord.svelte"),
    choose_media_input: () => import("../components/main/popups/ChooseMediaInput.svelte"),
    player: () => import("../components/main/popups/CreatePlayer.svelte"),
    rename: () => import("../components/main/popups/Rename.svelte"),
    color: () => import("../components/main/popups/Color.svelte"),
    color_gradient: () => import("../components/main/popups/ColorGradient.svelte"),
    find_replace: () => import("../components/main/popups/FindReplace.svelte"),
    timer: () => import("../components/main/popups/Timer.svelte"),
    variable: () => import("../components/main/popups/Variable.svelte"),
    interaction_input: () => import("../components/main/popups/InteractionInput.svelte"),
    audio_stream: () => import("../components/main/popups/AudioStream.svelte"),
    audio_effect: () => import("../components/main/popups/AudioEffect.svelte"),
    add_audio_effect: () => import("../components/main/popups/AddAudioEffect.svelte"),
    now_playing: () => import("../components/main/popups/NowPlaying.svelte"),
    aspect_ratio: () => import("../components/main/popups/AspectRatio.svelte"),
    max_lines: () => import("../components/main/popups/MaxLines.svelte"),
    transition: () => import("../components/main/popups/Transition.svelte"),
    media_fit: () => import("../components/main/popups/MediaFit.svelte"),
    metadata_display: () => import("../components/main/popups/MetadataDisplay.svelte"),
    import_scripture: () => import("../components/main/popups/ImportScripture.svelte"),
    import_calendar: () => import("../components/main/popups/ImportCalendar.svelte"),
    create_collection: () => import("../components/main/popups/CreateCollection.svelte"),
    edit_event: () => import("../components/main/popups/EditEvent.svelte"),
    edit_chart: () => import("../components/main/popups/EditChart.svelte"),
    choose_screen: () => import("../components/main/popups/ChooseScreen.svelte"),
    choose_output_input: () => import("../components/main/popups/ChooseOutput.svelte"),
    choose_output_type: () => import("../components/main/popups/OutputSetup.svelte"),
    choose_style: () => import("../components/main/popups/ChooseStyle.svelte"),
    change_output_values: () => import("../components/main/popups/ChangeOutputValues.svelte"),
    output_selector: () => import("../components/main/popups/OutputSelector.svelte"),
    set_time: () => import("../components/main/popups/SetTime.svelte"),
    assign_shortcut: () => import("../components/main/popups/SlideShortcut.svelte"),
    dynamic_values: () => import("../components/main/popups/DynamicValues.svelte"),
    conditions: () => import("../components/main/popups/Conditions.svelte"),
    translate: () => import("../components/main/popups/localization/Translate.svelte"),
    next_timer: () => import("../components/main/popups/NextTimer.svelte"),
    display_duration: () => import("../components/main/popups/DisplayDuration.svelte"),
    manage_tags: () => import("../components/main/popups/ManageTags.svelte"),
    about: () => import("../components/main/popups/About.svelte"),
    update_manager: () => import("../components/main/popups/UpdateManager.svelte"),
    shortcuts: () => import("../components/main/popups/Shortcuts.svelte"),
    unsaved: () => import("../components/main/popups/Unsaved.svelte"),
    restore: () => import("../components/main/popups/Restore.svelte"),
    reset_all: () => import("../components/main/popups/ResetAll.svelte"),
    alert: () => import("../components/main/popups/Alert.svelte"),
    new_update: () => import("../components/main/popups/NewUpdate.svelte"),
    history: () => import("../components/main/popups/History.svelte"),
    action_history: () => import("../components/main/popups/ActionHistory.svelte"),
    manage_emitters: () => import("../components/main/popups/Emitters.svelte"),
    action: () => import("../components/main/popups/Action.svelte"),
    category_action: () => import("../components/main/popups/CategoryAction.svelte"),
    custom_action: () => import("../components/main/popups/CustomAction.svelte"),
    slide_midi: () => import("../components/main/popups/SlideMidi.svelte"),
    connect: () => import("../components/main/popups/Connect.svelte"),
    cloud_sync: () => import("../components/main/popups/CloudSync.svelte"),
    cloud_update: () => import("../components/main/popups/CloudUpdate.svelte"),
    cloud_method: () => import("../components/main/popups/CloudMethod.svelte"),
    sync_categories: () => import("../components/main/popups/ChurchAppsSyncCategories.svelte"),
    effect_items: () => import("../components/main/popups/EffectItems.svelte"),
    timeline: () => import("../components/main/popups/TimelineSettings.svelte"),
    timecode: () => import("../components/main/popups/Timecode.svelte"),
    drawer_search_options: () => import("../components/main/popups/DrawerSearchOptions.svelte"),
    template_info: () => import("../components/main/popups/TemplateInfo.svelte"),
    cleaning_utility: () => import("../components/main/popups/CleaningUtility.svelte"),
    pco_picker: () => import("../components/main/popups/PcoServicePicker.svelte"),
    sync_folders: () => import("../components/main/popups/SyncFolders.svelte"),
    node_options: () => import("../components/main/popups/NodeOptions.svelte"),
    ai_model_manager: () => import("../ai/components/popups/AiModelManager.svelte"),
    ai_chat: () => import("../ai/components/floating/AiChat.svelte")
}

export function waitForPopupData(popupId: Popups): Promise<any> {
    const promise = new Promise((resolve) => {
        let unsubscribe = () => {}

        // check that popup is still active
        const interval = setInterval(() => {
            if (get(activePopup) !== popupId) finish(undefined)
        }, 300)

        unsubscribe = popupData.subscribe((a) => {
            if (!a || a.id !== popupId) return
            activePopup.set(null)
            finish(a.value)
        })

        function finish(value) {
            if (unsubscribe) unsubscribe()
            clearInterval(interval)
            setTimeout(() => {
                resolve(value)
            }, 50)
        }
    })

    popupData.set({ ...get(popupData), id: "", value: "" })
    activePopup.set(popupId)

    return promise
}

export async function confirmCustom(prompt: string) {
    popupData.set({ prompt })
    const data = await waitForPopupData("confirm")
    return !!data
}

export async function promptCustom(prompt: string, inputType: string = "text", message: string = "") {
    popupData.set({ prompt, inputType, message })
    const data = (await waitForPopupData("confirm")) || ""
    return data as string
}

// Enter to submit

let activeSubmit: (() => void) | null = null

export function registerPopupSubmit(submit: () => void) {
    activeSubmit = submit

    onDestroy(() => {
        if (activeSubmit === submit) activeSubmit = null
    })
}

export function triggerPopupSubmit(e?: KeyboardEvent): boolean {
    if (!activeSubmit) return false

    const target = e?.target as HTMLElement | null
    if (target?.closest("textarea, [contenteditable='true'], button, [role], .editItem")) return false

    activeSubmit()
    return true
}

export function clearPopupSubmit() {
    activeSubmit = null
}
