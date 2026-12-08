// Match the Events view and field names in src/Event.elm. Duration is in
// seconds. A missing duration means the date is set but the time is TBD.
export async function readShows(token, request = fetch) {
  if (!token) return [];
  const url = new URL("https://api.airtable.com/v0/appNxan3bXZ81sXQn/Events");
  url.searchParams.set("view", "Upcoming Shows");
  for (const field of ["Event Title", "Start Date/Time", "Duration", "Venue Name", "Google Maps Location"]) {
    url.searchParams.append("fields[]", field);
  }
  const shows = [];
  do {
    const response = await request(url, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error(`Airtable Upcoming Shows returned HTTP ${response.status}`);
    const { records, offset } = await response.json();
    for (const { fields } of records) {
      const title = fields["Event Title"];
      const start = Date.parse(fields["Start Date/Time"]);
      if (!title || !Number.isFinite(start)) continue;
      const venue = fields["Venue Name"]?.[0] || "";
      shows.push({
        title, start, venue,
        end: fields.Duration > 0 ? start + fields.Duration * 1000 : null,
        address: fields["Google Maps Location"]?.[0] || venue,
      });
    }
    if (!offset) break;
    url.searchParams.set("offset", offset);
  } while (true);
  return shows;
}
