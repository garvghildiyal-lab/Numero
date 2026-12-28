import {
  CATEGORY_META,
  GAME_CATALOG,
  type BotDifficulty,
  type GameCategory,
  type GameDefinition,
} from '@numera/shared';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  Bot,
  Brain,
  CheckCircle2,
  Cpu,
  Flame,
  Grid2x2,
  Lock,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
  WifiOff,
  X,
  Zap,
} from 'lucide-react-native';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button3D } from '../src/design/Button3D';
import { TiltCard } from '../src/design/TiltCard';
import { COLORS, RADII, SPACING } from '../src/design/tokens';
import { api, type HealthResponse, type RecentMatchRow } from '../src/services/api';
import { useSettingsStore } from '../src/store/settings';
import { MascotNume } from '../src/three/MascotNume';

const CATEGORY_ORDER: GameCategory[] = ['MATH', 'PUZZLE', 'MEMORY', 'LOGIC'];

function CategoryIcon({ category, color, size = 18 }: { category: GameCategory; color: string; size?: number }) {
  if (category === 'MATH') return <Zap size={size} color={color} />;
  if (category === 'PUZZLE') return <Grid2x2 size={size} color={color} />;
  if (category === 'MEMORY') return <Brain size={size} color={color} />;
  return <Sparkles size={size} color={color} />;
}

