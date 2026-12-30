---
version: alpha
name: Wayfarer
description: A warm, photo-led editorial system for slow travel and hospitality. Parchment paper, ink and one terracotta accent, a high-contrast serif against a friendly sans, hairline column grids, and light that moves from dawn to night. From the Wayfarer design on Foldline (foldline.co).
colors:
  primary: "#1B1814"
  on-primary: "#FFF4E6"
  secondary: "#FFF4E6"
  on-secondary: "#1B1814"
  tertiary: "#A4461F"
  on-tertiary: "#FFF4E6"
  tertiary-light: "#E9A779"
  neutral: "#F4EBDD"
  surface: "#F4EBDD"
  on-surface: "#1B1814"
  on-surface-variant: "#656058"
  surface-card: "#FFF4E6"
  surface-night: "#1D1814"
  surface-photo-card: "#2A231D"
  on-night: "#FFF4E6"
  on-night-variant: "#C0B6AB"
  hairline: "rgba(27, 24, 20, 0.12)"
  hairline-on-dark: "rgba(255, 244, 230, 0.16)"
  error: "#A4461F"
  sunrise: "#E9C9A6"
  dusk: "#2B2A4A"
  daylight-dawn: "#23304B"
  daylight-morning: "#E7B98A"
  daylight-noon: "#F1E7D6"
  daylight-afternoon: "#CF8A57"
  daylight-night: "#1D1814"
typography:
  display:
    fontFamily: Gloock
    fontSize: 180px
    fontWeight: 400
    lineHeight: 0.8
    letterSpacing: -0.02em
  headline-xl:
    fontFamily: Gloock
    fontSize: 78px
    fontWeight: 400
    lineHeight: 0.95
    letterSpacing: -0.025em
  headline-lg:
    fontFamily: Gloock
    fontSize: 66px
    fontWeight: 400
    lineHeight: 0.95
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Gloock
    fontSize: 50px
    fontWeight: 400
    lineHeight: 1
    letterSpacing: -0.02em
  headline-sm:
    fontFamily: Gloock
    fontSize: 28px
    fontWeight: 400
    lineHeight: 1
    letterSpacing: 0em
  figure-lg:
    fontFamily: Gloock
    fontSize: 64px
    fontWeight: 400
    lineHeight: 0.9
    letterSpacing: -0.01em
  figure-md:
    fontFamily: Gloock
    fontSize: 30px
    fontWeight: 400
    lineHeight: 1
    letterSpacing: 0em
  body-lg:
    fontFamily: Figtree
    fontSize: 20px
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: 0em
  body-md:
    fontFamily: Figtree
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: 0em
  body-sm:
    fontFamily: Figtree
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: 0em
  nav:
    fontFamily: Figtree
    fontSize: 17px
    fontWeight: 500
    lineHeight: 1
    letterSpacing: 0em
  label-lg:
    fontFamily: Figtree
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1
    letterSpacing: 0em
  label-md:
    fontFamily: Figtree
    fontSize: 12px
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: 0.14em
  label-sm:
    fontFamily: Figtree
    fontSize: 11px
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: 0.14em
  input:
    fontFamily: Figtree
    fontSize: 15px
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: 0em
rounded:
  none: 0px
  xs: 3px
  sm: 4px
  md: 6px
  lg: 12px
  xl: 22px
  full: 999px
