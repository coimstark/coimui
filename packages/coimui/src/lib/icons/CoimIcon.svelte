<script lang="ts">
  import {
    sizeHelper,
    strokeSizeHelper,
    type CoimIconComponent,
    type CoimIconSource,
    type IconProps,
  } from "./helpers.js";
  import { ICON_SVG_DATA, type CompactIconNode } from "./icon-svg-data.js";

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

  const iconSize = $derived(sizeHelper(size));
  const iconStrokeWidth = $derived(strokeWidth ?? strokeSizeHelper(iconSize));
  const customComponent = $derived<CoimIconComponent | null>(
    typeof icon === "function" ? icon : null,
  );
  const vectorNodes = $derived.by<readonly CompactIconNode[] | null>(() => {
    if (typeof icon !== "string") return null;
    const pair = ICON_SVG_DATA[icon];
    if (!pair) return null;
    return variant === "outlined" ? pair[0] : pair[1];
  });

  function resolveAttributes(
    raw: Readonly<Record<string, string>>,
  ): Record<string, string | number> {
    const out: Record<string, string | number> = {};
    for (const [k, v] of Object.entries(raw)) {
      if (v === "$sw") {
        out[k] = iconStrokeWidth;
      } else if (v === "$o6") {
        out[k] = oneTone ? 1 : 0.6;
      } else if (v === "$o4") {
        out[k] = oneTone ? 1 : 0.4;
      } else if (v === "$z4") {
        out[k] = oneTone ? 0 : 0.4;
      } else {
        out[k] = v;
      }
    }
    return out;
  }
</script>

{#snippet renderNodes(nodes: readonly CompactIconNode[], isContained: boolean)}
  {#each nodes as node, idx (idx)}
    {#if typeof node === "string"}
      {#if isContained}
        <path d={node} fill="currentColor" />
      {:else}
        <path d={node} stroke="currentColor" stroke-width={iconStrokeWidth} />
      {/if}
    {:else if node[0] === "o6"}
      <path
        d={node[1]}
        stroke="currentColor"
        stroke-width={iconStrokeWidth}
        opacity={oneTone ? 1 : 0.6}
      />
    {:else if node[0] === "r"}
      <path
        d={node[1]}
        stroke="currentColor"
        stroke-width={iconStrokeWidth}
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    {:else if node[0] === "ro6"}
      <path
        d={node[1]}
        stroke="currentColor"
        stroke-width={iconStrokeWidth}
        stroke-linecap="round"
        stroke-linejoin="round"
        opacity={oneTone ? 1 : 0.6}
      />
    {:else if node[0] === "o4"}
      <path d={node[1]} fill="currentColor" opacity={oneTone ? 1 : 0.4} />
    {:else if node[0] === "z4"}
      <path d={node[1]} fill="currentColor" opacity={oneTone ? 0 : 0.4} />
    {:else if node[0] === "e"}
      <path d={node[1]} fill="currentColor" fill-rule="evenodd" clip-rule="evenodd" />
    {:else if node[0] === "eo4"}
      <path
        d={node[1]}
        fill="currentColor"
        fill-rule="evenodd"
        clip-rule="evenodd"
        opacity={oneTone ? 1 : 0.4}
      />
    {:else if node[0] === "ez4"}
      <path
        d={node[1]}
        fill="currentColor"
        fill-rule="evenodd"
        clip-rule="evenodd"
        opacity={oneTone ? 0 : 0.4}
      />
    {:else if node[0] === "p"}
      <path {...resolveAttributes(node[1])} />
    {:else if node[0] === "c"}
      <circle {...resolveAttributes(node[1])} />
    {:else if node[0] === "rc"}
      <rect {...resolveAttributes(node[1])} />
    {:else if node[0] === "g"}
      <g {...resolveAttributes(node[1])}>
        {@render renderNodes(node[2], isContained)}
      </g>
    {/if}
  {/each}
{/snippet}

{#if customComponent}
  {@const CustomIcon = customComponent}
  <CustomIcon
    {variant}
    {active}
    {size}
    class={className}
    {strokeWidth}
    {oneTone}
    {label}
    {...rest}
  />
{:else if vectorNodes}
  <svg
    role={label ? "img" : undefined}
    aria-label={label}
    aria-hidden={label ? undefined : "true"}
    {...rest}
    width={iconSize}
    height={iconSize}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    class={className}
  >
    {@render renderNodes(vectorNodes, variant !== "outlined")}
  </svg>
{/if}
