---
'@ankhorage/scraper': patch
---

Resolve authored layout values and background origins when only unreadable cross-origin stylesheets that contain nothing but `@font-face` blocks are present. The browser's own stylesheet text is inspected through the existing Puppeteer session without further network access; every other unreadable stylesheet still reports `unknown`.
