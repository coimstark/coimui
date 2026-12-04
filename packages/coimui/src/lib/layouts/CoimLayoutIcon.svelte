<script lang="ts" module>
  import type { Component } from "svelte";
  import type { CoimIconSource, IconProps } from "../icons/helpers.js";

  type StringIconRenderer = Component<IconProps & { icon: CoimIconSource }>;
  let cachedRenderer: StringIconRenderer | null = null;
  let rendererPromise: Promise<StringIconRenderer | null> | null = null;

  function loadStringIconRenderer(): Promise<StringIconRenderer | null> {
    if (cachedRenderer) return Promise.resolve(cachedRenderer);
    if (!rendererPromise) {
      rendererPromise = import("../icons/CoimIcon.svelte")
        .then((mod) => {
          cachedRenderer = mod.default as StringIconRenderer;
          return cachedRenderer;
        })
        .catch(() => null);
    }
    return rendererPromise;
  }
</script>

<script lang="ts">
  import { sizeHelper, type CoimIconComponent } from "../icons/helpers.js";

  interface Props extends IconProps {
    icon: CoimIconSource;
  }

  let {
    icon,
    size = 20,
    variant = "outlined",
    active,
    class: className = "",
    strokeWidth,
    oneTone = false,
    label,
    ...rest
  }: Props = $props();

  const customComponent = $derived<CoimIconComponent | null>(
    typeof icon === "function" ? icon : null,
  );
  let resolvedRenderer = $state<StringIconRenderer | null>(cachedRenderer);

  $effect(() => {
    if (typeof icon !== "string" || resolvedRenderer) return;
    let cancelled = false;
    void loadStringIconRenderer().then((comp) => {
      if (!cancelled && comp) {
        resolvedRenderer = comp;
      }
    });
    return () => {
      cancelled = true;
    };
  });

  const placeholderPx = $derived(sizeHelper(size));
</script>

{#if customComponent}
  {@const CustomComp = customComponent}
  <CustomComp
    {variant}
    {active}
    {size}
    class={className}
    {strokeWidth}
    {oneTone}
    {label}
    {...rest}
  />
{:else if resolvedRenderer}
  {@const LazyIcon = resolvedRenderer}
  <LazyIcon
    {icon}
    {variant}
    {active}
    {size}
    class={className}
    {strokeWidth}
    {oneTone}
    {label}
    {...rest}
  />
{:else}
  <span
    aria-hidden="true"
    style={`width:${placeholderPx}px;height:${placeholderPx}px`}
    class={`inline-block shrink-0 ${className}`}
  ></span>
{/if}
