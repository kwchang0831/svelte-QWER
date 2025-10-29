---
"@kwchang0831/svelte-qwer": patch
---

Improve service worker caching strategy with stale-while-revalidate pattern

- Implemented stale-while-revalidate strategy for faster page loads
- Added intelligent cache updating that works in the background
- Improved offline support with better fallback handling
- Enhanced performance by serving cached content immediately while updating cache
