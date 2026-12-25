---
'@ankhorage/scraper': minor
---

Report color-scheme evidence for authored colors. `theme` and `explicit` foreground and background
origins and authored divider colors now carry a `scheme` verdict: `dependent` when the resolved color
differs between light and dark, `invariant` when nothing in the inspected stylesheets can replace it,
otherwise `unproven` with its reason.
