import test from "node:test";
import assert from "node:assert/strict";
import { readShows } from "../server/airtable.js";
import { upcomingShows, calendarLink } from "./shows.js";

const now = Date.parse("2026-12-08T02:00:00Z"); // Dec 7, 6pm in Santa Barbara

test("missing credentials skip Airtable and leave no shows", async () => {
  assert.deepEqual(await readShows(undefined, () => assert.fail("unexpected request")), []);
  assert.deepEqual(upcomingShows([], now), []);
});

test("the server reads the Upcoming Shows view and keeps only public listing details", async () => {
  const shows = await readShows("private", async (url, options) => {
    assert.equal(url.searchParams.get("view"), "Upcoming Shows");
    assert.equal(options.headers.Authorization, "Bearer private");
    return Response.json({ records: [{ fields: {
      "Event Title": "Trio", "Start Date/Time": "2026-12-08T02:00:00Z", Duration: 5400,
      "Venue Name": ["Venue"], "Google Maps Location": ["Venue, CA"], Musicians: ["internal"],
    } }, { fields: { "Event Title": "Undated" } }] });
  });
  assert.deepEqual(shows, [{ title: "Trio", start: now, end: now + 5400000, venue: "Venue", address: "Venue, CA" }]);
  const params = new URL(calendarLink(shows[0])).searchParams;
  assert.equal(params.get("dates"), "20261208T020000Z/20261208T033000Z");
  assert.equal(params.get("ctz"), "America/Los_Angeles");
});

test("shows are chronological and disappear once their start has passed", () => {
  const first = { start: now + 1000, end: now + 2000 };
  const last = { start: now + 3000, end: now + 4000 };
  assert.deepEqual(upcomingShows([last, first], now), [first, last]);
  assert.deepEqual(upcomingShows([last, first], first.start), [last]);
  assert.deepEqual(upcomingShows([last, first], last.start), []);
});

test("a show with time TBD stays through its Pacific calendar day", () => {
  const tbd = { start: Date.parse("2026-12-07T08:00:00Z"), end: null };
  assert.deepEqual(upcomingShows([tbd], now), [tbd]);
  assert.deepEqual(upcomingShows([tbd], Date.parse("2026-12-08T08:00:00Z")), []);
});
