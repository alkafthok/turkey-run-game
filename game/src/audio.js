// Every sound in Gobble Dash is synthesized with WebAudio — no audio files.
// A gobble is a burst of low square blips, a jump is a rising sine, a pickup a
// two-note ding. The music is a small step sequencer: a triangle-wave melody
// over a soft bass, in an autumnal major key, looped while the turkey runs.

const MELODY = [
  // [midi note, beats] — a jaunty harvest tune, 8 bars, loops.
  [72, 1], [76, 1], [79, 1], [76, 1], [81, 2], [79, 1], [76, 1],
  [74, 1], [76, 1], [77, 1], [76, 1], [74, 2], [72, 1], [71, 1],
  [72, 1], [76, 1], [79, 1], [81, 1], [83, 2], [81, 1], [79, 1],
  [76, 1], [79, 1], [77, 1], [76, 1], [74, 2], [72, 2],
  [72, 1], [76, 1], [79, 1], [76, 1], [81, 2], [79, 1], [76, 1],
  [77, 1], [79, 1], [81, 1], [79, 1], [77, 2], [76, 1], [74, 1],
  [72, 2], [67, 1], [71, 1], [72, 4],
];
const BASS = [48, 48, 55, 48, 53, 55, 48, 43];
const BEAT_SECONDS = 0.21;

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function createAudio() {
  let context = null;
  let muted = false;
  let musicTimer = null;
  let melodyIndex = 0;
  let bassIndex = 0;
  let nextNoteTime = 0;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(freq, duration, type, volume, when = 0, slideTo = null) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const start = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  }

  function noise(duration, volume, when = 0) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const start = ctx.currentTime + when;
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(gain).connect(ctx.destination);
    source.start(start);
  }

  function gobbleBlip(when, freq) {
    tone(freq, 0.09, 'square', 0.12, when);
    tone(freq * 0.8, 0.09, 'square', 0.1, when + 0.1);
  }

  const sfx = {
    unlock() {
      const ctx = ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    jump() { tone(280, 0.16, 'sine', 0.16, 0, 620); },
    doubleJump() { tone(420, 0.14, 'sine', 0.14, 0, 840); },
    slide() { noise(0.12, 0.08); },
    corn() { tone(880, 0.09, 'triangle', 0.16); tone(1318, 0.12, 'triangle', 0.14, 0.07); },
    feather() { tone(1046, 0.1, 'sine', 0.16); tone(1568, 0.16, 'sine', 0.14, 0.09); },
    pie() { tone(659, 0.1, 'triangle', 0.16); tone(784, 0.1, 'triangle', 0.16, 0.09); tone(1046, 0.18, 'triangle', 0.16, 0.18); },
    hit() { noise(0.22, 0.3); tone(140, 0.25, 'sawtooth', 0.2, 0, 60); },
    gobble() { gobbleBlip(0, 320); gobbleBlip(0.22, 290); gobbleBlip(0.44, 340); },
    farmerYell() { tone(180, 0.3, 'sawtooth', 0.18, 0, 320); tone(240, 0.2, 'sawtooth', 0.12, 0.12, 140); },
    hide() { tone(520, 0.12, 'sine', 0.1, 0, 760); },
    stage() { tone(523, 0.12, 'triangle', 0.16); tone(659, 0.12, 'triangle', 0.16, 0.1); tone(784, 0.2, 'triangle', 0.16, 0.2); },
    caught() {
      tone(392, 0.25, 'sawtooth', 0.2); tone(311, 0.25, 'sawtooth', 0.2, 0.22);
      tone(233, 0.5, 'sawtooth', 0.2, 0.44); noise(0.3, 0.2, 0.44);
    },
    escaped() {
      [523, 659, 784, 1046, 784, 1046, 1318].forEach((freq, i) => tone(freq, 0.22, 'triangle', 0.18, i * 0.13));
      gobbleBlip(0.9, 340);
    },
  };

  function scheduleMusic() {
    const ctx = ensure();
    if (!ctx || muted) return;
    const ahead = ctx.currentTime + 0.3;
    while (nextNoteTime < ahead) {
      const [midi, beats] = MELODY[melodyIndex];
      const bass = BASS[bassIndex];
      const dur = beats * BEAT_SECONDS;
      const at = nextNoteTime - ctx.currentTime;
      if (at >= 0) {
        tone(midiToFreq(midi), dur * 0.92, 'triangle', 0.05, at);
        if (melodyIndex % 2 === 0) tone(midiToFreq(bass), dur * 0.9, 'sine', 0.07, at);
      }
      nextNoteTime += dur;
      melodyIndex = (melodyIndex + 1) % MELODY.length;
      if (melodyIndex === 0) bassIndex = (bassIndex + 1) % BASS.length;
    }
  }

  return {
    sfx,
    startMusic() {
      const ctx = ensure();
      if (!ctx) return;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      if (musicTimer) return;
      nextNoteTime = ctx.currentTime + 0.1;
      musicTimer = window.setInterval(scheduleMusic, 120);
    },
    stopMusic() {
      if (musicTimer) {
        window.clearInterval(musicTimer);
        musicTimer = null;
      }
    },
    toggleMute() {
      muted = !muted;
      if (muted) this.stopMusic();
      return muted;
    },
    isMuted() { return muted; },
  };
}
