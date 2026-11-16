import "@fontsource-variable/sofia-sans-extra-condensed/wght.css";
import "@fontsource-variable/sofia-sans/wght.css";
import "./style.css";
import { createScene } from "./scene.js";
import { createSynth } from "./audio.js";
import { demoPerformance } from "./performance.js";

const performance_ = demoPerformance();
const canvas = document.getElementById("scene");
const listen = document.getElementById("listen");
const listenLabel = listen.querySelector("[data-label]");
const finale = document.getElementById("room");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

let stage;
try {
  stage = createScene(canvas);
} catch (error) {
  // No WebGL: the page still works, with the photo standing in for the scene.
  document.documentElement.classList.add("no-webgl");
  console.warn("3D scene unavailable:", error);
}

let synth = null;
let soundOn = false;
let playing = !reducedMotion.matches;
let position = 0; // seconds into the performance
let visualIndex = 0; // next note the keys will play
let audioIndex = 0; // next note to hand to the synth
let last = performance.now();

if (stage && !playing) stage.holdStill([38, 53, 57, 60, 64, 76]); // a held chord instead of motion

listen.addEventListener("click", () => {
  soundOn = !soundOn;
  if (soundOn && !synth) synth = createSynth();
  synth.setOn(soundOn);
  if (soundOn) {
    if (!playing && stage) stage.releaseAll();
    playing = true; // asking to listen is asking for the performance, even with reduced motion set
    audioIndex = visualIndex;
  }
  listen.setAttribute("aria-pressed", String(soundOn));
  listenLabel.textContent = soundOn ? "Mute" : "Listen";
});

function tick(nowMs) {
  const dt = Math.min(0.1, (nowMs - last) / 1000);
  last = nowMs;
  const now = nowMs / 1000;

  if (playing) {
    position += dt;
    if (position >= performance_.duration) {
      position -= performance_.duration;
      visualIndex = 0;
      audioIndex = 0;
    }
    const notes = performance_.notes;
    while (visualIndex < notes.length && notes[visualIndex].t <= position) {
      const note = notes[visualIndex++];
      stage.noteOn(note.midi, note.vel, note.dur, note.sustain, now);
    }
    if (soundOn && synth) {
      // Hand notes to the audio clock slightly ahead of time so the sound never waits on a frame.
      while (audioIndex < notes.length && notes[audioIndex].t <= position + 0.12) {
        const note = notes[audioIndex++];
        synth.playNote(note.midi, note.vel, synth.ctx.currentTime + Math.max(0, note.t - position), note.sustain);
      }
    }
  }

  // The last stretch of the page, past the footer, pulls the camera back to show the whole room.
  const roomStart = finale.offsetTop - window.innerHeight * 0.55;
  const roomEnd = document.documentElement.scrollHeight - window.innerHeight;
  stage.setScroll(window.scrollY / (window.innerHeight * 0.85), (window.scrollY - roomStart) / Math.max(1, roomEnd - roomStart));
  stage.frame(now, dt, !reducedMotion.matches);
  requestAnimationFrame(tick);
}

if (stage) {
  window.addEventListener("resize", stage.resize);
  window.addEventListener("pointermove", (event) => {
    if (event.pointerType === "mouse") {
      stage.setPointer((event.clientX / window.innerWidth) * 2 - 1, (event.clientY / window.innerHeight) * 2 - 1);
    }
  });
  requestAnimationFrame(tick);
  if (import.meta.env.DEV) window.__noir = stage;
}
