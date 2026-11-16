// Reads a Standard MIDI File (what a digital piano or DAW exports) into a flat list of notes in seconds.
// Each note: { t, midi, dur, vel, sustain }
//   t       when the key goes down
//   dur     how long the finger holds the key (drives the key animation)
//   sustain how long the note rings, including the sustain pedal (drives the light and any synth sound)
//   vel     0..1

export function parseMidi(arrayBuffer) {
  const data = new DataView(arrayBuffer);
  let pos = 0;

  const text = (n) => {
    let s = "";
    for (let i = 0; i < n; i++) s += String.fromCharCode(data.getUint8(pos++));
    return s;
  };
  const varLen = () => {
    let value = 0;
    let byte;
    do {
      byte = data.getUint8(pos++);
      value = (value << 7) | (byte & 0x7f);
    } while (byte & 0x80);
    return value;
  };

  if (data.byteLength < 14 || text(4) !== "MThd") throw new Error("Not a MIDI file");
  const headerLength = data.getUint32(pos);
  pos += 4;
  const trackCount = data.getUint16(pos + 2);
  const division = data.getUint16(pos + 4);
  pos += headerLength;
  if (division & 0x8000) throw new Error("MIDI files with SMPTE timing are not supported");

  const events = []; // { tick, order, type, channel, a, b } or { tick, order, type: "tempo", usPerBeat }
  let order = 0;

  for (let track = 0; track < trackCount && pos < data.byteLength; track++) {
    if (text(4) !== "MTrk") throw new Error("Broken MIDI file: missing track");
    const end = pos + 4 + data.getUint32(pos);
    pos += 4;
    let tick = 0;
    let status = 0;

    while (pos < end) {
      tick += varLen();
      let byte = data.getUint8(pos);
      if (byte & 0x80) {
        status = byte;
        pos++;
      } // otherwise running status: reuse the previous status byte

      if (status === 0xff) {
        const metaType = data.getUint8(pos++);
        const length = varLen();
        if (metaType === 0x51 && length === 3) {
          const usPerBeat = (data.getUint8(pos) << 16) | (data.getUint8(pos + 1) << 8) | data.getUint8(pos + 2);
          events.push({ tick, order: order++, type: "tempo", usPerBeat });
        }
        pos += length;
      } else if (status === 0xf0 || status === 0xf7) {
        pos += varLen();
      } else {
        const kind = status & 0xf0;
        const channel = status & 0x0f;
        const a = data.getUint8(pos++);
        const b = kind === 0xc0 || kind === 0xd0 ? 0 : data.getUint8(pos++);
        if (kind === 0x90 && b > 0) events.push({ tick, order: order++, type: "on", channel, a, b });
        else if (kind === 0x80 || kind === 0x90) events.push({ tick, order: order++, type: "off", channel, a });
        else if (kind === 0xb0 && a === 64) events.push({ tick, order: order++, type: "pedal", channel, down: b >= 64 });
      }
    }
    pos = end;
  }

  events.sort((x, y) => x.tick - y.tick || x.order - y.order);

  // Walk the merged events once, turning ticks into seconds as the tempo changes.
  let usPerBeat = 500000;
  let lastTick = 0;
  let seconds = 0;
  const notes = [];
  const held = new Map(); // "channel:midi" -> note with the finger still down
  const pedalDown = new Map(); // channel -> bool
  const ringing = new Map(); // channel -> notes released by the finger but held by the pedal

  for (const event of events) {
    seconds += ((event.tick - lastTick) / division) * (usPerBeat / 1e6);
    lastTick = event.tick;

    if (event.type === "tempo") {
      usPerBeat = event.usPerBeat;
    } else if (event.type === "on") {
      const key = event.channel + ":" + event.a;
      release(held.get(key), event.channel, seconds, true);
      const note = { t: seconds, midi: event.a, dur: 0, vel: event.b / 127, sustain: 0 };
      held.set(key, note);
      notes.push(note);
    } else if (event.type === "off") {
      const key = event.channel + ":" + event.a;
      release(held.get(key), event.channel, seconds, false);
      held.delete(key);
    } else if (event.type === "pedal") {
      pedalDown.set(event.channel, event.down);
      if (!event.down) {
        for (const note of ringing.get(event.channel) || []) note.sustain = seconds - note.t;
        ringing.delete(event.channel);
      }
    }
  }

  function release(note, channel, at, restruck) {
    if (!note) return;
    note.dur = at - note.t;
    note.sustain = note.dur;
    if (pedalDown.get(channel) && !restruck) {
      if (!ringing.has(channel)) ringing.set(channel, []);
      ringing.get(channel).push(note);
    }
  }

  // Anything still down or ringing when the file ends stops there.
  for (const note of held.values()) note.dur = note.sustain = seconds - note.t;
  for (const list of ringing.values()) for (const note of list) note.sustain = seconds - note.t;

  notes.sort((x, y) => x.t - y.t || x.midi - y.midi);
  return { notes, duration: seconds };
}
