<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import type { RecentFile } from "../core/recentFiles";

const props = defineProps<{ items: readonly RecentFile[]; disabled?: boolean }>();
const emit = defineEmits<{ select: [path: string]; clear: [] }>();

const root = ref<HTMLElement>();
const trigger = ref<HTMLButtonElement>();
const itemButtons = ref<HTMLButtonElement[]>([]);
const open = ref(false);
const activeIndex = ref(0);

function close(focus = false): void {
  open.value = false;
  if (focus) void nextTick(() => trigger.value?.focus());
}
function show(index = 0): void {
  if (props.disabled || !props.items.length) return;
  open.value = true;
  activeIndex.value = Math.max(0, Math.min(index, props.items.length - 1));
  void nextTick(() => itemButtons.value[activeIndex.value]?.focus());
}
function toggle(): void { open.value ? close() : show(); }
function choose(path: string): void { emit("select", path); close(true); }
function clear(): void { emit("clear"); close(true); }
function move(delta: number): void {
  const count = props.items.length;
  if (!count) return;
  activeIndex.value = (activeIndex.value + delta + count) % count;
  void nextTick(() => itemButtons.value[activeIndex.value]?.focus());
}
function triggerKeydown(event: KeyboardEvent): void {
  if (["ArrowDown", "Enter", " "].includes(event.key)) { event.preventDefault(); show(); }
  else if (event.key === "ArrowUp") { event.preventDefault(); show(props.items.length - 1); }
}
function itemKeydown(event: KeyboardEvent, path: string): void {
  if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); move(event.key === "ArrowDown" ? 1 : -1); }
  else if (event.key === "Enter" || event.key === " ") { event.preventDefault(); choose(path); }
  else if (event.key === "Escape") { event.preventDefault(); close(true); }
  else if (event.key === "Tab") { close(); }
}
function outside(event: PointerEvent): void { if (open.value && !root.value?.contains(event.target as Node)) close(); }
function escape(event: KeyboardEvent): void { if (open.value && event.key === "Escape") { event.preventDefault(); close(true); } }

watch(() => props.items.length, (count) => { if (!count && open.value) close(); });

onMounted(() => { document.addEventListener("pointerdown", outside); document.addEventListener("keydown", escape); });
onBeforeUnmount(() => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); });
</script>

<template>
  <div ref="root" class="relative shrink-0">
    <button
      ref="trigger"
      type="button"
      class="btn btn-ghost btn-sm gap-1.5 text-xs"
      aria-haspopup="menu"
      :aria-expanded="open"
      :aria-label="`最近打开 ${items.length} 个文件`"
      :disabled="disabled || !items.length"
      @click="toggle"
      @keydown="triggerKeydown"
    >
      <svg viewBox="0 0 20 20" class="size-4 text-base-content/70" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><circle cx="10" cy="10" r="7.2" /><path d="M10 6v4.3l2.8 1.7" /></svg>
      <span>最近</span>
      <svg viewBox="0 0 12 12" class="size-2.5 text-base-content/35 transition-transform duration-150" :class="{ 'rotate-180': open }" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m2.5 4.5 3.5 3 3.5-3" /></svg>
    </button>
    <Transition name="status-menu">
      <div
        v-if="open"
        class="absolute left-0 top-[calc(100%+0.35rem)] z-30 w-80 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-box border border-base-300 bg-base-100 p-1.5 text-xs shadow-xl shadow-base-content/10"
      >
        <p class="px-2 pb-1 pt-0.5 text-[10px] font-semibold tracking-[0.14em] text-base-content/40">最近打开</p>
        <ul role="menu" aria-label="最近打开的文件" class="flex w-full min-w-0 flex-col gap-0.5 p-0">
          <li v-for="(item, index) in items" :key="item.path" class="min-w-0">
            <button
              :ref="(element) => { if (element) itemButtons[index] = element as HTMLButtonElement }"
              type="button"
              role="menuitem"
              class="flex w-full min-w-0 flex-col items-start gap-0.5 overflow-hidden rounded-field px-2 py-1.5 text-left hover:bg-base-200 focus-visible:bg-base-200 focus-visible:outline-2 focus-visible:outline-primary"
              @click="choose(item.path)"
              @keydown="itemKeydown($event, item.path)"
            >
              <span class="w-full truncate text-xs">{{ item.name }}</span>
              <span class="w-full truncate text-[10px] text-base-content/40">{{ item.path }}</span>
            </button>
          </li>
        </ul>
        <div class="mt-1 border-t border-base-300/70 pt-1">
          <button type="button" class="flex h-7 w-full items-center justify-center rounded-field text-[10px] text-base-content/50 hover:bg-base-200 hover:text-base-content" @click="clear">清空最近打开</button>
        </div>
      </div>
    </Transition>
  </div>
</template>
