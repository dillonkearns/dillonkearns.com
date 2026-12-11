// A soft synthesized piano voice, used only while there is no real recording to play.
// Created on the visitor's first click, never before.

export function createSynth() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();

  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);

  // A small dark room: reverb from decaying noise.
  const reverb = ctx.createConvolver();
  const seconds = 2.6;
  const impulse = ctx.createBuffer(2, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const samples = impulse.getChannelData(channel);
    for (let i = 0; i < samples.length; i++) {
      samples[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / samples.length, 3.2);
    }
  }
  reverb.buffer = impulse;
  const wet = ctx.createGain();
  wet.gain.value = 0.32;
  reverb.connect(wet).connect(master);

  const dry = ctx.createGain();
  dry.gain.value = 0.8;
  dry.connect(master);

  function playNote(midi, vel, when, sustain) {
    const freq = 440 * Math.pow(2, (midi - 69) / 12);
    const start = Math.max(when, ctx.currentTime);
    const ring = 1.2 + (108 - midi) * 0.045; // low strings ring longer
    const stop = start + Math.min(sustain, ring * 2.5) + 0.4;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.Q.value = 0.4;
    filter.frequency.setValueAtTime(Math.min(9000, freq * (3 + vel * 7)), start);
    filter.frequency.exponentialRampToValueAtTime(Math.min(4000, freq * 2), start + ring * 0.6);

    const amp = ctx.createGain();
    const peak = 0.16 * vel * vel + 0.03;
    amp.gain.setValueAtTime(0, start);
    amp.gain.linearRampToValueAtTime(peak, start + 0.006);
    amp.gain.exponentialRampToValueAtTime(peak * 0.35, start + ring * 0.25);
    amp.gain.exponentialRampToValueAtTime(0.0008, start + ring * 2.5);
    amp.gain.cancelScheduledValues(start + sustain);
    amp.gain.setTargetAtTime(0, start + sustain, 0.09); // damper comes down

    // Three partials, the upper ones slightly sharp like real strings.
    [[1, 1, "triangle"], [2.003, 0.38, "sine"], [3.012, 0.14, "sine"]].forEach(([ratio, level, type]) => {
      const osc = ctx.createOscillator();
      const partial = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq * ratio;
      partial.gain.value = level;
      osc.connect(partial).connect(filter);
      osc.start(start);
      osc.stop(stop);
    });

    filter.connect(amp);
    amp.connect(dry);
    amp.connect(reverb);
  }

  function setOn(on) {
    if (on) ctx.resume();
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(on ? 0.9 : 0, ctx.currentTime, on ? 0.05 : 0.12);
  }

  return { ctx, playNote, setOn };
}
