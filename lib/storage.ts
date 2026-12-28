import { MMKVLoader } from 'react-native-mmkv-storage';
import type { StateStorage } from 'zustand/middleware';

export const mmkv = new MMKVLoader().initialize();

export const mmkvStorage: StateStorage = {
  getItem: (name) => mmkv.getString(name) ?? null,
  setItem: (name, value) => {
    mmkv.setString(name, value);
  },
  removeItem: (name) => {
    mmkv.removeItem(name);
  },
};
