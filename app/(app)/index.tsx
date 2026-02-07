import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View, type GestureResponderEvent } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { JsSampleSynth, type Wave } from '@/lib/audio/synth';

type PatchKind = 'arp' | 'chord' | 'oneshot';

type Patch = {
  id: string;
  title: string;
  sub: string;
  accent: string;
  kind: PatchKind;
  wave: Wave;
  hzs: number[]; // For arp uses first 4 as steps
};

const TICKS_PER_BEAT = 4;

const FMAJ7 = [174.61, 220.0, 261.63, 329.63];
const AMAJ7 = [220.0, 277.18, 329.63, 415.3];
const DMAJ7 = [146.83, 185.0, 220.0, 277.18];
const CM7 = [130.81, 164.81, 196.0, 246.94];

const PADS: Patch[] = [
  { id: 'p1', title: 'Fmaj7', sub: 'arp saw', accent: '#77E4FF', kind: 'arp', wave: 'saw', hzs: [...FMAJ7] },
  { id: 'p2', title: 'Amaj7', sub: 'arp saw', accent: '#F5E269', kind: 'arp', wave: 'saw', hzs: [...AMAJ7] },
  { id: 'p3', title: 'Dmaj7', sub: 'arp square', accent: '#C9A7FF', kind: 'arp', wave: 'square', hzs: [...DMAJ7] },
  { id: 'p4', title: 'Cm7', sub: 'arp tri', accent: '#B7FFDF', kind: 'arp', wave: 'tri', hzs: [...CM7] },

  { id: 'p5', title: 'Amaj7', sub: 'chord saw', accent: '#F5E269', kind: 'chord', wave: 'saw', hzs: [...AMAJ7] },
  { id: 'p6', title: 'Fmaj7', sub: 'chord sine', accent: '#77E4FF', kind: 'chord', wave: 'sine', hzs: [...FMAJ7] },
  { id: 'p7', title: 'Dmaj7', sub: 'chord tri', accent: '#C9A7FF', kind: 'chord', wave: 'tri', hzs: [...DMAJ7] },
  { id: 'p8', title: 'Cm7', sub: 'chord square', accent: '#B7FFDF', kind: 'chord', wave: 'square', hzs: [...CM7] },

  { id: 'p9', title: 'F2', sub: 'bass saw', accent: '#77E4FF', kind: 'oneshot', wave: 'saw', hzs: [87.31] },
  { id: 'p10', title: 'A2', sub: 'bass square', accent: '#F5E269', kind: 'oneshot', wave: 'square', hzs: [110.0] },
  { id: 'p11', title: 'C3', sub: 'bass tri', accent: '#C9A7FF', kind: 'oneshot', wave: 'tri', hzs: [130.81] },
  { id: 'p12', title: 'D3', sub: 'bass sine', accent: '#B7FFDF', kind: 'oneshot', wave: 'sine', hzs: [146.83] },

  { id: 'p13', title: 'NOISE', sub: 'hat-ish', accent: '#FF9FB7', kind: 'oneshot', wave: 'noise', hzs: [1] },
  { id: 'p14', title: 'NOISE', sub: 'snare-ish', accent: '#FFD1A8', kind: 'oneshot', wave: 'noise', hzs: [1] },
  { id: 'p15', title: 'Amaj7', sub: 'chord bright', accent: '#E7E4FF', kind: 'chord', wave: 'saw', hzs: [...AMAJ7] },
  { id: 'p16', title: 'Fmaj7', sub: 'arp bright', accent: '#E7E4FF', kind: 'arp', wave: 'saw', hzs: [...FMAJ7] },
];

