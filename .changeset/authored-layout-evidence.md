---
'@ankhorage/scraper': minor
---

Observe source-authored layout evidence on every node observation through the canonical `authored` field: authored width, height, min/max width, flex basis/grow/shrink, gap, grid columns, aspect-ratio, object-fit and object-position with their responsive condition, the provable origin of each background color (explicit, theme reference, transparent, or unknown), and color-scheme declarations, emulation, and prefers-color-scheme variants. Values come from the effective CSS cascade (importance, layers, specificity, order, inline style, matching media/supports conditions); anything the cascade cannot decide, including container queries and unreadable cross-origin stylesheets, is reported as unknown. Measured capture pixels are never converted into authored values. Requires `@ankhorage/contracts` 29.11.0.
