# @ankhorage/scraper

## 0.16.1

### Patch Changes

- ed2574f: Use the published Rules Design recognition release so direct scraper recognition retains opened mobile navigation evidence.

## 0.16.0

### Minor Changes

- ee3de80: Observe opened mobile navigation panels through bounded header interactions and retain their source-linked geometry.

## 0.15.4

### Patch Changes

- fb400bc: Align Rules Design with the current published recognition contract.

## 0.15.3

### Patch Changes

- f86be51: Retain browser-observed light and dark colors with website scheme evidence

## 0.15.2

### Patch Changes

- 4f9fbe9: Retain the settled geometry of every progressbar's fill and label: semantic progressbars are activated and settled together, so the bounded capture budget covers all of them.

## 0.15.1

### Patch Changes

- e14fc6a: A color is no longer reported as `invariant` while a class or attribute rule with a different color could reach the element itself; the verdict is `unproven` (`redefinition`).

## 0.15.0

### Minor Changes

- 0787bb6: Report color-scheme evidence for authored colors. `theme` and `explicit` foreground and background
  origins and authored divider colors now carry a `scheme` verdict: `dependent` when the resolved color
  differs between light and dark, `invariant` when nothing in the inspected stylesheets can replace it,
  otherwise `unproven` with its reason.

## 0.14.0

### Minor Changes

- d208088: Capture source-authored margin declarations per side (`authored.margin`), including logical margins.

## 0.13.1

### Patch Changes

- 29f8330: Page assets include the images painted as CSS backgrounds, linked to the containers that paint them.

## 0.13.0

### Minor Changes

- 14405d8: Retain authored foreground-origin evidence (`authored.foreground`) on website observations, using
  the `WebsiteForegroundOrigin` contract from `@ankhorage/contracts` 30.1.0.

## 0.12.0

### Minor Changes

- 61a2ad7: Capture authored logical border declarations as physical divider evidence.

## 0.11.0

### Minor Changes

- fc5e08e: Retain source-authored background and text-decoration evidence for current-page navigation items.

## 0.10.0

### Minor Changes

- 616df2b: Capture the computed foreground color of current-page navigation items.

## 0.9.2

### Patch Changes

- aadf219: Retain browser-verified font assets and associate observed glyphs only with their canonical media records.

## 0.9.1

### Patch Changes

- 18a0578: Capture source-authored divider sides and visible font glyph evidence.

## 0.9.0

### Minor Changes

- 2f17451: Retain authored theme-background declarations, flex layout, divider, and SVG icon-source evidence in website observations.

## 0.8.0

### Minor Changes

- d7d2a03: Resolve `var()` references in authored layout values through the effective custom-property cascade (inheritance, nested references, fallbacks, and applicable responsive conditions) and report them as `resolved` evidence next to the preserved authored literal; unprovable values stay unknown.

## 0.7.1

### Patch Changes

- 41356c6: Resolve authored layout values and background origins when only unreadable cross-origin stylesheets that contain nothing but `@font-face` blocks are present. The browser's own stylesheet text is inspected through the existing Puppeteer session without further network access; every other unreadable stylesheet still reports `unknown`.

## 0.7.0

### Minor Changes

- 9813834: Observe source-authored layout evidence on every node observation through the canonical `authored` field: authored width, height, min/max width, flex basis/grow/shrink, gap, grid columns, aspect-ratio, object-fit and object-position with their responsive condition, the provable origin of each background color (explicit, theme reference, transparent, or unknown), and color-scheme declarations, emulation, and prefers-color-scheme variants. Values come from the effective CSS cascade (importance, layers, specificity, order, inline style, matching media/supports conditions); anything the cascade cannot decide, including container queries and unreadable cross-origin stylesheets, is reported as unknown. Measured capture pixels are never converted into authored values. Requires `@ankhorage/contracts` 29.11.0.

## 0.6.7

### Patch Changes

- ad9f183: Declare `typescript` as a runtime dependency so packed consumers can bundle the CLI through `puppeteer` and `cosmiconfig` without installing TypeScript themselves.

## 0.6.6

### Patch Changes

- c2bdb83: Avoid repeated responsive browser work for verified redirect aliases.

## 0.6.5

### Patch Changes

- 29ca278: Consume the released canonical recognition corrections from Rules-Design.

## 0.6.4

### Patch Changes

- 78e906e: Preserve direct text-node and element positions when capturing mixed DOM content.

## 0.6.3

### Patch Changes

- e83666e: Updated `@ankhorage/rules-design` to `^0.12.0`.

## 0.6.2

### Patch Changes

- 8d1a168: Capture complete safe semantic, structural, and media observation evidence for downstream component recognition.

## 0.6.1

### Patch Changes

- 3f90cae: Use the canonical Devtools CI-impact implementation and update Ankhorage dependencies.
- ae5138f: Use the published canonical ZORA recognition output from Rules Design.

## 0.6.0

### Minor Changes

- 599f3b8: Add `ankh scraper analyze` with typed, source-linked website module trees alongside raw observations.

## 0.5.0

### Minor Changes

- 8ebda94: Add opt-in, data-minimizing crawl phase timing callbacks to the public API.

## 0.4.0

### Minor Changes

- 32252a1: Capture verified scroll-triggered animation evidence with immutable default observations, computed transform/transition/animation values, and generated pseudo-element dimensions.

## 0.3.1

### Patch Changes

- 83d3e46: Prioritize representative mobile, tablet, and desktop responsive captures within bounded probe and capture budgets.

## 0.3.0

### Minor Changes

- fbf1736: Capture bounded initial, triggered, and settled evidence for viewport-activated dynamic elements.

## 0.2.0

### Minor Changes

- 4892a01: Discover CSS viewport breakpoints automatically before collecting website observations when no explicit viewport override is supplied.
- bd6302c: Expose the bounded website crawler through the Ankh CLI provider.
- 579bdbc: Deduplicate browser captures that resolve to the same final canonical URL while exposing redirect and conflicting-capture diagnostics.
- 0b0eddb: Add bounded, SSRF-protected browser observations for public websites.
