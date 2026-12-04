<script lang="ts">
  import { cn } from "../../utilities/utils.js";
  import type { CoimInputSize, CoimInputVariant } from "./types.js";

  interface Props {
    id?: string;
    value?: string;
    length?: number;
    numericOnly?: boolean;
    mask?: boolean;
    variant?: CoimInputVariant;
    size?: CoimInputSize;
    surface?: boolean;
    error?: boolean;
    disabled?: boolean;
    name?: string;
    ariaLabel?: string;
    digitAriaLabel?: (index: number, length: number) => string;
    enableWebOtp?: boolean;
    onValueChange?: (value: string) => void;
    onComplete?: (value: string) => void;
    class?: string;
  }

  let {
    id,
    value = $bindable(""),
    length = 6,
    numericOnly = true,
    mask = false,
    variant = "outlined",
    size = "medium",
    surface = false,
    error = false,
    disabled = false,
    name,
    ariaLabel = "One-time code",
    digitAriaLabel = (index, total) => `Digit ${index} of ${total}`,
    enableWebOtp = false,
    onValueChange,
    onComplete,
    class: className = "",
  }: Props = $props();

  let refs = $state<(HTMLInputElement | null)[]>([]);
  let focusedIndex = $state<number | null>(null);

  const cells = $derived(
    Array.from({ length }, (_, idx) => value[idx] ?? ""),
  );

  function sanitize(raw: string): string {
    return numericOnly ? raw.replace(/\D/g, "") : raw.replace(/\s+/g, "");
  }

  function updateCell(idx: number, nextChars: string) {
    const clean = sanitize(nextChars);
    const arr = Array.from({ length }, (_, i) => value[i] ?? "");

    if (!clean) {
      arr[idx] = "";
      const joined = arr.join("");
      value = joined;
      onValueChange?.(joined);
      return;
    }

    for (let offset = 0; offset < clean.length && idx + offset < length; offset++) {
      arr[idx + offset] = clean[offset];
    }

    const joined = arr.join("");
    value = joined;
    onValueChange?.(joined);

    const nextFocus = Math.min(length - 1, idx + clean.length);
    refs[nextFocus]?.focus();

    if (joined.length === length && !arr.includes("")) {
      onComplete?.(joined);
    }
  }

  function handleKeyDown(idx: number, event: KeyboardEvent) {
    if (event.key === "Backspace") {
      if (!cells[idx] && idx > 0) {
        event.preventDefault();
        const arr = Array.from({ length }, (_, i) => value[i] ?? "");
        arr[idx - 1] = "";
        value = arr.join("");
        onValueChange?.(value);
        refs[idx - 1]?.focus();
      }
    } else if (event.key === "ArrowLeft" && idx > 0) {
      event.preventDefault();
      refs[idx - 1]?.focus();
    } else if (event.key === "ArrowRight" && idx < length - 1) {
      event.preventDefault();
      refs[idx + 1]?.focus();
    }
  }

  function handlePaste(idx: number, event: ClipboardEvent) {
    const pasted = event.clipboardData?.getData("text") ?? "";
    if (!pasted) return;
    event.preventDefault();
    updateCell(idx, pasted);
  }

  $effect(() => {
    if (!enableWebOtp || disabled || typeof window === "undefined" || !("OTPCredential" in window)) {
      return;
    }
    const nav = navigator as Navigator & {
      credentials?: {
        get?: (options: Record<string, unknown>) => Promise<{ code?: string } | null>;
      };
    };
    if (typeof nav.credentials?.get !== "function") return;

    const ac = new AbortController();
    void nav.credentials
      .get({ otp: { transport: ["sms"] }, signal: ac.signal })
      .then((cred) => {
        if (cred?.code) {
          updateCell(0, cred.code);
        }
      })
      .catch(() => {});

    return () => ac.abort();
  });
</script>

<div role="group" aria-label={ariaLabel} class={cn("coim-otp-group", className)}>
  {#if name}
    <input type="hidden" {name} {value} />
  {/if}

  {#each cells as char, idx (idx)}
    <div
      class={cn(
        "coim-input-root coim-otp-cell justify-center",
        variant === "standard" && "coim-input-standard",
        variant === "surface-standard" && "coim-input-surface-standard",
        variant === "outlined" && "coim-input-standard-outlined",
        variant === "filled" && "coim-input-filled",
        size === "small" && "coim-input-size-small",
        surface && "surface",
        focusedIndex === idx && "coim-focused",
        error && "coim-error",
        disabled && "coim-disabled",
      )}
    >
      <input
        bind:this={refs[idx]}
        id={idx === 0 ? id : undefined}
        type={mask ? "password" : "text"}
        inputmode={numericOnly ? "numeric" : "text"}
        autocomplete={idx === 0 ? "one-time-code" : "off"}
        maxlength={idx === 0 ? length : 1}
        value={char}
        {disabled}
        aria-label={digitAriaLabel(idx + 1, length)}
        onfocus={() => (focusedIndex = idx)}
        onblur={() => (focusedIndex = null)}
        oninput={(e) => {
          const el = e.currentTarget as HTMLInputElement;
          const val = el.value;
          updateCell(idx, val);
          el.value = value[idx] ?? "";
        }}
        onkeydown={(e) => handleKeyDown(idx, e)}
        onpaste={(e) => handlePaste(idx, e)}
        class="coim-input-field text-center"
      />
    </div>
  {/each}
</div>
