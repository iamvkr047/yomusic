import { create } from 'zustand';

import {
  clearKeepListening,
  getTopKeepListening,
  type KeepListeningItem,
  removeKeepListening,
} from '@/lib/keepListening';
import showToast from '@/lib/showToast';

export interface SuggestionsStoreState {
  // Frozen snapshot loaded once per app session from raw MMKV.
  // Background score updates never mutate this store, avoiding Home re-renders.
  homeSuggestions: KeepListeningItem[];
  removeSuggestion: (videoId: string) => void;
  clearSuggestions: () => void;
}

export const useSuggestionsStore = create<SuggestionsStoreState>()((set) => ({
  homeSuggestions: getTopKeepListening(10),

  removeSuggestion: (videoId) => {
    removeKeepListening(videoId);
    set((state) => ({
      homeSuggestions: state.homeSuggestions.filter(
        (item) => item.videoId !== videoId,
      ),
    }));
    showToast('Removed from suggestions');
  },

  clearSuggestions: () => {
    clearKeepListening();
    set({ homeSuggestions: [] });
    showToast('Suggestions cleared');
  },
}));
