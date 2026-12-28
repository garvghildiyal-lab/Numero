import type {
  BalanceScalePublicPayload,
  CipherFlashPublicPayload,
  EchoMatrixPublicPayload,
  GridSlidePublicPayload,
  PathLinkPublicPayload,
  RuleBreakerPublicPayload,
  SubmittedAnswerValue,
  TargetSumPublicPayload,
} from '@numera/shared';
import { CheckCircle2, Eye, EyeOff, RotateCcw } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Button3D } from '../../design/Button3D';
import { Keypad3D } from '../../design/Keypad3D';
import { COLORS, RADII } from '../../design/tokens';

function getAdjacent3(idx: number): number[] {
  const r = Math.floor(idx / 3);
  const c = idx % 3;
  const out: number[] = [];
  if (r > 0) out.push((r - 1) * 3 + c);
  if (r < 2) out.push((r + 1) * 3 + c);
  if (c > 0) out.push(r * 3 + (c - 1));
  if (c < 2) out.push(r * 3 + (c + 1));
  return out;
}

function isOrthogonal4(a: number, b: number): boolean {
  const ar = Math.floor(a / 4);
  const ac = a % 4;
  const br = Math.floor(b / 4);
  const bc = b % 4;
  return Math.abs(ar - br) + Math.abs(ac - bc) === 1;
}

