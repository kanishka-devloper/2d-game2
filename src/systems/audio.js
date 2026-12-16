export function createAudioSystem() {
  let ctx = null;
  let masterGain = null;
  let noiseBuffer = null;

  const system = {
    supported:
      typeof globalThis !== 'undefined' &&
      typeof (globalThis.AudioContext || globalThis.webkitAudioContext) === 'function',
    unlocked: false,
    muted: false,
    volume: 0.35,
    activeNodes: 0,

    unlock() {
      if (!this.supported) {
        return false;
      }
      if (!ctx) {
        const AudioCtx = globalThis.AudioContext || globalThis.webkitAudioContext;
        ctx = new AudioCtx();
        masterGain = ctx.createGain();
        masterGain.gain.value = this.muted ? 0 : this.volume;
        masterGain.connect(ctx.destination);
        noiseBuffer = createNoiseBuffer(ctx);
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      this.unlocked = true;
      return true;
    },

    setVolume(value) {
      this.volume = Math.max(0, Math.min(1, value));
      if (masterGain && ctx) {
        masterGain.gain.setValueAtTime(this.muted ? 0 : this.volume, ctx.currentTime);
      }
    },

    toggleMute() {
      this.muted = !this.muted;
      if (masterGain && ctx) {
        masterGain.gain.setValueAtTime(this.muted ? 0 : this.volume, ctx.currentTime);
      }
      return this.muted;
    },

    play(eventType) {
      if (!this.supported || !this.unlocked || !ctx || !masterGain || this.muted) {
        return false;
      }
      if (ctx.state === 'suspended') {
        return false;
      }

      const now = ctx.currentTime;
      switch (eventType) {
        case 'caliper_adjust':
          playTone(ctx, masterGain, this, {
            type: 'triangle',
            freqStart: 920,
            freqEnd: 620,
            duration: 0.045,
            gain: 0.18,
            now,
          });
          return true;
        case 'part_sorted':
          playTone(ctx, masterGain, this, {
            type: 'sine',
            freqStart: 523.25,
            freqEnd: 523.25,
            duration: 0.16,
            gain: 0.2,
            now,
          });
          playTone(ctx, masterGain, this, {
            type: 'sine',
            freqStart: 783.99,
            freqEnd: 783.99,
            duration: 0.18,
            gain: 0.14,
            now: now + 0.05,
          });
          return true;
        case 'part_rejected':
          playTone(ctx, masterGain, this, {
            type: 'triangle',
            freqStart: 145,
            freqEnd: 68,
            duration: 0.14,
            gain: 0.28,
            now,
          });
          return true;
        case 'lime_treatment':
          playFilteredNoise(ctx, masterGain, noiseBuffer, this, {
            freq: 1100,
            q: 1.4,
            duration: 0.22,
            gain: 0.16,
            now,
          });
          return true;
        case 'sentry_investigate':
          playTone(ctx, masterGain, this, {
            type: 'sine',
            freqStart: 220,
            freqEnd: 246.94,
            duration: 0.2,
            gain: 0.16,
            now,
          });
          return true;
        case 'sentry_alert':
          playTone(ctx, masterGain, this, {
            type: 'triangle',
            freqStart: 392,
            freqEnd: 493.88,
            duration: 0.24,
            gain: 0.22,
            now,
          });
          return true;
        default:
          return false;
      }
    },
  };

  return system;
}

function createNoiseBuffer(ctx) {
  const length = Math.floor(ctx.sampleRate * 0.25);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function playTone(ctx, destination, system, { type, freqStart, freqEnd, duration, gain, now }) {
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  if (freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
  }

  env.gain.setValueAtTime(0.0001, now);
  env.gain.linearRampToValueAtTime(gain, now + 0.008);
  env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(env);
  env.connect(destination);

  system.activeNodes += 1;
  osc.onended = () => {
    osc.disconnect();
    env.disconnect();
    system.activeNodes = Math.max(0, system.activeNodes - 1);
  };

  osc.start(now);
  osc.stop(now + duration + 0.01);
}

function playFilteredNoise(ctx, destination, buffer, system, { freq, q, duration, gain, now }) {
  if (!buffer) {
    return;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freq, now);
  filter.Q.setValueAtTime(q, now);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, now);
  env.gain.linearRampToValueAtTime(gain, now + 0.03);
  env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  src.connect(filter);
  filter.connect(env);
  env.connect(destination);

  system.activeNodes += 1;
  src.onended = () => {
    src.disconnect();
    filter.disconnect();
    env.disconnect();
    system.activeNodes = Math.max(0, system.activeNodes - 1);
  };

  src.start(now);
  src.stop(now + duration);
}
