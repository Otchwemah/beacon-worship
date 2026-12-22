<script lang="ts">
    export let component: () => Promise<any>
    export let show = false

    let loadedComponent: any = null

    $: if (show && !loadedComponent) {
        component().then((module) => {
            loadedComponent = module.default
        })
    }
</script>

{#if loadedComponent}
    <!-- extra props (e.g. Timeline's type/isClosed) pass through to the loaded component -->
    <svelte:component this={loadedComponent} {...$$restProps} />
{/if}
