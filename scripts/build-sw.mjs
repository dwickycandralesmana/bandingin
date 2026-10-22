import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const output = path.resolve("out");
async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) =>
      entry.isDirectory()
        ? walk(path.join(directory, entry.name))
        : path.join(directory, entry.name),
    ),
  );
  return nested.flat();
}
const files = (await walk(output))
  .filter((file) => !file.endsWith("sw.js") && !file.endsWith(".map"))
  .sort();
const hash = createHash("sha256");
const paths = [];
for (const file of files) {
  const url = "/" + path.relative(output, file).split(path.sep).join("/");
  hash.update(url).update(await readFile(file));
  paths.push(url);
}
paths.push("/");
const version = hash.digest("hex").slice(0, 16);
const source = `/* Generated from the complete static export. Do not edit. */
const CACHE = "bandingin-${version}";
const ASSETS = ${JSON.stringify(paths)};
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(Promise.all([
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith("bandingin-") && key !== CACHE).map((key) => caches.delete(key)))),
    self.clients.claim(),
  ]));
});
self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request, { signal: AbortSignal.timeout(3000) });
        if (response.ok) return response;
      } catch { /* The precached application remains available offline. */ }
      return (await caches.match(url.pathname, { ignoreSearch: true })) || (await caches.match("/")) || Response.error();
    })());
    return;
  }
  event.respondWith(caches.match(request, { ignoreSearch: true }).then((cached) => cached || fetch(request)));
});
`;
await writeFile(path.join(output, "sw.js"), source);
console.log(
  `Offline worker generated: ${paths.length} precached assets (${version}).`,
);
