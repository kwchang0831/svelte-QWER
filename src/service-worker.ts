/// <reference lib="webworker" />

import { build, files, prerendered, version } from '$service-worker';

const worker = self as unknown as ServiceWorkerGlobalScope;
const FILES = `cache${version}`;
const to_cache = build.concat(files).concat(prerendered);
const staticAssets = new Set(to_cache);

worker.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(FILES)
      .then((cache) => cache.addAll(to_cache))
      .then(() => {
        worker.skipWaiting();
      }),
  );
});

worker.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then(async (keys) => {
      // Delete old caches that don't match current version
      // This is efficient - only changed assets will be re-downloaded
      // due to SvelteKit's content-based file naming
      for (const key of keys) {
        if (key !== FILES && key.startsWith('cache')) {
          await caches.delete(key);
        }
      }

      // Take control of all pages immediately
      worker.clients.claim();
    }),
  );
});

worker.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || event.request.headers.has('range')) return;

  const url = new URL(event.request.url);
  const isHttp = url.protocol.startsWith('http');
  const isDevServerRequest = url.hostname === self.location.hostname && url.port !== self.location.port;
  const isStaticAsset = url.host === self.location.host && staticAssets.has(url.pathname);
  const skipBecauseUncached = event.request.cache === 'only-if-cached' && !isStaticAsset;

  if (isHttp && !isDevServerRequest && !skipBecauseUncached) {
    event.respondWith(
      (async () => {
        // Stale-While-Revalidate strategy
        // Serve from cache immediately (fast), then update cache in background
        const cachedResponse = await caches.match(event.request);
        
        const fetchPromise = fetch(event.request)
          .then(async (response) => {
            // Update cache in background if response is successful
            if (response.ok) {
              const cache = await caches.open(isStaticAsset ? FILES : `offline${version}`);
              cache.put(event.request, response.clone());
            }
            return response;
          })
          .catch(() => {
            // If network fails and we have cache, that's fine (already returned)
            // If no cache, this will propagate the error
            if (cachedResponse) return cachedResponse;
            throw new Error('No network and no cache available');
          });
        
        // Return cached response immediately if available, otherwise wait for network
        return cachedResponse || fetchPromise;
      })(),
    );
  }
});
