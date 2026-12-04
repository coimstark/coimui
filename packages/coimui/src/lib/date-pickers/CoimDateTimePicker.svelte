<script lang="ts">
  import { Popover } from "bits-ui";
  import {
    CalendarDate,
    CalendarDateTime,
    Time,
    getLocalTimeZone,
    now,
    type DateValue,
  } from "@internationalized/date";
  import CiCalendarClock from "../icons/ui/CiCalendarClock.svelte";
  import CiCross from "../icons/ui/CiCross.svelte";
  import { cn } from "../utilities/utils.js";
  import CoimCalendar from "./CoimCalendar.svelte";
  import CoimDateField from "./CoimDateField.svelte";
  import CoimTimeField from "./CoimTimeField.svelte";

  interface Props {
    id?: string;
    name?: string;
    value?: CalendarDateTime;
    open?: boolean;
    label?: string;
    helperText?: string;
    error?: boolean;
    disabled?: boolean;
    readonly?: boolean;
    required?: boolean;
    clearable?: boolean;
    hourCycle?: 12 | 24;
    timeLabel?: string;
    doneLabel?: string;
    openPickerLabel?: string;
    onValueChange?: (value: CalendarDateTime | undefined) => void;
    onOpenChange?: (open: boolean) => void;
    class?: string;
  }

  let {
    id,
    name,
    value = $bindable<CalendarDateTime | undefined>(undefined),
    open = $bindable(false),
    label,
    helperText,
    error = false,
    disabled = false,
    readonly = false,
    required = false,
    clearable = false,
    hourCycle = 24,
    timeLabel = "Time",
    doneLabel = "Done",
    openPickerLabel = "Open date and time picker",
    onValueChange,
    onOpenChange,
    class: className = "",
  }: Props = $props();

  const datePart = $derived(
    value ? new CalendarDate(value.year, value.month, value.day) : undefined,
  );
  const timePart = $derived(
    value ? new Time(value.hour, value.minute, value.second) : new Time(9, 0),
  );

  function updateDate(nextDate: DateValue | undefined) {
    if (!nextDate) {
      value = undefined;
      onValueChange?.(undefined);
      return;
    }
    const next = new CalendarDateTime(
      nextDate.year,
      nextDate.month,
      nextDate.day,
      timePart.hour,
      timePart.minute,
      timePart.second,
    );
    value = next;
    onValueChange?.(next);
  }

  function updateTime(nextTime: Time | undefined) {
    if (!nextTime) return;
    const base = datePart ?? now(getLocalTimeZone());
    const next = new CalendarDateTime(
      base.year,
      base.month,
      base.day,
      nextTime.hour,
      nextTime.minute,
      nextTime.second,
    );
    value = next;
    onValueChange?.(next);
  }
</script>

<div class={cn("coim-date-field-wrap", className)}>
  {#if name}
    <input type="hidden" {name} value={value ? value.toString() : ""} />
  {/if}
  <Popover.Root
    {open}
    onOpenChange={(next) => {
      open = next;
      onOpenChange?.(next);
    }}
  >
    <CoimDateField
      {id}
      value={datePart}
      {label}
      {helperText}
      {error}
      {disabled}
      {readonly}
      {required}
      onValueChange={updateDate}
    >
      {#snippet endAdornment()}
        <span class="ms-auto inline-flex shrink-0 items-center gap-0.5">
          {#if clearable && value && !disabled && !readonly}
            <button
              type="button"
              aria-label={`Clear ${label ?? "date and time"}`}
              class="text-text-secondary hover:text-error inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-sm bg-transparent transition-colors"
              onclick={(e) => {
                e.stopPropagation();
                value = undefined;
                onValueChange?.(undefined);
              }}
            >
              <CiCross size="small" />
            </button>
          {/if}
          <Popover.Trigger
            aria-label={openPickerLabel}
            {disabled}
            class="coim-date-trigger ms-0!"
          >
            <CiCalendarClock size="small" />
          </Popover.Trigger>
        </span>
      {/snippet}
    </CoimDateField>

    <Popover.Portal>
      <Popover.Content sideOffset={6} class="coim-calendar-card z-50 flex flex-col gap-3 outline-none">
        <CoimCalendar
          value={datePart}
          {disabled}
          {readonly}
          class="border-0 p-0 shadow-none"
          onValueChange={updateDate}
        />

        <div class="border-grey-100 flex items-end justify-between gap-3 border-t pt-3">
          <CoimTimeField
            value={timePart}
            label={timeLabel}
            {hourCycle}
            {disabled}
            {readonly}
            onValueChange={updateTime}
          />
          <button
            type="button"
            class="coim-btn coim-btn-contained coim-btn-size-small coim-btn-color-primary"
            onclick={() => {
              open = false;
              onOpenChange?.(false);
            }}
          >
            {doneLabel}
          </button>
        </div>
      </Popover.Content>
    </Popover.Portal>
  </Popover.Root>
</div>
