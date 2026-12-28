import React, { useEffect } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { CornerDownLeft, Delete } from 'lucide-react-native';
import { Button3D } from './Button3D';
import { COLORS } from './tokens';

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
}: Keypad3DProps) {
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
        onSubmit();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [allowNegative, canSubmit, disabled, onBackspace, onClear, onDigit, onSubmit, onToggleSign, submitting]);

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

      <Button3D
        testID="keypad-submit"
        label={submitting ? 'Checking...' : 'LOCK IN'}
        icon={!submitting ? <CornerDownLeft size={19} color="#05202A" strokeWidth={2.6} /> : undefined}
        variant="emerald"
        size="lg"
        depth={6}
        disabled={disabled || !canSubmit}
        loading={submitting}
        onPress={onSubmit}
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
  submitBtn: {
    marginTop: 4,
  },
});
