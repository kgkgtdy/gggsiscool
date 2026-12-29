const FILES = "https://raw.githubusercontent.com/kgkgtdy/GmasGggs2/150dcde9291dbfb1eb34d37972597d7f4448214e/Gmas/Blender/";
const TYPES = { html: "text/html; charset=utf-8", js: "text/javascript", css: "text/css", json: "application/json", svg: "image/svg+xml", zst: "application/octet-stream" };
const SIZES = { "blender.wasm.zst": "26997783", "assets.tar.zst": "36713611", "wgsl-cache-gl.bin.zst": "391584" };
const ISOLATE = { "Cross-Origin-Opener-Policy": "same-origin", "Cross-Origin-Embedder-Policy": "require-corp", "Cross-Origin-Resource-Policy": "cross-origin", "Cache-Control": "no-store" };

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  const scope = new URL(self.registration.scope);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  const path = url.pathname.slice(scope.pathname.length);
  if (path.startsWith("apps/blender/") && !path.endsWith("card.svg")) return e.respondWith(serve(path.slice(13) === "app.html" ? "index.html" : path.slice(13)));
  if (e.request.mode === "navigate") e.respondWith(isolated(e.request));
});

async function isolated(request) {
  const res = await fetch(request.url, { cache: "no-store" });
  const headers = new Headers(res.headers);
  for (const key in ISOLATE) headers.set(key, ISOLATE[key]);
  headers.set("Cross-Origin-Embedder-Policy", "credentialless");
  return new Response(res.body, { status: res.status, headers });
}

async function serve(name) {
  const res = await fetch(FILES + name, { cache: "no-store" });
  const headers = Object.assign({ "Content-Type": TYPES[name.split(".").pop()] || "application/octet-stream" }, ISOLATE);
  if (!res.ok) return new Response("Could not load " + name, { status: res.status, headers });
  if (SIZES[name]) headers["Content-Length"] = SIZES[name];
  if (name === "index.html") {
    const html = (await res.text())
      .replace(/<script[^>]*plausible\.io[^>]*><\/script>/, "")
      .replace(/<script>\s*window\.plausible[\s\S]*?<\/script>/, "");
    return new Response(html, { headers });
  }
  return new Response(res.body, { headers });
}
