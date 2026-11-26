import type { Feedback } from "./types";

type Tone = {
  wave: OscillatorType;
  from: number;
  to: number;
  duration: number;
  volume: number;
  delay?: number;
};
type Noise = { frequency: number; duration: number; volume: number };
type Sound = {
  cooldown: number;
  tones?: Tone[];
  noise?: Noise;
};
type SurvivalAudio = {
  unlock(): void;
  play(effects: Feedback[]): void;
  close(): void;
};

const sounds: Record<Feedback["kind"], Sound> = {
  shot: {
    cooldown: 0.08,
    tones: [
      { wave: "triangle", from: 460, to: 95, duration: 0.11, volume: 0.19 },
    ],
    noise: { frequency: 1900, duration: 0.07, volume: 0.21 },
  },
  hit: {
    cooldown: 0.065,
    noise: { frequency: 2400, duration: 0.045, volume: 0.09 },
  },
  kill: {
    cooldown: 0.11,
    tones: [
      { wave: "triangle", from: 185, to: 48, duration: 0.24, volume: 0.21 },
    ],
    noise: { frequency: 1100, duration: 0.22, volume: 0.34 },
  },
  blast: {
    cooldown: 0.12,
    tones: [{ wave: "sine", from: 130, to: 38, duration: 0.3, volume: 0.24 }],
    noise: { frequency: 750, duration: 0.28, volume: 0.37 },
  },
  core: {
    cooldown: 0.16,
    tones: [
      { wave: "sawtooth", from: 155, to: 70, duration: 0.2, volume: 0.12 },
    ],
  },
  collect: {
    cooldown: 0.14,
    tones: [
      { wave: "sine", from: 523, to: 523, duration: 0.12, volume: 0.18 },
      {
        wave: "sine",
        from: 784,
        to: 784,
        duration: 0.17,
        volume: 0.18,
        delay: 0.085,
      },
    ],
  },
};

function envelope(
  audio: AudioContext,
  output: AudioNode,
  start: number,
  duration: number,
  volume: number,
): GainNode {
  const gain = audio.createGain();
  gain.connect(output);
  gain.gain.setValueAtTime(0.001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  return gain;
}

function playTone(
  audio: AudioContext,
  output: AudioNode,
  now: number,
  tone: Tone,
): void {
  const start = now + (tone.delay ?? 0);
  const oscillator = audio.createOscillator();
  oscillator.type = tone.wave;
  oscillator.frequency.setValueAtTime(tone.from, start);
  oscillator.frequency.exponentialRampToValueAtTime(
    tone.to,
    start + tone.duration,
  );
  oscillator.connect(
    envelope(audio, output, start, tone.duration, tone.volume),
  );
  oscillator.start(start);
  oscillator.stop(start + tone.duration);
}

function createNoise(audio: AudioContext): AudioBuffer {
  const buffer = audio.createBuffer(
    1,
    Math.ceil(audio.sampleRate * 0.3),
    audio.sampleRate,
  );
  const samples = buffer.getChannelData(0);
  for (let index = 0; index < samples.length; index++) {
    samples[index] = Math.random() * 2 - 1;
  }
  return buffer;
}

function playNoise(
  audio: AudioContext,
  output: AudioNode,
  buffer: AudioBuffer,
  now: number,
  noise: Noise,
): void {
  const source = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(noise.frequency, now);
  filter.frequency.exponentialRampToValueAtTime(
    noise.frequency / 3,
    now + noise.duration,
  );
  source.buffer = buffer;
  source.connect(filter);
  filter.connect(envelope(audio, output, now, noise.duration, noise.volume));
  source.start(now);
  source.stop(now + noise.duration);
}

export function createSurvivalAudio(): SurvivalAudio {
  let audio: AudioContext | undefined;
  let output: GainNode | undefined;
  let noise: AudioBuffer | undefined;
  const heard = new WeakSet<Feedback>();
  const lastPlayed: Partial<Record<Feedback["kind"], number>> = {};

  return {
    unlock(): void {
      try {
        audio ??= new AudioContext();
        if (audio.state !== "running") {
          void audio.resume().catch(() => undefined);
        }
        if (output === undefined) {
          output = audio.createGain();
          output.gain.value = 0.45;
          output.connect(audio.destination);
        }
      } catch {
        // Audio may be unavailable. The game can still start.
      }
    },
    play(effects: Feedback[]): void {
      const now = audio?.currentTime ?? 0;
      for (const effect of effects) {
        if (heard.has(effect)) continue;
        heard.add(effect);
        if (audio?.state !== "running" || output === undefined) continue;
        const sound = sounds[effect.kind];
        if (now - (lastPlayed[effect.kind] ?? -Infinity) < sound.cooldown) {
          continue;
        }
        lastPlayed[effect.kind] = now;
        for (const tone of sound.tones ?? []) {
          playTone(audio, output, now, tone);
        }
        if (sound.noise !== undefined) {
          noise ??= createNoise(audio);
          playNoise(audio, output, noise, now, sound.noise);
        }
      }
    },
    close(): void {
      if (audio !== undefined) void audio.close().catch(() => undefined);
    },
  };
}
