import "@fontsource-variable/sofia-sans-extra-condensed/wght.css";
import "@fontsource-variable/sofia-sans/wght.css";
import "./style.css";
import "./liner.css";
import { createScene } from "./scene.js";
import { createSynth } from "./audio.js";
import { demoPerformance } from "./performance.js";
import { setupSleeve } from "./sleeve.js";
import { setupLiner } from "./liner.js";
import shows from "virtual:shows";
import { setupShows } from "./shows.js";
import { CITY_FOCUS, CITY_START, DEFAULT_STYLE, getStudy, loadStyle } from "./style.js";

const performance_ = demoPerformance();
const hero = document.querySelector(".hero");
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

function setSound(on) {
  soundOn = on;
  if (soundOn && !synth) synth = createSynth();
  synth.setOn(soundOn);
  if (soundOn) {
    if (!playing && stage) stage.releaseAll();
    playing = true; // asking to listen is asking for the performance, even with reduced motion set
    audioIndex = visualIndex;
  }
  listen.setAttribute("aria-pressed", String(soundOn));
  listenLabel.textContent = soundOn ? "Mute" : "Listen";
}

listen.addEventListener("click", () => setSound(!soundOn));

// Open on the selected sleeve. ?study=studio keeps the saved lighting workspace
// available, while &panel on a named study only adjusts the current visit.
let savedStyle = null;
try {
  savedStyle = localStorage.getItem("noir-style");
} catch {}
const params = new URLSearchParams(location.search);
const studyName = params.get("study") || "paper";
const liner = studyName === "liner" || studyName === "paper";
const study = getStudy(studyName);
const style = study ? { ...study } : loadStyle(savedStyle);
const focusButton = document.getElementById("focus");
const grain = document.querySelector(".grain");
if (style.heroOnly) {
  document.documentElement.setAttribute("data-calling-card", "");
  hero.prepend(canvas, document.querySelector(".vignette"), grain);
  const updateScreenHeight = () => hero.style.setProperty("--screen-height", `${screen.height}px`);
  updateScreenHeight();
  window.addEventListener("resize", updateScreenHeight);
}
if (liner) {
  setupLiner(studyName, () => {
    if (soundOn) setSound(false);
  });
  setupShows(shows, import.meta.env.DEV && params.get("shows") === "archive");
}
let sinceGrain = 0; // seconds since the grain last changed
let sinceDrawn = 0; // seconds since the scene was last drawn

function syncFocusButton() {
  focusButton.hidden = !style.city || style.action || !style.aperture || !style.reflection;
  document.documentElement.toggleAttribute("data-city", !focusButton.hidden);
  focusButton.querySelector("[data-label]").textContent = style.focusOffset > CITY_START ? "Back to keys" : "Pull focus";
}

function pullFocus(offset) {
  style.focusOffset = offset;
  stage.setFocus(offset);
  syncFocusButton();
}

function applyStyle() {
  stage.applyStyle(style);
  syncFocusButton();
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
    if (!style.heroOnly) stage.setScroll(window.scrollY / (window.innerHeight * 0.85));
    stage.frame(now, Math.min(0.1, sinceDrawn), motion);
    sinceDrawn = 0;
  }
  frameId = requestAnimationFrame(tick);
}

let frameId;
if (stage) {
  if (style.heroOnly) {
    // The browser bars can change the card's height independently of the window.
    new ResizeObserver(stage.resize).observe(canvas);
  } else {
    window.addEventListener("resize", stage.resize);
  }
  if (studyName === "nocturne" || style.city || style.heroOnly) {
    focusButton.addEventListener("click", () => pullFocus(style.focusOffset > CITY_START ? 0 : CITY_FOCUS));
    hero.addEventListener("click", (event) => {
      if (event.target.closest("a, button, h1, p, .proofs") || !window.getSelection().isCollapsed) return;
      const rect = canvas.getBoundingClientRect();
      const offset = stage.focusAt(event.clientX - rect.left, event.clientY - rect.top);
      if (offset !== null) pullFocus(offset);
    });
  }
  const pointerArea = style.heroOnly ? hero : window;
  pointerArea.addEventListener("pointermove", (event) => {
    if (event.pointerType === "mouse") {
      const rect = canvas.getBoundingClientRect();
      stage.setPointer(((event.clientX - rect.left) / rect.width) * 2 - 1, ((event.clientY - rect.top) / rect.height) * 2 - 1);
    }
  });
  if (style.heroOnly) {
    // Leave the performance clip its own soundtrack. Returning to the piano is silent.
    new IntersectionObserver((entries) => {
      cancelAnimationFrame(frameId);
      if (entries.at(-1).intersectionRatio >= 0.001) {
        last = performance.now();
        frameId = requestAnimationFrame(tick);
      } else if (soundOn) {
        setSound(false);
      }
    }, { threshold: 0.001 }).observe(hero);
  } else {
    frameId = requestAnimationFrame(tick);
  }
  if (import.meta.env.DEV) window.__noir = stage;

  applyStyle();
  if (studyName === "sleeve" || liner) setupSleeve(hero, stage, params);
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
