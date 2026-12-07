import "@fontsource-variable/sofia-sans-extra-condensed/wght.css";
import "@fontsource-variable/sofia-sans/wght.css";
import "./style.css";
import { createScene } from "./scene.js";
import { createSynth } from "./audio.js";
import { demoPerformance } from "./performance.js";
import { DEFAULT_STYLE, getStudy, loadStyle } from "./style.js";

const performance_ = demoPerformance();
const canvas = document.getElementById("scene");
const listen = document.getElementById("listen");
const listenLabel = listen.querySelector("[data-label]");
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

// Named studies open as clean previews. Add &panel to adjust a study for this visit.
let savedStyle = null;
try {
  savedStyle = localStorage.getItem("noir-style");
} catch {}
const params = new URLSearchParams(location.search);
const study = getStudy(params.get("study"));
const style = study ? { ...study } : loadStyle(savedStyle);
const grain = document.querySelector(".grain");
let sinceGrain = 0; // seconds since the grain last changed
let sinceDrawn = 0; // seconds since the scene was last drawn

function applyStyle() {
  stage.applyStyle(style);
  const root = document.documentElement;
  root.style.setProperty("--grain", style.grain);
  root.style.setProperty("--grain-size", `${Math.round(220 * style.grainSize)}px`);
  root.style.setProperty("--vignette", style.vignette);
  root.toggleAttribute("data-action", style.action);
  // Glow and soft focus are done to the finished picture, not inside the 3D scene.
  const k = style.halation;
  document.getElementById("halation-strength")?.setAttribute(
    "values",
    `${1.9 * k} 0 0 0 ${-0.6 * k}  0 ${1.6 * k} 0 0 ${-0.6 * k}  0 0 ${1.5 * k} 0 ${-0.6 * k}  0 0 0 ${k} 0`
  );
  canvas.style.filter = [k > 0 ? "url(#halation)" : "", style.softFocus > 0 ? `blur(${style.softFocus}px)` : ""].join(" ").trim();
}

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

  const motion = !reducedMotion.matches;

  // Living grain: a new pattern a few times a second, by sliding the same texture somewhere else.
  sinceGrain += dt;
  if (motion && style.grainSpeed > 0 && sinceGrain > 1 / style.grainSpeed) {
    sinceGrain = 0;
    grain.style.backgroundPosition = `${Math.round(Math.random() * 400)}px ${Math.round(Math.random() * 400)}px`;
  }

  // At 24 or 12 frames a second the scene is only redrawn that often, which gives it a film or animation cadence.
  sinceDrawn += dt;
  const frameTime = style.frameRate === "smooth" || !motion ? 0 : 1 / Number(style.frameRate);
  if (sinceDrawn >= frameTime) {
    stage.setScroll(window.scrollY / (window.innerHeight * 0.85));
    stage.frame(now, Math.min(0.1, sinceDrawn), motion);
    sinceDrawn = 0;
  }
  requestAnimationFrame(tick);
}

if (stage) {
  window.addEventListener("resize", stage.resize);
  if (params.get("study") === "nocturne") {
    document.querySelector(".hero").addEventListener("click", (event) => {
      if (event.target.closest("a, button, h1, p") || !window.getSelection().isCollapsed) return;
      const offset = stage.focusAt(event.clientX, event.clientY);
      if (offset !== null) style.focusOffset = offset;
    });
  }
  window.addEventListener("pointermove", (event) => {
    if (event.pointerType === "mouse") {
      stage.setPointer((event.clientX / window.innerWidth) * 2 - 1, (event.clientY / window.innerHeight) * 2 - 1);
    }
  });
  requestAnimationFrame(tick);
  if (import.meta.env.DEV) window.__noir = stage;

  applyStyle();
  if ((import.meta.env.DEV && !study) || params.has("panel")) {
    import("./panel.js").then(({ openPanel }) =>
      openPanel(style, () => {
        applyStyle();
        if (study) return;
        try {
          // Only what differs from the default look is saved, so a later change to the defaults still shows up.
          const changed = Object.fromEntries(Object.entries(style).filter(([key, value]) => value !== DEFAULT_STYLE[key]));
          localStorage.setItem("noir-style", JSON.stringify(changed));
        } catch {}
      }, study ?? DEFAULT_STYLE)
    );
  }
}
