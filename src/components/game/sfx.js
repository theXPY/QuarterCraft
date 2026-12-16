let ctx = null;
let enabled = true;

export function setSfxEnabled(value) {
  enabled = value !== false;
}

function getContext() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function noiseBurst({ duration = 0.09, freq = 900, gain = 0.16, type = "lowpass" }) {
  if (!enabled) return;
  const audio = getContext();
  if (!audio) return;
  const frames = Math.floor(audio.sampleRate * duration);
  const buffer = audio.createBuffer(1, frames, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i++) {
    const fade = 1 - i / frames;
    data[i] = (Math.random() * 2 - 1) * fade * fade;
  }
  const source = audio.createBufferSource();
  source.buffer = buffer;

  const filter = audio.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = freq;
  filter.Q.value = 0.8;

  const amp = audio.createGain();
  amp.gain.value = gain;

  source.connect(filter);
  filter.connect(amp);
  amp.connect(audio.destination);
  source.start();
}

export function playBreak() {
  noiseBurst({ duration: 0.11, freq: 780, gain: 0.13 });
}

export function playPlace() {
  noiseBurst({ duration: 0.07, freq: 1250, gain: 0.1, type: "bandpass" });
}

export function playHit() {
  noiseBurst({ duration: 0.13, freq: 420, gain: 0.2, type: "bandpass" });
}