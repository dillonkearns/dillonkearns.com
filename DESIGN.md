---
name: Dillon Kearns, noir player piano
description: A Silver duotone piano calling card with white type, moving blinds-light and a palm shadow.
colors:
  sleeve-shadow: "#050505"
  sleeve-paper: "#fffdf6"
  ink: "#05080d"
  paper: "#e9eef5"
  dim: "#94a5bd"
  warm: "#ffb057"
  line: "rgb(233 238 245 / 0.2)"
  clip-well: "#0b1018"
  scene-window-light: "#cfe0ff"
  scene-ivory: "#e8e6df"
  scene-ebony: "#0b0c0f"
  scene-lacquer: "#0a0e15"
typography:
  display:
    fontFamily: "Sofia Sans Extra Condensed Variable, Arial Narrow, sans-serif"
    fontSize: "clamp(6.5rem, 19vw, 16rem)"
    fontWeight: 800
    lineHeight: 0.8
    letterSpacing: "-0.005em"
  headline:
    fontFamily: "Sofia Sans Extra Condensed Variable, Arial Narrow, sans-serif"
    fontSize: "clamp(4rem, 11vw, 8.5rem)"
    fontWeight: 800
    lineHeight: 0.82
  title:
    fontFamily: "Sofia Sans Extra Condensed Variable, Arial Narrow, sans-serif"
    fontSize: "clamp(2.1rem, 6.4vw, 5rem)"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.01em"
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
    lineHeight: 1.55
  small:
    fontFamily: "Sofia Sans Variable, system-ui, sans-serif"
    fontSize: "0.875rem"
    lineHeight: 1.45
spacing:
  gutter: "clamp(1.25rem, 4vw, 4rem)"
  section: "clamp(6rem, 16vh, 11rem)"
  column-gap: "clamp(2rem, 6vw, 6rem)"
  link-gap: "2.25rem"
  keys-reserve: "25vh"
components:
  listen-toggle:
    textColor: "{colors.paper}"
    typography: "{typography.label}"
    padding: "0.5rem 0"
    height: "44px"
  listen-toggle-active:
    textColor: "{colors.warm}"
  label-link:
    textColor: "{colors.paper}"
    typography: "{typography.label}"
    padding: "0.6rem 0"
  label-link-hover:
    textColor: "{colors.warm}"
  contact-email:
    textColor: "{colors.paper}"
    typography: "{typography.title}"
  contact-email-hover:
    textColor: "{colors.warm}"
  clip-frame:
    backgroundColor: "{colors.clip-well}"
    width: "min(100%, calc(74svh * 9 / 16))"
---

# Design System: Dillon Kearns, noir player piano

> **Scope.** This system describes the noir 3D experiment on branch `experiment/noir-3d` only (`experiments/noir/`). The production elm-pages site (`app/`, the root `style.css`, Tailwind, white ground, indigo accent) is a different, older look and is not governed by this file yet.

## Selected opening

The experiment opens on **Silver with white type**. The ink runs from near-black (`#050505`) to warm white (`#fffdf6`). Both lines of the name, the Santa Barbara credit and the navigation use the same white. The grain and fine print texture sit over Palm’s aged keys, lacquer reflection, soft focus, blinds, rain and swaying frond.

The piano scrolls away with the name. Live clips and contact details have the full screen to themselves. Keep the opening free of experiment controls. Use `?compare` to compare inks, `?panel` for temporary adjustments and `?study=studio` for the original saved setup.

## Original studio study

The specifications below describe the earlier pinned keyboard. The selected opening above supersedes its color, scrolling and layout guidance for the default view.

**Creative North Star: "The Player Piano in the Dark Room"**

The page is a room with the lights off and a piano playing by itself. One hard, cold light comes through window blinds and falls in diagonal slats across the keys; everything else is blue-black. The keys moving in that light are the whole effect. (Earlier versions sent bars of light up the fallboard like a piano roll, made sounding keys glow amber with a puff of warm smoke, and ended on a grand piano in a bar. Dillon rejected all three: the first two as tutorial-video gimmicks, the bar as too on the nose. Do not bring them back. The standard is art paired with art: a visual piece that could hang behind a performance, not an illustration of one.) Type is tall, extra-condensed, uppercase, paper white, set like a record sleeve against the dark side of the frame.

