import { mmkv, mmkvStorage } from '@/lib/storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type ThemeScheme = 'light' | 'dark';

const THEME_STORE_KEY = 'theme-store';

function getInitialColorScheme(): ThemeScheme {
  try {
    const raw = mmkv.getString(THEME_STORE_KEY);
    if (!raw) return 'light';
    const parsed = JSON.parse(raw) as { state?: { colorScheme?: ThemeScheme } };
    return parsed?.state?.colorScheme === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export interface ThemeStoreState {
  colorScheme: ThemeScheme;
  setColorScheme: (scheme: ThemeScheme) => void;
  toggleColorScheme: () => void;
}

export const useThemeStore = create<ThemeStoreState>()(
  persist(
    (set) => ({
      colorScheme: getInitialColorScheme(),
      setColorScheme: (colorScheme) => set({ colorScheme }),
      toggleColorScheme: () =>
        set((state) => ({
          colorScheme: state.colorScheme === 'light' ? 'dark' : 'light',
        })),
    }),
    {
      name: THEME_STORE_KEY,
      storage: createJSONStorage(() => mmkvStorage),
      partialize: (state) => ({ colorScheme: state.colorScheme }),
    },
  ),
);
