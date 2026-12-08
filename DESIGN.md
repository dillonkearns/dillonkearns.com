---
name: Dillon Kearns, noir player piano
description: A Silver piano calling card, a performance on warm paper and a return to black for contact.
colors:
  sleeve-shadow: "#050505"
  sleeve-paper: "#fffdf6"
  ink: "#090909"
  paper: "#f4f1e8"
  dim: "#d0cdc6"
  warm: "#ffb057"
  line-on-ink: "rgb(255 253 246 / 30%)"
  line-on-paper: "rgb(9 9 9 / 32%)"
typography:
  display:
    fontFamily: "Sofia Sans Extra Condensed Variable, Arial Narrow, sans-serif"
    fontSize: "clamp(6.5rem, 19vw, 16rem)"
    fontWeight: 800
    lineHeight: 0.8
    letterSpacing: "-0.005em"
  headline:
    fontFamily: "Sofia Sans Extra Condensed Variable, Arial Narrow, sans-serif"
    fontSize: "min(66cqw, 51svh)"
    fontWeight: 800
    lineHeight: 0.74
    letterSpacing: "-0.028em"
  title:
    fontFamily: "Georgia, Times New Roman, serif"
    fontSize: "7.9cqw"
    fontWeight: 400
    lineHeight: 1.15
    letterSpacing: "-0.04em"
  subtitle:
    fontFamily: "Sofia Sans Extra Condensed Variable, Arial Narrow, sans-serif"
    fontSize: "clamp(1.35rem, 2.2vw, 1.9rem)"
    fontWeight: 500
    lineHeight: 1.1
    letterSpacing: "0.14em"
  label:
    fontFamily: "Sofia Sans Extra Condensed Variable, Arial Narrow, sans-serif"
    fontSize: "1.3rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.12em"
  body:
    fontFamily: "Sofia Sans Variable, system-ui, sans-serif"
    fontSize: "1.0625rem"
    lineHeight: 1.42
  small:
    fontFamily: "Sofia Sans Variable, system-ui, sans-serif"
    fontSize: "0.875rem"
    lineHeight: 1.45
spacing:
  gutter: "clamp(1.25rem, 4vw, 4rem)"
  section: "clamp(4rem, 7vw, 7.5rem)"
  column-gap: "clamp(3rem, 8vw, 8rem)"
  link-gap: "2.25rem"
components:
  listen-toggle:
    textColor: "{colors.sleeve-paper}"
    typography: "{typography.label}"
    padding: "0.5rem 0"
    height: "44px"
  listen-toggle-active:
    textColor: "{colors.warm}"
  label-link:
    textColor: "{colors.sleeve-paper}"
    typography: "{typography.label}"
    padding: "0.6rem 0"
  label-link-hover:
    textColor: "{colors.warm}"
  contact-email:
    textColor: "{colors.paper}"
    typography: "{typography.title}"
  clip-frame:
    backgroundColor: "{colors.ink}"
    width: "min(39%, 44svh, 25rem)"
---

# Dillon Kearns · Silver and Paper

**A visitor should remember the piano, hear Dillon play and know how to reach him.** Picture someone opening the link on a phone just after a gig. The first frame should work with the sound off and the keys still.

This guide covers the default [noir experiment](experiments/noir/). The [product brief](PRODUCT.md) describes the audience. The production elm-pages site has its own styling.

## What the studies taught us

**Leave some of the piano in the dark.** The repeated pattern of black and white keys is enough to recognize the instrument. Let the blinds cut across it. Keep a few edges sharp and let the rest fall out of focus. Aged ivory and the keys reflected in lacquer give the eye evidence of a real surface. The Silver duotone and grain pull those details together into a print. A pixelated reflection still looks like a rendering error. Get the reflection clean before softening it.

**Borrow the printing technique.** The jazz sleeves showed how much one photographic ink, deep shadow and decisive type can do. Cyan brought Miles Davis to mind before Dillon. Silver with white lettering leaves the impression of a piano photographed for his own record. Try a new composition in monochrome first.

**Let Santa Barbara come through in the light.** The words “Jazz pianist, Santa Barbara” already locate the player. A palm frond moving across the keys can register as a change in texture long before anyone recognizes the leaf. Rain bends the light and comes and goes. The painted waterfront made a striking image of its own, but it gave the visitor a second subject. If the first thing someone notices is the palm, turn it down.

**Give the piano an ending.** A pinned keyboard and a live performance compete for the same stretch of screen. Let the name, keys and grain scroll away together. The turn from black to warm paper gives Live a fresh start. The return to black brings the page to a close.

**Judge texture by what sits under it.** The diagonal halftone holds the lights and shadows of a stage photograph together. The same dots across a face drew attention away from the expression. Keep the portrait much softer. At normal phone size, look at the eyes first. If you see a grid, the effect is too strong.

## How to lay out the page

- **Opening.** Stack Dillon Kearns in white over the dark side of the frame. Keep the role, city, Listen control and section links legible while the light moves. A key dipping is enough to show a note. Leave out glowing keys, piano-roll graphics and literal club scenery.
- **Live.** Pair the oversized heading with the uncropped vertical performance still. The small outlined play mark and “Play clip” belong on the photograph. Give *Soir Noir* the prominent link and set Brandon Kinalele & Dillon Kearns underneath as a shared credit. On phones, keep each name together above the clip.
- **Upcoming shows.** Continue on the same warm sheet with dates, acts, venues and times separated by fine rules. Show the section and its navigation link only while there are upcoming dates. With no dates, go directly from Live to contact.
- **Get in touch.** Put the portrait opposite the email, reversing the placement of the Live photograph. Give bookers and musicians a short invitation each. “Get in touch” works for both and matches the opening link. Leave the newsletter out while it is quiet.

## Type, space and sound

Use **Sofia Sans Extra Condensed** in tight, heavy capitals for the name and section headings. Let LIVE get big enough to balance the photograph. Open the tracking on small labels. Use regular-width **Sofia Sans** for sentences and credits. Reserve *Georgia italic* for the band, act names and email.

Keep the opening between near-black `#050505` and white `#fffdf6`. Below it, reverse `#090909` and warm paper `#f4f1e8`. Use distance, alignment, square photographs and hairlines to group things. Keep the empty space between the type and the image.

Let the visitor start sound. Playing a clip should silence the piano. Respect reduced motion and keep the name, clip and contact usable without WebGL. The current Listen sketch is a placeholder. The live clip is the evidence of Dillon’s playing.

## Reviewing a change

Run `npm run noir` and open the root URL for the selected version. Compare one decision at a time.

| Question | View to compare with the default |
| --- | --- |
| Does the light still suggest the coast without the frond? | `?study=calling-card` and `?study=palm` isolate the shadow before the print treatment. |
| Does another ink help the image feel more like Dillon? | `?compare` switches inks. Keep White type checked to isolate the photo. |
| Does the paper transition help the performance stand out? | `?study=liner#live` keeps the same opening and uses a dark Live section. |
| Does the schedule sit naturally between Live and contact? | `?shows=archive#upcoming-shows` uses October 2025 dates in development. The normal build reads Airtable with `AIRTABLE_JAZZ_TOKEN`. |

Check a phone and a wide screen. Pause on the first frame, scroll straight to the clip, then find the email. If a detail competes with any of those three moments, try removing it before adding anything else.

See [the original studio notes](experiments/noir/studio-design.md) for the earlier pinned keyboard. Keep comparison controls and the tuning panel off the default page.
