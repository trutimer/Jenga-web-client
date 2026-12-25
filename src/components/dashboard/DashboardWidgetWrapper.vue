<template>
  <div
    :draggable="isEditMode"
    @dragstart="onDragStart"
    @dragover.prevent="onDragOver"
    @dragleave="onDragLeave"
    @drop.prevent="onDrop"
    @dragend="onDragEnd"
    @click="handleCardClick"
    class="relative flex flex-col transition-all duration-200 group/widget"
    :class="[
      spanClass,
      heightClass,
      isEditMode
        ? 'rounded-2xl ring-2 ring-dashed ring-primary/40 hover:ring-primary bg-surface-container-low/20 p-1 -m-1 select-none'
        : clickable
          ? 'cursor-pointer'
          : '',
      isDragTarget ? 'ring-2 ring-solid ring-primary scale-[1.01] bg-primary/5' : '',
      isDragging ? 'opacity-50 scale-[0.98]' : ''
    ]"
  >
    <!-- Edit Mode Floating Toolbar -->
    <div
      v-if="isEditMode"
      @click.stop
      class="flex flex-wrap items-center justify-between gap-1.5 px-2.5 py-1.5 mb-1.5 rounded-xl bg-surface-container-highest/95 border border-outline-variant/80 shadow-sm text-[10px] font-mono z-20"
    >
      <!-- Left: Drag Handle + Nudge -->
      <div class="flex items-center gap-1">
        <span
          class="inline-flex items-center gap-1 text-primary font-black cursor-grab active:cursor-grabbing px-1 py-0.5 rounded hover:bg-primary/10"
          :title="$t('dashboardCustom.dragToMove')"
        >
          <GripVertical class="w-3.5 h-3.5" />
          <span class="hidden sm:inline uppercase tracking-wider truncate max-w-[110px]">
            {{ label }}
          </span>
        </span>

        <button
          type="button"
          @click.stop="$emit('nudge', widgetId, -1)"
          class="p-1 rounded-md hover:bg-surface text-on-surface-variant hover:text-primary cursor-pointer transition-colors"
          :title="$t('dashboardCustom.moveBack')"
        >
          <ChevronLeft class="w-3 h-3" />
        </button>
        <button
          type="button"
          @click.stop="$emit('nudge', widgetId, 1)"
          class="p-1 rounded-md hover:bg-surface text-on-surface-variant hover:text-primary cursor-pointer transition-colors"
          :title="$t('dashboardCustom.moveForward')"
        >
          <ChevronRight class="w-3 h-3" />
        </button>
      </div>

      <!-- Right: Scale Presets + Height + Hide -->
      <div class="flex items-center gap-1.5">
        <!-- Width Scale Pills -->
        <div class="flex items-center bg-surface-container-low rounded-lg p-0.5 border border-outline-variant/50">
          <button
            v-for="opt in allowedSpanOptions"
            :key="opt.span"
            type="button"
            @click.stop="$emit('resize', widgetId, opt.span, height)"
            class="px-1.5 py-0.5 rounded-md font-bold transition-all cursor-pointer"
            :class="colSpan === opt.span ? 'bg-primary text-on-primary shadow-xs' : 'text-on-surface-variant hover:text-on-surface'"
            :title="`${opt.label} (${opt.span}/12)`"
          >
            {{ opt.label }}
          </button>
        </div>

        <!-- Height Toggle -->
        <div class="hidden sm:flex items-center bg-surface-container-low rounded-lg p-0.5 border border-outline-variant/50">
          <button
            v-for="h in heightOptions"
            :key="h.key"
            type="button"
            @click.stop="$emit('resize', widgetId, colSpan, h.key)"
            class="px-1.5 py-0.5 rounded-md font-bold transition-all cursor-pointer"
            :class="height === h.key ? 'bg-surface text-primary shadow-xs' : 'text-on-surface-variant hover:text-on-surface'"
            :title="h.title"
          >
            {{ h.label }}
          </button>
        </div>

        <!-- Hide Button -->
        <button
          type="button"
          @click.stop="$emit('hide', widgetId)"
          class="p-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 border border-rose-500/20 cursor-pointer transition-colors"
          :title="$t('dashboardCustom.hideWidget')"
        >
          <EyeOff class="w-3.5 h-3.5" />
        </button>
      </div>
    </div>

    <!-- Subtle Drill-Down Affordance in Normal Mode -->
    <div
      v-if="!isEditMode && clickable"
      class="pointer-events-none absolute top-2.5 right-2.5 z-20 opacity-0 group-hover/widget:opacity-100 transition-opacity duration-200"
    >
      <span class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-surface-container-highest/90 border border-outline-variant/60 text-[9px] font-mono font-bold text-primary shadow-xs">
        <ArrowUpRight class="w-3 h-3" />
      </span>
    </div>

    <!-- Actual Widget Content -->
    <div class="flex-1 flex flex-col [&>*]:flex-1" :class="isEditMode ? 'pointer-events-none opacity-95' : ''">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { GripVertical, ChevronLeft, ChevronRight, EyeOff, ArrowUpRight } from 'lucide-vue-next';
