import AsyncStorage from '@react-native-async-storage/async-storage';
import { AccessibilityInfo, Platform } from 'react-native';
import { create } from 'zustand';

const STORAGE_KEY = 'numera:settings:v1';

interface SettingsState {
  lowGraphics: boolean;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  autoLock: boolean;
  playerName: string;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  setLowGraphics: (value: boolean) => void;
  toggleLowGraphics: () => void;
  toggleSound: () => void;
  toggleHaptics: () => void;
  setAutoLock: (value: boolean) => void;
  toggleAutoLock: () => void;
  setPlayerName: (name: string) => void;
}

function detectInitialReducedMotion(): boolean {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  return false;
}

async function persist(
  state: Pick<SettingsState, 'lowGraphics' | 'soundEnabled' | 'hapticsEnabled' | 'autoLock' | 'playerName'>
) {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors gracefully
  }
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  lowGraphics: detectInitialReducedMotion(),
  soundEnabled: true,
  hapticsEnabled: true,
  autoLock: true,
  playerName: 'Arena Pilot',
  hydrated: false,

  hydrate: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SettingsState>;
        set({
          lowGraphics:
            typeof parsed.lowGraphics === 'boolean'
              ? parsed.lowGraphics
              : detectInitialReducedMotion(),
          soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
          hapticsEnabled: typeof parsed.hapticsEnabled === 'boolean' ? parsed.hapticsEnabled : true,
          autoLock: typeof parsed.autoLock === 'boolean' ? parsed.autoLock : true,
          playerName:
            typeof parsed.playerName === 'string' && parsed.playerName.trim()
              ? parsed.playerName.trim()
              : 'Arena Pilot',
          hydrated: true,
        });
        return;
      }

      if (Platform.OS !== 'web') {
        const reduced = await AccessibilityInfo.isReduceMotionEnabled();
        set({ lowGraphics: reduced, hydrated: true });
      } else {
        set({ hydrated: true });
      }
    } catch {
      set({ hydrated: true });
    }
  },

  setLowGraphics: (value) => {
    set({ lowGraphics: value });
    const s = get();
    persist({
      lowGraphics: value,
      soundEnabled: s.soundEnabled,
      hapticsEnabled: s.hapticsEnabled,
      autoLock: s.autoLock,
      playerName: s.playerName,
    });
  },

  toggleLowGraphics: () => {
    get().setLowGraphics(!get().lowGraphics);
  },

  toggleSound: () => {
    const next = !get().soundEnabled;
    set({ soundEnabled: next });
    const s = get();
    persist({
      lowGraphics: s.lowGraphics,
      soundEnabled: next,
      hapticsEnabled: s.hapticsEnabled,
      autoLock: s.autoLock,
      playerName: s.playerName,
    });
  },

  toggleHaptics: () => {
    const next = !get().hapticsEnabled;
    set({ hapticsEnabled: next });
    const s = get();
    persist({
      lowGraphics: s.lowGraphics,
      soundEnabled: s.soundEnabled,
      hapticsEnabled: next,
      autoLock: s.autoLock,
      playerName: s.playerName,
    });
  },

  setAutoLock: (value) => {
    set({ autoLock: value });
    const s = get();
    persist({
      lowGraphics: s.lowGraphics,
      soundEnabled: s.soundEnabled,
      hapticsEnabled: s.hapticsEnabled,
      autoLock: value,
      playerName: s.playerName,
    });
  },

  toggleAutoLock: () => {
    get().setAutoLock(!get().autoLock);
  },

  setPlayerName: (name) => {
    const clean = name.trim().slice(0, 24) || 'Arena Pilot';
    set({ playerName: clean });
    const s = get();
    persist({
      lowGraphics: s.lowGraphics,
      soundEnabled: s.soundEnabled,
      hapticsEnabled: s.hapticsEnabled,
      autoLock: s.autoLock,
      playerName: clean,
    });
  },
}));