export default function SynthHome() {
  const [isLatched, setIsLatched] = useState(false); // default: momentary
  const [activePatchId, setActivePatchId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const [bpm, setBpm] = useState(120);
  const [cutoffHz, setCutoffHz] = useState(1000);
  const [resonance, setResonance] = useState(0.8);
  const [currentStep, setCurrentStep] = useState(0);

  const synthRef = useRef<JsSampleSynth | null>(null);

  const activePatch = useMemo(
    () => (activePatchId ? PADS.find((p) => p.id === activePatchId) ?? null : null),
    [activePatchId]
  );

  const tickMs = useMemo(() => {
    const msPerBeat = 60_000 / bpm;
    return Math.max(25, Math.round(msPerBeat / TICKS_PER_BEAT));
  }, [bpm]);

  useEffect(() => {
    const synth = new JsSampleSynth({ sampleRate: 32000, cutoffHz, resonance });
    synthRef.current = synth;

    let cancelled = false;
    (async () => {
      try {
        await synth.init();
      } catch (e) {
        if (!cancelled) console.warn('Audio init failed', e);
      }
    })();

    return () => {
      cancelled = true;
      synthRef.current = null;
      synth.dispose().catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    synthRef.current?.setParams({ cutoffHz, resonance });
  }, [cutoffHz, resonance]);

  // Sequencer clock for arp patches.
  useEffect(() => {
    if (!isPlaying) return;
    if (!activePatch) return;
    if (activePatch.kind !== 'arp') return;

    const id = setInterval(() => {
      setCurrentStep((prev) => (prev + 1) % 4);
    }, tickMs);

    return () => clearInterval(id);
  }, [activePatch, isPlaying, tickMs]);

  // Fire note on each step.
  useEffect(() => {
    if (!isPlaying) return;
    if (!activePatch) return;
    if (activePatch.kind !== 'arp') return;

    const hz = activePatch.hzs[currentStep] ?? activePatch.hzs[0];
    if (!hz) return;

    synthRef.current?.playNote({ hz, wave: activePatch.wave }).catch(() => {});
  }, [activePatch, currentStep, isPlaying]);

  // If chord patch is active, ensure chord loop is running.
  useEffect(() => {
    if (!isPlaying) return;
    if (!activePatch) return;

    if (activePatch.kind === 'chord') {
      synthRef.current?.startChord({ hzs: activePatch.hzs, wave: activePatch.wave }).catch(() => {});
      return;
    }

    synthRef.current?.stopChord().catch(() => {});
  }, [activePatch, isPlaying]);

  useEffect(() => {
    if (!isPlaying) setCurrentStep(0);
  }, [isPlaying]);

  const stopAll = async () => {
    setIsPlaying(false);
    setActivePatchId(null);
    setCurrentStep(0);
    await synthRef.current?.stopAll();
  };

  const startPatch = async (patch: Patch) => {
    // Stop any looping chord before switching.
    await synthRef.current?.stopAll();

    setActivePatchId(patch.id);
    setIsPlaying(true);

    if (patch.kind === 'chord') {
      await synthRef.current?.startChord({ hzs: patch.hzs, wave: patch.wave });
      return;
    }

    if (patch.kind === 'oneshot') {
      const hz = patch.hzs[0] ?? 220;
      await synthRef.current?.playNote({ hz, wave: patch.wave });
      // oneshots do not keep the transport running
      setIsPlaying(false);
      setActivePatchId(null);
      return;
    }

    // arp will start clock and fire notes via effects
  };

  const onPadPress = (patch: Patch) => {
    if (!isLatched) return;

    // Latched: tap toggles
    if (activePatchId === patch.id && isPlaying) {
      stopAll().catch(() => {});
    } else {
      startPatch(patch).catch(() => {});
    }
  };

  const onPadPressIn = (patch: Patch, _e: GestureResponderEvent) => {
    if (isLatched) return;
    startPatch(patch).catch(() => {});
  };

  const onPadPressOut = (patch: Patch, _e: GestureResponderEvent) => {
    if (isLatched) return;

    // Momentary: release stops if this pad owns playback.
    if (activePatchId !== patch.id) return;

    if (patch.kind === 'chord' || patch.kind === 'arp') {
      stopAll().catch(() => {});
    }
  };

  const heroTitle = activePatch ? `${activePatch.title} (${activePatch.sub})` : 'Ready';

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.container}>
        <View style={styles.bgA} />
        <View style={styles.bgB} />
        <View style={styles.bgC} />

        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <ThemedText style={styles.brand}>SYNTHERSISER</ThemedText>
            <ThemedText style={styles.subtitle}>4x4 performance grid</ThemedText>
          </View>

          <Pressable onPress={() => setIsLatched((v) => !v)} style={styles.latchPill}>
            <View style={[styles.dot, isLatched ? styles.dotOn : styles.dotOff]} />
            <ThemedText style={styles.latchText}>{isLatched ? 'Latched' : 'Momentary'}</ThemedText>
          </Pressable>
        </View>

        <View style={styles.heroCard}>
          <View style={styles.heroTop}>
            <ThemedText style={styles.heroTitle}>{heroTitle}</ThemedText>
            <ThemedText style={styles.heroMeta}>
              {isPlaying ? `tick ${tickMs}ms` : 'stopped'} | {bpm} BPM | cutoff {cutoffHz} Hz | res {resonance.toFixed(2)}
            </ThemedText>
          </View>

          <StepRow
            steps={activePatch?.kind === 'arp' ? activePatch.hzs.slice(0, 4).map((_, i) => `S${i + 1}`) : ['-', '-', '-', '-']}
            activeIndex={isPlaying && activePatch?.kind === 'arp' ? currentStep : -1}
          />

          <WaveBars isActive={isPlaying} kind={activePatch?.kind ?? 'arp'} />

          <View style={styles.knobRow}>
            <SmallControl
              label="Cutoff"
              value={`${cutoffHz} Hz`}
              onMinus={() => setCutoffHz((v) => Math.max(80, Math.round(v - 200)))}
              onPlus={() => setCutoffHz((v) => Math.min(12_000, Math.round(v + 200)))}
            />
            <SmallControl
              label="Res"
              value={resonance.toFixed(2)}
              onMinus={() => setResonance((v) => Math.max(0.0, Math.round((v - 0.05) * 100) / 100))}
              onPlus={() => setResonance((v) => Math.min(0.99, Math.round((v + 0.05) * 100) / 100))}
            />
            <SmallControl
              label="Tempo"
              value={`${bpm} BPM`}
              onMinus={() => setBpm((v) => Math.max(40, v - 5))}
              onPlus={() => setBpm((v) => Math.min(220, v + 5))}
            />
          </View>

          <View style={styles.footnote}>
            <ThemedText style={styles.footnoteText}>
              Momentary fixes the keeps-playing issue: chord/arp stop on release. Cutoff + resonance are now a resonant low-pass (not just a 1-pole).
            </ThemedText>
          </View>
        </View>

        <View style={styles.grid}>
          {PADS.map((patch) => (
            <GridPad
              key={patch.id}
              patch={patch}
              isActive={isPlaying && activePatchId === patch.id}
              isLatched={isLatched}
              onPress={onPadPress}
              onPressIn={onPadPressIn}
              onPressOut={onPadPressOut}
            />
          ))}
        </View>

        <View style={styles.bottomRow}>
          <Pressable
            style={[styles.bottomBtn, styles.bottomBtnGhost]}
            onPress={() => {
              stopAll().catch(() => {});
            }}>
            <ThemedText style={styles.bottomBtnText}>Stop</ThemedText>
          </Pressable>
          <Pressable
            style={styles.bottomBtn}
            onPress={() => {
              setBpm(120);
              setCutoffHz(1000);
              setResonance(0.8);
            }}>
            <ThemedText style={styles.bottomBtnText}>Reset</ThemedText>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

function GridPad({
  patch,
  isActive,
  isLatched,
  onPress,
  onPressIn,
  onPressOut,
}: {
  patch: Patch;
  isActive: boolean;
  isLatched: boolean;
  onPress: (patch: Patch) => void;
  onPressIn: (patch: Patch, e: GestureResponderEvent) => void;
  onPressOut: (patch: Patch, e: GestureResponderEvent) => void;
}) {
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.spring(scale, {
      toValue: isActive ? 1.03 : 1,
      useNativeDriver: true,
      speed: 16,
      bounciness: 6,
    }).start();
  }, [isActive, scale]);

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        onPress={() => onPress(patch)}
        onPressIn={(e) => onPressIn(patch, e)}
        onPressOut={(e) => onPressOut(patch, e)}
        style={[styles.pad, isActive ? styles.padActive : styles.padIdle]}>
        <View style={[styles.padAccent, { backgroundColor: patch.accent, opacity: isActive ? 1 : 0.22 }]} />
        <ThemedText style={styles.padTitle}>{patch.title}</ThemedText>
        <ThemedText style={styles.padSub}>{patch.sub}</ThemedText>
        <ThemedText style={styles.padHint}>{isLatched ? 'tap' : 'hold'}</ThemedText>
      </Pressable>
    </Animated.View>
  );
}

