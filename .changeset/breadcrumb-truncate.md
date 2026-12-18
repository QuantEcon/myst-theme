---
'@myst-theme/site': patch
---

Fix breadcrumb titles that spilled over the subject label on narrow screens. Each title is meant to truncate (`truncate max-w-[12rem]`), but the list item and the link or span around it are flex items with the default `min-width: auto`, so they kept the title's full width. On a phone, a long item such as "Part I — Background" ran under the subject label beside the breadcrumbs instead of being cut short. Both now take `min-w-0`, so the title truncates.
