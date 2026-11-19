import { ref } from 'vue';

export type ToastKind = 'success' | 'error' | 'info' | 'warning';

export const toastMessage = ref<string | null>(null);
export const toastType = ref<ToastKind>('error');
export const toastDuration = ref<number | undefined>(undefined);
export const toastNonce = ref<number>(0);

export const showToast = (message: string, type: ToastKind = 'error', duration?: number) => {
  toastMessage.value = message;
  toastType.value = type;
  toastDuration.value = duration;
  toastNonce.value += 1;
};

export const clearToast = () => {
  toastMessage.value = null;
  toastDuration.value = undefined;
};
