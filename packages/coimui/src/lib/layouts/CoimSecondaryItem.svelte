<script lang="ts">
  import CoimLayoutIcon from "./CoimLayoutIcon.svelte";
  import CiChevronRightSmall from "../icons/ui/CiChevronRightSmall.svelte";
  import { cn } from "../utilities/utils.js";
  import { isNavItemActiveAmongSiblings, resolveLabel } from "./nav-utils.js";
  import CoimSecondaryItem from "./CoimSecondaryItem.svelte";
  import type {
    CoimNavItem,
    CoimShellVariant,
    NavigateFn,
    OpenedAccordion,
    TranslateFn,
  } from "./types.js";

  interface Props {
    item: CoimNavItem;
    siblings?: CoimNavItem[];
    currentPath: string;
    indent?: number;
    openedAccordions: OpenedAccordion[];
    onToggleAccordion: (accordions: OpenedAccordion[]) => void;
    onSelect?: (item: CoimNavItem) => void;
    onNavigate?: NavigateFn;
    translate?: TranslateFn;
    shellVariant?: CoimShellVariant;
    showSectionHeader?: boolean;
    class?: string;
  }

  let {
    item,
    siblings,
    currentPath,
    indent = 0,
    openedAccordions,
    onToggleAccordion,
    onSelect,
    onNavigate,
    translate = (k) => k,
    shellVariant = "classic",
    showSectionHeader = false,
    class: className = "",
  }: Props = $props();

  const panelId = $props.id();
  const isModern = $derived(shellVariant === "modern");

  const isActive = $derived(isNavItemActiveAmongSiblings(item, currentPath, siblings));
  const visibleChildren = $derived((item.children ?? []).filter((x) => !x.hideInMenu));
  const isLeafLink = $derived(visibleChildren.length === 0 && Boolean(item.href));
  const isExpanded = $derived(
    Boolean(openedAccordions.find((a) => a.id === item.id && a.indent === indent)),
  );

  function handleAccordionClick() {
    if (isExpanded) {
      onToggleAccordion(
        openedAccordions.filter(
          (a) => a.indent < indent || (a.indent === indent && a.id !== item.id),
        ),
      );
    } else {
      onToggleAccordion([
        ...openedAccordions.filter((a) => a.indent < indent),
        { indent, id: item.id },
      ]);
    }
  }

  function handleInternalLink(event: MouseEvent, href: string) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return;
    }
    onSelect?.(item);
    if (!onNavigate) return;
    event.preventDefault();
    onNavigate(href);
  }

  const buttonSizeClass = $derived(
    isModern
      ? "min-h-9 rounded-lg px-3 py-1.5 text-sm leading-5"
      : indent >= 1
        ? "min-w-9 rounded-md py-2 text-base leading-5"
        : "min-w-10 rounded-lg py-2 text-base leading-6",
  );
  const iconSizeProp = $derived(isModern ? ("medium" as const) : ("large" as const));
  const iconScaleClass = $derived(
    isModern ? "" : cn("transition-transform group-hover:scale-[0.85]", isActive && "scale-[0.85]"),
  );
  const activeItemClass = $derived(
    isModern
      ? "active bg-primary/10! text-primary-fg! font-semibold"
      : "active text-primary-fg! bg-grey-25!",
  );
</script>

