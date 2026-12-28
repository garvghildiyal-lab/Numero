import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq: number, durationMs: number, type: OscillatorType = 'sine', gainVal = 0.04) {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(gainVal, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + durationMs / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000);
  } catch {
    // Ignore autoplay errors silently
  }
}

export function triggerTapFeedback(hapticsEnabled: boolean, soundEnabled: boolean) {
  if (hapticsEnabled && Platform.OS !== 'web') {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }
  if (soundEnabled && Platform.OS === 'web') {
    playTone(520, 42, 'triangle', 0.025);
  }
}

export function triggerSuccessFeedback(hapticsEnabled: boolean, soundEnabled: boolean) {
  if (hapticsEnabled && Platform.OS !== 'web') {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }
  if (soundEnabled && Platform.OS === 'web') {
    playTone(587.33, 90, 'sine', 0.04);
    setTimeout(() => playTone(880, 140, 'sine', 0.045), 65);
  }
}

export function triggerErrorFeedback(hapticsEnabled: boolean, soundEnabled: boolean) {
  if (hapticsEnabled && Platform.OS !== 'web') {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
  }
  if (soundEnabled && Platform.OS === 'web') {
    playTone(220, 130, 'sawtooth', 0.028);
    setTimeout(() => playTone(165, 160, 'sawtooth', 0.025), 80);
  }
}
