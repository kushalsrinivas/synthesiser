import { Image } from 'expo-image';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';

export default function OnboardingUnderstood() {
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
            We hear you.
          </ThemedText>
          <ThemedText style={styles.body}>
            Most creators we talked to feel the same tension: big ideas, small windows to finish.
            Synthersiser is built to hold that pressure, then help you move through it with a sense
            of calm momentum.
          </ThemedText>

          <View style={styles.statGrid}>
            <View style={styles.statCard}>
              <ThemedText style={styles.statValue}>78%</ThemedText>
              <ThemedText style={styles.statLabel}>say they lose momentum in the middle</ThemedText>
            </View>
            <View style={styles.statCard}>
              <ThemedText style={styles.statValue}>4.2x</ThemedText>
              <ThemedText style={styles.statLabel}>faster when they hear a clear starting idea</ThemedText>
            </View>
          </View>

          <View style={styles.promiseCard}>
            <ThemedText style={styles.promiseTitle}>Our promise</ThemedText>
            <ThemedText style={styles.promiseBody}>
              We will keep your workflow feeling intentional, not overwhelming.
            </ThemedText>
          </View>
        </View>

        <View style={styles.footer}>
          <Pressable style={styles.primaryButton} onPress={() => router.push('/(onboarding)/wow')}>
            <ThemedText style={styles.primaryLabel}>Show me</ThemedText>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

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
    bottom: -40,
    right: -120,
    width: 260,
    height: 260,
    opacity: 0.18,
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
  statGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    flex: 1,
    padding: 16,
    borderRadius: 16,
    backgroundColor: 'rgba(19, 20, 32, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  statValue: {
    fontSize: 22,
    fontWeight: '700',
    color: '#F5E269',
  },
  statLabel: {
    marginTop: 8,
    fontSize: 13,
    lineHeight: 18,
    color: '#C9C7E3',
  },
  promiseCard: {
    padding: 18,
    borderRadius: 20,
    backgroundColor: '#161627',
    borderWidth: 1,
    borderColor: 'rgba(245, 226, 105, 0.28)',
  },
  promiseTitle: {
    fontSize: 14,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    color: '#F5E269',
  },
  promiseBody: {
    marginTop: 8,
    fontSize: 15,
    lineHeight: 22,
    color: '#E7E4FF',
  },
  footer: {
    paddingTop: 8,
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
});
