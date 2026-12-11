# Task: turn a real recording of Dillon into the player-piano session

You are picking up one piece of an experiment. Read this whole file first; it is all the context you get.

## Fill in before handing off (Dillon)

- **Source recording:** `<path to audio/video file, or a .mid if captured from a keyboard>`
- **What's in it:** `<solo piano | piano with band>`
- **Which part to use:** `<timestamps, or "you pick the best 45-90 seconds">`
- **Tune name, if it should be shown:** `<name or "don't show">`

If any of these are still placeholders when you start, ask Dillon for them before doing anything else. Do not pick a recording off the internet yourself.

## What this is

Dillon Kearns is a jazz pianist. `experiments/noir` in this repo (`~/src/dillonkearns.com`, branch `experiment/noir-3d`) is a three.js experiment for a new home page: a noir-lit piano keyboard whose keys move by themselves, like a modern player piano. Right now the keys play a computer-written placeholder. The goal of this task is that they play **Dillon's own performance**, in sync with the real audio of that performance.

The visitors are other musicians and people who book him. They will judge his playing from this, so a transcription that makes him sound or look sloppy is worse than the placeholder. Accuracy and honest reporting matter more than finishing.

## What done looks like

1. `experiments/noir/public/performances/` holds a `.mid` and a matching compressed audio file (trimmed to the chosen excerpt, short fades at both ends, a few hundred kB to ~2 MB).
2. The page loads that performance instead of the placeholder. Before anyone presses **Listen** the keys play silently on a loop, as they do now. Pressing **Listen** plays the real audio and the keys stay locked to it. Pressing it again mutes.
3. The small note under the Listen button in `index.html` (currently "Placeholder sketch, computer-generated. My own performances are going in next.") is replaced with something true and short. Do not write claims you can't verify (no "unedited", "live at X" unless Dillon said so).
4. Tests pass (`npm run noir:test`) and `npx vite build experiments/noir` succeeds.
5. You report to Dillon how good the transcription is, with evidence, and what you could not check. You cannot hear; say so, and give him a quick way to judge by ear.

Do not push or open a PR. Commit only if Dillon asks.

## How the code works today

Run it with `npm run noir` (Vite, root is `experiments/noir`, so static files go in `experiments/noir/public/`). Tests: `npm run noir:test` (`node --test`).

- `src/midi.js`: `parseMidi(arrayBuffer)` returns `{ notes, duration }`. It already handles tempo maps, running status, multiple tracks and the sustain pedal (CC64), and has tests. It is not yet used with a real file.
- A note is `{ t, midi, dur, vel, sustain }`: start time in seconds, MIDI note number, length in seconds, velocity 0 to 1, and whether the pedal holds it. Check `midi.js` and `performance.js` for the exact meaning of each field before relying on this line.
- `src/performance.js`: `demoPerformance()` builds the placeholder and returns `{ title, synthetic, notes, duration }`. The comment at the top sketches how a real take is meant to drop in (`audioUrl` next to the parsed notes).
- `src/main.js`: the loop. It keeps its own clock (`position`), fires `stage.noteOn(...)` for the keys, and when Listen is on it schedules notes on a small Web Audio synth (`src/audio.js`). With `prefers-reduced-motion` the keys hold a still chord until Listen is pressed.
- `src/scene.js`: the 3D scene. `noteOn(midi, vel, dur, sustain, now)` moves a key. Check which MIDI range it accepts and what it does with notes outside it.

What has to change in the loop: with real audio, the audio is the clock. While Listen is on, take `position` from the audio element's `currentTime` rather than adding frame time, so the keys cannot drift. When Listen is turned on, start the audio from the current `position` so the keys don't jump. Handle the loop point cleanly. The synth is only for performances without audio; don't play both. Audio must never start without a click.

## Getting the MIDI

**If the source is already a `.mid`** (captured from a digital piano along with audio): use it as is. Line the audio up with it (find the offset between the first note and the first audio onset), trim both to the excerpt, done. This is the best case.

**If the source is audio**, you have to transcribe it. This has not been tried on Dillon's recordings yet, so treat the following as leads to check, not facts:

- Dedicated piano transcription models (for example ByteDance's `piano_transcription_inference`, or Transkun) are trained on solo piano and also estimate the pedal. Start here for solo piano.
- Spotify's Basic Pitch is easy to install and general purpose, usually rougher on dense piano.
- With a band in the recording, results get much worse: bass and horns turn into phantom piano notes. Separating a piano stem first (Demucs has a 6-stem model with a piano stem) may help or may smear things. If it's a band recording, try it, compare, and be frank about the result. Recommending that Dillon record a solo take with MIDI instead is a valid outcome.

Look up current install instructions and versions rather than trusting memory. Put the Python environment, model weights, downloads and intermediate files in `.scratch/` at the repo root (it is git-ignored). Only the final `.mid` and audio file go in `public/performances/`.

Run two candidates if you can and keep the better one. Then clean up only what is clearly wrong: notes outside the piano's range, a few-millisecond blips, duplicate overlapping notes on one key. Do not quantize, and do not "fix" his timing or his notes. Swing and rubato are the point.

## Checking the result

- Sync: detect onsets in the audio and compare them with the note start times. Report the typical offset and the worst stretches. Aim for the keys landing within about 30 ms of the sound.
- Plausibility: note count per second, range used, share of very short notes, whether both hands show up. Look at a piano-roll picture of the excerpt.
- In the browser: load the page, check the keys move through the excerpt at desktop and phone sizes, check the console is clean, check Listen/Mute and the loop point, check reduced motion still starts still.
- For Dillon's ears: render the MIDI to audio with any simple piano sound and give him a file with the original in one ear and the transcription in the other, or the two mixed. He will hear wrong notes in seconds.

## House rules

- Red-first testing: write or update a test that fails for the missing behaviour, run it and see it fail, then write the code, then see it pass. Good candidates here: loading a performance from a real `.mid` fixture, and the "audio is the clock" position logic pulled into a small pure function. Prefer realistic tests over mocks.
- Commit messages in plain language: `Do X so Y works`.
- Scratch files go in `.scratch/`.
- The production site (elm-pages, `app/`, `style.css`) is not part of this. Don't touch it.
- Design decisions already made, keep them: no glowing keys, no light bars or particles rising from keys, nothing that looks like a piano-tutorial video. The keys moving is the whole effect.
- Don't send Dillon's name, email or files to outside services beyond downloading the tools you need.
