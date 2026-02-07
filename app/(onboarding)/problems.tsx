import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';

const PROBLEM_OPTIONS = [
  'I lose momentum mid-idea',
  'I want clearer direction',
  'I need better textures',
  'I am stuck finishing',
  'I want a faster workflow',
];

export default function OnboardingProblems() {
  const [selected, setSelected] = useState<string[]>([]);
  const [note, setNote] = useState('');

  const selectedSet = useMemo(() => new Set(selected), [selected]);

  const toggleOption = (option: string) => {
    setSelected((prev) =>
      prev.includes(option) ? prev.filter((item) => item !== option) : [...prev, option]
    );
  };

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

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <ThemedText type="title" style={styles.title}>
            What feels hardest right now?
          </ThemedText>
          <ThemedText style={styles.body}>
            Pick anything that sounds true. We will personalize your start based on this.
          </ThemedText>

          <View style={styles.chipWrap}>
            {PROBLEM_OPTIONS.map((option) => {
              const isActive = selectedSet.has(option);
              return (
                <Pressable
                  key={option}
                  onPress={() => toggleOption(option)}
                  style={[styles.chip, isActive ? styles.chipActive : styles.chipInactive]}>
                  <ThemedText style={[styles.chipLabel, isActive ? styles.chipLabelActive : null]}>
                    {option}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.inputCard}>
            <ThemedText style={styles.inputLabel}>Anything else you want us to know?</ThemedText>
            <TextInput
              placeholder="Optional: tell us about your current project"
              placeholderTextColor="#7A7895"
              value={note}
              onChangeText={setNote}
              style={styles.input}
              multiline
            />
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <Pressable style={styles.primaryButton} onPress={() => router.push('/(onboarding)/understood')}>
            <ThemedText style={styles.primaryLabel}>Continue</ThemedText>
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
    top: -60,
    left: -140,
    width: 280,
    height: 280,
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
    paddingTop: 24,
    paddingBottom: 24,
    gap: 18,
  },
  title: {
    fontSize: 28,
    lineHeight: 34,
    color: '#F6F2FF',
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
    color: '#C9C7E3',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipActive: {
    backgroundColor: '#F5E269',
    borderColor: '#F5E269',
  },
  chipInactive: {
    backgroundColor: 'rgba(24, 25, 38, 0.9)',
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  chipLabel: {
    fontSize: 14,
    color: '#C9C7E3',
  },
  chipLabelActive: {
    color: '#1A1A1F',
    fontWeight: '600',
  },
  inputCard: {
    gap: 10,
    padding: 18,
    borderRadius: 18,
    backgroundColor: 'rgba(19, 20, 32, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  inputLabel: {
    fontSize: 14,
    color: '#C9C7E3',
  },
  input: {
    minHeight: 72,
    fontSize: 15,
    lineHeight: 22,
    color: '#F6F2FF',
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
