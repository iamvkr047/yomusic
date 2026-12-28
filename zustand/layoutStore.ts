import { create } from 'zustand';

interface LayoutStoreState {
  tabBarHeight: number;
  setTabBarHeight: (height: number) => void;
}

export const useLayoutStore = create<LayoutStoreState>((set) => ({
  tabBarHeight: 0,
  setTabBarHeight: (height) =>
    set((state) => (state.tabBarHeight === height ? state : { tabBarHeight: height })),
}));
