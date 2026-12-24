/* Tiny Web Audio sound kit for Scattergories. No audio files, no dependencies. */
(function (root) {
  'use strict';

  let ctx = null;
  let master = null;
  let enabled = true;
  let unavailable = false;

  function ensureContext() {
    if (unavailable) return null;
    try {
      if (!ctx) {
        const AudioCtor = root.AudioContext || root.webkitAudioContext;
        if (!AudioCtor) {
          unavailable = true;
          return null;
        }
        ctx = new AudioCtor();
        master = ctx.createGain();
        master.gain.value = 0.55;
        master.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    } catch (error) {
      unavailable = true;
      return null;
    }
  }

  function canPlay() {
    return enabled && ensureContext() !== null;
  }

  function tone(options) {
    const audio = ensureContext();
    if (!audio) return;
    const start = audio.currentTime + (options.delay || 0);
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = options.type || 'sine';
    osc.frequency.setValueAtTime(options.freq, start);
    if (options.endFreq) {
      osc.frequency.exponentialRampToValueAtTime(options.endFreq, start + options.duration);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(options.gain || 0.08, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + options.duration);
    osc.connect(gain).connect(master);
    osc.start(start);
    osc.stop(start + options.duration + 0.03);
  }

  function noiseBurst(options) {
    const audio = ensureContext();
    if (!audio) return;
    const start = audio.currentTime + (options.delay || 0);
    const length = Math.max(1, Math.floor(audio.sampleRate * options.duration));
    const buffer = audio.createBuffer(1, length, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    const source = audio.createBufferSource();
    source.buffer = buffer;
    const filter = audio.createBiquadFilter();
    filter.type = options.filter || 'bandpass';
    filter.frequency.setValueAtTime(options.freq || 1200, start);
    if (options.endFreq) {
      filter.frequency.exponentialRampToValueAtTime(options.endFreq, start + options.duration);
    }
    filter.Q.value = options.q || 0.8;
    const gain = audio.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(options.gain || 0.07, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + options.duration);
    source.connect(filter).connect(gain).connect(master);
    source.start(start);
    source.stop(start + options.duration + 0.02);
  }

  const Sound = {
    unlock() {
      ensureContext();
    },
    setEnabled(next) {
      enabled = Boolean(next);
    },
    isEnabled() {
      return enabled;
    },
    isSupported() {
      return !unavailable && Boolean(root.AudioContext || root.webkitAudioContext);
    },

    tap() {
      if (!canPlay()) return;
      tone({ freq: 520, endFreq: 420, duration: 0.08, gain: 0.05, type: 'triangle' });
    },

    roll() {
      if (!canPlay()) return;
      const knocks = [0, 0.11, 0.23, 0.34, 0.47, 0.59, 0.7];
      knocks.forEach((delay, index) => {
        noiseBurst({
          delay,
          duration: 0.065,
          freq: 900 + index * 140,
          endFreq: 500 + index * 90,
          gain: 0.07 - index * 0.006,
          q: 1.4,
        });
        tone({
          delay,
          freq: 150 + index * 14,
          endFreq: 95,
          duration: 0.06,
          gain: 0.045,
          type: 'triangle',
        });
      });
      tone({ delay: 0.78, freq: 392, endFreq: 523.25, duration: 0.16, gain: 0.07, type: 'sine' });
    },

    pick() {
      if (!canPlay()) return;
      [0, 0.09, 0.18, 0.27].forEach((delay, index) => {
        noiseBurst({ delay, duration: 0.11, freq: 800 + index * 420, endFreq: 1800 + index * 300, gain: 0.035, q: 0.6 });
      });
      [392, 493.88, 587.33, 783.99].forEach((freq, index) => {
        tone({ delay: 0.3 + index * 0.065, freq, duration: 0.17, gain: 0.055, type: 'triangle' });
      });
    },

    start() {
      if (!canPlay()) return;
      [523.25, 659.25, 783.99].forEach((freq, index) => {
        tone({ delay: index * 0.1, freq, duration: 0.24, gain: 0.075, type: 'sine' });
      });
    },

    tick() {
      if (!canPlay()) return;
      tone({ freq: 880, endFreq: 660, duration: 0.055, gain: 0.04, type: 'square' });
    },

    finish(score, total) {
      if (!canPlay()) return;
      const safeTotal = total > 0 ? total : 6;
      const ratio = Math.max(0, Math.min(1, score / safeTotal));
      if (ratio >= 0.67) {
        const notes = ratio === 1
          ? [523.25, 659.25, 783.99, 1046.5, 1318.51]
          : [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((freq, index) => {
          tone({ delay: index * 0.11, freq, duration: 0.34, gain: 0.075, type: 'triangle' });
          if (ratio === 1) tone({ delay: index * 0.11 + 0.02, freq: freq * 2, duration: 0.2, gain: 0.025, type: 'sine' });
        });
      } else {
        [659.25, 587.33, 523.25].forEach((freq, index) => {
          tone({ delay: index * 0.12, freq, duration: 0.26, gain: 0.065, type: 'sine' });
        });
      }
    },
  };

  root.SGSound = Object.freeze(Sound);
})(typeof window !== 'undefined' ? window : globalThis);