/* ---------- 1. TARGET SUM (MATH) ---------- */
export function TargetSumView({
  payload,
  submitting,
  autoLock = true,
  onSubmit,
}: {
  payload: TargetSumPublicPayload;
  submitting: boolean;
  autoLock?: boolean;
  onSubmit: (ans: SubmittedAnswerValue) => void;
}) {
  const [selected, setSelected] = useState<number[]>([]);
  const autoSubmittedRef = useRef(false);

  useEffect(() => {
    setSelected([]);
    autoSubmittedRef.current = false;
  }, [payload]);

  const currentSum = selected.reduce((acc, idx) => acc + (payload.tiles[idx] ?? 0), 0);
  const matched = selected.length > 0 && currentSum === payload.target;

  const toggle = (idx: number) => {
    if (submitting || autoSubmittedRef.current) return;
    const next = selected.includes(idx)
      ? selected.filter((i) => i !== idx)
      : [...selected, idx];
    setSelected(next);

    const nextSum = next.reduce((acc, i) => acc + (payload.tiles[i] ?? 0), 0);
    if (autoLock && next.length > 0 && nextSum === payload.target) {
      autoSubmittedRef.current = true;
      onSubmit(next);
    }
  };

  return (
    <View style={styles.gameCol}>
      <View style={styles.targetBanner}>
        <Text style={styles.miniLabel}>TARGET</Text>
        <Text style={[styles.bigTarget, { color: COLORS.cyan }]}>{payload.target}</Text>
        <Text
          style={[
            styles.sumStatus,
            { color: matched ? COLORS.emerald : COLORS.textSecondary },
          ]}
        >
          Current sum: {currentSum} {matched ? '· Exact Match!' : ''}
        </Text>
      </View>

      <View style={styles.tileGrid4}>
        {payload.tiles.map((val, idx) => {
          const isSel = selected.includes(idx);
          return (
            <Pressable
              key={`${idx}-${val}`}
              onPress={() => toggle(idx)}
              style={[
                styles.sumTile,
                isSel && {
                  backgroundColor: COLORS.cyanSoft,
                  borderColor: COLORS.cyan,
                },
              ]}
            >
              <Text style={[styles.sumTileText, isSel && { color: COLORS.cyan }]}>
                {val > 0 ? `+${val}` : val}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.actionRow}>
        <Button3D
          label="Clear"
          variant="slate"
          size="md"
          disabled={submitting || selected.length === 0}
          onPress={() => setSelected([])}
          style={{ flex: 0.5 }}
        />
        <Button3D
          label={
            matched && autoLock
              ? 'AUTO-LOCKING...'
              : autoLock
                ? 'Auto-lock on match'
                : 'LOCK IN'
          }
          variant={matched ? 'emerald' : 'cyan'}
          size="md"
          loading={submitting}
          disabled={selected.length === 0}
          onPress={() => {
            if (autoSubmittedRef.current) return;
            autoSubmittedRef.current = true;
            onSubmit(selected);
          }}
          style={{ flex: 1 }}
        />
      </View>
    </View>
  );
}

/* ---------- 2. GRID SLIDE (PUZZLE) ---------- */
export function GridSlideView({
  payload,
  submitting,
  autoLock = true,
  onSubmit,
}: {
  payload: GridSlidePublicPayload;
  submitting: boolean;
  autoLock?: boolean;
  onSubmit: (ans: SubmittedAnswerValue) => void;
}) {
  const [board, setBoard] = useState<number[]>(payload.board);
  const [moves, setMoves] = useState<number[]>([]);
  const autoSubmittedRef = useRef(false);

  useEffect(() => {
    setBoard(payload.board);
    setMoves([]);
    autoSubmittedRef.current = false;
  }, [payload]);

  const solved = [1, 2, 3, 4, 5, 6, 7, 8, 0].every((v, i) => board[i] === v);

  const tapTile = (idx: number) => {
    if (submitting || solved || autoSubmittedRef.current) return;
    const emptyIdx = board.indexOf(0);
    if (!getAdjacent3(emptyIdx).includes(idx)) return;
    const next = [...board];
    [next[emptyIdx], next[idx]] = [next[idx], next[emptyIdx]];
    const nextMoves = [...moves, idx];
    setBoard(next);
    setMoves(nextMoves);

    if (autoLock && [1, 2, 3, 4, 5, 6, 7, 8, 0].every((v, i) => next[i] === v)) {
      autoSubmittedRef.current = true;
      onSubmit(nextMoves);
    }
  };

  return (
    <View style={styles.gameCol}>
      <View style={styles.metaStrip}>
        <Text style={styles.sumStatus}>Goal: 1–8 in order (empty bottom-right)</Text>
        <Text style={[styles.sumStatus, { color: COLORS.amber }]}>Moves: {moves.length}</Text>
      </View>

      <View style={styles.slideGrid}>
        {board.map((num, idx) => {
          const isEmpty = num === 0;
          const emptyIdx = board.indexOf(0);
          const movable = !isEmpty && getAdjacent3(emptyIdx).includes(idx);
          const rightSpot = !isEmpty && num === idx + 1;
          return (
            <Pressable
              key={idx}
              onPress={() => tapTile(idx)}
              style={[
                styles.slideCell,
                isEmpty && styles.slideEmpty,
                !isEmpty && rightSpot && { borderColor: COLORS.emerald },
                movable && !rightSpot && { borderColor: COLORS.amber },
              ]}
            >
              {!isEmpty ? (
                <Text
                  style={[
                    styles.slideNum,
                    rightSpot && { color: COLORS.emerald },
                  ]}
                >
                  {num}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>

      <View style={styles.actionRow}>
        <Button3D
          label="Reset Board"
          icon={<RotateCcw size={15} color={COLORS.textPrimary} />}
          variant="slate"
          size="md"
          disabled={submitting || moves.length === 0}
          onPress={() => {
            setBoard(payload.board);
            setMoves([]);
          }}
          style={{ flex: 1 }}
        />
        <Button3D
          label={solved ? (autoLock ? 'AUTO-LOCKING...' : 'SOLVED! LOCK IN') : 'Submit Moves'}
          variant="amber"
          size="md"
          loading={submitting}
          disabled={!solved}
          onPress={() => {
            if (autoSubmittedRef.current) return;
            autoSubmittedRef.current = true;
            onSubmit(moves);
          }}
          style={{ flex: 1 }}
        />
      </View>
    </View>
  );
}

/* ---------- 3. PATH LINK (PUZZLE) ---------- */
export function PathLinkView({
  payload,
  submitting,
  autoLock = true,
  onSubmit,
}: {
  payload: PathLinkPublicPayload;
  submitting: boolean;
  autoLock?: boolean;
  onSubmit: (ans: SubmittedAnswerValue) => void;
}) {
  const [activePairId, setActivePairId] = useState<number>(payload.pairs[0]?.id ?? 1);
  const [paths, setPaths] = useState<Record<string, number[]>>({});
  const autoSubmittedRef = useRef(false);

  useEffect(() => {
    setActivePairId(payload.pairs[0]?.id ?? 1);
    const init: Record<string, number[]> = {};
    for (const p of payload.pairs) {
      init[String(p.id)] = [p.endpoints[0]];
    }
    setPaths(init);
    autoSubmittedRef.current = false;
  }, [payload]);

  const ownerOfCell = (cell: number): { color: string; label?: string; isEndpoint: boolean } | null => {
    for (const p of payload.pairs) {
      if (p.endpoints.includes(cell)) {
        return { color: p.color, label: p.label, isEndpoint: true };
      }
      if ((paths[String(p.id)] ?? []).includes(cell)) {
        return { color: p.color, isEndpoint: false };
      }
    }
    return null;
  };

  const checkPairComplete = (pId: number, pathMap: Record<string, number[]>) => {
    const pair = payload.pairs.find((p) => p.id === pId);
    const path = pathMap[String(pId)] ?? [];
    if (!pair || path.length < 2) return false;
    return path[0] === pair.endpoints[0] && path[path.length - 1] === pair.endpoints[1];
  };

  const isPairComplete = (pId: number) => checkPairComplete(pId, paths);

  const allComplete = payload.pairs.every((p) => checkPairComplete(p.id, paths));

  const tapCell = (cell: number) => {
    if (submitting || autoSubmittedRef.current) return;
    // Allow switching active pair by tapping its starting/ending endpoint if not currently extending it
    const epPair = payload.pairs.find((p) => p.endpoints[0] === cell);
    if (epPair && epPair.id !== activePairId) {
      setActivePairId(epPair.id);
      return;
    }

    const activePair = payload.pairs.find((p) => p.id === activePairId);
    if (!activePair) return;
    const key = String(activePairId);
    const curPath = paths[key] ?? [activePair.endpoints[0]];
    const last = curPath[curPath.length - 1];

    // Undo if tapping previous cell
    if (curPath.length >= 2 && curPath[curPath.length - 2] === cell) {
      setPaths((prev) => ({ ...prev, [key]: curPath.slice(0, -1) }));
      return;
    }

    if (!isOrthogonal4(last, cell)) return;

    // Prevent crossing another pair's path or endpoint
    for (const p of payload.pairs) {
      if (p.id === activePairId) continue;
      if (p.endpoints.includes(cell) || (paths[String(p.id)] ?? []).includes(cell)) {
        return;
      }
    }
    if (curPath.includes(cell)) return;

    const nextPath = [...curPath, cell];
    const nextPaths = { ...paths, [key]: nextPath };
    setPaths(nextPaths);

    if (payload.pairs.every((p) => checkPairComplete(p.id, nextPaths))) {
      if (autoLock) {
        autoSubmittedRef.current = true;
        onSubmit(nextPaths);
      }
      return;
    }

    // Auto-select next unfinished pair
    if (cell === activePair.endpoints[1]) {
      const nextUnfinished = payload.pairs.find(
        (p) => p.id !== activePairId && !checkPairComplete(p.id, nextPaths)
      );
      if (nextUnfinished) setActivePairId(nextUnfinished.id);
    }
  };

  return (
    <View style={styles.gameCol}>
      <View style={styles.pairTabs}>
        {payload.pairs.map((p) => {
          const active = p.id === activePairId;
          const done = isPairComplete(p.id);
          return (
            <Pressable
              key={p.id}
              onPress={() => setActivePairId(p.id)}
              style={[
                styles.pairTab,
                { borderColor: active ? p.color : COLORS.surfaceBorder },
                active && { backgroundColor: `${p.color}22` },
              ]}
            >
              <View style={[styles.pairDot, { backgroundColor: p.color }]} />
              <Text style={[styles.pairTabText, { color: active ? p.color : COLORS.textPrimary }]}>
                {p.label} {done ? '✓' : ''}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.sumStatus}>
        Tap orthogonal neighbors from the glowing node to connect matching letters.
      </Text>

      <View style={styles.pathGrid}>
        {Array.from({ length: 16 }, (_, idx) => {
          const owner = ownerOfCell(idx);
          const activePair = payload.pairs.find((p) => p.id === activePairId);
          const activePath = paths[String(activePairId)] ?? [];
          const isHead = activePath[activePath.length - 1] === idx && activePair;
          return (
            <Pressable
              key={idx}
              onPress={() => tapCell(idx)}
              style={[
                styles.pathCell,
                owner && {
                  backgroundColor: owner.isEndpoint ? `${owner.color}44` : `${owner.color}28`,
                  borderColor: owner.color,
                },
                isHead ? { borderWidth: 3 } : null,
              ]}
            >
              {owner?.label ? (
                <Text style={[styles.pathLabel, { color: owner.color }]}>{owner.label}</Text>
              ) : owner ? (
                <View style={[styles.pathInnerDot, { backgroundColor: owner.color }]} />
              ) : null}
            </Pressable>
          );
        })}
      </View>

      <View style={styles.actionRow}>
        <Button3D
          label="Reset Pair"
          variant="slate"
          size="md"
          disabled={submitting}
          onPress={() => {
            const p = payload.pairs.find((x) => x.id === activePairId);
            if (!p) return;
            setPaths((prev) => ({ ...prev, [String(p.id)]: [p.endpoints[0]] }));
          }}
          style={{ flex: 0.6 }}
        />
        <Button3D
          label={
            allComplete
              ? autoLock
                ? 'AUTO-LOCKING...'
                : 'LOCK IN'
              : autoLock
                ? 'Connect All (Auto-lock)'
                : 'Connect All Pairs'
          }
          variant={allComplete ? 'emerald' : 'amber'}
          size="md"
          loading={submitting}
          disabled={!allComplete}
          onPress={() => {
            if (autoSubmittedRef.current) return;
            autoSubmittedRef.current = true;
            onSubmit(paths);
          }}
          style={{ flex: 1 }}
        />
      </View>
    </View>
  );
}

/* ---------- 4. ECHO MATRIX (MEMORY) ---------- */
export function EchoMatrixView({
  payload,
  submitting,
  autoLock = true,
  onSubmit,
}: {
  payload: EchoMatrixPublicPayload;
  submitting: boolean;
  autoLock?: boolean;
  onSubmit: (ans: SubmittedAnswerValue) => void;
}) {
  const [phase, setPhase] = useState<'MEMORIZE' | 'RECALL'>('MEMORIZE');
  const [selected, setSelected] = useState<number[]>([]);
  const autoSubmittedRef = useRef(false);

  useEffect(() => {
    setPhase('MEMORIZE');
    setSelected([]);
    autoSubmittedRef.current = false;
    const t = setTimeout(() => setPhase('RECALL'), payload.memorizeMs);
    return () => clearTimeout(t);
  }, [payload]);

  const total = payload.size * payload.size;
  const toggleCell = (idx: number) => {
    if (phase !== 'RECALL' || submitting || autoSubmittedRef.current) return;
    if (selected.includes(idx)) {
      setSelected((prev) => prev.filter((i) => i !== idx));
      return;
    }
    if (selected.length >= payload.requiredCount) return;
    const next = [...selected, idx];
    setSelected(next);

    if (autoLock && next.length === payload.requiredCount) {
      autoSubmittedRef.current = true;
      onSubmit(next);
    }
  };

  return (
    <View style={styles.gameCol}>
      <View style={styles.metaStrip}>
        <View style={styles.statusChip}>
          {phase === 'MEMORIZE' ? (
            <Eye size={14} color={COLORS.violet} />
          ) : (
            <EyeOff size={14} color={COLORS.cyan} />
          )}
          <Text style={[styles.sumStatus, { color: phase === 'MEMORIZE' ? COLORS.violet : COLORS.cyan }]}>
            {phase === 'MEMORIZE'
              ? 'MEMORIZE THE LIT TILES!'
              : `Select ${selected.length} / ${payload.requiredCount} tiles`}
          </Text>
        </View>
      </View>

      <View
        style={[
          styles.matrixGrid,
          { maxWidth: payload.size === 4 ? 320 : 280 },
        ]}
      >
        {Array.from({ length: total }, (_, idx) => {
          const lit = phase === 'MEMORIZE' && payload.flashCells.includes(idx);
          const picked = phase === 'RECALL' && selected.includes(idx);
          return (
            <Pressable
              key={idx}
              onPress={() => toggleCell(idx)}
              style={[
                styles.matrixCell,
                { width: payload.size === 4 ? '22%' : '30%' },
                lit && { backgroundColor: COLORS.violet, borderColor: '#DDD6FE' },
                picked && { backgroundColor: COLORS.cyanSoft, borderColor: COLORS.cyan },
              ]}
            >
              {picked ? <CheckCircle2 size={20} color={COLORS.cyan} /> : null}
            </Pressable>
          );
        })}
      </View>

      <Button3D
        label={
          phase === 'MEMORIZE'
            ? 'Watching pattern...'
            : selected.length === payload.requiredCount && autoLock
              ? 'AUTO-LOCKING...'
              : autoLock
                ? `Auto-lock on ${payload.requiredCount} tiles`
                : 'LOCK IN PATTERN'
        }
        variant="violet"
        size="lg"
        loading={submitting}
        disabled={phase === 'MEMORIZE' || selected.length !== payload.requiredCount}
        onPress={() => {
          if (autoSubmittedRef.current) return;
          autoSubmittedRef.current = true;
          onSubmit(selected);
        }}
      />
    </View>
  );
}

/* ---------- 5. CIPHER FLASH (MEMORY) ---------- */
export function CipherFlashView({
  payload,
  submitting,
  autoLock = true,
  onSubmit,
}: {
  payload: CipherFlashPublicPayload;
  submitting: boolean;
  autoLock?: boolean;
  onSubmit: (ans: SubmittedAnswerValue) => void;
}) {
  const [phase, setPhase] = useState<'MEMORIZE' | 'RECALL'>('MEMORIZE');
  const [inputValue, setInputValue] = useState('');

  useEffect(() => {
    setPhase('MEMORIZE');
    setInputValue('');
    const t = setTimeout(() => setPhase('RECALL'), payload.memorizeMs);
    return () => clearTimeout(t);
  }, [payload]);

  const submit = () => {
    const val = Number(inputValue);
    if (!inputValue.trim() || !Number.isFinite(val)) return;
    onSubmit(Math.round(val));
  };

  return (
    <View style={styles.splitWrap}>
      <View style={styles.questionCardFlat}>
        <Text style={styles.miniLabel}>
          {phase === 'MEMORIZE' ? 'MEMORIZE THIS CODE' : 'VAULT SEALED'}
        </Text>
        <Text
          style={[
            styles.cipherCode,
            { color: phase === 'MEMORIZE' ? COLORS.violet : COLORS.textMuted },
          ]}
        >
          {phase === 'MEMORIZE'
            ? payload.flashCode
            : '•'.repeat(payload.flashCode.length)}
        </Text>
        <Text style={styles.logicQuestion}>
          {phase === 'MEMORIZE' ? 'Hold tight...' : payload.question}
        </Text>
        {phase === 'RECALL' ? (
          <View style={styles.answerSlot}>
            <Text style={[styles.answerVal, !inputValue && { color: COLORS.textMuted }]}>
              {inputValue || 'Type answer'}
            </Text>
          </View>
        ) : null}
      </View>

      {phase === 'RECALL' ? (
        <Keypad3D
          onDigit={(d) => setInputValue((p) => (p.length >= 4 ? p : p + d))}
          onBackspace={() => setInputValue((p) => p.slice(0, -1))}
          onClear={() => setInputValue('')}
          onToggleSign={() => {}}
          onSubmit={submit}
          submitting={submitting}
          canSubmit={Boolean(inputValue.trim())}
          autoLock={autoLock}
          valueKey={inputValue}
        />
      ) : null}
    </View>
  );
}

/* ---------- 6. RULE BREAKER (LOGIC) ---------- */
export function RuleBreakerView({
  payload,
  submitting,
  autoLock = true,
  onSubmit,
}: {
  payload: RuleBreakerPublicPayload;
  submitting: boolean;
  autoLock?: boolean;
  onSubmit: (ans: SubmittedAnswerValue) => void;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const autoSubmittedRef = useRef(false);

  useEffect(() => {
    setSelectedId(null);
    autoSubmittedRef.current = false;
  }, [payload]);

  return (
    <View style={styles.gameCol}>
      <View style={styles.questionCardFlat}>
        <Text style={styles.miniLabel}>
          {payload.promptType === 'SEQUENCE' ? 'SEQUENCE PATTERN' : 'ODD ONE OUT'}
        </Text>
        <View style={styles.seqRow}>
          {payload.items.map((item, idx) => (
            <View
              key={`${idx}-${item}`}
              style={[
                styles.seqChip,
                item === '?' && {
                  borderColor: COLORS.emerald,
                  backgroundColor: COLORS.emeraldSoft,
                },
              ]}
            >
              <Text
                style={[
                  styles.seqText,
                  item === '?' && { color: COLORS.emerald },
                ]}
              >
                {item}
              </Text>
            </View>
          ))}
        </View>
        <Text style={styles.logicQuestion}>{payload.question}</Text>
      </View>

      <View style={styles.optionGrid}>
        {payload.options.map((opt) => (
          <View key={opt.id} style={styles.optionCell}>
            <Button3D
              label={opt.label}
              variant={!autoLock && selectedId === opt.id ? 'cyan' : 'emerald'}
              size="lg"
              depth={5}
              disabled={submitting}
              onPress={() => {
                if (autoLock) {
                  if (autoSubmittedRef.current) return;
                  autoSubmittedRef.current = true;
                  onSubmit(opt.id);
                } else {
                  setSelectedId(opt.id);
                }
              }}
            />
          </View>
        ))}
      </View>

      {!autoLock ? (
        <Button3D
          label="LOCK IN"
          variant="emerald"
          size="md"
          loading={submitting}
          disabled={!selectedId}
          onPress={() => {
            if (!selectedId || autoSubmittedRef.current) return;
            autoSubmittedRef.current = true;
            onSubmit(selectedId);
          }}
        />
      ) : null}
    </View>
  );
}

/* ---------- 7. BALANCE SCALE (LOGIC) ---------- */
export function BalanceScaleView({
  payload,
  submitting,
  autoLock = true,
  onSubmit,
}: {
  payload: BalanceScalePublicPayload;
  submitting: boolean;
  autoLock?: boolean;
  onSubmit: (ans: SubmittedAnswerValue) => void;
}) {
  const [inputValue, setInputValue] = useState('');

  useEffect(() => {
    setInputValue('');
  }, [payload]);

  const submit = () => {
    const val = Number(inputValue);
    if (!inputValue.trim() || !Number.isFinite(val)) return;
    onSubmit(Math.round(val));
  };

  return (
    <View style={styles.splitWrap}>
      <View style={styles.questionCardFlat}>
        <Text style={styles.miniLabel}>SOLVE FOR THE UNKNOWN</Text>
        <View style={styles.clueList}>
          {payload.clues.map((c, idx) => (
            <View key={idx} style={styles.clueBox}>
              <Text style={styles.clueText}>{c}</Text>
            </View>
          ))}
        </View>
        <Text style={[styles.bigTarget, { color: COLORS.emerald }]}>{payload.question}</Text>
        <View style={styles.answerSlot}>
          <Text style={[styles.answerVal, !inputValue && { color: COLORS.textMuted }]}>
            {inputValue || 'Type answer'}
          </Text>
        </View>
      </View>

      <Keypad3D
        onDigit={(d) => setInputValue((p) => (p.length >= 4 ? p : p + d))}
        onBackspace={() => setInputValue((p) => p.slice(0, -1))}
        onClear={() => setInputValue('')}
        onToggleSign={() => {}}
        onSubmit={submit}
        submitting={submitting}
        canSubmit={Boolean(inputValue.trim())}
        autoLock={autoLock}
        valueKey={inputValue}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  gameCol: {
    width: '100%',
    maxWidth: 540,
    alignSelf: 'center',
    gap: 16,
  },
  splitWrap: {
    width: '100%',
    gap: 16,
  },
  targetBanner: {
    backgroundColor: COLORS.questionPlate,
    borderRadius: RADII.xl,
    borderWidth: 1,
    borderColor: COLORS.questionBorder,
    padding: 20,
    alignItems: 'center',
    gap: 4,
  },
  miniLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  bigTarget: {
    fontSize: 44,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  sumStatus: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  tileGrid4: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  sumTile: {
    width: '22.5%',
    aspectRatio: 1,
    minHeight: 68,
    borderRadius: RADII.md,
    borderWidth: 2,
    borderColor: COLORS.surfaceBorderBright,
    backgroundColor: COLORS.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sumTileText: {
    color: COLORS.textPrimary,
    fontSize: 22,
    fontWeight: '900',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  metaStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  slideGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: '100%',
    maxWidth: 310,
    alignSelf: 'center',
    gap: 10,
  },
  slideCell: {
    width: '30%',
    aspectRatio: 1,
    borderRadius: RADII.md,
    borderWidth: 2,
    borderColor: COLORS.surfaceBorderBright,
    backgroundColor: COLORS.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slideEmpty: {
    backgroundColor: '#070B14',
    borderColor: '#162034',
    borderStyle: 'dashed',
  },
  slideNum: {
    color: COLORS.textPrimary,
    fontSize: 30,
    fontWeight: '900',
  },
  pairTabs: {
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    flexWrap: 'wrap',
  },
  pairTab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADII.pill,
    borderWidth: 1.5,
    backgroundColor: COLORS.surface,
  },
  pairDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  pairTabText: {
    fontSize: 13,
    fontWeight: '800',
  },
  pathGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: '100%',
    maxWidth: 320,
    alignSelf: 'center',
    gap: 8,
  },
  pathCell: {
    width: '22.5%',
    aspectRatio: 1,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.surfaceBorderBright,
    backgroundColor: '#0D1424',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pathLabel: {
    fontSize: 20,
    fontWeight: '900',
  },
  pathInnerDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  matrixGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: '100%',
    alignSelf: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  matrixCell: {
    aspectRatio: 1,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: COLORS.surfaceBorderBright,
    backgroundColor: COLORS.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  questionCardFlat: {
    backgroundColor: COLORS.questionPlate,
    borderRadius: RADII.xl,
    borderWidth: 1,
    borderColor: COLORS.questionBorder,
    padding: 22,
    alignItems: 'center',
    gap: 12,
  },
  cipherCode: {
    fontSize: 48,
    fontWeight: '900',
    letterSpacing: 10,
  },
  logicQuestion: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
  },
  answerSlot: {
    width: '100%',
    backgroundColor: '#070B14',
    borderRadius: RADII.md,
    borderWidth: 1.5,
    borderColor: COLORS.surfaceBorderBright,
    paddingVertical: 12,
    alignItems: 'center',
  },
  answerVal: {
    color: COLORS.cyan,
    fontSize: 24,
    fontWeight: '900',
  },
  seqRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  seqChip: {
    minWidth: 54,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1.5,
    borderColor: COLORS.surfaceBorderBright,
    alignItems: 'center',
  },
  seqText: {
    color: COLORS.textPrimary,
    fontSize: 20,
    fontWeight: '900',
  },
  optionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'space-between',
  },
  optionCell: {
    width: '48.2%',
  },
  clueList: {
    width: '100%',
    gap: 8,
  },
  clueBox: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorderBright,
    alignItems: 'center',
  },
  clueText: {
    color: COLORS.textPrimary,
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 1,
  },
});