spacing:
  gutter: 48px
  gutter-mobile: 20px
  cell: 24px
  cell-mobile: 14px
  columns: 4
  columns-mobile: 2
  section-y: 160px
  section-y-mobile: 96px
  xs: 8px
  sm: 14px
  md: 24px
  lg: 56px
  xl: 104px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-lg}"
    rounded: "{rounded.full}"
    height: 44px
    padding: 0 22px
  button-primary-hover:
    backgroundColor: "#000000"
  button-on-image:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.on-secondary}"
    typography: "{typography.label-lg}"
    rounded: "{rounded.full}"
    height: 44px
    padding: 0 22px
  button-on-image-hover:
    backgroundColor: "#FFFFFF"
  link-arrow:
    textColor: "{colors.on-surface}"
    typography: "{typography.label-lg}"
    padding: 0 0 3px
  chip-on-image:
    backgroundColor: "rgba(255, 244, 230, 0.14)"
    textColor: "{colors.on-night}"
    typography: "{typography.label-lg}"
    rounded: "{rounded.full}"
    height: 40px
    padding: 0 18px
  section-label:
    textColor: "{colors.on-surface}"
    typography: "{typography.label-md}"
  section-label-on-dark:
    textColor: "{colors.on-night}"
    typography: "{typography.label-md}"
  card-info:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.on-secondary}"
    rounded: "{rounded.xl}"
    padding: 24px
  card-photo:
    backgroundColor: "{colors.surface-photo-card}"
    textColor: "{colors.on-night}"
    rounded: "{rounded.md}"
  card-photo-band:
    backgroundColor: "rgba(20, 12, 6, 0.34)"
    textColor: "{colors.on-night}"
    typography: "{typography.label-lg}"
    padding: 18px 24px
  card-panel:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.xl}"
    padding: 28px
  input-row:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.on-surface}"
    typography: "{typography.input}"
    rounded: "{rounded.full}"
    height: 56px
    padding: 6px
  input-row-in-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.input}"
    rounded: "{rounded.full}"
    height: 56px
    padding: 6px
  input-row-on-dark:
    backgroundColor: "rgba(255, 244, 230, 0.08)"
    textColor: "{colors.on-night}"
    typography: "{typography.input}"
    rounded: "{rounded.full}"
    height: 56px
    padding: 6px
  accordion-question:
    textColor: "{colors.on-surface}"
    typography: "{typography.body-lg}"
    padding: 22px 0
  tab-board:
    backgroundColor: transparent
    textColor: "{colors.on-surface}"
    typography: "{typography.label-md}"
    rounded: "{rounded.none}"
  tab-board-selected:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
  icon-button:
    backgroundColor: "rgba(255, 244, 230, 0.62)"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.full}"
    size: 44px
  menu-panel:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.on-secondary}"
    typography: "{typography.nav}"
    rounded: "{rounded.xl}"
    padding: 10px
  footer:
    backgroundColor: "{colors.surface-night}"
    textColor: "{colors.on-night}"
    typography: "{typography.body-sm}"
---

# Wayfarer

## Overview

Wayfarer is a slow-travel guide: unhurried, specific and warm. The interface should feel like a well-made printed guidebook laid over golden-hour photography. Pages read calmly, with large photographs, a few big serif words and generous paper. Each section carries one clear idea. The palette, type and grid stay quiet so the place itself does the selling.

Use this system for any page of a travel, hospitality or editorial product: destination guides, trip and itinerary pages, booking flows, stays, journals, account pages and emails. It works best for brands that sell an experience rather than a feature list.

The emotional target is the first hour of the day: early light, a quiet room, the feeling of having planned well. Nothing shouts. Confidence comes from scale (one huge serif word), not from colour or effects.

Four signatures make a page recognisably Wayfarer. Keep at least three on every page:
1. **Paper and ink, one terracotta accent.** Warm parchment backgrounds, near-black warm ink, cream cards, and terracotta used only for small marks.
2. **A big serif in front of a friendly sans.** Gloock for headlines, place names and numbers. Figtree for everything you read or press.
3. **The hairline column grid.** Paper sections show their four columns as 1px vertical rules running the full section height, and content snaps to them.
4. **Numbered labels with a four-point star.** "01 Journeys", "02 A day in Cappadocia". The star marks labels, separators and "best" items.

### Imagery

Photography is the hero of every page. Use real, warm photographs: sunrise and sunset light, interiors lit by windows and candles, people small in a big landscape, food and craft seen up close. Keep the colour warm and natural. Never cool it down, desaturate it into grey, or put brand-coloured overlays on it.

