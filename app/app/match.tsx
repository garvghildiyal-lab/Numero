import {
  CATEGORY_META,
  getGameById,
  type MatchSummary,
  type RoundOutcome,
  type SubmittedAnswerValue,
} from '@numera/shared';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  Flame,
  RotateCcw,
  Timer,
  XCircle,
  Zap,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button3D } from '../src/design/Button3D';
import { triggerErrorFeedback, triggerSuccessFeedback } from '../src/design/haptics';
import { Keypad3D } from '../src/design/Keypad3D';
import { COLORS, RADII, SPACING } from '../src/design/tokens';
import {
  BalanceScaleView,
  CipherFlashView,
  EchoMatrixView,
  GridSlideView,
  PathLinkView,
  RuleBreakerView,
  TargetSumView,
} from '../src/features/game/GamePlayViews';
import { api } from '../src/services/api';
import { useSettingsStore } from '../src/store/settings';
import { Countdown3D } from '../src/three/Countdown3D';
import { MascotNume, type NumeMood } from '../src/three/MascotNume';
import { VictoryScene } from '../src/three/VictoryScene';

function formatSubmitted(val: SubmittedAnswerValue): string {
  if (val === null || val === undefined) return 'Timeout';
  if (Array.isArray(val)) return `[${val.join(', ')}]`;
  if (typeof val === 'object') return 'Paths';
  return String(val);
}