function StepRow({ steps, activeIndex }: { steps: string[]; activeIndex: number }) {
  return (
    <View style={styles.stepRow}>
      {steps.map((label, idx) => {
        const active = idx === activeIndex;
        return (
          <View key={`${label}-${idx}`} style={[styles.step, active ? styles.stepOn : styles.stepOff]}>
            <ThemedText style={[styles.stepText, active ? styles.stepTextOn : null]}>{label}</ThemedText>
          </View>
        );
      })}
    </View>
  );
}

function WaveBars({ isActive, kind }: { isActive: boolean; kind: PatchKind }) {
  const a = useRef(new Animated.Value(0.35)).current;
  const b = useRef(new Animated.Value(0.75)).current;
  const c = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    if (!isActive) {
      a.setValue(0.2);
      b.setValue(0.2);
      c.setValue(0.2);
      return;
    }

    const speed = kind === 'chord' ? 360 : kind === 'oneshot' ? 220 : 520;

    const loops = [
      loopBar(a, speed, 0),
      loopBar(b, speed, 120),
      loopBar(c, speed, 240),
    ];
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [isActive, kind, a, b, c]);

  return (
    <View style={styles.waveWrap}>
      <Animated.View style={[styles.waveBar, { transform: [{ scaleY: a }], opacity: a }]} />
      <Animated.View style={[styles.waveBar, { transform: [{ scaleY: b }], opacity: b }]} />
      <Animated.View style={[styles.waveBar, { transform: [{ scaleY: c }], opacity: c }]} />
      <Animated.View style={[styles.waveBar, { transform: [{ scaleY: b }], opacity: b }]} />
      <Animated.View style={[styles.waveBar, { transform: [{ scaleY: a }], opacity: a }]} />
    </View>
  );
}

