import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';

const BAR_HEIGHT = 120;

export default function OnboardingWow() {
  const barOne = useRef(new Animated.Value(0.4)).current;
  const barTwo = useRef(new Animated.Value(0.7)).current;
  const barThree = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    const animations = [
      animateBar(barOne, 0),
      animateBar(barTwo, 150),
      animateBar(barThree, 300),
    ];

    animations.forEach((animation) => animation.start());
    return () => animations.forEach((animation) => animation.stop());
  }, [barOne, barTwo, barThree]);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.container}>
        <Image
          source={require('../../assets/images/icon.png')}
          style={styles.backgroundImage}
          contentFit="cover"
        />

        <View style={styles.topRow}>
          <Pressable onPress={() => router.back()}>
            <ThemedText style={styles.back}>Back</ThemedText>
          </Pressable>
          <Pressable onPress={() => router.replace('/(app)')}>
            <ThemedText style={styles.skip}>Skip</ThemedText>
          </Pressable>
        </View>

        <View style={styles.content}>
          <ThemedText type="title" style={styles.title}>
            Here is the spark.
          </ThemedText>
          <ThemedText style={styles.body}>
            We will generate a focused starting point that matches your mood. This is a placeholder
            for the first wow moment in the app.
          </ThemedText>

          <View style={styles.waveWrap}>
            <Animated.View
              style={[
                styles.waveBar,
                {
                  height: BAR_HEIGHT,
                  transform: [{ scaleY: barOne }],
                  opacity: barOne,
                },
              ]}
            />
            <Animated.View
              style={[
                styles.waveBar,
                {
                  height: BAR_HEIGHT,
                  transform: [{ scaleY: barTwo }],
                  opacity: barTwo,
                },
              ]}
            />
            <Animated.View
              style={[
                styles.waveBar,
                {
                  height: BAR_HEIGHT,
                  transform: [{ scaleY: barThree }],
                  opacity: barThree,
                },
              ]}
            />
          </View>

          <View style={styles.highlightCard}>
            <ThemedText style={styles.highlightTitle}>Preview</ThemedText>
            <ThemedText style={styles.highlightBody}>
              Clean tone, gentle rhythm, and a bright chord. Replace this with the real sound or
              animation later.
            </ThemedText>
          </View>
        </View>

        <View style={styles.footer}>
          <Pressable style={styles.primaryButton} onPress={() => router.replace('/(app)')}>
            <ThemedText style={styles.primaryLabel}>Enter the app</ThemedText>
          </Pressable>
          <ThemedText style={styles.helper}>You can revisit onboarding in settings.</ThemedText>
        </View>
      </View>
    </SafeAreaView>
  );
}

const animateBar = (value: Animated.Value, delayMs: number) =>
  Animated.loop(
    Animated.sequence([
      Animated.timing(value, {
        toValue: 1,
        duration: 600,
        delay: delayMs,
        useNativeDriver: true,
      }),
      Animated.timing(value, {
        toValue: 0.35,
        duration: 600,
        useNativeDriver: true,
      }),
    ])
  );

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#0B0B0F',
  },
  container: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 16,
  },
  backgroundImage: {
    position: 'absolute',
    top: -20,
    right: -90,
    width: 240,
    height: 240,
    opacity: 0.2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  back: {
    fontSize: 14,
    color: '#A9A7C7',
  },
  skip: {
    fontSize: 14,
    color: '#A9A7C7',
  },
  content: {
    flex: 1,
    paddingTop: 26,
    gap: 18,
  },
  title: {
    fontSize: 30,
    lineHeight: 36,
    color: '#F6F2FF',
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
    color: '#C9C7E3',
  },
  waveWrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: BAR_HEIGHT,
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 22,
    backgroundColor: 'rgba(19, 20, 32, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  waveBar: {
    width: 18,
    borderRadius: 12,
    backgroundColor: '#F5E269',
  },
  highlightCard: {
    padding: 18,
    borderRadius: 20,
    backgroundColor: '#161627',
    borderWidth: 1,
    borderColor: 'rgba(245, 226, 105, 0.28)',
  },
  highlightTitle: {
    fontSize: 14,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    color: '#F5E269',
  },
  highlightBody: {
    marginTop: 8,
    fontSize: 15,
    lineHeight: 22,
    color: '#E7E4FF',
  },
  footer: {
    paddingTop: 8,
    gap: 10,
  },
  primaryButton: {
    backgroundColor: '#F5E269',
    paddingVertical: 16,
    borderRadius: 18,
    alignItems: 'center',
  },
  primaryLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1F',
  },
  helper: {
    textAlign: 'center',
    color: '#8D8AAE',
  },
});