export default function MatchScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= 820;
  const params = useLocalSearchParams<{ matchId?: string; view?: string }>();
  const matchId = params.matchId ? String(params.matchId) : '';
  const reviewModeOnly = params.view === 'review';

  const lowGraphics = useSettingsStore((s) => s.lowGraphics);
  const toggleLowGraphics = useSettingsStore((s) => s.toggleLowGraphics);
  const autoLock = useSettingsStore((s) => s.autoLock);
  const toggleAutoLock = useSettingsStore((s) => s.toggleAutoLock);
  const soundEnabled = useSettingsStore((s) => s.soundEnabled);
  const hapticsEnabled = useSettingsStore((s) => s.hapticsEnabled);
  const playerName = useSettingsStore((s) => s.playerName);

  const [match, setMatch] = useState<MatchSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [countdown, setCountdown] = useState<number>(reviewModeOnly ? -1 : 3);
  const [inputValue, setInputValue] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [lastOutcome, setLastOutcome] = useState<RoundOutcome | null>(null);
  const [remainingMs, setRemainingMs] = useState(15_000);
  const [showReviewList, setShowReviewList] = useState(reviewModeOnly);
  const [restarting, setRestarting] = useState(false);

  const roundStartLocalRef = useRef<number>(Date.now());
  const timeoutSubmittedRef = useRef<number | null>(null);

  const loadMatch = useCallback(async () => {
    if (!matchId) {
      setError('Missing match identifier.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = reviewModeOnly ? await api.getMatchReview(matchId) : await api.getMatch(matchId);
      setMatch(res.match);
      if (res.match.status === 'COMPLETED' || reviewModeOnly) {
        setCountdown(-1);
        setShowReviewList(true);
      } else if (res.match.activeRound) {
        setRemainingMs(res.match.activeRound.durationMs);
        setCountdown(res.match.currentRoundIndex === 0 ? 3 : -1);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load match.');
    } finally {
      setLoading(false);
    }
  }, [matchId, reviewModeOnly]);

  useEffect(() => {
    loadMatch();
  }, [loadMatch]);

  useEffect(() => {
    if (!match || match.status !== 'ACTIVE' || countdown < 0) return;
    const timer = setTimeout(() => {
      if (countdown === 0) {
        setCountdown(-1);
        roundStartLocalRef.current = Date.now();
        if (match.activeRound) setRemainingMs(match.activeRound.durationMs);
      } else {
        setCountdown((c) => c - 1);
      }
    }, 620);
    return () => clearTimeout(timer);
  }, [countdown, match]);

  const submitAnswer = useCallback(
    async (value: SubmittedAnswerValue) => {
      if (!match || match.status !== 'ACTIVE' || !match.activeRound || submitting) return;
      setSubmitting(true);
      setError(null);
      try {
        const res = await api.submitRound(match.matchId, match.activeRound.roundIndex, value);
        setLastOutcome(res.outcome);
        setMatch(res.match);
        setInputValue('');
        timeoutSubmittedRef.current = null;

        if (res.outcome.isCorrect) {
          triggerSuccessFeedback(hapticsEnabled, soundEnabled);
        } else {
          triggerErrorFeedback(hapticsEnabled, soundEnabled);
        }

        if (res.match.activeRound) {
          roundStartLocalRef.current = Date.now();
          setRemainingMs(res.match.activeRound.durationMs);
        } else {
          setShowReviewList(true);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Submission failed. Please retry.');
      } finally {
        setSubmitting(false);
      }
    },
    [hapticsEnabled, match, soundEnabled, submitting]
  );

  useEffect(() => {
    if (!match || match.status !== 'ACTIVE' || !match.activeRound || countdown >= 0 || submitting) {
      return;
    }
    const roundIdx = match.activeRound.roundIndex;
    const duration = match.activeRound.durationMs;

    const interval = setInterval(() => {
      const elapsed = Date.now() - roundStartLocalRef.current;
      const left = Math.max(0, duration - elapsed);
      setRemainingMs(left);
      if (left === 0 && timeoutSubmittedRef.current !== roundIdx) {
        timeoutSubmittedRef.current = roundIdx;
        submitAnswer(null);
      }
    }, 100);

    return () => clearInterval(interval);
  }, [countdown, match, submitAnswer, submitting]);

  const handleDigit = useCallback(
    (d: string) => {
      setInputValue((prev) => {
        const maxLen =
          match?.activeRound?.publicPayload.kind === 'pulse-arithmetic'
            ? match.activeRound.publicPayload.maxDigits + 1
            : 5;
        if (prev.length >= maxLen) return prev;
        if (prev === '0') return d;
        if (prev === '-0') return `-${d}`;
        return prev + d;
      });
    },
    [match?.activeRound?.publicPayload]
  );

  const playAgain = async () => {
    if (!match) return;
    setRestarting(true);
    try {
      const res = await api.startMatch({
        gameId: match.gameId,
        mode: match.mode === 'PRACTICE' ? 'PRACTICE' : 'BOT',
        botDifficulty: match.botDifficulty ?? 'TACTICIAN',
        totalRounds: match.totalRounds,
        startDifficulty: 2,
        playerName,
      });
      setLastOutcome(null);
      setInputValue('');
      setShowReviewList(false);
      router.replace({ pathname: '/match', params: { matchId: res.match.matchId } });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start rematch.');
    } finally {
      setRestarting(false);
    }
  };

  if (loading) {
    return (
      <LinearGradient colors={['#07090F', '#0B1222', '#07090F']} style={styles.centered}>
        <ActivityIndicator size="large" color={COLORS.cyan} />
        <Text style={styles.loadingText}>Entering Neon Arena...</Text>
      </LinearGradient>
    );
  }

  if (error && !match) {
    return (
      <LinearGradient colors={['#07090F', '#0B1222', '#07090F']} style={styles.centered}>
        <Text style={styles.errHeading}>Match unavailable</Text>
        <Text style={styles.errBody}>{error}</Text>
        <View style={styles.errActions}>
          <Button3D label="Retry" variant="cyan" onPress={loadMatch} />
          <Button3D label="Back to Arena" variant="slate" onPress={() => router.replace('/')} />
        </View>
      </LinearGradient>
    );
  }

  if (!match) return null;

  const gameMeta = getGameById(match.gameId);
  const catMeta = CATEGORY_META[match.category];
  const isCompleted = match.status === 'COMPLETED';
  const activeRound = match.activeRound;
  const accuracy =
    match.totalRounds > 0 ? Math.round((match.player.correctCount / match.totalRounds) * 100) : 0;
  const won =
    match.mode === 'PRACTICE'
      ? accuracy >= 60
      : match.winnerId !== null && match.winnerId === match.player.id;
  const isDraw = match.mode === 'BOT' && match.winnerId === null;

  const timerRatio = activeRound ? Math.max(0, Math.min(1, remainingMs / activeRound.durationMs)) : 0;
  const timerColor = timerRatio > 0.45 ? catMeta.accent : timerRatio > 0.22 ? COLORS.amber : COLORS.rose;

  let numeMood: NumeMood = 'idle';
  if (isCompleted) numeMood = won ? 'victory' : 'sad';
  else if (lastOutcome && !lastOutcome.isCorrect) numeMood = 'sad';
  else if (match.player.streak >= 3) numeMood = 'streak';
  else if (lastOutcome?.isCorrect) numeMood = 'happy';

  return (
    <LinearGradient colors={['#07090F', '#0B1222', '#07090F']} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <View style={styles.container}>
            {/* Top HUD */}
            <View style={styles.hudTop}>
              <Pressable onPress={() => router.replace('/')} style={styles.backBtn}>
                <ArrowLeft size={18} color={COLORS.textPrimary} />
                <Text style={styles.backText}>Arena</Text>
              </Pressable>

              <View style={styles.hudCenter}>
                <Text style={[styles.hudModeLabel, { color: catMeta.accent }]}>
                  {catMeta.label.toUpperCase()} · {gameMeta?.name.toUpperCase() ?? match.gameId.toUpperCase()}
                </Text>
                {!isCompleted ? (
                  <Text style={styles.hudRoundLabel}>
                    Round {Math.min(match.currentRoundIndex + 1, match.totalRounds)} / {match.totalRounds}
                  </Text>
                ) : null}
              </View>

              <View style={styles.hudRightControls}>
                <Pressable
                  testID="toggle-autolock"
                  accessibilityRole="switch"
                  accessibilityState={{ checked: autoLock }}
                  accessibilityLabel="Toggle auto-lock answer submission"
                  onPress={toggleAutoLock}
                  style={[
                    styles.gfxToggle,
                    autoLock && { borderColor: COLORS.emerald, backgroundColor: COLORS.emeraldSoft },
                  ]}
                >
                  <Zap size={13} color={autoLock ? COLORS.emerald : COLORS.textMuted} />
                  <Text
                    style={[
                      styles.gfxText,
                      { color: autoLock ? COLORS.emerald : COLORS.textMuted },
                    ]}
                  >
                    {autoLock ? 'Auto' : 'Manual'}
                  </Text>
                </Pressable>

                <Pressable onPress={toggleLowGraphics} style={styles.gfxToggle}>
                  <Cpu size={14} color={lowGraphics ? COLORS.amber : COLORS.cyan} />
                  <Text style={[styles.gfxText, { color: lowGraphics ? COLORS.amber : COLORS.cyan }]}>
                    {lowGraphics ? '2D' : '3D'}
                  </Text>
                </Pressable>
              </View>
            </View>

            {/* Scoreboard */}
            <View style={styles.scoreboard}>
              <View style={styles.scoreSide}>
                <Text style={styles.scoreName} numberOfLines={1}>
                  {match.player.displayName}
                </Text>
                <Text testID="player-score" style={[styles.scoreVal, { color: catMeta.accent }]}>
                  {match.player.score}
                </Text>
                <View style={styles.streakMini}>
                  <Flame size={12} color={match.player.streak > 0 ? COLORS.amber : COLORS.textMuted} />
                  <Text style={styles.streakMiniText}>{match.player.streak} streak</Text>
                </View>
              </View>

              <MascotNume size={isWide ? 74 : 62} mood={numeMood} />

              {match.opponent ? (
                <View style={[styles.scoreSide, { alignItems: 'flex-end' }]}>
                  <View style={styles.botNameRow}>
                    <Bot size={14} color={COLORS.violet} />
                    <Text style={styles.scoreName} numberOfLines={1}>
                      {match.opponent.displayName}
                    </Text>
                  </View>
                  <Text testID="bot-score" style={[styles.scoreVal, { color: COLORS.violet }]}>
                    {match.opponent.score}
                  </Text>
                  <Text style={styles.streakMiniText}>{match.opponent.correctCount} solved</Text>
                </View>
              ) : (
                <View style={[styles.scoreSide, { alignItems: 'flex-end' }]}>
                  <Text style={styles.scoreName}>Accuracy</Text>
                  <Text style={[styles.scoreVal, { color: COLORS.emerald }]}>
                    {match.currentRoundIndex > 0
                      ? `${Math.round((match.player.correctCount / match.currentRoundIndex) * 100)}%`
                      : '--'}
                  </Text>
                  <Text style={styles.streakMiniText}>{match.player.correctCount} correct</Text>
                </View>
              )}
            </View>

            {error ? (
              <View style={styles.inlineErr}>
                <Text style={styles.inlineErrText}>{error}</Text>
              </View>
            ) : null}

            {/* Stage 1: 3D Countdown */}
            {!isCompleted && countdown >= 0 ? (
              <View style={styles.countdownWrap}>
                <Countdown3D value={countdown} title={gameMeta?.name ?? 'Numera Arena'} />
                <Text style={styles.countdownHint}>
                  Server-verified {catMeta.label.toLowerCase()} challenge · Zero answer leaks
                </Text>
              </View>
            ) : null}

            {/* Stage 2: Active Round */}
            {!isCompleted && countdown < 0 && activeRound ? (
              <View style={styles.activeStage}>
                {/* Shared Timer Bar */}
                <View style={styles.timerStrip}>
                  <View style={styles.timerMeta}>
                    <View style={[styles.subTypePill, { backgroundColor: catMeta.accentSoft }]}>
                      <Zap size={12} color={catMeta.accent} />
                      <Text style={[styles.subTypeText, { color: catMeta.accent }]}>
                        {activeRound.publicPayload.hintLabel.toUpperCase()}
                      </Text>
                    </View>
                    <View style={styles.diffRow}>
                      <Text style={styles.diffLabel}>TIER</Text>
                      {[1, 2, 3, 4, 5].map((lvl) => (
                        <View
                          key={lvl}
                          style={[
                            styles.diffPip,
                            lvl <= activeRound.difficulty && { backgroundColor: COLORS.amber },
                          ]}
                        />
                      ))}
                    </View>
                    <View style={styles.timerReadout}>
                      <Timer size={14} color={timerColor} />
                      <Text style={[styles.timerText, { color: timerColor }]}>
                        {(remainingMs / 1000).toFixed(1)}s
                      </Text>
                    </View>
                  </View>
                  <View style={styles.timerTrack}>
                    <View
                      style={[
                        styles.timerFill,
                        { width: `${timerRatio * 100}%`, backgroundColor: timerColor },
                      ]}
                    />
                  </View>
                </View>

                {/* Game-Specific Interactive View */}
                {activeRound.publicPayload.kind === 'pulse-arithmetic' ? (
                  <View style={[styles.arenaGrid, isWide && styles.arenaGridWide]}>
                    <View style={styles.promptColumn}>
                      <View style={styles.questionPlate}>
                        <Text
                          testID="question-prompt"
                          style={[styles.promptText, isWide && styles.promptTextWide]}
                        >
                          {activeRound.publicPayload.prompt}
                        </Text>
                        <View style={styles.answerSlot}>
                          <Text
                            testID="answer-display"
                            style={[styles.answerValue, !inputValue && { color: COLORS.textMuted }]}
                          >
                            {inputValue || 'Type answer'}
                          </Text>
                        </View>
                      </View>
                    </View>
                    <View style={styles.keypadColumn}>
                      <Keypad3D
                        onDigit={handleDigit}
                        onBackspace={() => setInputValue((p) => p.slice(0, -1))}
                        onClear={() => setInputValue('')}
                        onToggleSign={() =>
                          setInputValue((p) => (p.startsWith('-') ? p.slice(1) : `-${p}`))
                        }
                        onSubmit={() => {
                          const parsed = Number(inputValue);
                          if (!inputValue.trim() || inputValue === '-' || !Number.isFinite(parsed)) {
                            return;
                          }
                          submitAnswer(Math.round(parsed));
                        }}
                        allowNegative={activeRound.publicPayload.allowNegative}
                        submitting={submitting}
                        canSubmit={Boolean(inputValue.trim() && inputValue !== '-')}
                        autoLock={autoLock}
                        valueKey={inputValue}
                      />
                    </View>
                  </View>
                ) : null}

                {activeRound.publicPayload.kind === 'target-sum' ? (
                  <TargetSumView
                    payload={activeRound.publicPayload}
                    submitting={submitting}
                    autoLock={autoLock}
                    onSubmit={submitAnswer}
                  />
                ) : null}
                {activeRound.publicPayload.kind === 'grid-slide' ? (
                  <GridSlideView
                    payload={activeRound.publicPayload}
                    submitting={submitting}
                    autoLock={autoLock}
                    onSubmit={submitAnswer}
                  />
                ) : null}
                {activeRound.publicPayload.kind === 'path-link' ? (
                  <PathLinkView
                    payload={activeRound.publicPayload}
                    submitting={submitting}
                    autoLock={autoLock}
                    onSubmit={submitAnswer}
                  />
                ) : null}
                {activeRound.publicPayload.kind === 'echo-matrix' ? (
                  <EchoMatrixView
                    payload={activeRound.publicPayload}
                    submitting={submitting}
                    autoLock={autoLock}
                    onSubmit={submitAnswer}
                  />
                ) : null}
                {activeRound.publicPayload.kind === 'cipher-flash' ? (
                  <CipherFlashView
                    payload={activeRound.publicPayload}
                    submitting={submitting}
                    autoLock={autoLock}
                    onSubmit={submitAnswer}
                  />
                ) : null}
                {activeRound.publicPayload.kind === 'rule-breaker' ? (
                  <RuleBreakerView
                    payload={activeRound.publicPayload}
                    submitting={submitting}
                    autoLock={autoLock}
                    onSubmit={submitAnswer}
                  />
                ) : null}
                {activeRound.publicPayload.kind === 'balance-scale' ? (
                  <BalanceScaleView
                    payload={activeRound.publicPayload}
                    submitting={submitting}
                    autoLock={autoLock}
                    onSubmit={submitAnswer}
                  />
                ) : null}

                {lastOutcome ? (
                  <View
                    testID="round-feedback"
                    style={[
                      styles.feedbackBar,
                      {
                        borderColor: lastOutcome.isCorrect ? COLORS.emerald : COLORS.rose,
                        backgroundColor: lastOutcome.isCorrect ? COLORS.emeraldSoft : COLORS.roseSoft,
                      },
                    ]}
                  >
                    {lastOutcome.isCorrect ? (
                      <CheckCircle2 size={18} color={COLORS.emerald} />
                    ) : (
                      <XCircle size={18} color={COLORS.rose} />
                    )}
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.feedbackTitle,
                          { color: lastOutcome.isCorrect ? COLORS.emerald : COLORS.rose },
                        ]}
                      >
                        {lastOutcome.isCorrect
                          ? `Correct! +${lastOutcome.pointsAwarded} pts (${(lastOutcome.reactionMs / 1000).toFixed(2)}s)`
                          : `Answer: ${lastOutcome.correctAnswer}`}
                      </Text>
                      {lastOutcome.botResult ? (
                        <Text style={styles.feedbackSub}>
                          Bot: {lastOutcome.botResult.isCorrect ? 'solved' : 'missed'} in{' '}
                          {(lastOutcome.botResult.reactionMs / 1000).toFixed(1)}s (+
                          {lastOutcome.botResult.pointsAwarded} pts)
                        </Text>
                      ) : null}
                    </View>
                  </View>
                ) : null}
              </View>
            ) : null}

            {/* Stage 3: Results & Match Review */}
            {isCompleted ? (
              <View style={styles.resultsWrap}>
                <View style={styles.victoryCard}>
                  <VictoryScene won={won} />
                  <Text testID="results-heading" style={styles.resultsTitle}>
                    {match.mode === 'PRACTICE'
                      ? `${gameMeta?.name ?? 'Session'} Complete`
                      : isDraw
                        ? 'Dead Heat Draw!'
                        : won
                          ? 'Arena Victory!'
                          : 'Bot Takes This One'}
                  </Text>
                  <Text style={styles.resultsSubtitle}>
                    {match.mode === 'BOT' && match.opponent
                      ? `${match.player.score} pts vs ${match.opponent.displayName} ${match.opponent.score} pts`
                      : `Final score: ${match.player.score} points`}
                  </Text>

                  <View style={styles.statsGrid}>
                    <View style={styles.statTile}>
                      <Text style={styles.statLabel}>ACCURACY</Text>
                      <Text style={[styles.statVal, { color: COLORS.emerald }]}>{accuracy}%</Text>
                    </View>
                    <View style={styles.statTile}>
                      <Text style={styles.statLabel}>AVG SPEED</Text>
                      <Text style={[styles.statVal, { color: COLORS.cyan }]}>
                        {match.player.avgReactionMs !== null
                          ? `${(match.player.avgReactionMs / 1000).toFixed(2)}s`
                          : '--'}
                      </Text>
                    </View>
                    <View style={styles.statTile}>
                      <Text style={styles.statLabel}>BEST STREAK</Text>
                      <Text style={[styles.statVal, { color: COLORS.amber }]}>
                        {match.player.bestStreak}
                      </Text>
                    </View>
                    <View style={styles.statTile}>
                      <Text style={styles.statLabel}>XP EARNED</Text>
                      <Text style={[styles.statVal, { color: COLORS.violet }]}>
                        +{match.xpEarned}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.resultActions}>
                    <Button3D
                      testID="play-again-btn"
                      label="Play Again"
                      icon={<RotateCcw size={17} color="#05202A" />}
                      variant="cyan"
                      size="md"
                      loading={restarting}
                      onPress={playAgain}
                      style={{ flex: 1 }}
                    />
                    <Button3D
                      label="Back to Arena"
                      variant="slate"
                      size="md"
                      onPress={() => router.replace('/')}
                      style={{ flex: 1 }}
                    />
                  </View>
                </View>

                <Pressable
                  onPress={() => setShowReviewList((s) => !s)}
                  style={styles.reviewHeader}
                >
                  <Text style={styles.reviewTitle}>
                    Match Review ({match.history.length} rounds)
                  </Text>
                  {showReviewList ? (
                    <ChevronUp size={20} color={COLORS.textSecondary} />
                  ) : (
                    <ChevronDown size={20} color={COLORS.textSecondary} />
                  )}
                </Pressable>

                {showReviewList ? (
                  <View style={styles.reviewList}>
                    {match.history.map((item) => (
                      <View key={item.roundIndex} style={styles.reviewRow}>
                        <View style={styles.reviewTop}>
                          <Text style={[styles.reviewPrompt, { flex: 1 }]}>
                            #{item.roundIndex + 1} · {item.prompt}
                          </Text>
                          <Text
                            style={[
                              styles.reviewPts,
                              { color: item.isCorrect ? COLORS.emerald : COLORS.rose },
                            ]}
                          >
                            {item.isCorrect ? `+${item.pointsAwarded} pts` : '0 pts'}
                          </Text>
                        </View>
                        <Text style={styles.reviewAnswerLine}>
                          You:{' '}
                          <Text
                            style={{
                              color: item.isCorrect ? COLORS.emerald : COLORS.rose,
                              fontWeight: '800',
                            }}
                          >
                            {formatSubmitted(item.submittedAnswer)}
                          </Text>{' '}
                          · Correct:{' '}
                          <Text style={{ color: COLORS.textPrimary, fontWeight: '800' }}>
                            {item.correctAnswer}
                          </Text>{' '}
                          · {(item.reactionMs / 1000).toFixed(2)}s
                        </Text>
                        <Text style={styles.reviewExplanation}>{item.explanation}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>
            ) : null}
          </View>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 14 },
  loadingText: { color: COLORS.textSecondary, fontSize: 15, fontWeight: '700' },
  errHeading: { color: COLORS.textPrimary, fontSize: 22, fontWeight: '900' },
  errBody: { color: COLORS.textSecondary, fontSize: 14, textAlign: 'center', maxWidth: 380 },
  errActions: { flexDirection: 'row', gap: 12, marginTop: 8 },
  scroll: { paddingHorizontal: SPACING.md, paddingBottom: 42, paddingTop: SPACING.sm },
  container: { width: '100%', maxWidth: 960, alignSelf: 'center', gap: SPACING.md },
  hudTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorderBright,
  },
  backText: { color: COLORS.textPrimary, fontSize: 13, fontWeight: '700' },
  hudCenter: { alignItems: 'center', flex: 1 },
  hudModeLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 1.2, textAlign: 'center' },
  hudRoundLabel: { color: COLORS.textSecondary, fontSize: 13, fontWeight: '700', marginTop: 2 },
  hudRightControls: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  gfxToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorderBright,
  },
  gfxText: { fontSize: 12, fontWeight: '800' },
  scoreboard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    backgroundColor: COLORS.surface,
  },
  scoreSide: { flex: 1, gap: 2 },
  botNameRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  scoreName: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '700' },
  scoreVal: { fontSize: 28, fontWeight: '900', letterSpacing: -0.5 },
  streakMini: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  streakMiniText: { color: COLORS.textMuted, fontSize: 11, fontWeight: '700' },
  inlineErr: {
    padding: 10,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.rose,
    backgroundColor: COLORS.roseSoft,
  },
  inlineErrText: { color: COLORS.textPrimary, fontSize: 13, fontWeight: '600', textAlign: 'center' },
  countdownWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    borderRadius: RADII.xl,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    backgroundColor: '#0C1324',
  },
  countdownHint: { color: COLORS.textMuted, fontSize: 12, fontWeight: '600', marginTop: 8 },
  activeStage: { gap: 14 },
  timerStrip: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    padding: 14,
    gap: 10,
  },
  timerMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  subTypePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.pill,
  },
  subTypeText: { fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  diffRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  diffLabel: { color: COLORS.textMuted, fontSize: 10, fontWeight: '800', letterSpacing: 1, marginRight: 2 },
  diffPip: { width: 12, height: 5, borderRadius: 3, backgroundColor: '#22304D' },
  timerReadout: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  timerText: { fontSize: 15, fontWeight: '900', fontVariant: ['tabular-nums'] },
  timerTrack: { height: 8, width: '100%', borderRadius: 4, backgroundColor: '#1B2740', overflow: 'hidden' },
  timerFill: { height: '100%', borderRadius: 4 },
  arenaGrid: { gap: 18 },
  arenaGridWide: { flexDirection: 'row', alignItems: 'flex-start' },
  promptColumn: { flex: 1.15, gap: 12 },
  keypadColumn: { flex: 0.9 },
  questionPlate: {
    backgroundColor: COLORS.questionPlate,
    borderRadius: RADII.xl,
    borderWidth: 1,
    borderColor: COLORS.questionBorder,
    padding: 24,
    gap: 18,
  },
  promptText: {
    color: COLORS.textPrimary,
    fontSize: 46,
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: -1,
    paddingVertical: 20,
  },
  promptTextWide: { fontSize: 56, paddingVertical: 28 },
  answerSlot: {
    backgroundColor: '#070B14',
    borderRadius: RADII.md,
    borderWidth: 1.5,
    borderColor: COLORS.surfaceBorderBright,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  answerValue: { color: COLORS.cyan, fontSize: 28, fontWeight: '900', fontVariant: ['tabular-nums'], letterSpacing: 1 },
  feedbackBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 13,
    borderRadius: RADII.md,
    borderWidth: 1,
  },
  feedbackTitle: { fontSize: 14, fontWeight: '800' },
  feedbackSub: { color: COLORS.textSecondary, fontSize: 12, marginTop: 2 },
  resultsWrap: { gap: 16 },
  victoryCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.xl,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorderBright,
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  resultsTitle: { color: COLORS.textPrimary, fontSize: 28, fontWeight: '900', letterSpacing: -0.5, textAlign: 'center' },
  resultsSubtitle: { color: COLORS.textSecondary, fontSize: 15, fontWeight: '600' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, width: '100%', maxWidth: 620, marginTop: 6 },
  statTile: {
    flex: 1,
    minWidth: 120,
    padding: 14,
    borderRadius: RADII.md,
    backgroundColor: COLORS.questionPlate,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    alignItems: 'center',
    gap: 4,
  },
  statLabel: { color: COLORS.textMuted, fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  statVal: { fontSize: 22, fontWeight: '900' },
  resultActions: { flexDirection: 'row', gap: 12, width: '100%', maxWidth: 460, marginTop: 8 },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
  },
  reviewTitle: { color: COLORS.textPrimary, fontSize: 16, fontWeight: '800' },
  reviewList: { gap: 8 },
  reviewRow: {
    padding: 14,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    gap: 4,
  },
  reviewTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  reviewPrompt: { color: COLORS.textPrimary, fontSize: 15, fontWeight: '800' },
  reviewPts: { fontSize: 13, fontWeight: '800', flexShrink: 0 },
  reviewAnswerLine: { color: COLORS.textSecondary, fontSize: 13 },
  reviewExplanation: { color: COLORS.textMuted, fontSize: 12, marginTop: 2 },
});