export default function HomeScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= 820;

  const lowGraphics = useSettingsStore((s) => s.lowGraphics);
  const soundEnabled = useSettingsStore((s) => s.soundEnabled);
  const toggleLowGraphics = useSettingsStore((s) => s.toggleLowGraphics);
  const toggleSound = useSettingsStore((s) => s.toggleSound);
  const playerName = useSettingsStore((s) => s.playerName);

  const [mode, setMode] = useState<'PRACTICE' | 'BOT'>('BOT');
  const [botDifficulty, setBotDifficulty] = useState<BotDifficulty>('TACTICIAN');
  const [rounds, setRounds] = useState<5 | 8 | 12>(8);
  const [activeCategory, setActiveCategory] = useState<GameCategory | 'ALL'>('ALL');
  const [starting, setStarting] = useState(false);

  const [games, setGames] = useState<GameDefinition[]>([...GAME_CATALOG]);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [recentMatches, setRecentMatches] = useState<RecentMatchRow[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);
  const [previewGame, setPreviewGame] = useState<GameDefinition | null>(null);

  const loadArenaData = useCallback(async () => {
    setLoadingData(true);
    setDataError(null);
    try {
      const [healthRes, gamesRes, matchesRes] = await Promise.all([
        api.getHealth(),
        api.getGames(),
        api.listMatches(6),
      ]);
      setHealth(healthRes);
      setGames(gamesRes.games);
      setRecentMatches(matchesRes.matches);
    } catch (err) {
      setHealth(null);
      setDataError(err instanceof Error ? err.message : 'Unable to connect to Numera server.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadArenaData();
    }, [loadArenaData])
  );

  const startMatch = async () => {
    setStarting(true);
    setDataError(null);
    try {
      const res = await api.startPulseMatch({
        mode,
        botDifficulty,
        totalRounds: rounds,
        startDifficulty: 2,
        playerName,
      });
      router.push({
        pathname: '/match',
        params: { matchId: res.match.matchId },
      });
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Could not start match.');
    } finally {
      setStarting(false);
    }
  };

  const filteredGames =
    activeCategory === 'ALL' ? games : games.filter((g) => g.category === activeCategory);

  const openMatchReview = (matchId: string) => {
    router.push({
      pathname: '/match',
      params: { matchId, view: 'review' },
    });
  };

  return (
    <LinearGradient
      colors={['#07090F', '#0B1222', '#07090F']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.fill}
    >
      <SafeAreaView style={styles.fill}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.container}>
            {/* Top Arena Bar */}
            <View style={styles.topBar}>
              <View style={styles.brandRow}>
                <View style={styles.logoMark}>
                  <Zap size={20} color="#05202A" fill="#05202A" />
                </View>
                <View>
                  <Text style={styles.brandTitle}>NUMERA</Text>
                  <Text style={styles.brandSub}>M1 · NEON ARENA</Text>
                </View>
              </View>

              <View style={styles.topActions}>
                {/* Server status indicator */}
                <View
                  style={[
                    styles.statusPill,
                    {
                      borderColor: health?.status === 'ok' ? COLORS.emerald : COLORS.rose,
                      backgroundColor: health?.status === 'ok' ? COLORS.emeraldSoft : COLORS.roseSoft,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.statusDot,
                      { backgroundColor: health?.status === 'ok' ? COLORS.emerald : COLORS.rose },
                    ]}
                  />
                  <Text
                    style={[
                      styles.statusText,
                      { color: health?.status === 'ok' ? COLORS.emerald : COLORS.rose },
                    ]}
                  >
                    {health?.status === 'ok' ? 'Arena Live' : loadingData ? 'Connecting' : 'Offline'}
                  </Text>
                </View>

                <Pressable
                  testID="toggle-graphics"
                  accessibilityRole="switch"
                  accessibilityState={{ checked: lowGraphics }}
                  accessibilityLabel="Toggle low-graphics reduced-motion mode"
                  onPress={toggleLowGraphics}
                  style={[
                    styles.iconPill,
                    lowGraphics && { borderColor: COLORS.amber, backgroundColor: COLORS.amberSoft },
                  ]}
                >
                  <Cpu size={15} color={lowGraphics ? COLORS.amber : COLORS.cyan} />
                  <Text
                    style={[
                      styles.iconPillText,
                      { color: lowGraphics ? COLORS.amber : COLORS.textPrimary },
                    ]}
                  >
                    {lowGraphics ? '2D Eco' : '3D On'}
                  </Text>
                </Pressable>

                <Pressable
                  testID="toggle-sound"
                  accessibilityRole="button"
                  accessibilityLabel={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
                  onPress={toggleSound}
                  style={styles.iconSquare}
                >
                  {soundEnabled ? (
                    <Volume2 size={17} color={COLORS.textPrimary} />
                  ) : (
                    <VolumeX size={17} color={COLORS.textMuted} />
                  )}
                </Pressable>
              </View>
            </View>

            {/* Offline / Error Banner */}
            {dataError ? (
              <View style={styles.errorBanner}>
                <WifiOff size={18} color={COLORS.rose} />
                <Text style={styles.errorText}>{dataError}</Text>
                <Pressable onPress={loadArenaData} style={styles.retryBtn}>
                  <RefreshCw size={14} color={COLORS.textPrimary} />
                  <Text style={styles.retryText}>Retry</Text>
                </Pressable>
              </View>
            ) : null}

            {/* Hero Arena Deck */}
            <TiltCard accent={COLORS.cyan} style={styles.heroCard}>
              <View style={[styles.heroInner, isWide && styles.heroInnerWide]}>
                <View style={styles.heroLeft}>
                  <View style={styles.eyebrow}>
                    <ShieldCheck size={14} color={COLORS.cyan} />
                    <Text style={styles.eyebrowText}>
                      SERVER-AUTHORITATIVE · ZERO ANSWER LEAKS
                    </Text>
                  </View>

                  <Text style={[styles.heroHeading, isWide && styles.heroHeadingWide]}>
                    Think sharper.{'\n'}
                    <Text style={{ color: COLORS.cyan }}>Outpace the pulse.</Text>
                  </Text>
                  <Text style={styles.heroCopy}>
                    Train mental speed in Pulse Arithmetic on tactile 3D keycaps, battle adaptive
                    bot rivals, and inspect every reaction in post-match review.
                  </Text>

                  {/* Mode Switcher */}
                  <View style={styles.configBlock}>
                    <View style={styles.segmentRow}>
                      <Pressable
                        testID="mode-bot"
                        onPress={() => setMode('BOT')}
                        style={[
                          styles.segmentBtn,
                          mode === 'BOT' && styles.segmentActiveCyan,
                        ]}
                      >
                        <Bot size={16} color={mode === 'BOT' ? '#05202A' : COLORS.textSecondary} />
                        <Text
                          style={[
                            styles.segmentText,
                            mode === 'BOT' && styles.segmentTextActive,
                          ]}
                        >
                          Bot Duel
                        </Text>
                      </Pressable>
                      <Pressable
                        testID="mode-practice"
                        onPress={() => setMode('PRACTICE')}
                        style={[
                          styles.segmentBtn,
                          mode === 'PRACTICE' && styles.segmentActiveCyan,
                        ]}
                      >
                        <Flame
                          size={16}
                          color={mode === 'PRACTICE' ? '#05202A' : COLORS.textSecondary}
                        />
                        <Text
                          style={[
                            styles.segmentText,
                            mode === 'PRACTICE' && styles.segmentTextActive,
                          ]}
                        >
                          Practice
                        </Text>
                      </Pressable>
                    </View>

                    {/* Rounds & Bot Difficulty */}
                    <View style={styles.pillOptionsRow}>
                      {mode === 'BOT' ? (
                        <View style={styles.optionGroup}>
                          {(['ROOKIE', 'TACTICIAN', 'ACE'] as BotDifficulty[]).map((diff) => {
                            const active = botDifficulty === diff;
                            return (
                              <Pressable
                                key={diff}
                                testID={`bot-${diff.toLowerCase()}`}
                                onPress={() => setBotDifficulty(diff)}
                                style={[
                                  styles.miniPill,
                                  active && {
                                    backgroundColor: COLORS.violetSoft,
                                    borderColor: COLORS.violet,
                                  },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.miniPillText,
                                    active && { color: COLORS.violet },
                                  ]}
                                >
                                  {diff[0] + diff.slice(1).toLowerCase()}
                                </Text>
                              </Pressable>
                            );
                          })}
                        </View>
                      ) : null}

                      <View style={styles.optionGroup}>
                        {([5, 8, 12] as const).map((r) => {
                          const active = rounds === r;
                          return (
                            <Pressable
                              key={r}
                              testID={`rounds-${r}`}
                              onPress={() => setRounds(r)}
                              style={[
                                styles.miniPill,
                                active && {
                                  backgroundColor: COLORS.cyanSoft,
                                  borderColor: COLORS.cyan,
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.miniPillText,
                                  active && { color: COLORS.cyan },
                                ]}
                              >
                                {r} Qs
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>
                  </View>

                  <View style={styles.ctaRow}>
                    <Button3D
                      testID="play-pulse-cta"
                      label={mode === 'BOT' ? 'START BOT DUEL' : 'START PRACTICE'}
                      sublabel={`Pulse Arithmetic · ${rounds} rounds`}
                      icon={<Play size={18} color="#05202A" fill="#05202A" />}
                      variant="cyan"
                      size="lg"
                      depth={6}
                      loading={starting}
                      onPress={startMatch}
                      style={{ flex: 1, maxWidth: 320 }}
                    />
                  </View>
                </View>

                <View style={styles.heroRight}>
                  <View style={styles.mascotPedestal}>
                    <MascotNume size={isWide ? 220 : 168} mood={mode === 'BOT' ? 'streak' : 'idle'} />
                    <View style={styles.mascotCaption}>
                      <Text style={styles.mascotName}>NUME</Text>
                      <Text style={styles.mascotMode}>
                        {lowGraphics ? '2D Eco Vector Mode' : 'Interactive 3D Prism'}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
            </TiltCard>

            {/* Category Filter & Game Roster */}
            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionTitle}>Arena Categories</Text>
                <Text style={styles.sectionSubtitle}>
                  8 original games across 4 brain domains · Pulse Arithmetic live now
                </Text>
              </View>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterRow}
            >
              <Pressable
                onPress={() => setActiveCategory('ALL')}
                style={[
                  styles.filterChip,
                  activeCategory === 'ALL' && {
                    borderColor: COLORS.cyan,
                    backgroundColor: COLORS.cyanSoft,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    activeCategory === 'ALL' && { color: COLORS.cyan },
                  ]}
                >
                  All (8)
                </Text>
              </Pressable>
              {CATEGORY_ORDER.map((cat) => {
                const meta = CATEGORY_META[cat];
                const active = activeCategory === cat;
                return (
                  <Pressable
                    key={cat}
                    onPress={() => setActiveCategory(cat)}
                    style={[
                      styles.filterChip,
                      active && {
                        borderColor: meta.accent,
                        backgroundColor: meta.accentSoft,
                      },
                    ]}
                  >
                    <CategoryIcon category={cat} color={active ? meta.accent : COLORS.textSecondary} size={14} />
                    <Text
                      style={[
                        styles.filterChipText,
                        active && { color: meta.accent },
                      ]}
                    >
                      {meta.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.gameGrid}>
              {filteredGames.map((game) => {
                const meta = CATEGORY_META[game.category];
                const isLive = game.playableInMilestone === 'M1';
                return (
                  <View
                    key={game.id}
                    style={[styles.gameCardCell, { width: isWide ? '48.8%' : '100%' }]}
                  >
                    <TiltCard
                      testID={`game-card-${game.id}`}
                      accent={meta.accent}
                      onPress={() => (isLive ? startMatch() : setPreviewGame(game))}
                      style={styles.gameCard}
                    >
                      <View style={styles.gameCardTop}>
                        <View
                          style={[
                            styles.catBadge,
                            { backgroundColor: meta.accentSoft, borderColor: meta.accent },
                          ]}
                        >
                          <CategoryIcon category={game.category} color={meta.accent} size={13} />
                          <Text style={[styles.catBadgeText, { color: meta.accent }]}>
                            {meta.label.toUpperCase()}
                          </Text>
                        </View>

                        <View
                          style={[
                            styles.milestoneBadge,
                            isLive
                              ? { backgroundColor: COLORS.emeraldSoft, borderColor: COLORS.emerald }
                              : { backgroundColor: '#192236', borderColor: COLORS.surfaceBorderBright },
                          ]}
                        >
                          {isLive ? (
                            <CheckCircle2 size={12} color={COLORS.emerald} />
                          ) : (
                            <Lock size={11} color={COLORS.textMuted} />
                          )}
                          <Text
                            style={[
                              styles.milestoneText,
                              { color: isLive ? COLORS.emerald : COLORS.textMuted },
                            ]}
                          >
                            {isLive ? 'PLAYABLE' : game.playableInMilestone}
                          </Text>
                        </View>
                      </View>

                      <Text style={styles.gameName}>{game.name}</Text>
                      <Text style={styles.gameDesc}>{game.shortDesc}</Text>

                      <View style={styles.gameFooter}>
                        <Text style={styles.gameMeta}>
                          {game.difficultyLabel} · {game.defaultRounds} rounds ·{' '}
                          {Math.round(game.roundDurationMs / 1000)}s
                        </Text>
                        <Text style={[styles.gameAction, { color: isLive ? meta.accent : COLORS.textSecondary }]}>
                          {isLive ? 'Play →' : 'Preview →'}
                        </Text>
                      </View>
                    </TiltCard>
                  </View>
                );
              })}
            </View>

            {/* Recent Matches (PostgreSQL live) */}
            <View style={styles.sectionHeader}>
              <View style={styles.sectionHeaderText}>
                <Text style={styles.sectionTitle}>Recent Matches</Text>
                <Text style={styles.sectionSubtitle}>
                  Persisted live in PostgreSQL with full post-match review
                </Text>
              </View>
              <Pressable onPress={loadArenaData} style={styles.refreshLink}>
                <RefreshCw size={14} color={COLORS.cyan} />
                <Text style={styles.refreshLinkText}>Refresh</Text>
              </Pressable>
            </View>

            {loadingData ? (
              <View style={styles.stateBox}>
                <ActivityIndicator color={COLORS.cyan} />
                <Text style={styles.stateText}>Loading recent matches...</Text>
              </View>
            ) : recentMatches.length === 0 ? (
              <View style={styles.stateBox}>
                <Text style={styles.stateTitle}>No matches played yet</Text>
                <Text style={styles.stateText}>
                  Launch Pulse Arithmetic above to record your first arena score and review.
                </Text>
              </View>
            ) : (
              <View style={styles.historyList}>
                {recentMatches.map((m) => (
                  <Pressable
                    key={m.matchId}
                    onPress={() =>
                      m.status === 'COMPLETED'
                        ? openMatchReview(m.matchId)
                        : router.push({ pathname: '/match', params: { matchId: m.matchId } })
                    }
                    style={styles.historyRow}
                  >
                    <View style={styles.historyLeft}>
                      <View
                        style={[
                          styles.resultPill,
                          {
                            backgroundColor:
                              m.status !== 'COMPLETED'
                                ? COLORS.cyanSoft
                                : m.won
                                  ? COLORS.emeraldSoft
                                  : COLORS.roseSoft,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.resultPillText,
                            {
                              color:
                                m.status !== 'COMPLETED'
                                  ? COLORS.cyan
                                  : m.won
                                    ? COLORS.emerald
                                    : COLORS.rose,
                            },
                          ]}
                        >
                          {m.status !== 'COMPLETED'
                            ? 'RESUME'
                            : m.mode === 'PRACTICE'
                              ? 'DONE'
                              : m.won
                                ? 'WIN'
                                : m.opponentScore === m.score
                                  ? 'DRAW'
                                  : 'LOSS'}
                        </Text>
                      </View>
                      <View style={styles.historyMetaCol}>
                        <Text style={styles.historyTitle} numberOfLines={1} ellipsizeMode="tail">
                          Pulse Arithmetic ·{' '}
                          {m.mode === 'BOT' ? `${m.botDifficulty ?? 'TACTICIAN'}` : 'Practice'}
                        </Text>
                        <Text style={styles.historyMeta} numberOfLines={1}>
                          {m.correctCount}/{m.totalRounds} correct · +{m.xpEarned} XP
                        </Text>
                      </View>
                    </View>
                    <View style={styles.historyRight}>
                      <Text style={styles.historyScore} numberOfLines={1}>
                        {m.score}
                        {m.opponentScore !== null ? ` vs ${m.opponentScore}` : ''}
                      </Text>
                      <Text style={styles.historyReviewLink}>
                        {m.status === 'COMPLETED' ? 'Review →' : 'Continue →'}
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        </ScrollView>

        {/* Honest Preview Modal for M4 Games */}
        <Modal
          transparent
          visible={Boolean(previewGame)}
          animationType="fade"
          onRequestClose={() => setPreviewGame(null)}
        >
          <View style={styles.modalBackdrop}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{previewGame?.name}</Text>
                <Pressable onPress={() => setPreviewGame(null)} style={styles.modalClose}>
                  <X size={18} color={COLORS.textSecondary} />
                </Pressable>
              </View>
              <Text style={styles.modalBadge}>
                Scheduled for Milestone {previewGame?.playableInMilestone} · Unlock Level{' '}
                {previewGame?.unlockLevel}
              </Text>
              <Text style={styles.modalCopy}>{previewGame?.shortDesc}</Text>
              <Text style={styles.modalSpec}>
                Default format: {previewGame?.defaultRounds} rounds ·{' '}
                {previewGame ? Math.round(previewGame.roundDurationMs / 1000) : 0}s timer · Server
                validated
              </Text>
              <Button3D
                label="Play Pulse Arithmetic Now"
                variant="cyan"
                size="md"
                onPress={() => {
                  setPreviewGame(null);
                  startMatch();
                }}
              />
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scrollContent: {
    paddingHorizontal: SPACING.md,
    paddingBottom: 48,
    paddingTop: SPACING.sm,
  },
  container: {
    width: '100%',
    maxWidth: 1060,
    alignSelf: 'center',
    gap: SPACING.lg,
  },
  topBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 6,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logoMark: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.cyan,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    color: COLORS.textPrimary,
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 2.2,
  },
  brandSub: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: RADII.pill,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  iconPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorderBright,
    backgroundColor: COLORS.surfaceRaised,
    borderRadius: RADII.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  iconPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  iconSquare: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorderBright,
    backgroundColor: COLORS.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.rose,
    backgroundColor: COLORS.roseSoft,
  },
  errorText: {
    flex: 1,
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#1E293B',
  },
  retryText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  heroCard: {
    backgroundColor: '#0E1627',
  },
  heroInner: {
    padding: SPACING.lg,
    gap: SPACING.lg,
  },
  heroInnerWide: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  heroLeft: {
    flex: 1.35,
    gap: 14,
  },
  heroRight: {
    flex: 0.9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyebrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.cyanSoft,
    borderWidth: 1,
    borderColor: 'rgba(34,211,238,0.3)',
  },
  eyebrowText: {
    color: COLORS.cyan,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.1,
  },
  heroHeading: {
    color: COLORS.textPrimary,
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '900',
    letterSpacing: -0.6,
  },
  heroHeadingWide: {
    fontSize: 42,
    lineHeight: 48,
  },
  heroCopy: {
    color: COLORS.textSecondary,
    fontSize: 15,
    lineHeight: 22,
    maxWidth: 520,
  },
  configBlock: {
    gap: 10,
    marginTop: 4,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: 8,
    maxWidth: 320,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 10,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorderBright,
    backgroundColor: COLORS.surfaceRaised,
  },
  segmentActiveCyan: {
    backgroundColor: COLORS.cyan,
    borderColor: '#67E8F9',
  },
  segmentText: {
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: '800',
  },
  segmentTextActive: {
    color: '#05202A',
  },
  pillOptionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  optionGroup: {
    flexDirection: 'row',
    gap: 6,
  },
  miniPill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADII.pill,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorderBright,
    backgroundColor: '#121B2E',
  },
  miniPillText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  ctaRow: {
    flexDirection: 'row',
    marginTop: 6,
  },
  mascotPedestal: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: RADII.xl,
    borderWidth: 1,
    borderColor: 'rgba(34,211,238,0.22)',
    backgroundColor: 'rgba(10, 16, 30, 0.72)',
    minWidth: 210,
  },
  mascotCaption: {
    alignItems: 'center',
    marginTop: 4,
  },
  mascotName: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 3,
  },
  mascotMode: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  sectionHeaderText: {
    flex: 1,
    minWidth: 0,
  },
  sectionTitle: {
    color: COLORS.textPrimary,
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  sectionSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginTop: 2,
  },
  refreshLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    flexShrink: 0,
  },
  refreshLinkText: {
    color: COLORS.cyan,
    fontSize: 13,
    fontWeight: '700',
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 2,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADII.pill,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    backgroundColor: COLORS.surface,
  },
  filterChipText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  gameGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  gameCardCell: {
    minWidth: 260,
  },
  gameCard: {
    padding: 0,
  },
  gameCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 16,
  },
  catBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: RADII.pill,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  catBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  milestoneBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: RADII.pill,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  milestoneText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  gameName: {
    color: COLORS.textPrimary,
    fontSize: 19,
    fontWeight: '800',
    paddingHorizontal: 18,
    marginTop: 12,
  },
  gameDesc: {
    color: COLORS.textSecondary,
    fontSize: 13.5,
    lineHeight: 19,
    paddingHorizontal: 18,
    marginTop: 6,
    minHeight: 38,
  },
  gameFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#1B2740',
  },
  gameMeta: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  gameAction: {
    fontSize: 13,
    fontWeight: '800',
  },
  stateBox: {
    padding: 24,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    gap: 8,
  },
  stateTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '800',
  },
  stateText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    textAlign: 'center',
  },
  historyList: {
    gap: 10,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    backgroundColor: COLORS.surface,
    gap: 12,
  },
  historyLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  historyMetaCol: {
    flex: 1,
    minWidth: 0,
  },
  resultPill: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    minWidth: 62,
    alignItems: 'center',
    flexShrink: 0,
  },
  resultPillText: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  historyTitle: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  historyMeta: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  historyRight: {
    alignItems: 'flex-end',
    flexShrink: 0,
  },
  historyScore: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  historyReviewLink: {
    color: COLORS.cyan,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(4, 6, 12, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: COLORS.surfaceRaised,
    borderRadius: RADII.xl,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorderBright,
    padding: 22,
    gap: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    color: COLORS.textPrimary,
    fontSize: 22,
    fontWeight: '900',
  },
  modalClose: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: COLORS.surface,
  },
  modalBadge: {
    color: COLORS.amber,
    fontSize: 12,
    fontWeight: '700',
  },
  modalCopy: {
    color: COLORS.textSecondary,
    fontSize: 15,
    lineHeight: 22,
  },
  modalSpec: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
});
