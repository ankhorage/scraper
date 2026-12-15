# @ankhorage/scraper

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
