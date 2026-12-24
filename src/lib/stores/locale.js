import { writable } from 'svelte/store';

function createLocaleStore() {
  const stored = localStorage.getItem('locale') || 'en';
  const { subscribe, set, update } = writable(stored);

  return {
    subscribe,
    set: (value) => {
      localStorage.setItem('locale', value);
      set(value);
    },
    toggle: () => {
      update(current => {
        const locales = ['en', 'ru', 'uk'];
        const currentIndex = locales.indexOf(current);
        const nextIndex = (currentIndex + 1) % locales.length;
        const next = locales[nextIndex];
        localStorage.setItem('locale', next);
        return next;
      });
    }
  };
}

export const locale = createLocaleStore();