The scene is not a backdrop. It is a fixed full-window canvas layered over the page, so the keyboard passes in front of the content like an object in the room. On scroll the camera eases from a low diagonal look down the keyboard to a flat frontal band of keys pinned along the bottom of the window, and the casework fades away so only the keys and their light remain under the reading.

The interface recedes. There are no cards, no filled buttons, no panels: text sits directly on the dark, separated by hairlines and by distance. Density is low; one thing per screen.

**Key Characteristics:**
- Blue-black ground, paper-white type, one amber that means "a note is sounding" or "you are touching this".
- A live 3D keyboard that is the hero and then the floor of every later screen.
- Poster-scale extra-condensed uppercase with very tight leading; small tracked-out labels beside it.
- Hairline rules and open space instead of boxes.
- Film grain over everything.
- Slow, exponential settling for all motion; nothing bounces.

## Colors

A near-monochrome cold palette with a single warm note.

### Primary
- **Tungsten Amber** (`warm`): the only warm color in the interface. Hover and pressed color for every link and for the Listen control, the focus outline, the text selection ground, the caret, and the underline that draws in under the contact email. It does not appear in the scene.

### Neutral
- **Film-Stock Ink** (`ink`): the page ground, the browser theme color, the scene's fog color, and the text color on an amber selection. Blue-black, never pure black.
- **Sleeve Paper** (`paper`): all headings, labels, links at rest. A cool off-white, never pure white.
- **Slate Dim** (`dim`): body paragraphs, the role line under the name, small notes and the footer. Quieter than paper so the condensed headings carry the page.
- **Hairline** (`line`): paper at 20% alpha. Section rules and the resting underline color of inline links.
- **Clip Well** (`clip-well`): the ground behind the video clip while it loads; one step up from ink.

### Scene materials
- **Window Light** (`scene-window-light`): the cold spotlight through the blinds; a bluer hemisphere fill (`#6f8fc4` over `#020305`) and rim (`#7fa3e0`) sit far below it.
- **Ivory** (`scene-ivory`) and **Ebony** (`scene-ebony`): the keys. Ivory is a warm off-white with a satin finish (roughness 0.32); ebony is glossier (roughness 0.22).
- **Lacquer** (`scene-lacquer`): the fallboard, key slip and cheeks; glossy near-black with a faint blue.

### Named Rules
**The One Warm Thing Rule.** Amber is reserved for a sounding note and for a control under the hand (hover, pressed, focus, selection). It is never a resting text color, a fill, or decoration.

**The No Pure Black Rule.** Every dark is tinted blue (ink, clip well, lacquer). Every light is tinted cool (paper, window light) except the keys' ivory.

## Typography

**Display Font:** Sofia Sans Extra Condensed Variable (with Arial Narrow, sans-serif)
**Body Font:** Sofia Sans Variable (with system-ui, sans-serif)

**Character:** One family at two widths. The extra-condensed cut is set uppercase and stacked nearly solid for names and section titles; the regular width is used small and quiet for sentences. The contrast is scale and width, not a second typeface.

### Hierarchy
- **Display** (800, `clamp(6.5rem, 19vw, 16rem)`, line-height 0.8, uppercase): the name, stacked on two lines, pulled slightly up and left so the caps align optically with the gutter. On phones it scales with `33vw` up to 11rem.
- **Headline** (800, `clamp(4rem, 11vw, 8.5rem)`, line-height 0.82, uppercase, balanced wrap): section titles ("Live", "Let's play").
- **Title** (700, `clamp(2.1rem, 6.4vw, 5rem)`, line-height 1, 0.01em, uppercase): the contact email, the one large action on the page. Wraps anywhere on narrow screens.
- **Subtitle** (500, `clamp(1.35rem, 2.2vw, 1.9rem)`, 0.14em, uppercase, dim): the role-and-city line directly beneath the name.
- **Label** (600, 1.3rem, 0.12em, uppercase, line-height 1.2): every link, the Listen control, and the small headings over a paragraph.
- **Body** (1.0625rem, line-height 1.55, dim): paragraphs, capped at 34ch.
- **Small** (0.875rem, line-height 1.45, dim): notes and the footer.

