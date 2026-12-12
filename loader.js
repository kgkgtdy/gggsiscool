// Loads the whole site (index.html) from GitHub into the current page.
(async () => {
  const REPO = "kgkgtdy/gggsiscool";
  const GMAS = "https://raw.githubusercontent.com/kgkgtdy/GmasGggs/main/";
  // Use the same version (branch or commit) that this loader was opened from.
  const own = document.currentScript && document.currentScript.src;
  const BASE = window.GGGS_BASE || (own ? new URL("./", own).href : "https://cdn.jsdelivr.net/gh/" + REPO + "@main/");

  // raw.githubusercontent.com serves every file as text/plain with nosniff, so the
  // browser refuses to run its scripts or apply its stylesheets. We fetch those
  // files ourselves and hand the browser a copy with the right type for the extension.
  const RAW = "https://raw.githubusercontent.com/";
  const TYPES = { js: "text/javascript", mjs: "text/javascript", css: "text/css", json: "application/json", wasm: "application/wasm" };
  const extOf = (u) => (u.split(/[?#]/)[0].split(".").pop() || "").toLowerCase();
  const typed = (u) => u.startsWith(RAW) && TYPES[extOf(u)];
  const blobCache = {};
  function blobUrl(u) {
    return (blobCache[u] = blobCache[u] || fetch(u)
      .then((r) => { if (!r.ok) throw new Error("HTTP " + r.status + " for " + u); return r.arrayBuffer(); })
      .then((b) => {
        // Construct 3 games work out where their files are from location.origin + location.pathname,
        // which is meaningless in a game frame (about:srcdoc). Give the runtime the real folder instead.
        if (/\/scripts\/main\.js($|[?#])/i.test(u)) {
          const t = new TextDecoder().decode(b);
          // main.js also reads its own address (document.currentScript.src), which is a blob: address here.
          const t2 = t.replace("new RuntimeInterface({", "new RuntimeInterface({baseUrl:document.baseURI,")
            .replace("const e=document.currentScript.src;", "const e=document.baseURI+\"scripts/main.js\";");
          if (t2 !== t) b = new TextEncoder().encode(t2);
        }
        return URL.createObjectURL(new Blob([b], { type: TYPES[extOf(u)] }));
      }));
  }

  // Runs inside every page we build: fixes scripts and stylesheets added while the page runs.
  function shim() {
    var RAW = "https://raw.githubusercontent.com/";
    var TYPES = { js: "text/javascript", mjs: "text/javascript", css: "text/css" };
    var cache = {};
    function ext(u) { return (u.split(/[?#]/)[0].split(".").pop() || "").toLowerCase(); }
    function fix(u) {
      u = new URL(u, document.baseURI).href;
      if (u.indexOf(RAW) !== 0 || !TYPES[ext(u)]) return null;
      return (cache[u] = cache[u] || fetch(u)
        .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.arrayBuffer(); })
        .then(function (b) {
          // Unity's loader resolves StreamingAssets against document.URL, which is "about:srcdoc"
          // inside a game frame and cannot be a base. Use the page's real base for that one call.
          if (/\.loader\.js($|[?#])/i.test(u)) {
            var t = new TextDecoder().decode(b), t2 = t.split("new URL(c.streamingAssetsUrl,document.URL)").join("new URL(c.streamingAssetsUrl,document.baseURI)");
            if (t2 !== t) b = new TextEncoder().encode(t2);
          }
          return URL.createObjectURL(new Blob([b], { type: TYPES[ext(u)] }));
        }));
    }
    function patch(Ctor, prop) {
      var d = Object.getOwnPropertyDescriptor(Ctor.prototype, prop);
      function set(el, v, orig) {
        var p = fix(v);
        if (!p) return orig(v);
        p.then(function (b) { orig(b); }, function () { orig(v); });
      }
      Object.defineProperty(Ctor.prototype, prop, {
        configurable: true,
        get: d.get,
        set: function (v) { var el = this; set(el, v, function (x) { d.set.call(el, x); }); }
      });
      var sa = Ctor.prototype.setAttribute;
      Ctor.prototype.setAttribute = function (n, v) {
        var el = this;
        if (String(n).toLowerCase() === prop) return set(el, v, function (x) { sa.call(el, n, x); });
        return sa.call(el, n, v);
      };
    }
    patch(HTMLScriptElement, "src");
    patch(HTMLLinkElement, "href");

    if (window.GGGS_TRUSTED) return;   // your own mod: no guards, only the typed-script fixes above

    // Link guard: a game may not send the visitor anywhere else.
    // (The About:blank launcher buttons live in the site itself, not in a game, so they still work.)
    function external(h) {
      if (!h) return false;
      h = String(h).trim();
      if (h.charAt(0) === "#" || /^(javascript|blob|data|about):/i.test(h)) return false;
      try { var u = new URL(h, document.baseURI); return u.protocol === "http:" || u.protocol === "https:" || u.protocol === "mailto:" || u.protocol === "tel:"; } catch (e) { return false; }
    }
    window.open = function () { return null; };
    try {
      var ac = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = function () { if (external(this.getAttribute("href"))) return; return ac.apply(this, arguments); };
      var fs = HTMLFormElement.prototype.submit;
      HTMLFormElement.prototype.submit = function () { if (external(this.getAttribute("action"))) return; return fs.apply(this, arguments); };
      HTMLFormElement.prototype.requestSubmit = function () {};
    } catch (e) {}
    document.addEventListener("click", function (e) {
      var a = e.target && e.target.closest && e.target.closest("a[href], area[href]");
      if (a && external(a.getAttribute("href"))) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
    document.addEventListener("submit", function (e) {
      var f = e.target;
      if (f && external(f.getAttribute("action"))) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
    try {
      if (window.navigation && window.navigation.addEventListener) {
        window.navigation.addEventListener("navigate", function (e) {
          if (e.cancelable && !e.destination.sameDocument && external(e.destination.url)) e.preventDefault();
        });
      }
    } catch (e) {}
  }

  // Swap script/stylesheet URLs written in the page for correctly typed copies.
  async function fixStatic(html, pageUrl) {
    const urls = new Set();
    const abs = (u) => new URL(u, pageUrl).href;
    const scan = (re, test) => html.replace(re, (m, a, q, u) => {
      if (test(m) && typed(abs(u))) urls.add(abs(u));
      return m;
    });
    const scriptRe = /(<script\b[^>]*?\bsrc\s*=\s*)(["'])(.*?)\2/gi;
    const linkRe = /(<link\b[^>]*?\bhref\s*=\s*)(["'])(.*?)\2/gi;
    const isCss = (m) => /rel\s*=\s*["']?stylesheet/i.test(m);
    scan(scriptRe, () => true);
    scan(linkRe, isCss);
    const map = {};
    await Promise.all([...urls].map(async (u) => { try { map[u] = await blobUrl(u); } catch (e) {} }));
    const swap = (test) => (m, a, q, u) => (test(m) && map[abs(u)] ? a + q + map[abs(u)] + q : m);
    return html.replace(scriptRe, swap(() => true)).replace(linkRe, swap(isCss));
  }

  // Download a text file. Some school extensions block fetch() but not XMLHttpRequest,
  // so try both, and say exactly what failed.
  async function getText(url) {
    let first;
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error("HTTP " + res.status + " for " + url);
      return await res.text();
    } catch (e) {
      first = e;
      if (/^HTTP \d+/.test(e.message)) throw e;
    }
    try {
      return await new Promise((resolve, reject) => {
        const x = new XMLHttpRequest();
        x.open("GET", url);
        x.onload = () => (x.status >= 200 && x.status < 300 ? resolve(x.responseText) : reject(new Error("HTTP " + x.status + " for " + url)));
        x.onerror = () => reject(new Error("request blocked"));
        x.send();
      });
    } catch (e) {
      throw new Error("Could not load " + url + " (fetch: " + first.message + "; xhr: " + e.message + ")");
    }
  }

  // Fetch an HTML file and point its relative links at the folder it came from.
  async function getPage(url) {
    let html = await getText(url);
    html = await fixStatic(html, url);
    const isOV = /\/Gmas\/OldestView\//.test(url);
    // Ultra Rewrite X reads its options from the page address (?skip=1&hide=1...). A game frame has no
    // address of its own, so hand it that same text instead, in memory only (the files stay unchanged).
    const OV_SEARCH = "?skip=1&hide=1&npc=0&v=147&bot=1&gamemode=1";
    if (isOV) html = html.split("location.search").join("window.__OV_SEARCH");
    const trusted = isOV ? "<script>window.GGGS_TRUSTED=1;window.__OV_SEARCH=" + JSON.stringify(OV_SEARCH) + "<\/script>" : "";
    // Geometry Dash sets its own <base> (its asset CDN) and needs it kept; every other page gets a base at its own folder.
    const ownBase = /\/Gmas\/GD\//.test(url);
    // TEMP debug box for Endless Truck
    const isET = /\/Gmas\/EndlessTruck\//.test(url);
    const dbgTag = isET ? "<script>(" + (function () {
      var box; var lines = [];
      function show(t) {
        lines.push(t); if (lines.length > 40) lines.shift();
        if (!box) { box = document.createElement("pre"); box.id = "ggdbg";
          box.style.cssText = "position:fixed;left:0;right:0;top:0;max-height:45%;overflow:auto;margin:0;padding:4px;background:rgba(0,0,0,.85);color:#0f0;font:10px monospace;z-index:2147483647;white-space:pre-wrap;word-break:break-all";
          (document.body || document.documentElement).appendChild(box); }
        box.textContent = lines.join("\n");
      }
      window.addEventListener("error", function (e) {
        var t = e.target;
        if (t && t !== window && (t.src || t.href)) show("RES FAIL " + (t.src || t.href).slice(0, 120));
        else show("ERR " + e.message + " @" + (e.filename || "").slice(-40) + ":" + e.lineno);
      }, true);
      window.addEventListener("unhandledrejection", function (e) { show("REJ " + (e.reason && (e.reason.stack || e.reason.message || e.reason))); });
      ["error", "warn", "log"].forEach(function (k) { var o = console[k]; console[k] = function () { try { show(k + ": " + [].slice.call(arguments).join(" ").slice(0, 200)); } catch (x) {} return o.apply(console, arguments); }; });
      var xo = XMLHttpRequest.prototype.open;
      XMLHttpRequest.prototype.open = function (m, u) {
        var x = this; x.addEventListener("loadend", function () { if (x.status >= 400 || x.status === 0) show("XHR " + x.status + " " + String(u).slice(0, 100)); });
        return xo.apply(this, arguments);
      };
      var st = HTMLScriptElement.prototype.__lookupSetter__("src");
      show("debug on; base=" + document.baseURI.slice(-40));
      setTimeout(function () { var c = document.getElementById("dlg-webgl-canvas"); var g = c && (c.getContext("webgl") || c.getContext("experimental-webgl")); show("t+4s canvas=" + !!c + " gl=" + !!g + " famobi=" + (typeof window.famobi) + " DLG=" + (typeof window.DLG_WebGLStart)); }, 4000);
    }).toString() + ")()<\/script>" : "";
    // Endless Truck draws its textures into WebGL; images from raw.githubusercontent need CORS mode or WebGL refuses them
    const etFix = isET ? "<style>html,body{width:100%;height:100%;overflow:hidden}#dlg-webgl-canvas{position:fixed!important;left:0;top:0;width:100vw!important;height:100vh!important;display:block}</style><script>(function(){var d=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');Object.defineProperty(HTMLImageElement.prototype,'src',{configurable:true,enumerable:true,get:d.get,set:function(v){try{if(!this.crossOrigin&&!/^(data|blob):/.test(String(v)))this.crossOrigin='anonymous';}catch(e){}d.set.call(this,v);}});})();(function(){['width','height'].forEach(function(p){var d=Object.getOwnPropertyDescriptor(CSSStyleDeclaration.prototype,p);if(!d||!d.set)return;Object.defineProperty(CSSStyleDeclaration.prototype,p,{configurable:true,enumerable:true,get:d.get,set:function(v){if(typeof v==='number'||(typeof v==='string'&&/^[0-9.]+$/.test(v)))v=v+'px';d.set.call(this,v);}});});})();<\/script>" : "";
    const tag = (ownBase ? "" : '<base href="' + new URL("./", url).href + '">') + trusted + dbgTag + etFix + '<script>(' + shim.toString() + ')()<\/script>';
    return /<head[^>]*>/i.test(html)
      ? html.replace(/<head[^>]*>/i, (head) => head + tag)
      : tag + html;
  }

  // Every game runs in a sandboxed frame. It can still run scripts, save its progress,
  // go fullscreen and lock the pointer, but it cannot navigate the site away
  // (no top-level redirects) or open popups, and the guard in shim() blocks links to other sites.
  const SANDBOX = "allow-scripts allow-same-origin allow-forms allow-modals allow-pointer-lock allow-downloads";
  const lock = (frame) => { try { frame.setAttribute("sandbox", SANDBOX); } catch (e) {} };

  // CDNs send .html as plain text, so game frames get their HTML through srcdoc.
  const src = Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype, "src");
  Object.defineProperty(HTMLIFrameElement.prototype, "src", {
    configurable: true,
    get: src.get,
    set(value) {
      const url = new URL(value, document.baseURI).href;
      if (/[?&]gggsPlayer=1/.test(url)) {
        lock(this);
        // The Baldi player is index.html again, with a flag instead of a ?query.
        getPage(BASE + "index.html")
          .then((html) => { this.srcdoc = "<script>window.GGGS_PLAYER=true<\/script>" + html; })
          .catch((err) => { this.srcdoc = "<p>" + err.message + "</p>"; });
      } else if ((url.startsWith(BASE) || url.startsWith(GMAS)) && /\.html($|[?#])/i.test(url)) {
        if (!/\/Gmas\/OldestView\//.test(url)) lock(this);
        getPage(url)
          .then((html) => { this.srcdoc = html; })
          .catch((err) => { this.srcdoc = "<p>" + err.message + "</p>"; });
      } else {
        src.set.call(this, value);
      }
    },
  });

  try {
    const html = await getPage(BASE + "index.html");
    document.open();
    document.write(html);
    document.close();
  } catch (err) {
    document.body.textContent = "Loading failed: " + err.message;
  }
})();
