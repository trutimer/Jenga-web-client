<template>
  <div 
    v-if="message" 
    role="alert"
    class="fixed top-4 left-4 right-4 sm:left-auto sm:right-4 sm:max-w-md z-[100] flex items-center gap-3 px-4 py-3 rounded-xl border shadow-xl transition-all duration-300 transform translate-y-0" 
    :class="type === 'success' 
      ? 'bg-emerald-50 text-emerald-900 border-emerald-200 animate-slide-in' 
      : type === 'info'
      ? 'bg-blue-50 text-blue-900 border-blue-200 animate-slide-in'
      : type === 'warning'
      ? 'bg-amber-50 text-amber-900 border-amber-300 animate-slide-in'
      : 'bg-rose-50 text-rose-900 border-rose-200 animate-slide-in'"
  >
    <Check v-if="type === 'success'" class="w-5 h-5 shrink-0 text-emerald-600" />
    <Info v-else-if="type === 'info'" class="w-5 h-5 shrink-0 text-blue-600" />
    <Clock v-else-if="type === 'warning'" class="w-5 h-5 shrink-0 text-amber-600" />
    <AlertCircle v-else class="w-5 h-5 shrink-0 text-rose-600" />
    <span class="text-sm font-semibold flex-1 leading-snug break-words">{{ message }}</span>
    <button
      type="button"
      @click="handleDismiss"
      class="p-1 rounded-lg opacity-70 hover:opacity-100 hover:bg-black/5 transition-opacity shrink-0 cursor-pointer border-0 bg-transparent text-current"
      aria-label="Dismiss notification"
    >
      <X class="w-4 h-4" />
    </button>
  </div>
</template>

<script setup lang="ts">
import { watch, onUnmounted } from 'vue';
import { Check, AlertCircle, Info, Clock, X } from 'lucide-vue-next';

const props = withDefaults(defineProps<{
  message: string | null;
  type?: 'success' | 'error' | 'info' | 'warning';
  duration?: number;
  trigger?: number;
  onClose?: () => void;
}>(), {
  type: 'success',
  duration: undefined,
  trigger: 0,
  onClose: undefined
});

const emit = defineEmits<{
  (e: 'close'): void;
}>();

let timer: any = null;

const handleDismiss = () => {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
  props.onClose?.();
  emit('close');
};

const getEffectiveDuration = () => {
  if (typeof props.duration === 'number' && props.duration > 0) {
    return props.duration;
  }
  return props.type === 'success' ? 3500 : 6000;
};

const startTimer = () => {
  if (timer) clearTimeout(timer);
  if (!props.message) return;
  timer = setTimeout(() => {
    handleDismiss();
  }, getEffectiveDuration());
};

watch(() => [props.message, props.trigger], startTimer, { immediate: true });

onUnmounted(() => {
  if (timer) clearTimeout(timer);
});
</script>
