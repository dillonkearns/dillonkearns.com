const zone = "America/Los_Angeles";
const localDate = new Intl.DateTimeFormat("en-US", { timeZone: zone });
const day = new Intl.DateTimeFormat("en-US", { timeZone: zone, weekday: "short", month: "short", day: "numeric" });
const year = new Intl.DateTimeFormat("en-US", { timeZone: zone, year: "numeric" });
const time = new Intl.DateTimeFormat("en-US", { timeZone: zone, hour: "numeric", minute: "2-digit" });

export function upcomingShows(shows, now) {
  return shows
    .filter(({ start, end }) => start > now || (!end && localDate.format(start) === localDate.format(now)))
    .sort((a, b) => a.start - b.start);
}

function calendarTime(ms) {
  return new Date(ms).toISOString().replace(/[-:]/g, "").replace(".000", "");
}

export function calendarLink(show) {
  const fields = new URLSearchParams({
    action: "TEMPLATE",
    text: show.title,
    dates: `${calendarTime(show.start)}/${calendarTime(show.end)}`,
    location: show.address,
    ctz: zone,
  });
  return `https://calendar.google.com/calendar/render?${fields}`;
}

function element(tag, text) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  return node;
}

function listing(show, now) {
  const row = element("li");
  const date = element("time", day.format(show.start));
  date.dateTime = new Date(show.start).toISOString();
  if (year.format(now) !== year.format(show.start)) date.append(`, ${year.format(show.start)}`);
  const details = element("div");
  details.append(element("h3", show.title));
  if (show.venue) {
    const venue = element("a", show.venue);
    venue.href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(show.address)}`;
    details.append(venue);
  }
  const when = element("div", show.end ? time.formatRange(show.start, show.end) : "Time TBD");
  if (show.end && show.start > now) {
    const calendar = element("a", "Add to calendar");
    calendar.href = calendarLink(show);
    when.append(calendar);
  }
  row.append(date, details, when);
  return row;
}

export function setupShows(shows, archive) {
  // Local layout proof from content/newsletters/2025-10-03-october-2025-shows.md.
  if (import.meta.env.DEV && archive) {
    shows = [
      ["Soir Noir", "Linden Square, Carpinteria", "06", "17:30", "20:00"],
      ["Lunch Break Big Band", "SOhO Restaurant & Music Club", "13", "19:00", "21:00"],
      ["Soir Noir", "Villa Wine Bar", "23", "18:00", "20:00"],
    ].map(([title, venue, date, from, to]) => ({
      title, venue, address: venue,
      start: Date.parse(`2025-10-${date}T${from}:00-07:00`),
      end: Date.parse(`2025-10-${date}T${to}:00-07:00`),
    }));
  }
  if (!shows.length) return;
  const section = element("section");
  section.id = "upcoming-shows";
  const list = element("ul");
  section.append(element("h2", archive ? "Past shows" : "Upcoming shows"), list);
  const link = element("a", "Shows");
  link.href = "#upcoming-shows";
  const nav = document.querySelector(".hero__links");
  function update() {
    const now = Date.now();
    const current = archive ? shows : upcomingShows(shows, now);
    if (!current.length) {
      link.remove();
      section.remove();
      return;
    }
    // The feed is a fixed snapshot. Only rebuild when an event drops off,
    // so a time-TBD check won't steal keyboard focus from a link.
    if (list.childElementCount !== current.length) {
      list.replaceChildren(...current.map((show) => listing(show, now)));
    }
    if (!section.isConnected) {
      document.getElementById("contact").before(section);
      nav.lastElementChild.before(link);
    }
    if (!archive) {
      const delays = current.map(({ start }) => start > now ? start - now : 60000);
      setTimeout(update, Math.min(86400000, ...delays));
    }
  }
  update();
}
