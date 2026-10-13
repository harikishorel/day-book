/*
 * Deliberately minimal service worker.
 *
 * It exists so every Chromium-based browser treats ReflectHQ as installable, and it caches nothing:
 * pages here are per-user and authenticated, so serving a stored copy could show one person's journal
 * to another on a shared device. The fetch listener never calls respondWith(), so every request goes
 * straight to the network exactly as it would without a service worker. (Chrome detects this and skips
 * waking the worker, so there is no navigation cost.)
 */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
