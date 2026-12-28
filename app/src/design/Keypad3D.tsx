import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';
import { CornerDownLeft, Delete, Zap } from 'lucide-react-native';
import { Button3D } from './Button3D';
import { COLORS, RADII } from './tokens';

export interface Keypad3DProps {
  onDigit: (digit: string) => void;
  onBackspace: () => void;
  onClear: () => void;
  onToggleSign: () => void;
  onSubmit: () => void;
  allowNegative?: boolean;
  disabled?: boolean;
  submitting?: boolean;
  canSubmit?: boolean;
  autoLock?: boolean;
  valueKey?: string;
  autoLockDelayMs?: number;
}

const DIGIT_ROWS = [
  ['7', '8', '9'],
  ['4', '5', '6'],
  ['1', '2', '3'],
] as const;

/**
 * Tactile raised 3D numeric keypad with native haptics and web keyboard bindings.
 */
export function Keypad3D({
  onDigit,
  onBackspace,
  onClear,
  onToggleSign,
  onSubmit,
  allowNegative = false,
  disabled = false,
  submitting = false,
  canSubmit = false,
  autoLock = false,
  valueKey = '',
  autoLockDelayMs = 900,
}: Keypad3DProps) {
  const onSubmitRef = useRef(onSubmit);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastAutoSubmittedRef = useRef<string | null>(null);
  const progress = useRef(new Animated.Value(0)).current;
  const [autoLockActive, setAutoLockActive] = useState(false);

  useEffect(() => {
    onSubmitRef.current = onSubmit;
  }, [onSubmit]);

  const cancelAutoLock = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    progress.stopAnimation();
    progress.setValue(0);
    setAutoLockActive(false);
  }, [progress]);

  // Reset guard whenever input becomes empty (e.g. cleared or new round)
  useEffect(() => {
    if (!valueKey || !canSubmit) {
      lastAutoSubmittedRef.current = null;
    }
  }, [valueKey, canSubmit]);

  // Debounced auto-lock for numeric keypad inputs (preserves zero-answer-leak security)
  useEffect(() => {
    cancelAutoLock();
    if (!autoLock || disabled || submitting || !canSubmit || !valueKey) return;
    if (lastAutoSubmittedRef.current === valueKey) return;

    setAutoLockActive(true);
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration: autoLockDelayMs,
      easing: Easing.linear,
      useNativeDriver: false,
    }).start();

    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      lastAutoSubmittedRef.current = valueKey;
      setAutoLockActive(false);
      onSubmitRef.current();
    }, autoLockDelayMs);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      progress.stopAnimation();
    };
  }, [autoLock, autoLockDelayMs, canSubmit, cancelAutoLock, disabled, progress, submitting, valueKey]);

  const handleManualSubmit = useCallback(() => {
    cancelAutoLock();
    lastAutoSubmittedRef.current = valueKey || '__manual__';
    onSubmitRef.current();
  }, [cancelAutoLock, valueKey]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const handler = (e: KeyboardEvent) => {
      if (disabled || submitting) return;
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        onDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        onBackspace();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClear();
      } else if (e.key === '-' && allowNegative) {
        e.preventDefault();
        onToggleSign();
      } else if (e.key === 'Enter' && canSubmit) {
        e.preventDefault();
        handleManualSubmit();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [
    allowNegative,
    canSubmit,
    disabled,
    handleManualSubmit,
    onBackspace,
    onClear,
    onDigit,
    onToggleSign,
    submitting,
  ]);

  return (
    <View style={styles.container}>
      {DIGIT_ROWS.map((row) => (
        <View key={row.join('-')} style={styles.row}>
          {row.map((digit) => (
            <View key={digit} style={styles.keyCell}>
              <Button3D
                testID={`keypad-${digit}`}
                label={digit}
                variant="slate"
                size="lg"
                depth={5}
                disabled={disabled || submitting}
                onPress={() => onDigit(digit)}
              />
            </View>
          ))}
        </View>
      ))}

      <View style={styles.row}>
        <View style={styles.keyCell}>
          {allowNegative ? (
            <Button3D
              testID="keypad-sign"
              label="+/−"
              variant="slate"
              size="lg"
              depth={5}
              disabled={disabled || submitting}
              onPress={onToggleSign}
            />
          ) : (
            <Button3D
              testID="keypad-clear"
              label="CLR"
              variant="slate"
              size="lg"
              depth={5}
              disabled={disabled || submitting}
              onPress={onClear}
            />
          )}
        </View>
        <View style={styles.keyCell}>
          <Button3D
            testID="keypad-0"
            label="0"
            variant="slate"
            size="lg"
            depth={5}
            disabled={disabled || submitting}
            onPress={() => onDigit('0')}
          />
        </View>
        <View style={styles.keyCell}>
          <Button3D
            testID="keypad-back"
            label=""
            accessibilityLabel="Backspace"
            icon={<Delete size={22} color={COLORS.textPrimary} />}
            variant="slate"
            size="lg"
            depth={5}
            disabled={disabled || submitting}
            onPress={onBackspace}
          />
        </View>
      </View>

      {autoLock && autoLockActive && !submitting ? (
        <View style={styles.autoLockWrap} testID="keypad-autolock-bar">
          <View style={styles.autoLockHeader}>
            <Zap size={12} color={COLORS.emerald} />
            <Text style={styles.autoLockText}>Auto-locking answer…</Text>
          </View>
          <View style={styles.autoLockTrack}>
            <Animated.View
              style={[
                styles.autoLockFill,
                {
                  width: progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0%', '100%'],
                  }),
                },
              ]}
            />
          </View>
        </View>
      ) : null}

      <Button3D
        testID="keypad-submit"
        label={submitting ? 'Checking...' : autoLock ? 'LOCK IN NOW' : 'LOCK IN'}
        icon={!submitting ? <CornerDownLeft size={19} color="#05202A" strokeWidth={2.6} /> : undefined}
        variant="emerald"
        size="lg"
        depth={6}
        disabled={disabled || !canSubmit}
        loading={submitting}
        onPress={handleManualSubmit}
        style={styles.submitBtn}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  keyCell: {
    flex: 1,
  },
  autoLockWrap: {
    gap: 5,
    paddingHorizontal: 2,
    marginTop: 2,
  },
  autoLockHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  autoLockText: {
    color: COLORS.emerald,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  autoLockTrack: {
    height: 4,
    width: '100%',
    borderRadius: RADII.pill,
    backgroundColor: '#162538',
    overflow: 'hidden',
  },
  autoLockFill: {
    height: '100%',
    borderRadius: RADII.pill,
    backgroundColor: COLORS.emerald,
  },
  submitBtn: {
    marginTop: 4,
  },
});
