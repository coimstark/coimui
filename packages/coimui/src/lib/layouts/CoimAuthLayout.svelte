<script lang="ts">
  import type { Snippet } from "svelte";
  import { cn } from "../utilities/utils.js";

  interface Props {
    currentPath?: string;
    variant?: "centered" | "split";
    class?: string;
    asideClass?: string;
    contentClass?: string;
    asideSlot?: Snippet;
    headerSlot?: Snippet;
    footerSlot?: Snippet;
    children?: Snippet;
  }

  let {
    currentPath = "",
    variant = "centered",
    class: className = "",
    asideClass = "",
    contentClass = "",
    asideSlot,
    headerSlot,
    footerSlot,
    children,
  }: Props = $props();

  $effect(() => {
    void currentPath;
    if (typeof window !== "undefined" && typeof window.scrollTo === "function") {
      window.scrollTo(0, 0);
    }
  });
</script>

{#if variant === "split" && asideSlot}
  <div class={cn("bg-background grid min-h-dvh w-full lg:grid-cols-12", className)}>
    <aside
      class={cn(
        "relative hidden flex-col justify-between overflow-hidden p-10 lg:col-span-5 lg:flex xl:col-span-6 xl:p-14",
        asideClass,
      )}
    >
      {@render asideSlot()}
    </aside>
    <div
      class={cn(
        "bg-background-paper flex min-h-dvh flex-col justify-between px-5 py-8 sm:px-10 lg:col-span-7 xl:col-span-6",
        contentClass,
      )}
    >
      {#if headerSlot}
        <div class="w-full">{@render headerSlot()}</div>
      {:else}
        <div></div>
      {/if}
      <div class="mx-auto my-auto w-full max-w-md py-6">
        {@render children?.()}
      </div>
      {#if footerSlot}
        <div class="w-full">{@render footerSlot()}</div>
      {:else}
        <div></div>
      {/if}
    </div>
  </div>
{:else}
  <div class={cn("min-h-screen w-full", className)}>
    {@render children?.()}
  </div>
{/if}