import type { WidgetColSpan, WidgetHeight } from '../../composables/useDashboardLayout';

const props = withDefaults(
  defineProps<{
    widgetId: string;
    label: string;
    colSpan: WidgetColSpan;
    minColSpan?: WidgetColSpan;
    maxColSpan?: WidgetColSpan;
    height?: WidgetHeight;
    isEditMode: boolean;
    clickable?: boolean;
  }>(),
  {
    minColSpan: 3,
    maxColSpan: 12,
    height: 'standard',
    clickable: false,
  }
);

const emit = defineEmits<{
  (e: 'drilldown', id: string): void;
  (e: 'hide', id: string): void;
  (e: 'resize', id: string, colSpan: WidgetColSpan, height: WidgetHeight): void;
  (e: 'move', fromId: string, toId: string): void;
  (e: 'nudge', id: string, direction: -1 | 1): void;
}>();

const isDragging = ref(false);
const isDragTarget = ref(false);

const SPAN_CLASS_MAP: Record<WidgetColSpan, string> = {
  3: 'col-span-12 sm:col-span-6 lg:col-span-3',
  4: 'col-span-12 sm:col-span-6 lg:col-span-4',
  6: 'col-span-12 lg:col-span-6',
  8: 'col-span-12 lg:col-span-8',
  12: 'col-span-12',
};

const spanClass = computed(() => SPAN_CLASS_MAP[props.colSpan] || SPAN_CLASS_MAP[3]);

const heightClass = computed(() => {
  if (props.height === 'compact') return 'min-h-[104px]';
  if (props.height === 'tall') return 'min-h-[210px]';
  return '';
});

const allSpanOptions: Array<{ span: WidgetColSpan; label: string }> = [
  { span: 3, label: '1/4' },
  { span: 4, label: '1/3' },
  { span: 6, label: '1/2' },
  { span: 8, label: '2/3' },
  { span: 12, label: 'Full' },
];

const allowedSpanOptions = computed(() =>
  allSpanOptions.filter((o) => o.span >= props.minColSpan && o.span <= props.maxColSpan)
);

const heightOptions: Array<{ key: WidgetHeight; label: string; title: string }> = [
  { key: 'compact', label: 'S', title: 'Compact height' },
  { key: 'standard', label: 'M', title: 'Standard height' },
  { key: 'tall', label: 'L', title: 'Tall height' },
];

const handleCardClick = () => {
  if (props.isEditMode || !props.clickable) return;
  emit('drilldown', props.widgetId);
};

const onDragStart = (e: DragEvent) => {
  if (!props.isEditMode) return;
  isDragging.value = true;
  if (e.dataTransfer) {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', props.widgetId);
  }
};

const onDragOver = (e: DragEvent) => {
  if (!props.isEditMode) return;
  if (e.dataTransfer) {
    e.dataTransfer.dropEffect = 'move';
  }
  isDragTarget.value = true;
};

const onDragLeave = () => {
  isDragTarget.value = false;
};

const onDrop = (e: DragEvent) => {
  isDragTarget.value = false;
  if (!props.isEditMode) return;
  const fromId = e.dataTransfer?.getData('text/plain');
  if (fromId && fromId !== props.widgetId) {
    emit('move', fromId, props.widgetId);
  }
};

const onDragEnd = () => {
  isDragging.value = false;
  isDragTarget.value = false;
};
</script>
