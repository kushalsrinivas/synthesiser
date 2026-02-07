import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';

export default function OnboardingWelcome() {
  const reveal = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(reveal, {
      toValue: 1,
      duration: 650,
      useNativeDriver: true,
    }).start();
  }, [reveal]);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.container}>
        <Image
          source={require('../../assets/images/icon.png')}
          style={styles.backgroundImage}
          contentFit="cover"
        />
        <View style={styles.backgroundGlow} />

        <View style={styles.topRow}>
          <ThemedText style={styles.brand}>Synthersiser</ThemedText>
          <Pressable onPress={() => router.replace('/(app)')}>
            <ThemedText style={styles.skip}>Skip</ThemedText>
          </Pressable>
        </View>

        <Animated.View
          style={[
            styles.card,
            {
              opacity: reveal,
              transform: [
                {
                  translateY: reveal.interpolate({
                    inputRange: [0, 1],
                    outputRange: [16, 0],
                  }),
                },
              ],
            },
          ]}>
          <ThemedText type="title" style={styles.title}>
            Make space for the sound you want to hear.
          </ThemedText>
          <ThemedText style={styles.body}>
            This onboarding is designed to feel like a conversation. We will ask a few quick
            questions, reflect what we hear, then give you a small wow moment before you enter the
            app.
          </ThemedText>
        </Animated.View>

        <View style={styles.footer}>
          <Pressable
            style={styles.primaryButton}
            onPress={() => router.push('/(onboarding)/problems')}>
            <ThemedText style={styles.primaryLabel}>Start</ThemedText>
          </Pressable>
          <ThemedText style={styles.helper}>2 minutes, no pressure.</ThemedText>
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
    paddingTop: 12,
    paddingBottom: 24,
    justifyContent: 'space-between',
  },
  backgroundImage: {
    position: 'absolute',
    top: -40,
    right: -120,
    width: 320,
    height: 320,
    opacity: 0.25,
  },
  backgroundGlow: {
    position: 'absolute',
    bottom: -140,
    left: -120,
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: '#1F2F4A',
    opacity: 0.45,
    transform: [{ scaleX: 1.2 }, { scaleY: 0.9 }],
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: {
    fontSize: 16,
    letterSpacing: 2.6,
    textTransform: 'uppercase',
    color: '#D6D3F0',
  },
  skip: {
    fontSize: 14,
    color: '#A9A7C7',
  },
  card: {
    gap: 18,
    padding: 24,
    borderRadius: 24,
    backgroundColor: 'rgba(19, 20, 32, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 18,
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
  footer: {
    gap: 12,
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
