import { defineStore } from 'pinia';
import { ref, computed } from 'vue';

export const useToastStore = defineStore('toast', () => {
  const toasts = ref([]);

  let id = 0;
  const recentKeys = new Map();

  const add = ({ message, type = 'error', duration = 5000 }) => {
    const key = `${type}::${message}`;
    const now = Date.now();
    const lastShown = recentKeys.get(key);
    if (lastShown && now - lastShown < 2500) {
      return null;
    }
    recentKeys.set(key, now);
    if (recentKeys.size > 50) {
      const cutoff = now - 10000;
      for (const [k, t] of recentKeys.entries()) {
        if (t < cutoff) recentKeys.delete(k);
      }
    }

    const toastId = ++id;
    const toast = {
      id: toastId,
      message,
      type,
      duration,
    };
    toasts.value.push(toast);
    if (duration > 0) {
      setTimeout(() => {
        remove(toastId);
      }, duration);
    }
    return toastId;
  };

  const remove = (toastId) => {
    toasts.value = toasts.value.filter((t) => t.id !== toastId);
  };

  const clearAll = () => {
    toasts.value = [];
  };

  return {
    toasts,
    add,
    remove,
    clearAll,
  };
});
