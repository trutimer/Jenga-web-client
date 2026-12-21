<template>
  <input
    ref="inputEl"
    :type="enabled ? 'text' : 'number'"
    inputmode="decimal"
    :value="enabled ? displayValue : (modelValue ?? '')"
    @keydown="handleKeyDown"
    @input="handleInput"
    @focus="handleFocus"
    @blur="handleBlur"
    @change="emit('change', $event)"
  />
</template>

<script setup lang="ts" generic="T extends number | string | null | undefined = number | string">
import { ref, watch, nextTick } from 'vue';
import {
  sanitizeRawMoney,
  formatMoneyWithCommas,
  formatModelValueToMoney,
  finalizeCleanMoneyOnBlur,
  computeCursorPosAfterFormat
} from '../../utils/moneyInput';

const props = withDefaults(defineProps<{
  modelValue?: T;
  modelModifiers?: { number?: boolean; trim?: boolean };
  enabled?: boolean;
}>(), {
  modelModifiers: () => ({}),
  enabled: true
});

const emit = defineEmits<{
  (e: 'update:modelValue', value: T): void;
  (e: 'input', event: Event): void;
  (e: 'focus', event: FocusEvent): void;
  (e: 'blur', event: FocusEvent): void;
  (e: 'change', event: Event): void;
}>();

const inputEl = ref<HTMLInputElement | null>(null);
const isFocused = ref(false);
const displayValue = ref<string>(props.enabled ? formatModelValueToMoney(props.modelValue) : '');

const toEmittedValue = (clean: string): T => {
  if (clean === '') return '' as T;
  if (props.modelModifiers?.number) {
    const parsed = parseFloat(clean);
    return (Number.isNaN(parsed) ? '' : parsed) as T;
  }
  return clean as T;
};

watch(
  () => [props.modelValue, props.enabled] as const,
  ([newVal, isEnabled]) => {
    if (!isEnabled) return;

    const currentClean = sanitizeRawMoney(displayValue.value);
    if (isFocused.value) {
      if (props.modelModifiers?.number) {
        if (newVal === '' || newVal === null || newVal === undefined) {
          if (currentClean === '') return;
        } else {
          const parsedCurrent = currentClean === '' ? NaN : parseFloat(currentClean);
          const parsedNew = typeof newVal === 'number' ? newVal : parseFloat(String(newVal));
          if (!Number.isNaN(parsedCurrent) && parsedCurrent === parsedNew) {
            return;
          }
        }
      } else {
        if (String(newVal ?? '') === currentClean) {
          return;
        }
      }
    }

    displayValue.value = formatModelValueToMoney(newVal);
  }
);

const applyFormattedInput = (raw: string, rawCursorPos: number | null, sourceEvent: Event) => {
  const el = inputEl.value;
  const clean = sanitizeRawMoney(raw);
  const formatted = formatMoneyWithCommas(clean);

  displayValue.value = formatted;
  if (el && el.value !== formatted) {
    el.value = formatted;
  }

  emit('update:modelValue', toEmittedValue(clean));

  if (el && rawCursorPos !== null && document.activeElement === el) {
    const nextCursor = computeCursorPosAfterFormat(raw, rawCursorPos, formatted);
    nextTick(() => {
      if (document.activeElement === el) {
        try {
          el.setSelectionRange(nextCursor, nextCursor);
        } catch {
          // Ignore selection errors on unsupported input types
        }
      }
    });
  }

  emit('input', sourceEvent);
};

const handleKeyDown = (e: KeyboardEvent) => {
  if (!props.enabled) return;
  const el = e.target as HTMLInputElement;
  const start = el.selectionStart;
  const end = el.selectionEnd;
  if (start === null || end === null || start !== end) return;

  // Allow Backspace immediately after a comma to delete the preceding digit instead of getting stuck
  if (e.key === 'Backspace' && start >= 2 && el.value[start - 1] === ',') {
    e.preventDefault();
    const modifiedRaw = el.value.slice(0, start - 2) + el.value.slice(start);
    applyFormattedInput(modifiedRaw, start - 2, e);
    return;
  }

  // Allow Delete immediately before a comma to delete the following digit
  if (e.key === 'Delete' && start < el.value.length - 1 && el.value[start] === ',') {
    e.preventDefault();
    const modifiedRaw = el.value.slice(0, start) + el.value.slice(start + 2);
    applyFormattedInput(modifiedRaw, start, e);
  }
};

const handleInput = (e: Event) => {
  const el = e.target as HTMLInputElement;
  if (!props.enabled) {
    const rawVal = el.value;
    if (props.modelModifiers?.number) {
      if (rawVal === '') {
        emit('update:modelValue', '' as T);
      } else {
        const n = parseFloat(rawVal);
        emit('update:modelValue', (Number.isNaN(n) ? rawVal : n) as T);
      }
    } else {
      emit('update:modelValue', rawVal as T);
    }
    emit('input', e);
    return;
  }

  applyFormattedInput(el.value, el.selectionStart, e);
};

const handleFocus = (e: FocusEvent) => {
  isFocused.value = true;
  emit('focus', e);
};

const handleBlur = (e: FocusEvent) => {
  isFocused.value = false;
  if (props.enabled) {
    const clean = finalizeCleanMoneyOnBlur(sanitizeRawMoney(displayValue.value));
    const formatted = formatMoneyWithCommas(clean);
    displayValue.value = formatted;
    if (inputEl.value && inputEl.value.value !== formatted) {
      inputEl.value.value = formatted;
    }
    emit('update:modelValue', toEmittedValue(clean));
  }
  emit('blur', e);
};
</script>
