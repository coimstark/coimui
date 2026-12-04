<script lang="ts" module>
  type PurifierLike = {
    sanitize: (dirty: string, cfg?: Record<string, unknown>) => string;
  };

  let cachedPurifier: PurifierLike | null = null;
  let purifierLoadPromise: Promise<PurifierLike | null> | null = null;

  function loadPurifier(): Promise<PurifierLike | null> {
    if (cachedPurifier) return Promise.resolve(cachedPurifier);
    if (!purifierLoadPromise) {
      purifierLoadPromise = import("dompurify")
        .then((mod) => {
          const candidate = mod.default as unknown as PurifierLike | undefined;
          if (candidate && typeof candidate.sanitize === "function") {
            cachedPurifier = candidate;
            return candidate;
          }
          return null;
        })
        .catch(() => null);
    }
    return purifierLoadPromise;
  }
</script>

<script lang="ts">
  import { marked } from "marked";
  import { cn } from "../utilities/utils.js";
  import { sanitizeMarkdownHtmlFallback } from "./markdown-sanitize.js";

  interface Props {
    content: string;
    breaks?: boolean;
    gfm?: boolean;
    sanitize?: boolean;
    streaming?: boolean;
    externalLinksNewTab?: boolean;
    class?: string;
  }

  let {
    content,
    breaks = false,
    gfm = true,
    sanitize = true,
    streaming = false,
    externalLinksNewTab = false,
    class: className = "",
  }: Props = $props();

  let purifierReady = $state(Boolean(cachedPurifier));
  let throttledContent = $state<string | null>(null);

  $effect(() => {
    const latest = content;
    if (
      !streaming ||
      typeof window === "undefined" ||
      typeof window.requestAnimationFrame !== "function"
    ) {
      throttledContent = null;
      return;
    }
    const handle = window.requestAnimationFrame(() => {
      throttledContent = latest;
    });
    return () => {
      window.cancelAnimationFrame(handle);
    };
  });

  function hardenExternalLinks(html: string): string {
    if (!externalLinksNewTab) return html;
    return html.replace(
      /<a\s+([^>]*href=(["'])https?:\/\/[^"']+\2[^>]*)>/gi,
      (full, attrs: string) => {
        if (/\btarget=/i.test(attrs)) return full;
        return `<a ${attrs} target="_blank" rel="noopener noreferrer">`;
      },
    );
  }

  $effect(() => {
    if (!sanitize || typeof window === "undefined" || purifierReady) return;
    let cancelled = false;
    void loadPurifier().then((instance) => {
      if (!cancelled && instance) {
        purifierReady = true;
      }
    });
    return () => {
      cancelled = true;
    };
  });

  const effectiveContent = $derived(
    streaming && throttledContent !== null ? throttledContent : content,
  );

  const finalHtml = $derived.by(() => {
    const rendered = marked.parse(effectiveContent, {
      async: false,
      gfm,
      breaks,
    });
    const raw = typeof rendered === "string" ? rendered : "";
    let safe = raw;
    if (sanitize) {
      if (purifierReady && cachedPurifier) {
        safe = cachedPurifier.sanitize(raw);
      } else {
        safe = sanitizeMarkdownHtmlFallback(raw);
      }
    }
    return hardenExternalLinks(safe);
  });
</script>

<div class={cn("coim-markdown", className)} data-streaming={streaming ? "true" : undefined}>
  <!-- eslint-disable-next-line svelte/no-at-html-tags -->
  {@html finalHtml}
  {#if streaming}
    <span
      aria-hidden="true"
      class="bg-primary ms-0.5 inline-block h-4 w-1.5 translate-y-0.5 rounded-xs animate-pulse motion-reduce:animate-none"
    ></span>
  {/if}
</div>
