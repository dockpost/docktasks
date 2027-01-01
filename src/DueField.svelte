<script lang="ts">
  import { locale, t } from "./i18n.svelte";
  import { addDays, addMonths, formatDay, isoDate, monthDays, parseDate, readDay, startOfDay } from "./days";

  let {
    value = $bindable(),
    label,
  }: {
    /** `2026-12-24`; empty for no day, and while what is typed is none. */
    value: string;
    label: string;
  } = $props();

  const id = $props.id();

  let input: HTMLInputElement | undefined = $state();
  let popup: HTMLElement | undefined = $state();
  let typing = $state(false);
  let typed = $state("");
  /** Where the month opens; closed while null. */
  let at: { left: number; top?: number; bottom?: number } | null = $state(null);
  /** The month on show. */
  let month = $state(new Date());

  const bad = $derived(!value && typed.trim() !== "");
  // The form does not save what it could not read.
  $effect(() => input?.setCustomValidity(bad ? t("form.badDue") : ""));

  const text = $derived(typing || !value ? typed : formatDay(value, locale()));

  function open() {
    if (!input) return;
    const box = input.getBoundingClientRect();
    // Upwards where there is more room.
    at = box.bottom + 260 > innerHeight && box.top > innerHeight - box.bottom ? { left: box.left, bottom: innerHeight - box.top + 4 } : { left: box.left, top: box.bottom + 4 };
    month = value ? parseDate(value) : new Date();
  }

  function set(next: string) {
    value = next;
    if (next) month = parseDate(next);
  }

  function type() {
    typing = true;
    typed = input!.value;
    // Out of the way of the next field.
    at = null;
    set(readDay(typed, locale(), month) ?? "");
  }

  function choose(next: string) {
    typing = false;
    typed = "";
    set(next);
    at = null;
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.key === "Escape" && at) {
      // Closes the month only, not the form around it.
      event.stopPropagation();
      at = null;
    } else if (event.key === "Enter" && at) {
      event.preventDefault();
      at = null;
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const by = event.key === "ArrowDown" ? 1 : -1;
      if (!at) return open();
      typing = false;
      set(isoDate(addDays(value ? parseDate(value) : startOfDay(new Date()), by)));
    }
  }
</script>

<!-- What scrolls or resizes around the field leaves the month behind. -->
<svelte:window onresize={() => (at = null)} />

<input
  bind:this={input}
  value={text}
  type="text"
  autocomplete="off"
  spellcheck="false"
  role="combobox"
  aria-label={label}
  aria-expanded={at !== null}
  aria-controls="{id}-popup"
  aria-haspopup="grid"
  aria-invalid={bad}
  placeholder={t("form.noDue")}
  oninput={type}
  onfocus={(e) => e.currentTarget.select()}
  onmousedown={(e) => {
    // Typing replaces what is there: the first click selects it all and places no cursor.
    if (document.activeElement === e.currentTarget) return;
    e.preventDefault();
    e.currentTarget.focus();
  }}
  onclick={() => at ?? open()}
  onblur={() => {
    at = null;
    if (value) typing = false;
  }}
  {onkeydown}
/>

{#if at}
  <!-- The field keeps the focus while the pointer is in here. -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    class="popup"
    id="{id}-popup"
    bind:this={popup}
    style:left="{at.left}px"
    style:top={at.top === undefined ? undefined : `${at.top}px`}
    style:bottom={at.bottom === undefined ? undefined : `${at.bottom}px`}
    onmousedown={(e) => e.preventDefault()}
  >
    <div class="month">
      <button type="button" tabindex="-1" aria-label={t("previous")} onclick={() => (month = addMonths(month, -1))}>‹</button>
      <strong>{month.toLocaleDateString(locale(), { month: "long", year: "numeric" })}</strong>
      <button type="button" tabindex="-1" aria-label={t("next")} onclick={() => (month = addMonths(month, 1))}>›</button>
    </div>
    <div class="days">
      {#each monthDays(month).slice(0, 7) as day (day.getTime())}
        <span>{day.toLocaleDateString(locale(), { weekday: "narrow" })}</span>
      {/each}
      {#each monthDays(month) as day (day.getTime())}
        {@const iso = isoDate(day)}
        <button
          type="button"
          tabindex="-1"
          class:other={day.getMonth() !== month.getMonth()}
          class:today={iso === isoDate(new Date())}
          class:chosen={iso === value}
          aria-pressed={iso === value}
          aria-label={day.toLocaleDateString(locale(), { dateStyle: "full" })}
          onclick={() => choose(iso)}>{day.getDate()}</button
        >
      {/each}
    </div>
  </div>
{/if}

<style>
  input {
    font: inherit;
    color: var(--ink);
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 8px;
    padding: 7px 10px;
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
  }
  input[aria-invalid="true"] {
    border-color: #c0392b;
  }
  .popup {
    position: fixed;
    z-index: 11;
    padding: 6px;
    border: 1px solid var(--line);
    border-radius: 8px;
    background: var(--paper);
    box-shadow: var(--shadow);
  }
  button {
    font: inherit;
    color: var(--ink);
    background: none;
    border: 0;
    border-radius: 6px;
    padding: 4px 10px;
    cursor: pointer;
  }
  button:hover {
    background: var(--line);
  }
  .month {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-bottom: 4px;
  }
  .days {
    display: grid;
    grid-template-columns: repeat(7, 30px);
    text-align: center;
  }
  .days span {
    color: var(--muted);
    font-size: 11px;
  }
  .days button {
    padding: 4px 0;
  }
  .other {
    color: var(--muted);
  }
  .today {
    color: var(--accent);
    font-weight: 600;
  }
  button.chosen,
  button.chosen:hover {
    background: var(--accent);
    color: var(--paper);
  }
</style>
