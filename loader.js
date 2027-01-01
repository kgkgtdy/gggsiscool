// Loads the whole site (index.html) from GitHub into the current page.
(async () => {
  const REPO = "kgkgtdy/gggsiscool";
  const GMAS = "https://raw.githubusercontent.com/kgkgtdy/GmasGggs/main/";
  const GMAS2 = "https://raw.githubusercontent.com/kgkgtdy/GmasGggs2/main/"; // second games repo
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

  // Eaglercraft's scripts find their own folder through document.currentScript, which is empty inside the game frame.
  // Their text is inlined here with the folder written in (game files unchanged).
  async function inlineEaglercraft(url, html) {
    const abs = (p) => new URL(p, url).href;
    const joinUrl = abs("join/eagler-join.js");
    const classUrl = abs("classes.js");
    const joinText = await getText(joinUrl);
    const classText = await getText(classUrl);
    const j = joinText.replace("var script = document.currentScript;", () => "var script = { src: " + JSON.stringify(joinUrl) + " };");
    const c = classText.replace("document.currentScript ? document.currentScript.src : location.href", () => JSON.stringify(classUrl));
    if (j === joinText || c === classText) throw new Error("Eaglercraft scripts changed; cannot load");
    const wasmFix = "(function(){var bytes=function(src){return Promise.resolve(src).then(function(r){return r.arrayBuffer()})};WebAssembly.compileStreaming=function(src,o){return bytes(src).then(function(b){return WebAssembly.compile(b,o)})};WebAssembly.instantiateStreaming=function(src,imp){return bytes(src).then(function(b){return WebAssembly.instantiate(b,imp)})};})();";
    const worker = 'new Worker(url("classes.js"), { name: "IntegratedServer" })';
    if (!c.includes(worker)) throw new Error("Eaglercraft worker changed; cannot load");
    const workerSource = wasmFix + c;
    const page = c.split(worker).join('new Worker(URL.createObjectURL(new Blob([window.__eaglerSource], { type: "text/javascript" })), { name: "IntegratedServer" })');
    return html
      .replace(/<script src="join\/eagler-join\.js"><\/script>/, () => "<script>" + j + "<\/script>")
      .replace(/<script src="classes\.js\?v=[^"]*"[^>]*><\/script>/, () => "<script>window.__eaglerSource=" + JSON.stringify(workerSource) + ";<\/script><script>" + wasmFix + "<\/script><script>" + page + "<\/script>");
  }

  // Fetch an HTML file and point its relative links at the folder it came from.
  async function getPage(url) {
    let html = await getText(url);
    if (/\/Gmas\/Eaglercraft\//.test(url)) html = await inlineEaglercraft(url, html);
    // It's All Gone (Baldi mod) is made of ES modules that import each other by relative path and through an
    // import map. Served as text/plain from raw.githubusercontent they cannot run, and as separate blob copies
    // their imports would break, so hand them to each other as blob URLs, in memory only (files stay unchanged).
    if (/\/Gmas\/(ItsAllGone|ItsAllGoneRealistic|PortalClicky)\//.test(url) && /type="module"/.test(html)) {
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
    if (/\/Gmas\/(GamersMod|GModRealistic|Molcity)\//.test(url)) {
      let controls = false;
      try { controls = localStorage.getItem("gggs-mobile-controls") === "1"; } catch (e) {}
      if (controls) html = html.split("const mobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);").join("const mobile = false;");
    }
    if (/\/Gmas\/(GModRealistic|Molcity)\//.test(url)) {
      html = html.split("companyName: 'DefaultCompany',").join("companyName: 'DefaultCompany', devicePixelRatio: matchMedia('(pointer: coarse)').matches ? 1 : window.devicePixelRatio,");
    }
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
    // Connecticut Backrooms is a Brotli Unity build, and raw.githubusercontent cannot say that its files are compressed.
    // Use the unpacked wasm and framework copies next to them. The data is over GitHub's 100 MB file limit when
    // unpacked, so it is kept as three gzip pieces that are joined and unpacked here. The loader also reads
    // StreamingAssets against document.URL, which cannot be a base in a game frame. All of this happens in memory.
    if (/\/Gmas\/ConnecticutBackrooms\//.test(url)) {
      html = html.split('.wasm.br"').join('.wasm"').split('.framework.js.br"').join('.framework.js"');
      html = html.split("script.src = loaderUrl;").join("");
      const boot = function () {
        var note = document.createElement("div");
        note.style.cssText = "position:fixed;left:0;right:0;top:12px;text-align:center;font:600 16px system-ui,sans-serif;color:#222;z-index:9999";
        document.body.appendChild(note);
        var got = 0;
        var need = function (u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(u + " " + r.status); return r; }); };
        var part = function (i) {
          return need(buildUrl + "/Connecticut Backrooms.data.gz.part" + i).then(function (r) {
            var rd = r.body.getReader(), chunks = [];
            return rd.read().then(function step(x) {
              if (x.done) return new Blob(chunks);
              chunks.push(x.value); got += x.value.length;
              note.textContent = "Downloading game... " + Math.round(got / 1048576) + " / 89 MB";
              return rd.read().then(step);
            });
          });
        };
        var js = function (x) { return URL.createObjectURL(new Blob([x], { type: "text/javascript" })); };
        Promise.all([need(loaderUrl).then(function (r) { return r.text(); }), need(config.frameworkUrl).then(function (r) { return r.text(); }), part(0), part(1), part(2)]).then(function (t) {
          note.textContent = "Unpacking...";
          return new Response(new Blob([t[2], t[3], t[4]]).stream().pipeThrough(new DecompressionStream("gzip"))).blob().then(function (data) {
            config.dataUrl = URL.createObjectURL(data);
            config.frameworkUrl = js(t[1]);
            script.src = js(t[0].replace(/new URL\((\w+)\.streamingAssetsUrl,document\.URL\)/g, "new URL($1.streamingAssetsUrl,document.baseURI)"));
            note.remove();
            document.body.appendChild(script);
          });
        }).catch(function (e) { note.textContent = "Could not load the game: " + e.message; });
      };
      html = html.split("document.body.appendChild(script);").join("(" + boot.toString() + ")();");
    }
    // -YELLOWDOORLOCK is a Brotli Unity build. Use the unpacked copies next to the original files, and give the loader a
    // usable base for StreamingAssets inside the game frame. All of this happens in memory.
    if (/\/Gmas\/(MinusYellowDoorLock|67Plus1Minus1|BaldiPortalGun|ffnkaeskjfhjsjhfas|ffnkaeskjfhjsjhfasRemastered|BaldiPlus0147)\//.test(url)) {
      html = html.split('.data.br"').join('.data"').split('.wasm.br"').join('.wasm"').split('.framework.js.br"').join('.framework.js"');
      html = html.split("script.src = loaderUrl;").join("");
      const bootLock = function () {
        var js = function (x) { return URL.createObjectURL(new Blob([x], { type: "text/javascript" })); };
        var text = function (u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(u + " " + r.status); return r.text(); }); };
        Promise.all([text(loaderUrl), text(config.frameworkUrl)]).then(function (t) {
          var fw = t[1];
          var fwMark = 'Module["preRun"].push(function(){var unityFileSystemInit';
          var fwText = 'Module["preRun"].push(function(){var base=Module["streamingAssetsUrl"];if(!base)return;["Subtitles_En.json","Subtitles_Fr.json","credits.txt","licenses.txt"].forEach(function(name){try{var url=base+"/"+name;var xhr=new XMLHttpRequest;xhr.open("GET",url,false);xhr.overrideMimeType("text/plain; charset=utf-8");xhr.send(null);if(xhr.status!==200)return;var full=("/"+url).replace(/\\/{2,}/g,"/");var dir=full.substring(0,full.lastIndexOf("/"));FS.createPath("/",dir.substring(1),true,true);FS.writeFile(full,xhr.responseText,{encoding:"utf8"})}catch(e){console.warn("StreamingAssets preload failed for "+name,e)}})});';
          if (/BaldiPlus0147/.test(document.baseURI)) fw = fw.split(fwMark).join(fwText + fwMark);
          config.frameworkUrl = js(fw);
          script.src = js(t[0].replace(/new URL\((\w+)\.streamingAssetsUrl,document\.URL\)/g, "new URL($1.streamingAssetsUrl,document.baseURI)"));
          // 67+1-1: Unity must not keep its files in the browser cache.
          if (/67Plus1Minus1|BaldiPortalGun|ffnkaeskjfhjsjhfas|BaldiPlus0147/.test(document.baseURI)) config.cacheControl = function () { return "no-store"; };
          if (/BaldiPortalGun/.test(document.baseURI) && matchMedia("(pointer: coarse)").matches) config.devicePixelRatio = 0.5;
          document.body.appendChild(script);
        }).catch(function (e) { alert("Could not load the game: " + e.message); });
      };
      html = html.split("document.body.appendChild(script);").join("(" + bootLock.toString() + ")();");
    }
    if (/\/Gmas\/(DreamThreshold|LiminalLine|Baldi1999)\//.test(url)) {
      html = html.split("script.src = loaderUrl;").join("");
      const bootDream = function () {
        var get = function (u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(u + " " + r.status); return r; }); };
        // The Liminal Line's custom font draws nothing on the web, so its creator returns null and the labels use the built-in font.
        var fixFont = function (buffer) {
          var at = 1851109, was = "0041b2959d012d00004504404188e0f00010d80f41b2959d0141013a00000b4188e0f00028020010e10c220220002001200110d23620020b", bytes = new Uint8Array(buffer, 0, buffer.byteLength);
          if (bytes.length < at + 56) return;
          for (var i = 0; i < 56; i++) if (bytes[at + i] !== parseInt(was.substr(2 * i, 2), 16)) return;
          bytes.fill(1, at, at + 56);
          bytes.set([0x00, 0x41, 0x00, 0x0f], at);
          bytes[at + 55] = 0x0b;
        };
        var lightCarts = function (buffer) {
          var was = [0x43, 0xae, 0x47, 0xe1, 0x3d, 0x41, 0x01, 0x41, 0x00, 0x10], bytes = new Uint8Array(buffer), found = [];
          for (var i = bytes.indexOf(0x43); i >= 0; i = bytes.indexOf(0x43, i + 1)) {
            var j = 1;
            while (j < was.length && bytes[i + j] === was[j]) j++;
            if (j === was.length) found.push(i);
          }
          if (found.length === 1) new DataView(buffer).setFloat32(found[0] + 1, 0.34, true);
          else console.warn("cart patch skipped", found.length);
        };
        // The Liminal Line: furniture and tunnels are cut into very small triangles for lighting, which runs the web build
        // out of memory. Make those cuts bigger.
        var slimLight = function (buffer) {
          var bytes = new Uint8Array(buffer), view = new DataView(buffer);
          var find = function (edge, room, call) {
            var was = [0x43, 0, 0, 0, 0, 0x41, room, 0x41, 0x00, 0x10].concat(call), found = [];
            var f = new DataView(new ArrayBuffer(4));
            f.setFloat32(0, edge, true);
            for (var k = 0; k < 4; k++) was[1 + k] = f.getUint8(k);
            for (var i = bytes.indexOf(0x43); i >= 0; i = bytes.indexOf(0x43, i + 1)) {
              var j = 1;
              while (j < was.length && bytes[i + j] === was[j]) j++;
              if (j === was.length) found.push(i);
            }
            return found;
          };
          var furniture = find(0.09, 1, []);
          if (furniture.length !== 1) { console.warn("light patch skipped", furniture.length); return; }
          var call = [], at = furniture[0] + 10;
          do { call.push(bytes[at]); } while (bytes[at++] & 0x80);
          var tunnels = find(0.55, 0, call);
          view.setFloat32(furniture[0] + 1, 0.3, true);
          if (tunnels.length === 2) tunnels.forEach(function (i) { view.setFloat32(i + 1, 0.85, true); });
          else console.warn("tunnel patch skipped", tunnels.length);
        };
        var randomStops = function (buffer) {
          var was = [0x41, 0x01, 0x3a, 0x00, 0x00, 0x41, 0xea, 0x00, 0x0f, 0x0b], bytes = new Uint8Array(buffer), found = [];
          for (var i = bytes.indexOf(0x41); i >= 0; i = bytes.indexOf(0x41, i + 1)) {
            var j = 1;
            while (j < was.length && bytes[i + j] === was[j]) j++;
            if (j === was.length) found.push(i);
          }
          if (found.length === 1) bytes.fill(0x01, found[0] + 5, found[0] + 9);
          var find = function (seq, from, step) {
            for (var i = from; i >= 0 && i < bytes.length; i += step) {
              var j = 0;
              while (j < seq.length && bytes[i + j] === seq[j]) j++;
              if (j === seq.length) return i;
            }
            return -1;
          };
          var airport = [0x42, 0x80, 0x80, 0xe0, 0x9c, 0x84, 0x0d];
          var mark = find(airport, 0, 1);
          if (mark < 0 || find(airport, mark + 1, 1) >= 0) return;
          var from = find([0x20, 0x00, 0x28, 0x02, 0x18, 0x21], mark, -1), to = find([0x20, 0x00, 0x43, 0x00, 0x00, 0x7a, 0x44], mark, 1);
          if (from >= 0 && mark - from < 40 && to > mark && to - mark < 200) bytes.fill(0x01, from, to);
        };
        // The Liminal Line: room for two more carts (10 instead of 8), and your own train car is free.
        var longTrain = function (buffer) {
          var sites = [
            ["01220128020c41084e0440410021", 6, "410a"],
            ["01220128020c41084e0440200041", 6, "410a"],
            ["85013a00c0014108410120032802", 6, "410a"],
            ["4c1b2202200241084e1b0541010b", 6, "410a"],
            ["41014c1b2201410848210241d0e7", 6, "410a"],
            ["10dfa4012001410820021b220721", 6, "410a"],
            ["003602282002410836026c200320", 6, "410a"],
            ["01410010d44341074a0d0041d0e7", 6, "4109"],
            ["022802002204418fce004c0440200341", 6, "41ffff7f"],
            ["040b200220044190ce006b36020041d0", 6, "41808000"],
            ["03480d0020054190ce0036026c200541", 6, "41808000"],
            ["0036021020024190ce0036026c200320", 6, "41808000"]
          ];
          var bytes = new Uint8Array(buffer), found = [];
          var num = function (h) { return h.match(/../g).map(function (x) { return parseInt(x, 16); }); };
          sites.forEach(function (s) {
            var p = num(s[0]), at = -1, n = 0;
            for (var i = bytes.indexOf(p[0]); i >= 0 && n < 2; i = bytes.indexOf(p[0], i + 1)) {
              var j = 1;
              while (j < p.length && bytes[i + j] === p[j]) j++;
              if (j === p.length) { at = i; n++; }
            }
            if (n === 1) found.push([at + s[1], num(s[2])]);
          });
          if (found.length !== sites.length) { console.warn("train patch skipped", found.length); return; }
          found.forEach(function (f) { bytes.set(f[1], f[0]); });
        };
        // The Liminal Line: stops sat 260 m apart, too close for a long train, so one stop blocked the next from being built.
        var wideStops = function (buffer) {
          var bytes = new Uint8Array(buffer), p = "020c2003200b4300008243922004410374".match(/../g).map(function (x) { return parseInt(x, 16); }), at = -1, n = 0;
          for (var i = bytes.indexOf(p[0]); i >= 0 && n < 2; i = bytes.indexOf(p[0], i + 1)) {
            var j = 1;
            while (j < p.length && bytes[i + j] === p[j]) j++;
            if (j === p.length) { at = i; n++; }
          }
          if (n !== 1) { console.warn("stop spacing patch skipped", n); return; }
          new DataView(buffer).setFloat32(at + 7, 420, true);
        };
        var unzip = function (u, type) {
          return get(u).then(function (r) { return new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(); })
            .then(function (b) { if (u === config.codeUrl && /LiminalLine/.test(u)) { lightCarts(b); slimLight(b); randomStops(b); longTrain(b); wideStops(b); } if (u === config.codeUrl) fixFont(b); return URL.createObjectURL(new Blob([b], { type: type })); });
        };
        Promise.all([
          get(loaderUrl).then(function (r) { return r.text(); }),
          unzip(config.dataUrl, "application/octet-stream"),
          unzip(config.frameworkUrl, "text/javascript"),
          unzip(config.codeUrl, "application/wasm")
        ]).then(function (t) {
          config.dataUrl = t[1];
          config.frameworkUrl = t[2];
          var liminal = /LiminalLine/.test(config.codeUrl);
          config.codeUrl = t[3];
          config.cacheControl = function () { return "no-store"; };
          config.devicePixelRatio = liminal ? 0.7 : 1;
          if (liminal) config.autoSyncPersistentDataPath = true;
          script.src = URL.createObjectURL(new Blob([t[0].replace(/new URL\((\w+)\.streamingAssetsUrl,document\.URL\)/g, "new URL($1.streamingAssetsUrl,document.baseURI)")], { type: "text/javascript" }));
          document.body.appendChild(script);
        }).catch(function (e) { alert("Could not load the game: " + e.message); });
      };
      html = html.split("document.body.appendChild(script);").join("(" + bootDream.toString() + ")();");
    }
    // The Liminal Line: give the graphics chip a rest between passenger AI lines.
    if (/\/Gmas\/LiminalLine\//.test(url)) {
      const paceTalk = function () {
        var talk, last = 0;
        Object.defineProperty(window, "liminalTalk", { configurable: true, get: function () { return talk; }, set: function (v) {
          talk = v;
          v.jobs.shift = function () {
            if (Date.now() - last < 8000 || !this.length) return undefined;
            last = Date.now();
            return Array.prototype.shift.call(this);
          };
        } });
      };
      html = html.replace(/<head[^>]*>/i, function (h) { return h + '<script>(' + paceTalk.toString() + ')()<\/script>'; });
    }
    // The Liminal Line: Safari refuses mouse lock without a click, and Unity reports that as a crash popup.
    if (/\/Gmas\/LiminalLine\//.test(url)) {
      const calmLock = function () {
        var real = Element.prototype.requestPointerLock;
        if (real) Element.prototype.requestPointerLock = function () {
          try {
            var asked = real.apply(this, arguments);
            return asked && asked.catch ? asked.catch(function () {}) : asked;
          } catch (error) { console.warn(error); }
        };
        var show = function (message) {
          var text = String(message && message.stack || message);
          if (/pointer ?lock|requestPointerLock|NotAllowedError|SecurityError|WrongDocumentError/i.test(text)) return;
          var box = document.getElementById("liminal-error");
          if (!box) {
            if (!document.body) return;
            box = document.createElement("div");
            box.id = "liminal-error";
            box.style.cssText = "position:fixed;left:10px;right:10px;bottom:10px;max-height:45%;overflow:auto;z-index:2147483647;background:#200;color:#fdd;border:2px solid #f55;border-radius:8px;padding:10px;font:12px Menlo,monospace;white-space:pre-wrap;user-select:text;-webkit-user-select:text";
            document.body.appendChild(box);
          }
          if (box.textContent.length < 6000) box.textContent += text.slice(0, 2500) + "\n\n";
        };
        window.alert = function (message) { console.warn(message); show(message); };
        window.addEventListener("error", function (e) { show(e.error || e.message); });
        window.addEventListener("unhandledrejection", function (e) { show(e.reason); });
        var log = console.error;
        console.error = function () { show(Array.prototype.join.call(arguments, " ")); return log.apply(console, arguments); };
      };
      html = html.replace(/<head[^>]*>/i, function (h) { return h + '<script>(' + calmLock.toString() + ')()<\/script>'; });
      const liminalNet = function () {
        var URLS = ["wss://broker.emqx.io:8084/mqtt", "wss://broker.hivemq.com:8884/mqtt"];
        var enc = new TextEncoder(), dec = new TextDecoder();
        var me = Array.from(crypto.getRandomValues(new Uint8Array(6)), function (b) { return b.toString(16).padStart(2, "0"); }).join("");
        var socks = [], room = "", role = "off", seq = 0, inbox = [], peers = {}, ping = 0, found = false;
        var button, panel, nameIn, codeIn, info, lobby, inside, codeBox;
        function str(s) { var b = enc.encode(s); return [b.length >> 8, b.length & 255].concat(Array.from(b)); }
        function packet(head, body) {
          var n = body.length, left = n, len = [];
          do { var d = left % 128; left = Math.floor(left / 128); len.push(left ? d | 128 : d); } while (left);
          var out = new Uint8Array(1 + len.length + n);
          out.set([head].concat(len)); out.set(body, 1 + len.length);
          return out;
        }
        function myName() { return (nameIn && nameIn.value || "").replace(/[\t\n<>]/g, "").trim().slice(0, 14) || "Rider " + me.slice(0, 3); }
        function publish(o) {
          if (!room) return;
          o.i = me; o.n = myName(); o.q = ++seq;
          var p = packet(0x30, str(room + "/" + me).concat(Array.from(enc.encode(JSON.stringify(o)))));
          socks.forEach(function (s) { if (s.up) s.ws.send(p); });
        }
        function push(from, name, data) {
          var kind = data.charAt(0);
          if (from !== "!" && (kind === "S" || kind === "P" || kind === "W" || kind === "T")) {
            inbox = inbox.filter(function (m) { return !(m.from === from && m.kind === kind); });
          }
          inbox.push({ from: from, kind: kind, text: from + "\t" + name + "\t" + data });
          if (inbox.length > 300) inbox.shift();
        }
        function receive(m) {
          if (!m || m.i === me || typeof m.i !== "string" || !/^[0-9a-f]{12}$/.test(m.i)) return;
          var peer = peers[m.i] || (peers[m.i] = { seen: {}, order: [], last: {} });
          if (m.bye) { delete peers[m.i]; push("!", "", "bye\t" + m.i); paint(); return; }
          if (typeof m.d !== "string" || peer.seen[m.q]) return;
          peer.seen[m.q] = 1; peer.order.push(m.q);
          if (peer.order.length > 400) delete peer.seen[peer.order.shift()];
          var kind = m.d.charAt(0);
          if (kind === "S" || kind === "P" || kind === "W" || kind === "T") {
            if (m.q < (peer.last[kind] || 0)) return;
            peer.last[kind] = m.q;
          }
          peer.at = Date.now();
          if (kind === "W") found = true;
          push(m.i, String(m.n || "Rider").replace(/[\t\n<>]/g, "").slice(0, 14), m.d);
          paint();
        }
        function open(i) {
          var s = { up: false, buf: new Uint8Array(0), dead: false, ws: new WebSocket(URLS[i], "mqtt") };
          socks[i] = s; s.ws.binaryType = "arraybuffer";
          s.ws.onopen = function () { s.ws.send(packet(0x10, str("MQTT").concat([4, 2, 0, 60], str("ll" + me + i)))); };
          s.ws.onclose = function () { s.up = false; paint(); if (!s.dead) setTimeout(function () { if (!s.dead && socks[i] === s) open(i); }, 3000); };
          s.ws.onmessage = function (e) {
            var a = new Uint8Array(e.data), b = new Uint8Array(s.buf.length + a.length);
            b.set(s.buf); b.set(a, s.buf.length); s.buf = b;
            for (;;) {
              var n = 0, mul = 1, j = 1, d;
              do { if (j >= s.buf.length) return; d = s.buf[j++]; n += (d & 127) * mul; mul *= 128; } while (d & 128 && j < 5);
              if (n > 262144) { s.ws.close(); return; }
              if (s.buf.length < j + n) return;
              var type = s.buf[0] >> 4, body = s.buf.subarray(j, j + n);
              if (type === 2 && body[1] === 0) { s.ws.send(packet(0x82, [0, 1].concat(str(room + "/+"), [0]))); s.up = true; paint(); }
              else if (type === 3) {
                var skip = body[0] << 8 | body[1];
                try { receive(JSON.parse(dec.decode(body.subarray(2 + skip)))); } catch (error) {}
              }
              s.buf = s.buf.slice(j + n);
            }
          };
        }
        function leave() {
          if (!room) return;
          publish({ bye: 1 });
          socks.forEach(function (s) { s.dead = true; s.ws.close(); });
          socks = []; room = ""; role = "off"; peers = {}; inbox = []; found = false;
          clearInterval(ping);
          push("!", "", "off");
          paint();
        }
        function enter(code, as) {
          leave();
          inbox = [];
          role = as; room = "gggs/liminal/v1/" + code; codeBox.textContent = code;
          try { localStorage.setItem("gggs-liminal-name", nameIn.value); } catch (error) {}
          push("!", "", as);
          open(0); open(1);
          ping = setInterval(function () { socks.forEach(function (s) { if (s.up) s.ws.send(new Uint8Array([0xc0, 0])); }); }, 25000);
          paint();
        }
        function paint() {
          if (!panel) return;
          var now = Date.now(), count = Object.keys(peers).filter(function (k) { return now - peers[k].at < 12000; }).length;
          var up = socks.some(function (s) { return s.up; });
          lobby.style.display = room ? "none" : "";
          inside.style.display = room ? "" : "none";
          button.textContent = room ? "👥 " + (count + 1) : "👥 Multiplayer";
          if (!room) return;
          info.textContent = !up ? "Connecting..." : role === "host" ? "Your train. Friends here: " + count + ". Keep this tab open and visible." :
            found ? "You are on your friend's train." : "Looking for that room...";
        }
        function make(tag, parent, text, css) {
          var el = document.createElement(tag);
          if (text) el.textContent = text;
          el.style.cssText = css || "";
          parent.appendChild(el);
          return el;
        }
        function toggle(show) {
          panel.style.display = show ? "" : "none";
          if (show && document.exitPointerLock) document.exitPointerLock();
        }
        function build() {
          var btn = "display:block;width:100%;margin-top:8px;padding:9px;border:0;border-radius:6px;color:#14100a;background:#ffb53a;font:700 14px Georgia,serif;cursor:pointer";
          var box = "display:block;width:100%;box-sizing:border-box;margin-top:8px;padding:8px;border-radius:6px;border:1px solid #6b5a35;background:#0d0b07;color:#ffe9bd;font:14px Georgia,serif";
          button = make("button", document.body, "👥 Multiplayer", "position:fixed;right:10px;top:10px;z-index:2147483647;padding:7px 12px;border-radius:8px;border:1px solid #6b5a35;background:rgba(10,8,4,.75);color:#ffd36b;font:700 13px Georgia,serif;cursor:pointer");
          panel = make("div", document.body, "", "position:fixed;right:10px;top:52px;z-index:2147483647;width:230px;padding:12px;border-radius:10px;border:1px solid #6b5a35;background:rgba(18,14,8,.95);color:#ffe9bd;font:13px Georgia,serif;display:none");
          make("div", panel, "Ride together", "font:700 16px Georgia,serif;color:#ffb53a");
          nameIn = make("input", panel, "", box); nameIn.placeholder = "Your name"; nameIn.maxLength = 14;
          try { nameIn.value = localStorage.getItem("gggs-liminal-name") || ""; } catch (error) {}
          lobby = make("div", panel);
          make("button", lobby, "Create a room", btn).onclick = function () {
            var letters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
            enter(Array.from(crypto.getRandomValues(new Uint8Array(6)), function (b) { return letters[b % 32]; }).join(""), "host");
          };
          codeIn = make("input", lobby, "", box); codeIn.placeholder = "Room code"; codeIn.maxLength = 6; codeIn.style.textTransform = "uppercase";
          make("button", lobby, "Join", btn).onclick = join;
          inside = make("div", panel, "", "display:none");
          codeBox = make("div", inside, "", "margin-top:8px;font:700 26px Menlo,monospace;letter-spacing:3px;color:#8dff9a;text-align:center;user-select:text;-webkit-user-select:text");
          info = make("div", inside, "", "margin-top:6px;line-height:1.35");
          make("button", inside, "Leave room", btn).onclick = leave;
          button.onclick = function () { toggle(panel.style.display === "none"); };
          paint();
          setInterval(paint, 2000);
        }
        function join() {
          var code = codeIn.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
          if (code.length === 6) enter(code, "join"); else codeIn.value = "";
        }
        ["keydown", "keyup", "keypress"].forEach(function (type) {
          window.addEventListener(type, function (e) {
            if (e.target && e.target.tagName === "INPUT" && panel && panel.contains(e.target)) {
              e.stopImmediatePropagation();
              if (type === "keydown" && e.key === "Enter" && e.target === codeIn) join();
              if (type === "keydown" && e.key === "Escape") toggle(false);
            } else if (panel && type === "keydown" && e.code === "KeyM" && !e.repeat && !window.liminalTyping) toggle(panel.style.display === "none");
          }, true);
        });
        window.addEventListener("pagehide", leave);
        window.LIMINAL_GALLERY = "https://liminal-gallery.googoogagasanta.workers.dev";
        window.liminalNet = {
          send: function (data) { publish({ d: data }); },
          take: function () { if (!panel && document.body) build(); var m = inbox.shift(); return m ? m.text : ""; }
        };
      };
      html = html.replace(/<head[^>]*>/i, function (h) { return h + '<script>(' + liminalNet.toString() + ')()<\/script>'; });
    }
    // 67+1-1's page is a fixed 960x600 box. Make it fill its frame so fullscreen works (in memory only).
    if (/\/Gmas\/(67Plus1Minus1|BaldiPortalGun|DreamThreshold|LiminalLine|ffnkaeskjfhjsjhfas|ffnkaeskjfhjsjhfasRemastered|Baldi1999|BaldiPlus0147)\//.test(url)) {
      html = html.replace("</head>", "<style>html,body{width:100%;height:100%;overflow:hidden;background:#000}" +
        "#unity-container{position:fixed!important;left:0!important;top:0!important;width:100%!important;height:100%!important;transform:none!important}" +
        "#unity-fullscreen-container{width:100%!important;height:100%!important}#unity-footer{display:none!important}</style></head>");
    }
    if (/\/Gmas\/GModStudio\//.test(url)) {
      html = html.replace("<head>", "<head><script>(function(){var ce=document.createElement.bind(document),d=Object.getOwnPropertyDescriptor(HTMLScriptElement.prototype,'src');document.createElement=function(t){var e=ce.apply(document,arguments);if(String(t).toLowerCase()==='script'){Object.defineProperty(e,'src',{configurable:true,get:function(){return d.get.call(this)},set:function(v){var s=this,u=new URL(v,document.baseURI).href;fetch(u).then(function(r){if(!r.ok)throw 0;return r.text()}).then(function(x){d.set.call(s,URL.createObjectURL(new Blob([x],{type:'text/javascript'})))}).catch(function(){if(s.onerror)s.onerror(new Event('error'))})}})}return e}})()<\/script>");
    }
    // HexGL reads pixels from its track images, so they must load in CORS mode inside a game frame, and the url()
    // links in its stylesheets need the real folder. Both happen in memory; the game files stay unchanged.
    if (/\/Gmas\/HexGL\//.test(url)) {
      const hexFix = function () {
        var d = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "src");
        Object.defineProperty(HTMLImageElement.prototype, "src", { configurable: true, enumerable: true, get: d.get, set: function (v) {
          if (!this.crossOrigin && !/^(data|blob):/.test(String(v))) this.crossOrigin = "anonymous";
          d.set.call(this, v);
        } });
        ["css/multi.css", "css/fonts.css"].forEach(function (name) {
          var at = new URL(name, document.baseURI).href;
          fetch(at).then(function (r) { return r.text(); }).then(function (t) {
            var st = document.createElement("style");
            st.textContent = t.replace(/url\(\s*(['"]?)(?!data:)([^'")]+)\1\s*\)/g, function (m, q, u) { return 'url("' + new URL(u, at).href + '")'; });
            document.head.appendChild(st);
          });
        });
      };
      html = html.replace(/<head[^>]*>/i, function (h) { return h + "<script>(" + hexFix.toString() + ")()<\/script>"; });
    }
    if (/\/Gmas\/GamersMod\//.test(url)) {
      html = html.split("new URL(\"StreamingAssets/aa/WebGL\", location.href)").join("new URL(\"StreamingAssets/aa/WebGL\", document.baseURI)");
      html = html.split("loader.src = 'Build/1.4.loader.js';").join("");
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
    const isEagler = /\/Gmas\/Eaglercraft\//.test(url);
    const eaglerTag = isEagler ? "<script>(" + (function () {
      var send = XMLHttpRequest.prototype.send, open = XMLHttpRequest.prototype.open;
      var SEGMENTS = 4, TOTAL = 63476056;
      XMLHttpRequest.prototype.open = function (m, u) {
        this.__eaglerUrl = String(u);
        return open.apply(this, arguments);
      };
      XMLHttpRequest.prototype.send = function () {
        var x = this, u = this.__eaglerUrl || "";
        if (!/\/assets\.epk(\?|#|$)/.test(u)) return send.apply(this, arguments);
        var base = u.replace(/[?#].*$/, "").replace(/assets\.epk$/, "assets.epk.parts/assets.epk.");
        var chunks = [], got = 0, i = 0;
        function fire(t, o) { x.dispatchEvent(new ProgressEvent(t, o || {})); }
        function set(name, value) { Object.defineProperty(x, name, { configurable: true, get: function () { return value; } }); }
        function finish(status, body) {
          set("readyState", 4);
          set("status", status);
          set("statusText", status === 200 ? "OK" : "");
          set("responseURL", u);
          set("response", body);
          set("responseText", typeof body === "string" ? body : "");
          x.getAllResponseHeaders = function () { return "content-length: " + got + "\r\n"; };
          x.getResponseHeader = function (h) { return /^content-length$/i.test(h) ? String(got) : null; };
          fire("readystatechange");
          if (status === 200) fire("progress", { lengthComputable: true, loaded: got, total: TOTAL });
          fire(status === 200 ? "load" : "error");
          fire("loadend", { lengthComputable: true, loaded: got, total: TOTAL });
        }
        function fail() { finish(0, null); }
        function next() {
          if (i >= SEGMENTS) {
            var all = new Uint8Array(got), off = 0;
            chunks.forEach(function (c) { all.set(new Uint8Array(c), off); off += c.byteLength; });
            var rt = x.responseType, body;
            if (rt === "blob") body = new Blob([all]);
            else if (rt === "text" || rt === "") body = new TextDecoder().decode(all);
            else if (rt === "json") body = JSON.parse(new TextDecoder().decode(all));
            else body = all.buffer;
            finish(200, body);
            return;
          }
          fetch(base + i + ".seg").then(function (r) {
            if (!r.ok) throw new Error("HTTP " + r.status);
            return r.arrayBuffer();
          }).then(function (b) {
            chunks.push(b);
            got += b.byteLength;
            i++;
            fire("progress", { lengthComputable: true, loaded: got, total: TOTAL });
            next();
          }).catch(fail);
        }
        next();
      };
    }).toString() + ")()<\/script>" : "";
    const tag = (ownBase ? "" : '<base href="' + new URL("./", url).href + '">') + trusted + obbyTag + euroTag + minusBTag + etFix + slopeTag + t3Tag + eaglerTag + '<script>(' + shim.toString() + ')()<\/script>';
    if (isEagler) html = html.replace(/src="(join\/eagler-join\.js|classes\.js\?v=[^"]*)"/g, (m, p) => 'src="' + new URL(p, url).href + '"');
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
        this.dataset.gggsGame = "Build";
        // The Baldi player is index.html again, with a flag instead of a ?query.
        getPage(BASE + "index.html")
          .then((html) => { this.srcdoc = "<script>window.GGGS_PLAYER=true<\/script>" + html; })
          .catch((err) => { this.srcdoc = "<p>" + err.message + "</p>"; });
      } else if ((url.startsWith(BASE) || url.startsWith(GMAS) || url.startsWith(GMAS2)) && /\.html($|[?#])/i.test(url)) {
        const game = url.match(/\/Gmas\/([^\/]+)\//);
        if (game) this.dataset.gggsGame = game[1];
        if (!/\/Gmas\/OldestView\//.test(url)) lock(this);
        // OSOCO Xmas is pinned to one commit, so a browser cache cannot serve an older copy. Change OSOCO_REF after updating it.
        const OSOCO_REF = "dd41f66f9f5db2677d2d93dbf6aa3231f49a39df";
        // 67+1-1 is pinned the same way. Change N67_REF after updating it.
        const N67_REF = "1d036d1046acf57bcad4a71cbc182ec307b76db9";
        const DREAM_REF = "2648668db015f9de136d908129d2cbb7dccda203";
        const MOLCITY_REF = "6e39fa97ec608e8b73a2e544f7c72e8ec643c782";
        const GMODR_REF = "fde49d2a166351411ea6be0ee82aa448e2713f55";
        const IAGR_REF = "81e0b533163c8bbeee8cbb568d3737a4324150a8";
        const N67R_REF = "1ea8f9f9a5462f31e8fe45221c4a3c5119f3e0df";
        const PORTALGUN_REF = "149243e575d8e221a14b349cea38769dae24c134";
        const FFN_REF = "c056cb3e95c96d127a1c34e4542405ebe5bfacec";
        const FFNR_REF = "53da47879332ca7bb5cfa2578c6eca40e0da5b20";
        const WTD_REF = "677f339";
        const BALDI99_REF = "3d0a260ec26303e5a8eda8277deddad2ea76115d";
        const BP0147_REF = "2fd39c412c28b915fc9dd7071c35823c6eca4073";
        const GMS_REF = "cd5bdba9e992f40f17beba40c9585287a45d9093";
        const EAGLER_REF = "cf5fd5d90b203979172c0a4f190ef4d71763336d";
        const LIMINAL_REF = "33267b1812c367df5644b08e08f95db8f9b1251d";
        const PDAY_REF = "83951c7c6bf913634100e4f078ce08824ba702e1";
        const GMODS_REF = "43dfee260088f2d66806d044b045dd6a46f9770d";
        getPage(url.replace("/GmasGggs2/main/Gmas/OSOCOXmas/", "/GmasGggs2/" + OSOCO_REF + "/Gmas/OSOCOXmas/")
          .replace("/GmasGggs2/main/Gmas/67Plus1Minus1/", "/GmasGggs2/" + N67_REF + "/Gmas/67Plus1Minus1/")
          .replace("/GmasGggs2/main/Gmas/DreamThreshold/", "/GmasGggs2/" + DREAM_REF + "/Gmas/DreamThreshold/")
          .replace("/GmasGggs/main/Gmas/Molcity/", "/GmasGggs/" + MOLCITY_REF + "/Gmas/Molcity/")
          .replace("/GmasGggs/main/Gmas/GModRealistic/", "/GmasGggs/" + GMODR_REF + "/Gmas/GModRealistic/")
          .replace("/GmasGggs/main/Gmas/ItsAllGoneRealistic/", "/GmasGggs/" + IAGR_REF + "/Gmas/ItsAllGoneRealistic/")
          .replace("/GmasGggs2/main/Gmas/67Plus1Minus1Realistic/", "/GmasGggs2/" + N67R_REF + "/Gmas/67Plus1Minus1Realistic/")
          .replace("/GmasGggs2/main/Gmas/BaldiPortalGun/", "/GmasGggs2/" + PORTALGUN_REF + "/Gmas/BaldiPortalGun/")
          .replace("/GmasGggs/main/Gmas/PrincipalsDay/", "/GmasGggs/" + PDAY_REF + "/Gmas/PrincipalsDay/")
          .replace("/GmasGggs/main/Gmas/GamersMod/", "/GmasGggs/" + GMODS_REF + "/Gmas/GamersMod/")
          .replace("/GmasGggs2/main/Gmas/ffnkaeskjfhjsjhfas/", "/GmasGggs2/" + FFN_REF + "/Gmas/ffnkaeskjfhjsjhfas/")
          .replace("/GmasGggs2/main/Gmas/ffnkaeskjfhjsjhfasRemastered/", "/GmasGggs2/" + FFNR_REF + "/Gmas/ffnkaeskjfhjsjhfasRemastered/")
          .replace("/GmasGggs2/main/Gmas/WhatTheDogDoin/", "/GmasGggs2/" + WTD_REF + "/Gmas/WhatTheDogDoin/")
          .replace("/GmasGggs2/main/Gmas/GModStudio/", "/GmasGggs2/" + GMS_REF + "/Gmas/GModStudio/")
          .replace("/GmasGggs2/main/Gmas/Eaglercraft/", "/GmasGggs2/" + EAGLER_REF + "/Gmas/Eaglercraft/")
          .replace("/GmasGggs2/main/Gmas/Baldi1999/", "/GmasGggs2/" + BALDI99_REF + "/Gmas/Baldi1999/")
          .replace("/GmasGggs2/main/Gmas/BaldiPlus0147/", "/GmasGggs2/" + BP0147_REF + "/Gmas/BaldiPlus0147/")
          .replace("/GmasGggs2/main/Gmas/LiminalLine/", "/GmasGggs2/" + LIMINAL_REF + "/Gmas/LiminalLine/"))
          .then(async (html) => {
            if (/\/Gmas\/GD\//.test(url)) {
              const wb = await getText("https://raw.githubusercontent.com/kgkgtdy/GmasGggs/1eabffa/Gmas/Webeode/webeode.js");
              html = html.replace("</body>", () => "<script>" + wb.split("</script").join("<\\/script") + "<\/script></body>");
            }
            if (/\/WhatTheDogDoin\//.test(url)) {
              const shim = '<script>var WTDprev=System.constructor.prototype.instantiate;System.constructor.prototype.instantiate=function(u,p){var L=this,P=WTDprev;try{var reg=P.call(this,u,p);if(reg)return reg}catch(e){}return fetch(u).then(function(r){if(!r.ok)throw new Error("HTTP "+r.status+" for "+u);return r.text()}).then(function(t){(0,eval)(t+"\\n//# sourceURL="+u);return L.getRegister(u)})};var WTDresolve=System.constructor.prototype.resolve;System.constructor.prototype.resolve=function(id,p){if(id==="cc")return new URL("cocos-js/cc.js",document.baseURI).href;return WTDresolve.call(this,id,p)};System.import("cc").then(function(ccMod){var ccNs=ccMod&&ccMod.default?ccMod.default:ccMod;if(ccNs&&ccNs.settings&&!ccNs.settings.reSettings){ccNs.settings.reSettings=function(cat,key,val){return ccNs.settings.overrideSettings(cat,key,val)}}["PhysicsSystem","PhysicsSystem2D"].forEach(function(nm){var C=ccNs&&ccNs[nm];if(C&&C.instance&&!C.instance.resetConfiguration){C.instance.resetConfiguration=function(cfg){try{if(cfg&&cfg.collisionMatrix){this.collisionMatrix=this.collisionMatrix||{};for(var k in cfg.collisionMatrix)this.collisionMatrix[k]=cfg.collisionMatrix[k]}if(cfg&&cfg.collisionGroups)this.collisionGroups=cfg.collisionGroups}catch(e){}}}});try{var SkC=ccNs&&ccNs.sp&&ccNs.sp.Skeleton;if(SkC&&SkC.prototype&&SkC.prototype.setSkin&&!SkC.prototype.setSkin.__wtdPatched){var origSetSkin=SkC.prototype.setSkin;var patchedSetSkin=function(name){if(name==="xiangqie_1")name="guguguagua_1";return origSetSkin.call(this,name)};patchedSetSkin.__wtdPatched=true;SkC.prototype.setSkin=patchedSetSkin;var dsDesc=Object.getOwnPropertyDescriptor(SkC.prototype,"defaultSkin");if(dsDesc&&dsDesc.set&&!dsDesc.set.__wtdPatched){var origDsSet=dsDesc.set;var patchedDsSet=function(v){if(v==="xiangqie_1")v="guguguagua_1";return origDsSet.call(this,v)};patchedDsSet.__wtdPatched=true;Object.defineProperty(SkC.prototype,"defaultSkin",{get:dsDesc.get,set:patchedDsSet,configurable:true,enumerable:dsDesc.enumerable})}}}catch(e){}}).catch(function(e){});</script>';
              html = html.replace(/(<script\s+src="[^"]*"><\/script>)/, '$1' + shim);
              html = html.replace(/(<\/style>)/, '#GameDiv{position:static!important;left:0!important;top:0!important;bottom:auto!important;transform:none!important;width:100%!important;height:100%!important}$1');
            }
            this.srcdoc = html;
          })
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
