# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Musical collaborators** (primary): musicians Dillon meets and shares his info with. They open the site to size up how he plays and whether they want to make music with him.
- **Bookers** (primary): venue owners, event planners and private clients in Santa Barbara deciding whether to hire him for restaurants, wineries, bars and private events.
- **Audience** (secondary): listeners looking for the next show or wanting to follow along.

## Product Purpose

Dillon Kearns' calling card as a jazz pianist. It showcases his music and makes it easy to get in touch. Success is a visitor coming away convinced of his playing and taste, and reaching out.

## Positioning

The music itself is the evidence. The site should let a visitor hear and see Dillon's actual playing rather than describe it.

## Operating Context

- Often opened on a phone right after meeting Dillon in person (at a gig, a session), from a shared link.
- [Soir Noir](https://soirnoirjazz.com/) is Brandon Kinalele and Dillon Kearns’ shared jazz project. Credit the band by name, with both musicians together underneath.

## Capabilities and Constraints

- Current site is elm-pages (Elm) with Tailwind, deployed on Netlify. Upcoming shows come from Airtable at build time; newsletter signup and a contact page exist.
- Dillon is not tied to Elm for experiments; three.js is welcome.
- Live clips are the content that must stay front and center. The [Silver and Paper experiment](DESIGN.md) puts upcoming dates on the main page when available and leaves newsletter signup out while publishing is on pause.
- Direction Dillon wants to iterate toward: a 3D piano scene that works like a modern player piano, driven by his own recorded performances. No performance capture (MIDI + audio) is in the repo yet.

## Brand Commitments

- Name: Dillon Kearns, jazz pianist, Santa Barbara.
- Noir is the direction Dillon named for the 3D experiment ("Noir inspiration, piano keys moving"). Soir Noir's site is a taste reference, not something to match.
- 3D should be tasteful: impressive without upstaging the music.
- The pairing is art with art: the visuals should stand as a piece of their own beside the music, the way an artist's work is shown behind a concert pianist. Minimal and abstract over literal: keys, light, the instrument's mechanism. No scene-setting props (Dillon tried a grand piano in a bar and found it on the nose and cheap).

## Evidence on Hand

- Live clip on YouTube: https://www.youtube.com/embed/9wXe_-JZu5A
- Hero photo on Cloudinary: `v1742066379/hero-color_oh0rng.jpg` (cloud `dillonkearns`)
- Socials: instagram.com/dillonkearns, youtube.com/@DillonKearns, dillon@dillonkearns.com
- No testimonials, press quotes, client lists or recordings beyond the above are on hand; do not invent any.

## Product Principles

1. The playing is the proof: lead with real performance, not description.
2. A calling card, not a brochure: one strong impression, then a clear way to reach him.
3. Flourish serves the music: visual spectacle must be driven by, or point at, the music.
4. Works in the hand: it has to land on a phone opened from a shared link.
