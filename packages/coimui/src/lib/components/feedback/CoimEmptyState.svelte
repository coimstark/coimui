<script lang="ts">
  import type { Snippet } from "svelte";
  import { cn } from "../../utilities/utils.js";

  interface Props {
    title: string;
    description?: string;
    compact?: boolean;
    icon?: Snippet;
    actions?: Snippet;
    class?: string;
  }

  let {
    title,
    description,
    compact = false,
    icon,
    actions,
    class: className = "",
  }: Props = $props();
</script>

<div
  role="status"
  class={cn(
    "flex flex-col items-center justify-center text-center",
    compact ? "gap-2 px-4 py-6" : "gap-3 px-6 py-10",
    className,
  )}
>
  {#if icon}
    <div
      aria-hidden="true"
      class={cn(
        "bg-primary/10 text-primary inline-flex items-center justify-center rounded-2xl",
        compact ? "h-10 w-10" : "h-12 w-12",
      )}
    >
      {@render icon()}
    </div>
  {/if}

  <div class="max-w-md space-y-1">
    <p class={cn("font-heading text-text-primary m-0 font-semibold", compact ? "text-base" : "text-lg")}>
      {title}
    </p>
    {#if description}
      <p class="font-body text-text-secondary m-0 text-sm leading-relaxed">
        {description}
      </p>
    {/if}
  </div>

  {#if actions}
    <div class="mt-2 flex flex-wrap items-center justify-center gap-2">
      {@render actions()}
    </div>
  {/if}
</div>