### Named Rules
**The Sleeve Rule.** Condensed type is always uppercase; sentences are always the regular width and sentence case. Never set a sentence in the condensed cut or a heading in the body cut.

**The Tracking Rule.** Tracking opens as condensed type gets smaller: about 0 at display size, 0.01em at title, 0.12em to 0.14em at label and subtitle size.

## Layout

Single column of screens, left-aligned to one gutter (`clamp(1.25rem, 4vw, 4rem)`) with no max-width container: content hangs off the left edge and the right side is left dark for the scene.

- **Opening shot:** one full `100svh` screen. Name, role line and the Listen row top-left; a single text link top-right. The camera's view is offset (20% right, 10% down on landscape; 20% down on portrait) so the name sits in the dark and the keyboard runs diagonally out of the lower right.
- **Sections:** each opens with `clamp(6rem, 16vh, 11rem)` of space above its headline. Two-part sections use an asymmetric 5fr / 7fr split or two columns capped at 24rem, with `clamp(2rem, 6vw, 6rem)` between. Text beside the clip is sticky so it stays while the tall clip scrolls.
- **Keys reserve:** the page ends with 25vh of empty space, because the band of keys occupies the bottom of the window from the second screen on. Nothing is placed where the keys sit.
- **Inline groups:** links in a row sit 2.25rem apart and wrap.
- **Phone (720px and below):** everything becomes one column; the top-right link moves above the name; the sticky text releases; contact links stack; the clip aligns left.

**The Bottom Belongs to the Keys Rule.** After the first screen the lowest quarter of the window is the keyboard's. Lay content out above it and keep the page's bottom reserve.

## Elevation & Depth

Depth is real, not simulated: it comes from the 3D scene and from stacking order, not from shadows on interface elements. Interface text is flat on the ground.

Stacking, back to front: page content; the scene canvas (fixed, full window, pointer-transparent, transparent clear); the hero text and the video clip, which are lifted above the scene; film grain over all (fractal noise, 7% opacity, screen blend).

