import { writable } from 'svelte/store';

function createThemeStore() {
  const stored = localStorage.getItem('theme') || 'dark';
  const { subscribe, set, update } = writable(stored);

  return {
    subscribe,
    toggle: () => {
      update((current) => {
        const newTheme = current === 'dark' ? 'light' : 'dark';
        localStorage.setItem('theme', newTheme);
        return newTheme;
      });
    },
    set: (theme) => {
      localStorage.setItem('theme', theme);
      set(theme);
    }
  };
}

export const themeStore = createThemeStore();