- Wide scenes run full-bleed at roughly 16:9. Phones get a portrait crop of the same scene, not a squeezed one.
- Moments and activities use a 4:5 portrait frame. Feature cards use a 2:1 landscape frame, or 4:5 on phones.
- A photo may be layered (sky, far ridge, foreground) so that a big word can stand behind the ridge. This depth is the system's signature hero move. It needs a transparent cut-out of the foreground. With only a flat photo, set the word over the photo instead and never clip its letters, descenders included.
- Small objects such as icons on cards are photographed or rendered objects with a soft warm drop shadow. They are never flat clip-art.
- Never draw scenery in code: no CSS gradients pretending to be sky or hills, no SVG landscapes. If there is no photo, use a solid `sunrise` (#E9C9A6) or `dusk` (#2B2A4A) block.

## Colors

The palette is a warm daylight cycle. Every neutral leans brown, never blue-grey.

- **Ink (`primary`, #1B1814):** text, the main button on light surfaces, selected states. Use it as a fill only for small controls and selected tabs.
- **Cream (`secondary` / `surface-card`, #FFF4E6):** cards, menu panels, buttons over photos, and all text on dark or photographic backgrounds.
- **Paper (`surface`, #F4EBDD):** the page background of every light section.
- **Soft ink (`on-surface-variant`, #656058, or `rgba(27,24,20,0.66)` on paper):** secondary text, captions, card descriptions.
- **Terracotta (`tertiary`, #A4461F):** the only accent on light surfaces. Use it for section labels, stars, numbers inside labels, small rules and error states. It passes AA for small text on paper (about 5.1:1).
- **Terracotta lit (`tertiary-light`, #E9A779):** the same accent on dark surfaces, for footer headings, selected bars and the active hour. On photographs, use it only for the star; label text over a photo stays cream, because a bright sky can drop it below AA.
- **Night (`surface-night`, #1D1814):** footers and dark sections. Photo cards sit on `surface-photo-card` (#2A231D) while their image loads.
- **Hairlines:** `rgba(27,24,20,0.12)` on paper, `rgba(255,244,230,0.16)` on dark. They are 1px and are used for column rules, table and card dividers, and the borders above and below marquee bands.

**Light of day.** A section about time can move its background through the daylight stops: `daylight-dawn` #23304B → `daylight-morning` #E7B98A → `daylight-noon` #F1E7D6 → `daylight-afternoon` #CF8A57 → `daylight-night` #1D1814. Switch the text between cream and ink when the background's relative luminance crosses 0.3. This is the only place where large fields of colour change.

`sunrise` (#E9C9A6) is the theme colour (`<meta name="theme-color">`) and the placeholder behind hero photos. `dusk` (#2B2A4A) is the placeholder behind evening scenes.

## Typography

Load both families from Google Fonts: `https://fonts.googleapis.com/css2?family=Gloock&family=Figtree:wght@400;500;600;700&display=swap`, with `preconnect` to fonts.googleapis.com and fonts.gstatic.com. Fallbacks: `"Gloock", Georgia, serif` and `"Figtree", "Helvetica Neue", Arial, sans-serif`.

- **Gloock** (one weight, 400) is the voice: place names, headlines, the wordmark, prices, times, months and any big number. Never fake-bold it and never set it in italic. Tight negative tracking at large sizes.
- **Figtree** does the work: body text, buttons, navigation and labels. Use 400 for reading, 500 for lede text and nav, 600 for buttons and links, and 700 only for uppercase labels.

Token sizes are taken at a 1440px-wide reference frame. Make the large ones fluid:

| Token | Use | Fluid size |
|---|---|---|
| `display` | one hero word or place name, the footer wordmark; a page title of two to five words at line-height 0.86–0.9 and max 11ch | `clamp(64px, 12.6vw, 260px)` (two to five words: `clamp(56px, 10vw, 180px)`) |
| `headline-xl` | section headlines | `clamp(44px, 5.4vw, 92px)` |
| `headline-lg` | feature card titles, story panels | `clamp(38px, 4.6vw, 80px)` |
| `headline-md` | sub-section heads | `clamp(32px, 3.4vw, 56px)` |
| `headline-sm` | card titles, brand in the footer, form headings | `clamp(22px, 2vw, 28px)` |
| `figure-lg` / `figure-md` | stats, prices, times, fact values | `clamp(44px, 4.4vw, 72px)` / `clamp(24px, 2.2vw, 32px)` |
| `body-lg` | lede over photos | 18–20px |
| `body-md` | paragraphs, max width 34–40ch | 16px |
| `body-sm` | card text, footer links, captions | 15px |
| `label-md` / `label-sm` | uppercase labels and keys | 12px / 11px, uppercase |

Labels (`label-md`, `label-sm`) are always uppercase with 0.08–0.14em tracking. Use them for section labels, keys above values ("LENGTH", "FROM"), and small categories on cards. Use tabular numbers (`font-variant-numeric: tabular-nums`) for times, percentages and prices in tables. Use the real minus sign in negative temperatures (−5°). Headlines get `text-wrap: balance` and paragraphs get `text-wrap: pretty`.

Phones use the lower end of each clamp; there is no separate phone scale.

**Voice.** Headlines are short, calm statements that end with a full stop: "Sleep inside the rock." "Every month has its own Cappadocia." Names (a journey, a stay, a place) are not sentences and take no full stop. Body copy is concrete and sensory, with real numbers ("120 balloons on a calm morning", "Two hours, mostly in the shade"). Buttons and links use sentence case and say where they go: "Plan a trip", "See the itinerary", "All journeys".

## Layout & Spacing

**Full-width and fluid.** There is no centred max-width container. Content runs to a side gutter of `clamp(20px, 3.4vw, 48px)`, and sections alternate between full-bleed photographic moments and paper sections.

**The four-column hairline grid.** On paper sections, draw the grid. Use an absolutely positioned layer inset by the gutter, with four equal columns, each with a 1px `hairline` left border, and a right border on the last. Content sits in the same grid (`repeat(4, minmax(0, 1fr))`), and each cell has a `clamp(14px, 1.6vw, 24px)` inner padding. Below 720px the grid becomes two columns and the third and fourth rules are hidden.

**The section head pattern.** Every paper section opens the same way:
- The label goes in column 1, aligned to the top: star, number, name.
- The headline (`headline-xl`) spans columns 2–3.
- A side note (`body-md`, soft ink, max 34ch) and an arrow link go in column 4, aligned to the bottom.

Below 1100px the label and headline span all columns and the side note moves to columns 2–4. Below 720px everything spans both columns.

**Rhythm.**
- Sections get `clamp(96px, 11vw, 160px)` of vertical padding.
- Put `clamp(48px, 6vw, 88px)` between a section head and its content.
- Cards placed on the column grid fill their cells, so the cell padding sets the gap. Cards in a free row or a swipe row sit 20px apart (12–14px on phones). Text inside cards uses 12–16px steps.
- A hero is `100svh` tall (with a `100vh` fallback). A full-bleed photo moment between sections is 16:9 on desktop and 4:5 on phones.
- Big moments get room: a display word or a marquee band never shares its row with anything else.

**Structure of a page.** The usual page has these parts in order:
1. A photographic hero with one display word.
2. Two to four paper or night sections, each with the section-head pattern and numbered labels in order (01, 02, 03).
3. A night footer.

Phones keep the same order. Horizontal rows (cards, moments, month boards) become swipe rows with scroll-snap: cards `min(300px, 78vw)` wide, bleeding to the screen edges with `scroll-padding-inline` equal to the gutter. Never squeeze them into tiny columns.

Breakpoints: 1199px (card rows become swipe rows), 1099px (navigation collapses into a menu), 719px (two-column grid, phone type sizes), 359px (tightest header). The page must never scroll sideways from 320px up.

## Elevation & Depth

Depth comes from photography and light, not from stacked shadows.

- **On paper, use no shadows.** Hairlines, tone and scale separate things. A paper section is flat, and a cream card or panel on paper has no shadow either.
- **Lifted cream surfaces** (info cards over photos, the mobile menu panel) use one soft, warm shadow: `0 22px 60px rgba(20,10,4,0.22)`. Pills over photos use `0 12px 30px rgba(60,30,10,0.18)`. Shadows are always brown-tinted, never grey or black.
- **Text over photos** never sits in a box. Put a soft radial scrim behind the text block, such as `radial-gradient(closest-side, rgba(30,16,8,0.46), rgba(30,16,8,0))`, extended 15–35% past the text, and add a warm text-shadow: `0 2px 20px rgba(30,14,4,0.5)` for body text, `0 14px 40px rgba(20,10,4,0.42)` for headlines, `0 2px 16px rgba(20,10,4,0.45)` for cream header links. Add a top gradient band (`rgba(30,16,8,0.5)` → transparent, about 200px) when a cream header sits over a bright photo.
- **Glass** is used only over photos, in three strengths:
  - Light chips: `rgba(255,244,230,0.14)` with an inset 1px `rgba(255,244,230,0.55)` ring and `blur(6px)`.
  - Frosted controls: `rgba(255,244,230,0.62)` with `blur(10px)`.
  - Dark bands: `rgba(20,12,6,0.34)` to `rgba(29,24,20,0.5)` with `blur(8–12px)`.
- **Layered depth.** In a hero, a display word may stand between photo layers (behind the far ridge, in front of the sky). Its feet are hidden by the landscape. Use this once per page at most.
- **Focus** is a double ring that reads on both paper and photos: `box-shadow: 0 0 0 2px #FFF4E6, 0 0 0 4px #1B1814`, with `outline: 2px solid transparent` kept for forced-colours mode.

## Shapes

Shapes follow the material. Each surface type has one radius:

| Surface | Radius |
|---|---|
| Photographs that act as cards | `md` (6px) |
| Inline photo frames | `sm` (4px) |
| Data bars | `xs` (3px) |
| Cream info cards and floating panels | `xl` (22px) |
| Buttons, chips, inputs, the language switch and round icon buttons | `full` (pill or circle) |
| Rows inside menus | `lg` (12px) |
| Data boards and tables | `none`, divided by hairlines |

Never give a photo card the 22px radius, and never give a cream card sharp corners.

The four-point star is the system's one ornament. Draw it with `clip-path: polygon(50% 0, 61% 39%, 100% 50%, 61% 61%, 50% 100%, 39% 61%, 0 50%, 39% 39%)` on a small square filled with the accent:
- 13px in section labels.
- 8px to mark a "best" item.
- 0.3em square with `margin: 0 0.22em` between words in a marquee band.

## Components

**Buttons.** Every button is a pill: 44px tall (40px on phones), with 22px side padding and `label-lg` text.
- On paper and in the header over a light photo it is `button-primary`: ink with cream text, hover `#000000`.
- Over dark photos or night sections it is `button-on-image`: cream with ink text, hover `#FFFFFF`, plus the pill shadow.
- Hover also lifts the button by 1px. Transitions take 200ms on the system ease.
- An arrow icon may sit before or after the text, with a 10px gap.
- Use one call-to-action pill per view. Secondary actions are arrow links. A form's own submit button (booking, newsletter) is part of that form and does not count against this.

**Arrow link (`link-arrow`).** This is the default secondary action: `label-lg` text, a 1px `currentColor` bottom border (3px padding-bottom), and an arrow icon after the text with an 8px gap. On hover the gap grows to 12px. Over photos it can become a dark glass pill (`rgba(29,24,20,0.5)`, `blur(8px)`, 8px 16px padding).

**Icons.** Use drawn line icons only. Strokes are 1.8 and use `currentColor`, with round caps and joins, sized at 1.15em. The two core arrows (viewBox `0 0 20 20`):
- Arrow right: `M3.5 10h13M11 4.5l5.5 5.5-5.5 5.5`
- Arrow up-right: `M5.5 14.5l9-9M7.5 5.5h7v7`

Rotate the right arrow −90° for "back to top". The other icons use the same viewBox and stroke:
- Check: `M4 10.5l4 4 8-9`
- Close: `M5 5l10 10M15 5L5 15`
- Plus: `M10 4v12M4 10h12`; minus: `M4 10h12`
- Chevron down: `M5 7.5l5 5 5-5`
- Menu: `M3 7h14M3 13h14`

Never use text arrows (→ ↗), emoji or icon fonts. A large card action puts the arrow in a 52px outlined circle (inset 1px hairline). On hover the circle fills cream with an ink icon, and the icon moves 2px right.

**Section label (`section-label`).** A flex row with a 10px gap: a 13px terracotta star, the number in terracotta (`<b>01</b>`), then the name in ink. All of it is `label-md` uppercase with 0.14em tracking. On dark surfaces (`section-label-on-dark`) the name is cream and the star and number are terracotta lit. Over photos, only the star keeps the accent.

**Chips (`chip-on-image`).** Highlights over a photo are 40px glass pills in cream text, 15px, weight 500. On paper, a chip is a 1px hairline pill with ink text. Chips are never terracotta-filled.

**Info card (`card-info`).** A cream card with 22px radius and 24px padding, minimum height about 236px, laid out as a flex column:
1. An uppercase `label-md` category in soft ink, at the top.
2. Optionally an object image of about 86px in the top-right corner, with a warm drop shadow.
3. A `headline-sm` title pushed to the bottom with `margin-top: auto`.
4. Two lines of `body-sm` description in soft ink.

When the card is a link, hover lifts it by 4px over 300ms; a card that is not a link does not move. The object image's shadow is `drop-shadow(0 8px 12px rgba(60,30,10,0.18))`. Use it for places, stays, perks and short features.

**Photo card (`card-photo`).** A full photograph with 6px radius and cream text. Its information lives in bands of hairline-divided cells:
- **Top band** (`card-photo-band`, dark glass with `blur(12px)`): a 4-column grid with a reference number ("Nº 001", `label-md`) and key/value pairs. The key is `label-sm` uppercase at 0.72 opacity, and the value is `label-lg`.
- **Foot band:** the title in `headline-lg` spanning two columns, a 16px description, and the round arrow action.

Cells have `padding: 18px var(--cell)` and a 1px `rgba(255,244,230,0.24)` left border, except the first in each row. All dividers run the full row height. A gradient (`rgba(20,12,6,0.55)` top → clear in the middle → `rgba(20,12,6,0.85)` bottom) keeps text readable. The whole card is one link, made with a stretched `::after` on the title link. On hover only the image scales (1.03 over 1200ms), never the card. Cards in a list may stack: they stick at the top while the next card slides over them, and the covered card dims and shrinks by 5%.

**Stats and facts.**
- A stat is a large Gloock number (`figure-lg`) over a short `body-sm` line ("120 / balloons on a calm morning"). Lay stats out in a two-column grid with a 64px gap.
- A fact row is a 4-column grid under a hairline. Each fact has a `label-sm` uppercase key in soft ink and a `figure-md` value.
- At the foot of a photo hero, the fact row becomes a dark glass band (`card-photo-band`) running edge to edge, with cream keys at 0.72 opacity and `figure-md` values. It splits into 2×2 on phones, with a hairline between the rows.

**Data board (`tab-board`).** Use it to compare twelve months, sizes or plans. It is a row of equal columns between two hairlines, with square corners. Each column is a button stacked like this:
1. A percentage (`label-md`, tabular).
2. A slim vertical bar: max 26px wide, 3px radius, track `rgba(27,24,20,0.06)`, fill `rgba(27,24,20,0.28)`.
3. The name in Gloock, 18–24px.
4. A small detail line.

The selected column turns ink with cream text and a terracotta-lit bar fill. "Best" columns get an 8px star. It behaves as an ARIA tablist (arrow keys, Home and End) and drives a detail panel below. That panel holds the item name very large in Gloock (sized with container query units so long names fit their two columns), a 19px note and a fact row. On phones the board becomes a horizontal swipe row of 64px columns.

**Time rail and moments.** Show a schedule as a rail and a row of cards:
- The rail lists the times or days (`label-md`, tabular) above a 1px track with a 1–3px accent progress bar that fills with scroll position. The active item is ink (or cream on dark) and the others are soft ink. The rail may stick to the top of its section, and its items may be anchor links.
- Each moment card is a 4:5 photo (4px radius) above a hairline, with the time (`figure-md`) beside a 17px/600 title and a 15px description.
- A giant faded clock (Gloock at about 24vw, 12% opacity) may sit behind the row.

**Itinerary day.** For a multi-day plan, give each day one row on the column grid, divided by hairlines:
- Column 1 is the day intro: a "DAY" key (`label-sm`), the number in `figure-lg`, a `headline-sm` title, a short summary in soft ink and, under a hairline, where the night is spent.
- Columns 2–4 hold that day's moment cards, one per cell. A day with fewer moments leaves cells empty rather than stretching cards.
- Below 1200px the intro spans the row and the moments become a swipe row.

**Lists.** Lists of facts (included, not included, what to bring) are rows divided by hairlines, 15–16px text, with a drawn icon in front: a terracotta check for yes, a soft-ink cross for no. Never use bullets or colour alone.

**Forms (`input-row`).** A field is a pill row 56px tall with 6px padding. On paper it is cream with an inset 1px hairline ring. Inside a cream card it is paper (`input-row-in-card`) with the same ring. On dark it is `rgba(255,244,230,0.08)` with an inset 1px `rgba(255,244,230,0.45)` ring.
- The input inside is transparent, 44px tall, with 14px side padding and `input` text (15px/500). It has no outline of its own: the row shows the double focus ring through `:focus-within`.
- The submit pill (44px, also on phones) sits at the right end of the same row.
- Field labels sit above in `headline-sm` (Gloock 22px) for a single question, or `label-md` uppercase for multi-field forms.
- Invalid fields turn the ring terracotta (terracotta lit on dark) and show a 14px message in a `role="status"` line below. Never rely on colour alone. Other status messages are soft ink (or cream at 0.72 on dark).
- A select is the pill row itself, with a drawn chevron 18px from the right end.
- A stepper is a pill row with a 44px round button at each end (hairline ring, ink fill with cream icon on hover) and the count in Gloock 24px between them.

**Booking panel (`card-panel`).** A cream card (22px radius, 28px padding, no shadow on paper) that holds a form:
- At the top: a `label-md` reference, a `headline-sm` title, and the price in `figure-lg` aligned right.
- Then the fields, 16–20px apart.
- Then a summary table of hairline rows: `body-sm` labels on the left, Gloock figures on the right, and a `figure-md` total.
- Then a full-width ink pill as the submit button, and a `body-sm` reassurance line in soft ink.
On desktop it sits in columns 3–4 beside the explanation of how booking works. It may stick (`top: 24px`) while that column scrolls.

**Accordion (`accordion-question`).** Questions are buttons inside headings, set in Figtree `body-lg` (they are pressed, so not Gloock), on rows divided by hairlines. A 44px outlined circle on the right holds a plus that becomes a minus. Answers are `body-md` in ink, up to 60ch wide, and open over 450ms by animating `grid-template-rows` from `0fr` to `1fr`. Arrow keys move between questions, and Home and End jump to the first and last.

**Header.**
- **Layout:** a three-part grid, with the brand wordmark on the left (Gloock 24px), the navigation in the centre (`nav`, 22–40px gaps, underline on hover with a 6px offset) and tools on the right.
- **Tools:** a frosted 44px language pill, then the main pill button.
- **Position:** the header sits absolutely over the hero, with 28px 36px padding, and scrolls away with it. On a page without a photo hero it sits on paper with a hairline below.
- **Over photos:** choose by the photo's top band. Over a pale sky the text is ink, and the main pill is ink. Over a mid-tone or dark photo the text is cream with its text-shadow and the 200px top gradient band, and the main pill is cream (`button-on-image`). If the header stays visible while the photo behind it changes, switch between the two over 300ms.
- **Current page:** the current nav link keeps its underline and has `aria-current="page"`.
- **Below 1100px:** the navigation becomes a 44px frosted round menu button, placed before the main pill (in place of the language pill). It opens a `menu-panel` anchored under the header: right-aligned and 280px wide from 720px to 1099px, and full width minus 18px on each side on phones. The panel is cream with 22px radius and 10px padding. Its rows are 18px links in 12px-radius rows, with hover and current rows at `rgba(27,24,20,0.06)`.
- **Below 360px:** the wordmark is 18–20px, the pill padding is 14px and the gaps are 8–12px.

**Marquee band.** A single oversized line of Gloock text (about 13vw) runs between two hairlines, with words separated by stars: "Journeys [star] two days to a week [star]". Each star is an `<i>` drawn with the star clip-path in terracotta, never a text glyph. The band drifts sideways as the page scrolls and is decorative (`aria-hidden`).

**Footer (`footer`).**
- **Scene:** the footer is a night section. It opens on a dusk photograph with the brand wordmark in `display` size rising from behind the hills (with a cut-out ridge), or standing whole in the sky above them (with a flat photo). The photo fades into night at the bottom over its last quarter.
- **Links:** below the scene, with 56px top padding, a grid of `1.3fr repeat(3, 0.6fr) 1.3fr` and a 32px gap holds the brand with a one-line mission, three link columns, and the newsletter (`headline-sm` label above an `input-row-on-dark`). Column heads are `label-md` uppercase in terracotta lit, and links are `body-sm` in `on-night-variant` that turn cream on hover. Below 1100px the grid becomes three columns, with the brand and newsletter spanning all; on phones it becomes two. The footer does not draw the column rules.
- **Legal row:** at the bottom, 56px below and behind a hairline, sit the copyright, the legal links and "Back to the sky" with an up arrow.

### Motion

- Ease everything with `cubic-bezier(0.22, 1, 0.36, 1)`. Hovers take 200ms, colour changes 300–400ms and reveals 450–500ms.
- Motion is slow and physical. Prefer camera-like depth (photo layers scaling at different rates, a word sinking behind a ridge), sticky stacking, and sideways tracks pinned while the page scrolls.
- Change only `transform`, `opacity` and the occasional filter or background colour. Keep native page scrolling: no scroll hijacking, no page scroll-snap, no `background-attachment: fixed`.
- Small hover moves only: buttons lift 1px, cards lift 4px, images scale 1.03 inside a fixed frame, and arrow gaps grow by 4px.
- With `prefers-reduced-motion: reduce`, nothing zooms, slides or uses parallax. Scenes cross-fade, pinned tracks become plain swipe rows, and hover transitions are removed.

## Do's and Don'ts

**Do:**
- Lead every page with a real, warm photograph, and let one Gloock word or headline carry the hero.
- Keep terracotta to small marks: labels, stars, numbers, thin rules, selected bars and errors.
- Draw the four-column hairline grid on paper sections and snap content to it.
- Open every paper section with the label / headline / side-note pattern and number the sections in order.
- Write specific, sensory copy with real numbers, times and place names. End headlines with a full stop.
- Use one call-to-action pill per view, and arrow links for everything else.
- Keep text over photos readable with radial scrims and warm text-shadows. Check AA contrast (4.5:1 for body text).
- Give every interactive element the double focus ring, and keep keyboard order equal to visual order.

**Don't:**
- Don't add a third typeface or set Gloock in bold or italic. Don't use Gloock for paragraphs or buttons.
- Don't fill buttons, cards or large areas with terracotta, and don't introduce blue, green or purple accents.
- Don't use cool greys, pure black (except the ink hover), or grey shadows.
- Don't put text in boxes over photos. Don't add gradient blobs, glows or decorative illustrations.
- Don't draw scenery, maps or illustrations in code in place of photographs.
- Don't round photo cards like cream cards, or square off cream cards and pills.
- Don't centre every block. Asymmetry on the column grid is the system's rhythm.
- Don't use text arrows, emoji or icon fonts. Use the line icons.
- Don't add carousels with arrows or autoplay. Rows scroll or swipe natively.
- Don't animate with scroll hijacking or snap the whole page.

<!-- Wayfarer DESIGN.md v1.1.0 · Foldline · https://foldline.co/designs/wayfarer
     License FL-589AB-C8676: for your personal projects (a Premium plan adds client and commercial work). Don't resell or share this file.
     https://foldline.co/license -->
