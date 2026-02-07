import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system/legacy';

import { encodeWavPcm16, toBase64 } from './wav';

export type Wave = 'saw' | 'square' | 'sine' | 'tri' | 'noise';

export type SynthParams = {
  sampleRate: number;
  cutoffHz: number;
  resonance: number; // 0..0.99 mapped to Q for a resonant low-pass
};

export type NoteRequest = {
  hz: number;
  wave: Wave;
};

export type ChordRequest = {
  hzs: number[];
  wave: Wave;
};

type SoundEntry = {
  sound: Audio.Sound;
  uri: string;
};

export class JsSampleSynth {
  private params: SynthParams;
  private soundByKey = new Map<string, SoundEntry>();
  private chordSound: SoundEntry | null = null;

  constructor(params: SynthParams) {
    this.params = params;
  }

  async init() {
    await Audio.setAudioModeAsync({
      playsInSilentModeIOS: true,
      allowsRecordingIOS: false,
      shouldDuckAndroid: true,
      playThroughEarpieceAndroid: false,
      staysActiveInBackground: false,
    });
  }

  setParams(next: Partial<SynthParams>) {
    this.params = { ...this.params, ...next };
  }

  async playNote(req: NoteRequest) {
    const key = this.noteKey(req);
    const entry = await this.ensureSound(key, () =>
      this.renderNoteWav({ req, durationSec: 0.16 })
    );

    try {
      await entry.sound.stopAsync();
    } catch {}
    try {
      await entry.sound.setPositionAsync(0);
    } catch {}
    await entry.sound.playAsync();
  }

  async startChord(req: ChordRequest) {
    const key = this.chordKey(req);

    if (this.chordSound && this.chordSound.uri.includes(key)) {
      try {
        await this.chordSound.sound.playAsync();
      } catch {}
      return;
    }

    await this.stopChord();

    const entry = await this.ensureSound(key, () =>
      this.renderChordWav({ req, durationSec: 1.2 })
    );

    this.chordSound = entry;
    await entry.sound.setIsLoopingAsync(true);
    await entry.sound.playAsync();
  }

  async stopChord() {
    if (!this.chordSound) return;
    try {
      await this.chordSound.sound.stopAsync();
    } catch {}
    this.chordSound = null;
  }

  async stopAll() {
    await this.stopChord();
  }

  async dispose() {
    await this.stopChord();

    const entries = [...this.soundByKey.values()];
    this.soundByKey.clear();

    await Promise.all(
      entries.map(async (entry) => {
        try {
          await entry.sound.unloadAsync();
        } catch {}
      })
    );
  }

  private quantize() {
    const cutoff = Math.round(this.params.cutoffHz / 100) * 100;
    const res = Math.round(this.params.resonance * 20) / 20;
    return { cutoff, res };
  }

  private noteKey(req: NoteRequest) {
    const q = this.quantize();
    return `note_sr${this.params.sampleRate}_w${req.wave}_hz${req.hz.toFixed(2)}_c${q.cutoff}_r${q.res}`;
  }

  private chordKey(req: ChordRequest) {
    const q = this.quantize();
    const list = [...req.hzs].sort((a, b) => a - b).map((h) => h.toFixed(2)).join('-');
    return `chord_sr${this.params.sampleRate}_w${req.wave}_hz${list}_c${q.cutoff}_r${q.res}`;
  }

  private async ensureSound(key: string, renderWav: () => Promise<{ uri: string }>) {
    const existing = this.soundByKey.get(key);
    if (existing) return existing;

    const { uri } = await renderWav();
    const { sound } = await Audio.Sound.createAsync(
      { uri },
      {
        shouldPlay: false,
        volume: 1.0,
        isLooping: false,
      }
    );

    const entry: SoundEntry = { sound, uri };
    this.soundByKey.set(key, entry);
    return entry;
  }

  private async renderNoteWav({
    req,
    durationSec,
  }: {
    req: NoteRequest;
    durationSec: number;
  }): Promise<{ uri: string }> {
    const key = this.noteKey(req);
    const uri = this.cacheUri(`${key}.wav`);

    const info = await FileSystem.getInfoAsync(uri);
    if (info.exists) return { uri };

    const pcm = renderSignal({
      sampleRate: this.params.sampleRate,
      durationSec,
      voices: [{ hz: req.hz, gain: 1, wave: req.wave }],
      cutoffHz: this.params.cutoffHz,
      resonance: this.params.resonance,
      attackSec: 0.004,
      releaseSec: 0.08,
      amp: 0.55,
    });

    const wav = encodeWavPcm16(pcm, { sampleRate: this.params.sampleRate, channels: 1 });
    const b64 = toBase64(wav);

    await FileSystem.writeAsStringAsync(uri, b64, {
      encoding: FileSystem.EncodingType.Base64,
    });

    return { uri };
  }

