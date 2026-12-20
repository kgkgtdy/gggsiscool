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
        // Unity's loader resolves StreamingAssets against document.URL (about:srcdoc in a game frame): use the page's real base.
        if (/\.loader\.js($|[?#])/i.test(u)) {
          const t = new TextDecoder().decode(b);
          const t2 = t.split("new URL(c.streamingAssetsUrl,document.URL)").join("new URL(c.streamingAssetsUrl,document.baseURI)");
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
    // It's All Gone (Baldi mod) is made of ES modules that import each other by relative path and through an
    // import map. Served as text/plain from raw.githubusercontent they cannot run, and as separate blob copies
    // their imports would break, so hand them to each other as blob URLs, in memory only (files stay unchanged).
    if (/\/Gmas\/ItsAllGone\//.test(url) && /type="module"/.test(html)) {
      const jsText = (n) => getText(new URL("js/" + n, url).href);
      const mk = (t) => URL.createObjectURL(new Blob([t], { type: "text/javascript" }));
      const three = mk(await jsText("three.module.min.js"));
      const bgu = mk((await jsText("BufferGeometryUtils.js")).split("'three'").join("'" + three + "'"));
      const ui = mk(await jsText("ui.js"));
      const game = (await jsText("game.js"))
        .split("'three'").join("'" + three + "'")
        .split("'./BufferGeometryUtils.js'").join("'" + bgu + "'")
        .split("'./ui.js'").join("'" + ui + "'");
      html = html.replace(/<script type="importmap">[\s\S]*?<\/script>/, "")
        .replace('<script type="module" src="js/game.js"></script>', '<script type="module" src="' + mk(game) + '"></script>');
    }
    html = await fixStatic(html, url);
    const isOV = /\/Gmas\/OldestView\//.test(url);
    // Ultra Rewrite X reads its options from the page address (?skip=1&hide=1...). A game frame has no
    // address of its own, so hand it that same text instead, in memory only (the files stay unchanged).
    const OV_SEARCH = "?skip=1&hide=1&npc=0&v=147&bot=1&gamemode=1";
    if (isOV) html = html.split("location.search").join("window.__OV_SEARCH");
    const trusted = isOV ? "<script>window.GGGS_TRUSTED=1;window.__OV_SEARCH=" + JSON.stringify(OV_SEARCH) + "<\/script>" : "";
    // Geometry Dash sets its own <base> (its asset CDN) and needs it kept; every other page gets a base at its own folder.
    const ownBase = /\/Gmas\/GD\//.test(url);
    const isET = /\/Gmas\/EndlessTruck\//.test(url);
    // Endless Truck draws its textures into WebGL; images from raw.githubusercontent need CORS mode or WebGL refuses them
    const etFix = isET ? "<style>html,body{width:100%;height:100%;overflow:hidden}#dlg-webgl-canvas{position:fixed!important;left:0;top:0;width:100vw!important;height:100vh!important;display:block}</style><script>(function(){var d=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');Object.defineProperty(HTMLImageElement.prototype,'src',{configurable:true,enumerable:true,get:d.get,set:function(v){try{if(!this.crossOrigin&&!/^(data|blob):/.test(String(v)))this.crossOrigin='anonymous';}catch(e){}d.set.call(this,v);}});})();(function(){['width','height'].forEach(function(p){var d=Object.getOwnPropertyDescriptor(CSSStyleDeclaration.prototype,p);if(!d||!d.set)return;Object.defineProperty(CSSStyleDeclaration.prototype,p,{configurable:true,enumerable:true,get:d.get,set:function(v){if(typeof v==='number'||(typeof v==='string'&&/^[0-9.]+$/.test(v)))v=v+'px';d.set.call(this,v);}});});})();<\/script>" : "";
    // Slope: skip the death effect. The marble is the big mesh that is drawn exactly once every frame while you play.
    // When it stops being drawn for two frames, the game restarts at once (self-learning, no game files touched).
    const isSlope = /\/Gmas\/Slope\//.test(url);
    const slopeTag = isSlope ? "<script>(" + (function () {
      var cur = {}, runs = {}, miss = {}, frames = 0, on = true, fired = false;
      var MIN_COUNT = 2304, MIN_RUN = 45, MISS = 2;
      [window.WebGLRenderingContext, window.WebGL2RenderingContext].forEach(function (C) {
        if (!C) return; var p = C.prototype;
        ["drawElements", "drawArrays"].forEach(function (n) {
          var o = p[n]; var idx = n === "drawElements";
          p[n] = function (mode, a, b) {
            var count = idx ? a : b;
            if (count === MIN_COUNT) { var k = n.charAt(4) + mode + ":" + count; cur[k] = (cur[k] || 0) + 1; }
            return o.apply(this, arguments);
          };
        });
      });
      function endFrame() {
        frames++;
        var k;
        for (k in cur) {
          if (cur[k] === 1) { runs[k] = (runs[k] || 0) + 1; miss[k] = 0; }
          else { runs[k] = 0; miss[k] = 0; }
        }
        for (k in runs) {
          if (!(k in cur)) {
            miss[k] = (miss[k] || 0) + 1;
            if (miss[k] >= MISS && runs[k] >= MIN_RUN && on && !fired && frames > 90) {
              fired = true;
              setTimeout(function () { try { location.reload(); } catch (e) {} }, 0);
              return;
            }
            if (miss[k] >= MISS) runs[k] = 0;
          }
        }
        cur = {};
      }
      var raf = window.requestAnimationFrame;
      window.requestAnimationFrame = function (f) { return raf.call(window, function (t) { endFrame(); return f(t); }); };
    }).toString() + ")()<\/script>" : "";
    // T Cubed: keep the screen black while the intro picture and warning screen play (timed from the first drawn frame)
    const isT3 = /\/Gmas\/T3\//.test(url);
    const t3Tag = isT3 ? "<script>(" + (function () {
      var COVER_MS = 8000, started = false, cover;
      function mk() {
        if (cover || !document.body) return;
        cover = document.createElement("div");
        cover.style.cssText = "position:fixed;left:0;top:0;width:100vw;height:100vh;background:#000;z-index:2147483646;pointer-events:none";
        document.body.appendChild(cover);
      }
      function start() {
        if (started) return; started = true; mk();
        setTimeout(function () { if (cover) cover.remove(); }, COVER_MS);
      }
      [window.WebGLRenderingContext, window.WebGL2RenderingContext].forEach(function (C) {
        if (!C) return; var p = C.prototype;
        ["drawElements", "drawArrays"].forEach(function (n) { var o = p[n]; p[n] = function () { start(); return o.apply(this, arguments); }; });
      });
    }).toString() + ")()<\/script>" : "";
    // +1 Obby Tsunami Runner loads its Unity loader from a script it creates itself, so the static-script patch
    // never reaches it. Fetch the loader here, fix its StreamingAssets address in memory, and run it from a blob.
    // The game files stay unchanged.
    if (/\/Gmas\/ObbyTsunami\//.test(url)) {
      // Show Unity's errors in the console instead of a popup, so a harmless one cannot stop the game
      // (the ad stand-ins can raise one), and keep going.
      html = html.split("companyName:").join("errorHandler: function (m, f, l) { console.log('[GGGS Obby error]', m, f, l); return true; }, companyName:");
      html = html.split("script.src = loaderUrl;").join("");
      html = html.split("document.body.appendChild(script);").join(
        "fetch(loaderUrl).then(function (r) { return r.text(); }).then(function (t) {" +
        "t = t.split('new URL(w.streamingAssetsUrl,document.URL)').join('new URL(w.streamingAssetsUrl,document.baseURI)');" +
        "script.src = URL.createObjectURL(new Blob([t], { type: 'text/javascript' }));" +
        "document.body.appendChild(script); });"
      );
    }
    // 69420 | Baldi Mod (Unity) also creates its loader script itself and the loader reads StreamingAssets against
    // document.URL, which cannot be a base in a game frame. Fetch the loader, fix that address in memory (whatever
    // the loader calls its config variable) and run it from a blob. The game files stay unchanged.
    if (/\/Gmas\/Baldi69420\//.test(url)) {
      html = html.split("script.src = loaderUrl;").join("");
      html = html.split("document.body.appendChild(script);").join(
        "fetch(loaderUrl).then(function (r) { return r.text(); }).then(function (t) {" +
        "t = t.replace(/new URL\\((\\w+)\\.streamingAssetsUrl,document\\.URL\\)/g, 'new URL($1.streamingAssetsUrl,document.baseURI)');" +
        "script.src = URL.createObjectURL(new Blob([t], { type: 'text/javascript' }));" +
        "document.body.appendChild(script); });"
      );
    }
    if (/\/Gmas\/GamersMod\//.test(url)) {
      html = html.split("new URL(\"StreamingAssets/aa/WebGL\", location.href)").join("new URL(\"StreamingAssets/aa/WebGL\", document.baseURI)");
      html = html.split("loader.src = 'Build/1.4.loader.js';").join("");

      // temporary GL probe: shows how the camera matrices reach the GPU so a third person hook can be written
      html = html.split("<head>").join("<head><script>(" + (function () {
        var P = (window.__glp = { calls: {}, names: {}, mats: {}, blocks: {}, ubo: {}, t0: Date.now(), n: 0 });
        var nm = new WeakMap();
        function bump(o, k) { o[k] = (o[k] || 0) + 1; }
        function r3(x) { return Math.round(x * 1000) / 1000; }
        function classify(m, i) {
          var a = function (j) { return m[i + j]; };
          var near = function (x, y) { return Math.abs(x - y) < 0.01; };
          var out = [];
          for (var pass = 0; pass < 2; pass++) {
            var T = pass === 1; // transposed layout (row major)
            var g = function (r, c) { return T ? a(r * 4 + c) : a(c * 4 + r); };
            var c0 = Math.hypot(g(0, 0), g(1, 0), g(2, 0)), c1 = Math.hypot(g(0, 1), g(1, 1), g(2, 1)), c2 = Math.hypot(g(0, 2), g(1, 2), g(2, 2));
            if (near(g(3, 0), 0) && near(g(3, 1), 0) && near(g(3, 2), 0) && near(g(3, 3), 1) && near(c0, 1) && near(c1, 1) && near(c2, 1) &&
                Math.abs(g(0, 0) * g(0, 1) + g(1, 0) * g(1, 1) + g(2, 0) * g(2, 1)) < 0.02)
              out.push((T ? "ROW" : "COL") + " VIEW/WORLD pos=" + [r3(g(0, 3)), r3(g(1, 3)), r3(g(2, 3))] + " fwdZ=" + [r3(g(2, 0)), r3(g(2, 1)), r3(g(2, 2))]);
            if (near(g(0, 1), 0) && near(g(1, 0), 0) && near(g(3, 0), 0) && near(g(3, 1), 0) && near(g(3, 3), 0) && Math.abs(Math.abs(g(3, 2)) - 1) < 0.01 && Math.abs(g(0, 0)) > 0.05 && Math.abs(g(1, 1)) > 0.05)
              out.push((T ? "ROW" : "COL") + " PROJ x=" + r3(g(0, 0)) + " y=" + r3(g(1, 1)) + " z2=" + r3(g(2, 2)) + " z3=" + r3(g(2, 3)));
          }
          return out;
        }
        function scan(data, tag) {
          try {
            if (!data || !data.buffer) return;
            if (data.byteLength < 64 || data.byteLength > 1 << 20) return;
            if (data.byteOffset % 4) return;
            var f = new Float32Array(data.buffer, data.byteOffset, data.byteLength >> 2);
            var found = 0;
            for (var i = 0; i + 16 <= f.length && found < 40; i += 4) {
              var c = classify(f, i);
              for (var q = 0; q < c.length; q++) {
                var key = tag + " size=" + data.byteLength + " off=" + (i * 4) + " " + c[q].split(" pos=")[0].split(" x=")[0];
                if (!P.mats[key]) P.mats[key] = { n: 0, ex: c[q] };
                P.mats[key].n++; P.mats[key].ex = c[q]; found++;
              }
            }
          } catch (e) {}
        }
        function hook(proto) {
          if (!proto || proto.__glh) return; proto.__glh = 1;
          var gl = proto;
          var o;
          o = gl.getUniformLocation; gl.getUniformLocation = function (p, n) { var l = o.call(this, p, n); if (l) nm.set(l, n); return l; };
          ["uniformMatrix4fv", "uniform4fv", "uniform3fv", "uniform4f"].forEach(function (fn) {
            var of = gl[fn]; if (!of) return;
            gl[fn] = function (loc) {
              var n = loc && nm.get(loc);
              if (n && /unity_Matrix|glstate|WorldSpaceCamera|ProjectionParams|ScreenParams|CameraToWorld|WorldToCamera|_ViewMatrix|Camera/i.test(n)) {
                bump(P.names, fn + ":" + n);
                if (fn === "uniformMatrix4fv" && arguments[2] && arguments[2].length >= 16 && P.n++ % 50 === 0) P.names["ex " + n] = Array.prototype.slice.call(arguments[2], 0, 16).map(r3).join(",");
              }
              return of.apply(this, arguments);
            };
          });
          o = gl.getUniformBlockIndex; gl.getUniformBlockIndex = function (p, n) { bump(P.blocks, n); return o.call(this, p, n); };
          ["bufferData", "bufferSubData"].forEach(function (fn) {
            var of = gl[fn]; if (!of) return;
            gl[fn] = function (target) {
              try {
                if (target === 0x8A11) { // UNIFORM_BUFFER
                  var d = fn === "bufferData" ? arguments[1] : arguments[2];
                  if (d && d.byteLength) { bump(P.ubo, fn + " " + d.byteLength); if (P.ubo.__s === undefined) P.ubo.__s = 0; if (P.ubo.__s++ % 25 === 0) scan(d, fn); }
                }
              } catch (e) {}
              return of.apply(this, arguments);
            };
          });
        }
        if (window.WebGL2RenderingContext) hook(WebGL2RenderingContext.prototype);
        if (window.WebGLRenderingContext) hook(WebGLRenderingContext.prototype);
        function show() {
          var el = document.getElementById("__glp"); if (!el) { el = document.createElement("pre"); el.id = "__glp"; el.style.cssText = "position:fixed;left:0;top:0;z-index:99999;max-width:100%;max-height:100%;overflow:hidden;margin:0;padding:6px;background:rgba(0,0,0,.82);color:#9f9;font:11px/1.25 monospace;white-space:pre-wrap;pointer-events:none"; (document.body || document.documentElement).appendChild(el); }
          var L = ["GL PROBE (press F9 to hide/show) t=" + Math.round((Date.now() - P.t0) / 1000) + "s"];
          var gl2 = typeof WebGL2RenderingContext !== "undefined";
          L.push("webgl2=" + gl2);
          L.push("BLOCKS: " + Object.keys(P.blocks).join(", "));
          var ub = Object.keys(P.ubo).filter(function (k) { return k !== "__s"; }).sort(function (a, b) { return P.ubo[b] - P.ubo[a]; }).slice(0, 8);
          L.push("UBO uploads: " + ub.map(function (k) { return k + " x" + P.ubo[k]; }).join(" | "));
          L.push("MATRICES FOUND IN UBO DATA:");
          Object.keys(P.mats).slice(0, 14).forEach(function (k) { L.push(" " + k + " x" + P.mats[k].n + " :: " + P.mats[k].ex); });
          L.push("UNIFORM CALLS:");
          Object.keys(P.names).filter(function (k) { return k.indexOf("ex ") !== 0; }).slice(0, 16).forEach(function (k) { L.push(" " + k + " x" + P.names[k] + (P.names["ex " + k.split(":")[1]] ? " ex=" + P.names["ex " + k.split(":")[1]] : "")); });
          el.textContent = L.join("\n");
        }
        setInterval(function () { if (Date.now() - P.t0 > 12000 && !window.__glpHide) show(); }, 2000);
        document.addEventListener("keydown", function (e) { if (e.code === "F9") { window.__glpHide = !window.__glpHide; var el = document.getElementById("__glp"); if (el) el.style.display = window.__glpHide ? "none" : ""; } }, true);
      }).toString() + ")()</script>");
      html = html.split("</body>").join("<script>document.addEventListener('keydown', function (e) {" +
        "if (e.code !== 'Digit3' && e.code !== 'Numpad3') return;" +
        "try { ['Player', 'Player(Clone)', 'PlayerController', 'VehicleManagement', 'Character'].forEach(function (n) { ygGameInstance.SendMessage(n, 'ToggleView'); }); } catch (err) {}" +
        "}, true);</script></body>");
      html = html.split("document.body.appendChild(loader);").join(
        "fetch('Build/1.4.loader.js').then(function (r) { return r.text(); }).then(function (t) {" +
        "t = t.replace(/new URL\\((\\w+)\\.streamingAssetsUrl,document\\.URL\\)/g, 'new URL($1.streamingAssetsUrl,document.baseURI)');" +
        "return fetch('Build/1.4.framework.js.br').then(function (r2) { return r2.text(); }).then(function (fw) {" +
        "config.frameworkUrl = URL.createObjectURL(new Blob([fw], { type: 'text/javascript' }));" +
        "loader.src = URL.createObjectURL(new Blob([t], { type: 'text/javascript' }));" +
        "document.body.appendChild(loader); }); });"
      );
    }
    // +1 Obby Tsunami Runner shows GameMonetize ads inside the game. Block requests to the ad hosts and remove
    // ad frames and scripts as they appear. Nothing in the game files is changed.
    const isObby2 = /\/Gmas\/ObbyTsunami\//.test(url);
    const obbyTag = isObby2 ? "<script>(" + (function () {
      var bad = /api\.gamemonetize\.com|www\.gamemonetize\.com|googlesyndication|doubleclick|googleads|gampad|imasdk\.googleapis\.com|adtrafficquality|googletagmanager|google-analytics|gen_204|s0\.2mdn\.net|2mdn\.net|googlevideo\.com|gvt1\.com|wgplayer|8fat\.com\/(ad|ads)/i;
      var f = window.fetch;
      window.fetch = function (i, n) {
        var u = typeof i === "string" ? i : (i && i.url) || "";
        if (bad.test(u)) return Promise.resolve(new Response("{}", { status: 200, headers: { "Content-Type": "application/json" } }));
        return f.call(this, i, n);
      };
      var sb = navigator.sendBeacon;
      if (sb) navigator.sendBeacon = function (u, d) { if (bad.test(String(u))) return true; return sb.call(navigator, u, d); };
      var o = XMLHttpRequest.prototype.open;
      XMLHttpRequest.prototype.open = function (m, u) {
        var a = [].slice.call(arguments);
        if (bad.test(String(a[1]))) a[1] = "data:application/json,{}";
        return o.apply(this, a);
      };
      function clean(n) {
        if (!n || n.nodeType !== 1) return;
        if ((n.tagName === "IFRAME" || n.tagName === "SCRIPT" || n.tagName === "IMG") && bad.test(n.src || "")) n.remove();
      }
      new MutationObserver(function (ms) {
        ms.forEach(function (m) {
          if (m.type === "attributes") clean(m.target);
          m.addedNodes.forEach(clean);
        });
      }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["src"] });
      // Stand-in for the blocked ad SDK: when the game asks for an ad, report that it closed straight away.
      var closeAd = function () {
        setTimeout(function () {
          try { if (typeof ygGameInstance !== "undefined" && ygGameInstance) ygGameInstance.SendMessage("YG2Instance", "CloseInterAdv"); } catch (e) {}
        }, 100);
      };
      window.sdk = { showBanner: closeAd, showInterstitial: closeAd, showRewardedVideo: closeAd, showRewarded: closeAd };
      // The game waits for the ad SDK to report that the ad has finished. The SDK is blocked, so send that
      // message to the game ourselves once the game instance exists.
      var tries = 0;
      var iv = setInterval(function () {
        tries++;
        try {
          if (typeof ygGameInstance !== "undefined" && ygGameInstance) {
            ygGameInstance.SendMessage("YG2Instance", "CloseInterAdv");
            clearInterval(iv);
          }
        } catch (e) {}
        if (tries > 200) clearInterval(iv);
      }, 500);
    }).toString() + ")()<\/script>" : "";
    // Euro Cargo loads an ad SDK (api.distributegames.com, the old GameMonetize host) from inside the game. Block it and
    // the ad hosts, and answer its ad calls with "ad finished" so the game keeps running. Game files stay unchanged.
    const isEuro = /\/Gmas\/EuroCargo\//.test(url);
    const euroTag = isEuro ? "<script>(" + (function () {
      var bad = /distributegames|gamemonetize|googlesyndication|doubleclick|googleads|gampad|imasdk\.googleapis\.com|adtrafficquality|googletagmanager|google-analytics|gen_204|2mdn\.net|googlevideo\.com|wgplayer/i;
      var f = window.fetch;
      window.fetch = function (i, n) {
        var u = typeof i === "string" ? i : (i && i.url) || "";
        if (bad.test(u)) return Promise.resolve(new Response("{}", { status: 200, headers: { "Content-Type": "application/json" } }));
        return f.call(this, i, n);
      };
      var o = XMLHttpRequest.prototype.open;
      XMLHttpRequest.prototype.open = function (m, u) {
        var a = [].slice.call(arguments);
        if (bad.test(String(a[1]))) a[1] = "data:application/json,{}";
        return o.apply(this, a);
      };
      var sb = navigator.sendBeacon;
      if (sb) navigator.sendBeacon = function (u, d) { if (bad.test(String(u))) return true; return sb.call(navigator, u, d); };
      var ce = Document.prototype.createElement;
      Document.prototype.createElement = function (t) {
        var el = ce.apply(this, arguments);
        if (String(t).toLowerCase() === "script") {
          var d = Object.getOwnPropertyDescriptor(HTMLScriptElement.prototype, "src");
          Object.defineProperty(el, "src", { configurable: true, get: function () { return d.get.call(el); },
            set: function (v) { d.set.call(el, bad.test(String(v)) ? "data:text/javascript," : v); } });
        }
        return el;
      };
      new MutationObserver(function (ms) {
        ms.forEach(function (m) {
          m.addedNodes.forEach(function (n) {
            if (n.nodeType === 1 && (n.tagName === "IFRAME" || n.tagName === "SCRIPT" || n.tagName === "IMG") && bad.test(n.src || "")) n.remove();
          });
        });
      }).observe(document.documentElement, { childList: true, subtree: true });
      var done = function () {
        setTimeout(function () {
          try { if (window.gameInstance) window.gameInstance.SendMessage("DistributeGames", "ResumeGame"); } catch (e) {}
        }, 100);
      };
      window.sdk = { showBanner: done, showInterstitial: done, showRewardedVideo: done, showRewarded: done };
    }).toString() + ")()<\/script>" : "";
    // -b checks that the page host resolves to its author's server by asking dns.google. Answer that one lookup
    // in the page with the address it expects. The game files stay unchanged.
    const isMinusB = /\/Gmas\/MinusB\//.test(url);
    const minusBTag = isMinusB ? "<script>(" + (function () {
      var re = /^https?:\/\/dns\.google\/resolve\?/i;
      var reply = JSON.stringify({ Status: 0, TC: false, RD: true, RA: true, AD: false, CD: false,
        Question: [{ name: "x.", type: 1 }], Answer: [{ name: "x.", type: 1, TTL: 300, data: "205.209.125.106" }] });
      var f = window.fetch;
      window.fetch = function (i, n) {
        var u = typeof i === "string" ? i : (i && i.url) || "";
        if (re.test(u)) return Promise.resolve(new Response(reply, { status: 200, headers: { "Content-Type": "application/dns-json" } }));
        return f.call(this, i, n);
      };
      var o = XMLHttpRequest.prototype.open;
      XMLHttpRequest.prototype.open = function (m, u) {
        var a = [].slice.call(arguments);
        if (re.test(String(a[1]))) { a[0] = "GET"; a[1] = "data:application/json," + encodeURIComponent(reply); }
        return o.apply(this, a);
      };
    }).toString() + ")()<\/script>" : "";
    const tag = (ownBase ? "" : '<base href="' + new URL("./", url).href + '">') + trusted + obbyTag + euroTag + minusBTag + etFix + slopeTag + t3Tag + '<script>(' + shim.toString() + ')()<\/script>';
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
