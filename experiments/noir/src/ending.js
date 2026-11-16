// How the page ends: "room" pulls the camera back to the grand piano in the bar,
// "keys" keeps the keyboard along the bottom of the window all the way down.

export const ENDINGS = ["room", "keys"];

// A link (?ending=keys) wins, then the visitor's saved choice, then the room.
export function chooseEnding(search, saved) {
  const fromLink = new URLSearchParams(search).get("ending");
  if (ENDINGS.includes(fromLink)) return fromLink;
  if (ENDINGS.includes(saved)) return saved;
  return "room";
}

// 0 while the page is still in view, 1 when the camera has pulled all the way back.
export function roomProgress({ ending, scrollY, viewport, roomTop, pageHeight }) {
  if (ending !== "room") return 0;
  const start = roomTop - viewport * 0.55;
  const end = pageHeight - viewport;
  return Math.min(1, Math.max(0, (scrollY - start) / Math.max(1, end - start)));
}