Inside the scene: one shadow-casting cold spotlight through a blinds pattern (20 slats, rotated about 29 degrees, with the pull cord's shadow), a very low blue fill and rim, exponential fog in the ink color, filmic tone mapping, and slow dust in the light on the opening shot. Without WebGL a grayscale photograph under an ink gradient stands in for the scene.

### Shadow Vocabulary
- **Clip drop** (`box-shadow: 0 2.5rem 5rem -1.5rem rgb(0 0 0 / 0.9)`): under the video clip only, to seat it in front of the scene. The single CSS shadow in the system.

### Motion
- **Interface:** color and underline changes take 0.3s, the email underline draws in over 0.6s, all on `cubic-bezier(0.16, 1, 0.3, 1)`.
- **Scene:** everything settles exponentially toward its target; keys go down fast and come up slower; the camera follows scroll over the first 85% of a screen with a smoothstep blend; the pointer nudges the opening shot slightly (mouse only); the window light drifts very slowly.
- **Reduced motion:** the piano holds a single lit chord instead of playing, the light and dust stop, smooth scroll and transitions are off. Pressing Listen still starts the performance, because that is an explicit request for it.
- **Sound** only ever starts from the Listen control.

### Named Rules
**The Light Is the Performance Rule.** Scene light changes only for a reason in the music: a key (and, when shown, its hammer, damper and string) moves when a note is played. No glow on notes, no ambient pulsing.

**The Proof Stays in Front Rule.** The scene may pass over ordinary page content, but evidence of the playing (the video clip) and the opening name block are always stacked above it.

## Shapes

Square and hairline. No element in the interface has a corner radius, a filled background or a border box. Structure is drawn with 1px rules in the hairline color and 1px underlines. The clip is a plain 9:16 rectangle. The only curves are the 22px outlined circle of the Listen icon and the softly rounded edges of the 3D keys and casework. Light in the scene is the window light and the haze it catches, never drawn shapes.

## Components

### Listen toggle
Quiet and literal: a word with a small outlined mark, not a button shape.
- **Shape:** no background, no border; a 22px inline SVG (1.25px outlined circle with a play triangle) and a label, 0.7rem apart; minimum height 44px.
- **States:** paper at rest; amber on hover and while on. When on, the triangle becomes three level bars and the label reads "Mute". Exposes its state with `aria-pressed`.

### Label links
- **Style:** label type in paper with a 1px underline in the text's own color sitting just under the letters; 0.6rem vertical padding for touch.
- **Hover:** text and underline turn amber over 0.3s.
- **Inline links in sentences:** inherit the text color with a 1px hairline underline offset 0.3em; amber on hover.

### Contact email
- **Style:** title type in paper, no underline at rest.
- **Hover:** turns amber and a 2px amber underline draws in from the left over 0.6s.

### Clip frame
- **Style:** 9:16 rectangle, square corners, clip-well ground, clip drop shadow, no border. Width is tied to window height (74svh tall on desktop, 70svh on phones) so the whole clip fits on screen. Stacked above the scene.

### Ruled block
- **Style:** a 1px hairline across the top with 1.25rem to 1.5rem of space beneath it; used to open the two-column contact detail and the footer. Each column is a label-type heading in paper over a dim paragraph.

### Navigation
- There is no nav bar. Navigation is one or two label links in the opening shot (top-right on desktop, above the name on phones) that scroll to sections.

### Focus
- 1px amber outline offset 0.35em on any focused control.

### The keyboard (signature)
A full 88-key piano. Opening shot: low diagonal view with fallboard, key slip and cheeks in black lacquer. After scroll: a frontal band roughly 22 to 52 keys wide (15 on portrait screens) along the bottom of the window, casework gone. A played key dips at its back pivot; nothing else marks the note. Solid black sits under and behind the keys so the page never shows through the gaps, and all page content, the clip included, passes behind them. Cold smoke hangs in the window light in the opening shot. The page ends at the footer with the keys still along the bottom. An optional view, off by default, shows the hammers, dampers and strings behind the keys. While experimenting, a style panel (development, or `?panel`) changes the light, atmosphere, key material and opening camera; `src/style.js` holds the defaults.

## Do's and Don'ts

### Do:
- **Do** keep the ground blue-black (`ink`) and text cool (`paper`, `dim`); let the scene supply all imagery.
- **Do** reserve amber for sounding notes and for hover, pressed, focus and selection states.
- **Do** set headings in the extra-condensed cut, uppercase, weight 800, with leading around 0.8; set sentences in the regular width at 1.0625rem, capped near 34ch.
- **Do** separate content with space and 1px hairlines.
- **Do** keep controls as text: a label, optionally with a small outlined mark, and a 44px touch height.
- **Do** keep the bottom quarter of the window clear for the keys, and stack anything that is proof of the playing above the scene.
- **Do** tie every change of light in the scene to a note.
- **Do** honor reduced motion with a still, lit chord, and start sound only from an explicit control.

### Don't:
- **Don't** use pure black or pure white, or introduce a second accent hue.
- **Don't** put content in cards, panels, pills or filled buttons, or round any interface corner.
- **Don't** add CSS shadows to text or controls; the clip drop is the only one.
- **Don't** set sentences in the condensed cut or leave condensed type in lowercase.
- **Don't** use amber as a resting text color or a background fill.
- **Don't** add ambient glow, pulsing, or scene motion that no note caused.
- **Don't** apply this system to the production elm-pages site; it is out of scope here.