const loopBar = (v: Animated.Value, duration: number, delayMs: number) =>
  Animated.loop(
    Animated.sequence([
      Animated.timing(v, { toValue: 1, duration, delay: delayMs, useNativeDriver: true }),
      Animated.timing(v, { toValue: 0.25, duration, useNativeDriver: true }),
    ])
  );

function SmallControl({
  label,
  value,
  onMinus,
  onPlus,
}: {
  label: string;
  value: string;
  onMinus: () => void;
  onPlus: () => void;
}) {
  return (
    <View style={styles.control}>
      <ThemedText style={styles.controlLabel}>{label}</ThemedText>
      <ThemedText style={styles.controlValue}>{value}</ThemedText>
      <View style={styles.controlButtons}>
        <Pressable style={styles.controlBtn} onPress={onMinus}>
          <ThemedText style={styles.controlBtnText}>-</ThemedText>
        </Pressable>
        <Pressable style={styles.controlBtn} onPress={onPlus}>
          <ThemedText style={styles.controlBtnText}>+</ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#07070B',
  },
  container: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 16,
    gap: 12,
  },
  bgA: {
    position: 'absolute',
    top: -120,
    left: -90,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: '#1D2F5A',
    opacity: 0.55,
  },
  bgB: {
    position: 'absolute',
    bottom: -160,
    right: -120,
    width: 360,
    height: 360,
    borderRadius: 180,
    backgroundColor: '#3D1F52',
    opacity: 0.35,
  },
  bgC: {
    position: 'absolute',
    top: 120,
    right: -100,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: '#B7FFDF',
    opacity: 0.08,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  headerLeft: {
    gap: 4,
  },
  brand: {
    fontSize: 14,
    letterSpacing: 2.2,
    color: '#D6D3F0',
  },
  subtitle: {
    fontSize: 13,
    color: '#9B97C8',
  },
  latchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(18, 18, 28, 0.9)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  dotOn: {
    backgroundColor: '#F5E269',
  },
  dotOff: {
    backgroundColor: '#6D6A8C',
  },
  latchText: {
    fontSize: 13,
    color: '#C9C7E3',
  },
  heroCard: {
    padding: 14,
    borderRadius: 22,
    backgroundColor: 'rgba(12, 12, 18, 0.9)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    gap: 12,
  },
  heroTop: {
    gap: 4,
  },
  heroTitle: {
    fontSize: 22,
    lineHeight: 26,
    color: '#F6F2FF',
  },
  heroMeta: {
    fontSize: 12,
    color: '#A9A7C7',
  },
  stepRow: {
    flexDirection: 'row',
    gap: 10,
  },
  step: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
  },
  stepOn: {
    backgroundColor: 'rgba(245, 226, 105, 0.95)',
    borderColor: 'rgba(245, 226, 105, 1)',
  },
  stepOff: {
    backgroundColor: 'rgba(24, 25, 38, 0.9)',
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  stepText: {
    fontSize: 12,
    color: '#C9C7E3',
  },
  stepTextOn: {
    color: '#1A1A1F',
    fontWeight: '700',
  },
  waveWrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 56,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
    backgroundColor: 'rgba(19, 20, 32, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  waveBar: {
    width: 10,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#F5E269',
  },
  knobRow: {
    flexDirection: 'row',
    gap: 10,
  },
  control: {
    flex: 1,
    padding: 10,
    borderRadius: 18,
    backgroundColor: 'rgba(19, 20, 32, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    gap: 8,
  },
  controlLabel: {
    fontSize: 11,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    color: '#A9A7C7',
  },
  controlValue: {
    fontSize: 15,
    fontWeight: '700',
    color: '#F6F2FF',
  },
  controlButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  controlBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: 'rgba(10, 10, 14, 0.7)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
  },
  controlBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#C9C7E3',
  },
  footnote: {
    paddingTop: 2,
  },
  footnoteText: {
    fontSize: 12,
    lineHeight: 18,
    color: '#8D8AAE',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  pad: {
    width: '23.2%',
    borderRadius: 18,
    padding: 10,
    minHeight: 78,
    overflow: 'hidden',
    borderWidth: 1,
  },
  padIdle: {
    backgroundColor: 'rgba(12, 12, 18, 0.85)',
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  padActive: {
    backgroundColor: 'rgba(245, 226, 105, 0.14)',
    borderColor: 'rgba(245, 226, 105, 0.45)',
  },
  padAccent: {
    position: 'absolute',
    top: -34,
    right: -34,
    width: 92,
    height: 92,
    borderRadius: 46,
  },
  padTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#F6F2FF',
    zIndex: 1,
  },
  padSub: {
    marginTop: 4,
    fontSize: 11,
    lineHeight: 14,
    color: '#C9C7E3',
    zIndex: 1,
  },
  padHint: {
    marginTop: 6,
    fontSize: 10,
    color: '#8D8AAE',
    zIndex: 1,
  },
  bottomRow: {
    flexDirection: 'row',
    gap: 10,
  },
  bottomBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
    backgroundColor: '#F5E269',
  },
  bottomBtnGhost: {
    backgroundColor: 'rgba(19, 20, 32, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  bottomBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1A1A1F',
  },
});