{#if showSectionHeader && item.section}
  <p
    class="text-text-secondary/80 m-0 px-3 pt-4 pb-1 text-[11px] font-semibold tracking-wider uppercase first:pt-1"
  >
    {resolveLabel(translate, item.section)}
  </p>
{/if}

{#snippet badgePill()}
  {#if item.badge !== undefined && item.badge !== "" && item.badge !== 0}
    <span
      class={cn(
        "ms-auto inline-flex min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] leading-none font-semibold tabular-nums",
        isActive ? "bg-primary text-primary-contrast" : "bg-grey-50 text-text-secondary",
      )}
    >
      {item.badge}
    </span>
  {/if}
{/snippet}

{#if item.isExternalLink}
  <a
    href={item.href}
    target="_blank"
    rel="noreferrer"
    aria-label={resolveLabel(translate, item.label)}
    class={cn(
      "font-body text-text-primary group hover:bg-grey-25 flex w-full items-center justify-start gap-2.5 text-start font-medium no-underline transition-colors",
      !isModern && "px-4",
      !isModern && indent === 1 ? "min-w-10 rounded-lg py-2 text-base leading-6" : buttonSizeClass,
      isActive && activeItemClass,
      className,
    )}
  >
    {#if item.icon}
      <CoimLayoutIcon
        variant={isActive ? "contained" : "outlined"}
        active={isActive}
        icon={item.icon}
        size={isModern ? "medium" : indent === 1 ? "large" : "medium"}
        class={cn("shrink-0", iconScaleClass)}
      />
    {/if}
    <span class="flex-1 truncate">{resolveLabel(translate, item.label)}</span>
    {@render badgePill()}
  </a>
{:else if item.content}
  <button
    type="button"
    aria-label={resolveLabel(translate, item.label)}
    onclick={() => {
      onSelect?.(item);
      onToggleAccordion([
        ...openedAccordions.filter((a) => a.indent !== indent),
        { indent, id: item.id },
      ]);
    }}
    class={cn(
      "font-body text-text-primary group hover:bg-grey-25 flex w-full cursor-pointer items-center justify-start gap-2.5 border-0 bg-transparent text-start font-medium transition-colors",
      isModern ? buttonSizeClass : "rounded-lg px-4 py-2 text-base leading-6",
      isActive && activeItemClass,
      className,
    )}
  >
    {#if item.icon}
      <CoimLayoutIcon
        variant={isActive ? "contained" : "outlined"}
        active={isActive}
        icon={item.icon}
        size={iconSizeProp}
        class={cn("shrink-0", iconScaleClass)}
      />
    {/if}
    <span class="flex-1 truncate">{resolveLabel(translate, item.label)}</span>
    {@render badgePill()}
  </button>
{:else if isLeafLink && item.href}
  <a
    href={item.href}
    aria-label={resolveLabel(translate, item.label)}
    aria-current={isActive ? "page" : undefined}
    onclick={(e) => handleInternalLink(e, item.href!)}
    class={cn(
      "font-body text-text-primary group hover:bg-grey-25 flex w-full items-center justify-start gap-2.5 text-start font-medium no-underline transition-colors",
      isModern ? buttonSizeClass : "rounded-lg px-4 py-2 text-base leading-6",
      isActive && activeItemClass,
      className,
    )}
  >
    {#if item.icon}
      <CoimLayoutIcon
        variant={isActive ? "contained" : "outlined"}
        active={isActive}
        icon={item.icon}
        size={iconSizeProp}
        class={cn("shrink-0", iconScaleClass)}
      />
    {/if}
    <span class="flex-1 truncate">{resolveLabel(translate, item.label)}</span>
    {@render badgePill()}
  </a>
{:else}
  <div class="m-0 bg-transparent p-0">
    <button
      type="button"
      aria-expanded={isExpanded}
      aria-controls={visibleChildren.length > 0 ? panelId : undefined}
      onclick={handleAccordionClick}
      class={cn(
        "font-body text-text-primary group hover:bg-grey-25 flex w-full cursor-pointer items-center justify-start gap-2.5 border-0 bg-transparent text-start font-medium transition-colors",
        isModern ? buttonSizeClass : "rounded-lg px-4 py-2 text-base leading-6",
        isActive && activeItemClass,
        (isExpanded || isActive) && "active",
        className,
      )}
    >
      {#if item.icon}
        <CoimLayoutIcon
          variant={isActive ? "contained" : "outlined"}
          active={isActive || isExpanded}
          icon={item.icon}
          size={iconSizeProp}
          class={cn(
            "shrink-0",
            !isModern && "transition-transform group-hover:scale-[0.85]",
            !isModern && (isActive || isExpanded) && "scale-[0.85]",
          )}
        />
      {/if}
      <span class="flex-1 truncate">{resolveLabel(translate, item.label)}</span>
      {@render badgePill()}
      <CiChevronRightSmall
        size="medium"
        class={cn(
          "accordion-rotate ms-auto shrink-0 transition-transform duration-200 ease-out rtl:rotate-180",
          isExpanded && "rotate-90 rtl:rotate-90",
        )}
      />
    </button>

    {#if visibleChildren.length > 0}
      <div
        id={panelId}
        role="group"
        aria-label={resolveLabel(translate, item.label)}
        aria-hidden={!isExpanded}
        inert={!isExpanded}
        data-state={isExpanded ? "open" : "closed"}
        class={cn(
          "grid transition-[grid-template-rows,opacity,visibility] duration-200 ease-out motion-reduce:transition-none",
          isExpanded
            ? "visible grid-rows-[1fr] opacity-100"
            : "pointer-events-none invisible grid-rows-[0fr] opacity-0",
        )}
      >
        <div class="min-h-0 overflow-hidden">
          <div class="ms-6 flex flex-col gap-0.5 pt-1 pb-0.5">
            {#each visibleChildren as child (`left-menu-secondary-${item.id}-${child.id}`)}
              <CoimSecondaryItem
                item={child}
                siblings={visibleChildren}
                {currentPath}
                indent={indent + 1}
                {openedAccordions}
                {onToggleAccordion}
                {onSelect}
                {onNavigate}
                {translate}
                {shellVariant}
                class={className}
              />
            {/each}
          </div>
        </div>
      </div>
    {/if}
  </div>
{/if}