  private async renderChordWav({
    req,
    durationSec,
  }: {
    req: ChordRequest;
    durationSec: number;
  }): Promise<{ uri: string }> {
    const key = this.chordKey(req);
    const uri = this.cacheUri(`${key}.wav`);

    const info = await FileSystem.getInfoAsync(uri);
    if (info.exists) return { uri };

    const voices = req.hzs.map((hz) => ({ hz, gain: 1 / req.hzs.length, wave: req.wave }));
    const pcm = renderSignal({
      sampleRate: this.params.sampleRate,
      durationSec,
      voices,
      cutoffHz: this.params.cutoffHz,
      resonance: this.params.resonance,
      attackSec: 0.01,
      releaseSec: 0.2,
      amp: 0.65,
    });

    const wav = encodeWavPcm16(pcm, { sampleRate: this.params.sampleRate, channels: 1 });
    const b64 = toBase64(wav);

    await FileSystem.writeAsStringAsync(uri, b64, {
      encoding: FileSystem.EncodingType.Base64,
    });

    return { uri };
  }

  private cacheUri(filename: string) {
    const base = FileSystem.cacheDirectory ?? FileSystem.documentDirectory;
    if (!base) throw new Error('No writable directory available for audio cache');
    return `${base}synth-cache-${filename}`;
  }
}

function renderSignal(opts: {
  sampleRate: number;
  durationSec: number;
  voices: { hz: number; gain: number; wave: Wave }[];
  cutoffHz: number;
  resonance: number;
  attackSec: number;
  releaseSec: number;
  amp: number;
}): Int16Array {
  const {
    sampleRate,
    durationSec,
    voices,
    cutoffHz,
    resonance,
    attackSec,
    releaseSec,
    amp,
  } = opts;

  const frames = Math.max(1, Math.floor(durationSec * sampleRate));
  const out = new Int16Array(frames);

  const phases = voices.map(() => 0);

  const cutoff = Math.max(60, Math.min(cutoffHz, sampleRate * 0.45));
  const q = mapResonanceToQ(resonance);
  const biquad = designLowpassBiquad(sampleRate, cutoff, q);
  let z1 = 0;
  let z2 = 0;

  const attackN = Math.max(1, Math.floor(attackSec * sampleRate));
  const releaseN = Math.max(1, Math.floor(releaseSec * sampleRate));

  // Deterministic noise seed.
  let noise = 0x12345678;

  for (let i = 0; i < frames; i++) {
    let x = 0;

    for (let v = 0; v < voices.length; v++) {
      const voice = voices[v];

      if (voice.wave === 'noise') {
        // xorshift32
        noise ^= noise << 13;
        noise ^= noise >>> 17;
        noise ^= noise << 5;
        const n = ((noise >>> 0) / 0xffffffff) * 2 - 1;
        x += n * voice.gain;
        continue;
      }

      const inc = voice.hz / sampleRate;
      let ph = phases[v] + inc;
      ph = ph - Math.floor(ph);
      phases[v] = ph;

      x += osc(voice.wave, ph) * voice.gain;
    }

    let env = 1;
    if (i < attackN) env = i / attackN;
    const tail = frames - i - 1;
    if (tail < releaseN) env = Math.min(env, tail / releaseN);

    // Biquad filter (Direct Form II)
    const y = biquad.b0 * x + z1;
    z1 = biquad.b1 * x - biquad.a1 * y + z2;
    z2 = biquad.b2 * x - biquad.a2 * y;

    const s = y * env * amp;
    const clamped = Math.max(-1, Math.min(1, s));
    out[i] = (clamped * 32767) | 0;
  }

  return out;
}

function osc(wave: Wave, ph: number) {
  // ph is 0..1
  switch (wave) {
    case 'saw':
      return 2 * (ph - 0.5);
    case 'square':
      return ph < 0.5 ? 1 : -1;
    case 'sine':
      return Math.sin(ph * 2 * Math.PI);
    case 'tri': {
      const v = 2 * Math.abs(2 * (ph - Math.floor(ph + 0.5))) - 1;
      return v;
    }
    case 'noise':
      return 0;
  }
}

function mapResonanceToQ(res: number) {
  // UI resonance is 0..0.99. Map to a musically usable Q range.
  const r = Math.max(0, Math.min(0.99, res));
  return 0.6 + r * 10.0;
}

function designLowpassBiquad(sampleRate: number, cutoffHz: number, q: number) {
  const w0 = (2 * Math.PI * cutoffHz) / sampleRate;
  const cosw0 = Math.cos(w0);
  const sinw0 = Math.sin(w0);
  const alpha = sinw0 / (2 * q);

  const b0 = (1 - cosw0) / 2;
  const b1 = 1 - cosw0;
  const b2 = (1 - cosw0) / 2;
  const a0 = 1 + alpha;
  const a1 = -2 * cosw0;
  const a2 = 1 - alpha;

  return {
    b0: b0 / a0,
    b1: b1 / a0,
    b2: b2 / a0,
    a1: a1 / a0,
    a2: a2 / a0,
  };
}
