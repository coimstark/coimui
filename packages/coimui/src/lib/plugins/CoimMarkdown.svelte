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

  function basicSanitizeHtml(rawHtml: string): string {
    return rawHtml
      .replace(/<(script|style|iframe|object|embed|svg|math|form|base|meta)[\s\S]*?<\/\1>/gi, "")
      .replace(/<(script|iframe|object|embed|form|base|meta)[^>]*\/?>/gi, "")
      .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
      .replace(
        /\s+(href|src|xlink:href|formaction)\s*=\s*(["'])\s*(?:javascript:|vbscript:|data:text\/html)[\s\S]*?\2/gi,
        ' $1="#"',
      );
  }

  function hardenExternalLinks(html: string): string {
    if (!externalLinksNewTab) return html;
    return html.replace(/<a\s+([^>]*href=(["'])https?:\/\/[^"']+\2[^>]*)>/gi, (full, attrs: string) => {
      if (/\btarget=/i.test(attrs)) return full;
      return `<a ${attrs} target="_blank" rel="noopener noreferrer">`;
    });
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

  const finalHtml = $derived.by(() => {
    const rendered = marked.parse(content, {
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
        safe = basicSanitizeHtml(raw);
      }
    }
    return hardenExternalLinks(safe);
  });
</script>

<div class={cn("coim-markdown", className)} aria-live={streaming ? "polite" : undefined}>
  <!-- eslint-disable-next-line svelte/no-at-html-tags -->
  {@html finalHtml}
  {#if streaming}
    <span
      aria-hidden="true"
      class="bg-primary ms-0.5 inline-block h-4 w-1.5 translate-y-0.5 rounded-xs animate-pulse motion-reduce:animate-none"
    ></span>
  {/if}
</div>
